import { connection } from "next/server";
import { and, count, desc, eq, gt, inArray, ne } from "drizzle-orm";
import { getDb } from "./client";
import { genres, videoGenres, videoViews, videos, type VideoRow } from "./schema";
import type { VideoSummary } from "@/lib/video";

/**
 * Query katalog. Semua fungsi di sini hanya untuk server component / route
 * handler — jangan diimpor dari komponen `"use client"`.
 */

export type CatalogVideo = VideoSummary & {
  synopsis: string;
  viewCount: number;
};

export type VideoDetail = CatalogVideo & {
  /** Semua genre video ini, urut sesuai `sort_order`. */
  genres: string[];
  publishedAt: Date;
  /** Kunci objek media (R2 / disk lokal); null = belum ada berkas. */
  videoKey: string | null;
};

export type HomeCatalog = {
  featured: CatalogVideo | null;
  trending: CatalogVideo[];
  latest: CatalogVideo[];
  /** Jumlah video terbit di database; 0 berarti katalog masih kosong. */
  total: number;
};

const PUBLISHED = eq(videos.status, "published");

function toSummary(row: VideoRow, genreName: string): CatalogVideo {
  return {
    slug: row.slug,
    title: row.title,
    synopsis: row.synopsis,
    year: row.year,
    duration: Math.round(row.durationSeconds / 60),
    rating: row.rating,
    genre: genreName,
    viewCount: row.viewCount,
  };
}

/** Satu genre utama per video (yang paling awal menurut `sort_order`). */
async function primaryGenreNames(rows: VideoRow[]) {
  const db = await getDb();
  const byVideoId = new Map<number, string>();
  if (rows.length === 0) return byVideoId;

  const links = await db
    .select({ videoId: videoGenres.videoId, name: genres.name })
    .from(videoGenres)
    .innerJoin(genres, eq(videoGenres.genreId, genres.id))
    .where(
      inArray(
        videoGenres.videoId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(genres.sortOrder, genres.name);

  for (const link of links) {
    if (!byVideoId.has(link.videoId)) byVideoId.set(link.videoId, link.name);
  }

  return byVideoId;
}

async function toCatalogVideos(rows: VideoRow[]): Promise<CatalogVideo[]> {
  const names = await primaryGenreNames(rows);
  return rows.map((row) => toSummary(row, names.get(row.id) ?? "Lainnya"));
}

export async function getPublishedVideoCount(): Promise<number> {
  const db = await getDb();
  const rows = await db.select({ total: count() }).from(videos).where(PUBLISHED);
  return rows[0]?.total ?? 0;
}

export async function getFeaturedVideo(): Promise<CatalogVideo | null> {
  const db = await getDb();
  const [featured] = await db
    .select()
    .from(videos)
    .where(and(PUBLISHED, eq(videos.isFeatured, true)))
    .orderBy(desc(videos.publishedAt), desc(videos.id))
    .limit(1);

  const rows = featured
    ? [featured]
    : await db
        .select()
        .from(videos)
        .where(PUBLISHED)
        .orderBy(desc(videos.viewCount), desc(videos.publishedAt))
        .limit(1);

  const [video] = await toCatalogVideos(rows);
  return video ?? null;
}

export async function getTrendingVideos(limit = 8): Promise<CatalogVideo[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(videos)
    .where(PUBLISHED)
    .orderBy(desc(videos.viewCount), desc(videos.publishedAt))
    .limit(limit);

  return toCatalogVideos(rows);
}

export async function getLatestVideos(limit = 10): Promise<CatalogVideo[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(videos)
    .where(PUBLISHED)
    .orderBy(desc(videos.publishedAt), desc(videos.id))
    .limit(limit);

  return toCatalogVideos(rows);
}

export async function getVideoBySlug(slug: string): Promise<VideoDetail | null> {
  const db = await getDb();
  const [row] = await db
    .select()
    .from(videos)
    .where(and(PUBLISHED, eq(videos.slug, slug)))
    .limit(1);

  if (!row) return null;

  const genreRows = await db
    .select({ name: genres.name })
    .from(videoGenres)
    .innerJoin(genres, eq(videoGenres.genreId, genres.id))
    .where(eq(videoGenres.videoId, row.id))
    .orderBy(genres.sortOrder, genres.name);

  const names = genreRows.map((genre) => genre.name);

  return {
    ...toSummary(row, names[0] ?? "Lainnya"),
    genres: names,
    publishedAt: row.publishedAt,
    videoKey: row.videoKey,
  };
}

/** Judul lain dengan genre yang sama, diurutkan dari yang paling banyak ditonton. */
export async function getRelatedVideos(
  slug: string,
  limit = 6,
): Promise<CatalogVideo[]> {
  const db = await getDb();
  const [current] = await db
    .select({ id: videos.id })
    .from(videos)
    .where(and(PUBLISHED, eq(videos.slug, slug)))
    .limit(1);

  if (!current) return [];

  const genreIds = (
    await db
      .select({ genreId: videoGenres.genreId })
      .from(videoGenres)
      .where(eq(videoGenres.videoId, current.id))
  ).map((row) => row.genreId);

  if (genreIds.length > 0) {
    const rows = await db
      .select()
      .from(videos)
      .where(
        and(
          PUBLISHED,
          ne(videos.id, current.id),
          inArray(
            videos.id,
            db
              .select({ id: videoGenres.videoId })
              .from(videoGenres)
              .where(inArray(videoGenres.genreId, genreIds)),
          ),
        ),
      )
      .orderBy(desc(videos.viewCount), desc(videos.publishedAt))
      .limit(limit);

    if (rows.length > 0) return toCatalogVideos(rows);
  }

  const fallback = await db
    .select()
    .from(videos)
    .where(and(PUBLISHED, ne(videos.id, current.id)))
    .orderBy(desc(videos.viewCount), desc(videos.publishedAt))
    .limit(limit);

  return toCatalogVideos(fallback);
}

/**
 * Semua data Beranda dalam satu panggilan.
 * `connection()` menandai ini sebagai data request-time, supaya halaman tidak
 * di-prerender dengan isi database yang basi.
 */
export async function getHomeCatalog(): Promise<HomeCatalog> {
  await connection();

  const [featured, trending, latest, total] = await Promise.all([
    getFeaturedVideo(),
    getTrendingVideos(8),
    getLatestVideos(10),
    getPublishedVideoCount(),
  ]);

  return {
    featured,
    trending,
    // Judul unggulan sudah tampil besar di hero, jangan diulang di grid.
    latest: featured
      ? latest.filter((video) => video.slug !== featured.slug)
      : latest,
    total,
  };
}

/** Semua video untuk panel admin — draft dan published, beserta genre & videoKey. */
export type AdminVideo = VideoDetail & {
  id: number;
  status: string;
  isFeatured: boolean;
  createdAt: Date;
  /** Detik asli dari DB; opsional karena bisa berasal dari videoKey yang lain. */
  durationSeconds?: number;
};

/**
 * Cari video berdasarkan judul/synopsis + filter genre.
 * Dipakai halaman Cari (Fitur 5).
 * Implementasi sederhana: ambil semua video terbit, filter di JavaScript.
 * Nanti di Stage 5 bisa diganti dengan FTS (Full-Text Search) di D1.
 */
export type SearchResult = CatalogVideo & {
  /** Kunci media untuk player; null jika belum ada berkas. */
  videoKey: string | null;
};

export async function searchVideos(
  query: string,
  genreSlug?: string,
): Promise<SearchResult[]> {
  await connection();
  const db = await getDb();

  const needle = query.trim().toLowerCase();

  // Ambil semua video terbit.
  const allRows = await db
    .select()
    .from(videos)
    .where(PUBLISHED)
    .orderBy(desc(videos.viewCount));

  // Filter di JavaScript.
  let rows = allRows;

  if (needle.length > 0) {
    rows = rows.filter(
      (row) =>
        row.title.toLowerCase().includes(needle) ||
        row.synopsis.toLowerCase().includes(needle),
    );
  }

  if (genreSlug && genreSlug !== "Semua") {
    // Halaman mengirim nama genre (misal "Drama"), API juga menerima slug
    // ("drama"). Cocokkan keduanya tanpa peduli huruf besar/kecil.
    const wanted = genreSlug.trim().toLowerCase();
    const genreRow = (
      await db
        .select({ id: genres.id, slug: genres.slug, name: genres.name })
        .from(genres)
    ).find(
      (row) =>
        row.slug.toLowerCase() === wanted ||
        row.name.toLowerCase() === wanted,
    );

    if (genreRow) {
      const genreId = genreRow.id;
      const videoIds = (
        await db
          .select({ videoId: videoGenres.videoId })
          .from(videoGenres)
          .where(eq(videoGenres.genreId, genreId))
      ).map((row) => row.videoId);

      rows = rows.filter((row) => videoIds.includes(row.id));
    } else {
      // Genre tak dikenal: jangan diam-diam tampilkan semua video.
      rows = [];
    }
  }

  const genreNames = await primaryGenreNames(rows);
  return rows.map((row) => ({
    ...toSummary(row, genreNames.get(row.id) ?? "Lainnya"),
    videoKey: row.videoKey,
  }));
}

/**
 * Jendela dedupe tayangan: satu perangkat dihitung sekali per judul
 * dalam 30 menit (Fitur 6).
 */
export const VIEW_WINDOW_MS = 30 * 60 * 1000;

/**
 * Catat satu tayangan untuk video terbit. `sessionHash` adalah hash dari IP +
 * user-agent (bukan IP mentah). Mengembalikan null kalau video tidak ada.
 */
export async function registerVideoView(
  slug: string,
  sessionHash: string,
): Promise<{ viewCount: number; counted: boolean } | null> {
  await connection();
  const db = await getDb();

  const [video] = await db
    .select({ id: videos.id, viewCount: videos.viewCount })
    .from(videos)
    .where(and(PUBLISHED, eq(videos.slug, slug)))
    .limit(1);

  if (!video) return null;

  const [recent] = await db
    .select({ id: videoViews.id })
    .from(videoViews)
    .where(
      and(
        eq(videoViews.videoId, video.id),
        eq(videoViews.sessionHash, sessionHash),
        gt(videoViews.viewedAt, new Date(Date.now() - VIEW_WINDOW_MS)),
      ),
    )
    .limit(1);

  if (recent) {
    return { viewCount: video.viewCount, counted: false };
  }

  await db.insert(videoViews).values({
    videoId: video.id,
    sessionHash,
  });

  const viewCount = video.viewCount + 1;
  await db.update(videos).set({ viewCount }).where(eq(videos.id, video.id));

  return { viewCount, counted: true };
}

export async function getAdminVideos(): Promise<AdminVideo[]> {
  await connection();
  const db = await getDb();

  const rows = await db
    .select()
    .from(videos)
    .orderBy(desc(videos.createdAt));

  const genreRows = await db
    .select({ videoId: videoGenres.videoId, name: genres.name })
    .from(videoGenres)
    .innerJoin(genres, eq(videoGenres.genreId, genres.id))
    .orderBy(genres.sortOrder, genres.name);

  const genresByVideo = new Map<number, string[]>();
  for (const row of genreRows) {
    const list = genresByVideo.get(row.videoId) ?? [];
    list.push(row.name);
    genresByVideo.set(row.videoId, list);
  }

  return rows.map((row) => ({
    ...toSummary(row, genresByVideo.get(row.id)?.[0] ?? "Lainnya"),
    id: row.id,
    genres: genresByVideo.get(row.id) ?? [],
    publishedAt: row.publishedAt,
    videoKey: row.videoKey,
    status: row.status,
    isFeatured: row.isFeatured ?? false,
    createdAt: row.createdAt,
    durationSeconds: row.durationSeconds,
  }));
}

/** Semua genre untuk form admin. */
export async function getAllGenres() {
  await connection();
  const db = await getDb();
  return db
    .select({ id: genres.id, name: genres.name, slug: genres.slug })
    .from(genres)
    .orderBy(genres.sortOrder, genres.name);
}

/** Insert video baru (setelah upload). */
export async function createVideo(
  data: {
    slug: string;
    title: string;
    synopsis?: string;
    year?: number;
    durationSeconds?: number;
    rating?: number;
    videoKey?: string | null;
    genreIds?: number[];
    isFeatured?: boolean;
    status?: string;
  },
): Promise<number> {
  await connection();
  const db = await getDb();

  const [row] = await db
    .insert(videos)
    .values({
      slug: data.slug,
      title: data.title,
      synopsis: data.synopsis ?? "",
      year: data.year ?? new Date().getFullYear(),
      durationSeconds: data.durationSeconds ?? 0,
      rating: data.rating ?? 0,
      videoKey: data.videoKey ?? null,
      isFeatured: data.isFeatured ?? false,
      status: data.status ?? "draft",
    })
    .returning({ id: videos.id });

  if (data.genreIds && data.genreIds.length > 0) {
    await db
      .insert(videoGenres)
      .values(
        data.genreIds.map((genreId) => ({ videoId: row.id, genreId })),
      );
  }

  return row.id;
}

/** Update metadata video yang sudah ada. */
export async function updateVideo(
  id: number,
  data: {
    title?: string;
    slug?: string;
    synopsis?: string;
    year?: number;
    durationSeconds?: number;
    rating?: number;
    videoKey?: string | null;
    status?: string;
    isFeatured?: boolean;
    genreIds?: number[];
  },
): Promise<void> {
  await connection();
  const db = await getDb();

  await db
    .update(videos)
    .set({
      title: data.title,
      slug: data.slug,
      synopsis: data.synopsis,
      year: data.year,
      durationSeconds: data.durationSeconds,
      rating: data.rating,
      videoKey: data.videoKey,
      status: data.status,
      isFeatured: data.isFeatured,
    })
    .where(eq(videos.id, id));

  if (data.genreIds !== undefined) {
    await db
      .delete(videoGenres)
      .where(eq(videoGenres.videoId, id));

    if (data.genreIds.length > 0) {
      await db
        .insert(videoGenres)
        .values(
          data.genreIds.map((genreId) => ({ videoId: id, genreId })),
        );
    }
  }
}
