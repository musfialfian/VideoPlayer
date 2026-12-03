import { getD1, type D1Binding } from "@/lib/cloudflare";
import { ensureDatabase } from "./bootstrap";
import { getSqlite } from "./index";

/**
 * Query katalog.
 *
 * Satu implementasi untuk dua runtime:
 * - **Cloudflare Workers / OpenNext (Stage 5):** binding D1 `DB`.
 * - **Node lokal (`next dev`, `next build`, `next start`):** SQLite
 *   `better-sqlite3` di `data/layar.db`.
 *
 * Semua fungsi async supaya pemanggil tidak peduli runtime mana yang aktif.
 * Hanya untuk server component / route handler — jangan diimpor dari komponen
 * `"use client"` selain untuk tipe.
 */

export type VideoCard = {
  id: string;
  slug: string;
  title: string;
  posterKey: string | null;
  backdropKey: string | null;
  durationSeconds: number;
  releaseYear: number | null;
  isFeatured: number;
  rating: number;
  viewCount: number;
  createdAt: string;
};

export type GenreRef = { id: string; slug: string; name: string };

export type VideoDetail = VideoCard & {
  synopsis: string | null;
  videoKey: string;
  status: string;
  genres: GenreRef[];
};

type Param = string | number | null;

const CARD_COLUMNS = `id, slug, title, poster_key AS posterKey, backdrop_key AS backdropKey,
  duration_seconds AS durationSeconds, release_year AS releaseYear, is_featured AS isFeatured,
  rating AS rating, view_count AS viewCount, created_at AS createdAt`;

async function d1(): Promise<D1Binding | null> {
  const binding = await getD1();
  if (binding) await ensureDatabase(binding);
  return binding;
}

async function allRows<T>(sql: string, params: Param[] = []): Promise<T[]> {
  const db = await d1();
  if (!db) return getSqlite().prepare(sql).all(...params) as T[];
  const { results } = await db.prepare(sql).bind(...params).all<T>();
  return results;
}

async function firstRow<T>(sql: string, params: Param[] = []): Promise<T | null> {
  const db = await d1();
  if (!db) {
    return (getSqlite().prepare(sql).get(...params) as T | undefined) ?? null;
  }
  return db.prepare(sql).bind(...params).first<T>();
}

async function runBatch(statements: { sql: string; params: Param[] }[]) {
  const db = await d1();
  if (!db) {
    const sqlite = getSqlite();
    const tx = sqlite.transaction(() => {
      for (const statement of statements) {
        sqlite.prepare(statement.sql).run(...statement.params);
      }
    });
    tx();
    return;
  }
  await db.batch(
    statements.map((statement) =>
      db.prepare(statement.sql).bind(...statement.params),
    ),
  );
}

export function getLatest(limit = 24): Promise<VideoCard[]> {
  return allRows<VideoCard>(
    `SELECT ${CARD_COLUMNS} FROM videos WHERE status = 'published'
     ORDER BY datetime(created_at) DESC LIMIT ?`,
    [limit],
  );
}

export function getTrending(limit = 12): Promise<VideoCard[]> {
  return allRows<VideoCard>(
    `SELECT ${CARD_COLUMNS},
      (SELECT COUNT(*) FROM video_views v
        WHERE v.video_id = videos.id
        AND datetime(v.viewed_at) >= datetime('now','-7 days')) AS recentViews
     FROM videos WHERE status = 'published'
     ORDER BY recentViews DESC, is_featured DESC, view_count DESC, datetime(created_at) DESC
     LIMIT ?`,
    [limit],
  );
}

export async function getVideoBySlug(slug: string): Promise<VideoDetail | null> {
  const row = await firstRow<
    VideoCard & { synopsis: string | null; videoKey: string; status: string }
  >(
    `SELECT ${CARD_COLUMNS}, synopsis, video_key AS videoKey, status
     FROM videos WHERE slug = ? AND status = 'published'`,
    [slug],
  );
  if (!row) return null;
  return { ...row, genres: await getGenresForVideo(row.id) };
}

export async function getVideoById(
  id: string,
): Promise<(VideoDetail & { synopsis: string | null }) | null> {
  const row = await firstRow<
    VideoCard & { synopsis: string | null; videoKey: string; status: string }
  >(
    `SELECT ${CARD_COLUMNS}, synopsis, video_key AS videoKey, status
     FROM videos WHERE id = ?`,
    [id],
  );
  if (!row) return null;
  return { ...row, genres: await getGenresForVideo(row.id) };
}

export function getGenresForVideo(videoId: string): Promise<GenreRef[]> {
  return allRows<GenreRef>(
    `SELECT g.id, g.slug, g.name FROM genres g
     JOIN video_genres vg ON vg.genre_id = g.id
     WHERE vg.video_id = ? ORDER BY g.name`,
    [videoId],
  );
}

export async function getFeatured(): Promise<(VideoCard & { synopsis?: string | null; genre?: string }) | null> {
  const row = await firstRow<VideoCard & { synopsis: string | null; genre: string | null }>(
    `SELECT ${CARD_COLUMNS}, synopsis,
      (SELECT g.name FROM genres g JOIN video_genres vg ON vg.genre_id = g.id WHERE vg.video_id = videos.id ORDER BY g.name LIMIT 1) AS genre
     FROM videos WHERE is_featured = 1 AND status = 'published' ORDER BY created_at DESC LIMIT 1`,
    [],
  );
  if (!row) return null;
  return { ...row, genre: row.genre ?? undefined, synopsis: row.synopsis ?? undefined };
}

export function getGenres(): Promise<(GenreRef & { count: number })[]> {
  return allRows<GenreRef & { count: number }>(
    `SELECT g.id, g.slug, g.name,
      (SELECT COUNT(*) FROM video_genres vg JOIN videos v ON v.id = vg.video_id
        WHERE vg.genre_id = g.id AND v.status = 'published') AS count
     FROM genres g ORDER BY g.name`,
  );
}

export function searchVideos(
  q: string,
  genre?: string,
  limit = 40,
): Promise<VideoCard[]> {
  const like = `%${q.trim()}%`;
  if (genre) {
    return allRows<VideoCard>(
      `SELECT ${CARD_COLUMNS} FROM videos
       WHERE status = 'published'
         AND (title LIKE ? COLLATE NOCASE OR synopsis LIKE ? COLLATE NOCASE)
         AND id IN (SELECT vg.video_id FROM video_genres vg
                    JOIN genres g ON g.id = vg.genre_id WHERE g.slug = ?)
       ORDER BY datetime(created_at) DESC LIMIT ?`,
      [like, like, genre, limit],
    );
  }
  return allRows<VideoCard>(
    `SELECT ${CARD_COLUMNS} FROM videos
     WHERE status = 'published'
       AND (title LIKE ? COLLATE NOCASE OR synopsis LIKE ? COLLATE NOCASE)
     ORDER BY datetime(created_at) DESC LIMIT ?`,
    [like, like, limit],
  );
}

export function getVideosByGenre(slug: string, limit = 40): Promise<VideoCard[]> {
  return allRows<VideoCard>(
    `SELECT videos.id, videos.slug, videos.title, videos.poster_key AS posterKey,
       videos.backdrop_key AS backdropKey, videos.duration_seconds AS durationSeconds,
       videos.release_year AS releaseYear, videos.is_featured AS isFeatured,
       videos.rating AS rating, videos.view_count AS viewCount, videos.created_at AS createdAt
     FROM videos
     JOIN video_genres vg ON vg.video_id = videos.id
     JOIN genres g ON g.id = vg.genre_id
     WHERE g.slug = ? AND videos.status = 'published'
     ORDER BY datetime(videos.created_at) DESC LIMIT ?`,
    [slug, limit],
  );
}

export function getGenreBySlug(slug: string): Promise<GenreRef | null> {
  return firstRow<GenreRef>(`SELECT id, slug, name FROM genres WHERE slug = ?`, [
    slug,
  ]);
}

export function getAllVideos(): Promise<VideoCard[]> {
  return allRows<VideoCard>(
    `SELECT ${CARD_COLUMNS} FROM videos ORDER BY datetime(created_at) DESC`,
  );
}

export async function slugExists(slug: string): Promise<boolean> {
  const row = await firstRow<{ n: number }>(
    `SELECT COUNT(*) AS n FROM videos WHERE slug = ?`,
    [slug],
  );
  return (row?.n ?? 0) > 0;
}

export async function recordView(videoId: string): Promise<void> {
  const exists = await firstRow<{ id: string }>(
    `SELECT id FROM videos WHERE id = ?`,
    [videoId],
  );
  if (!exists) return;

  await runBatch([
    {
      sql: `INSERT INTO video_views (id, video_id) VALUES (?, ?)`,
      params: [crypto.randomUUID(), videoId],
    },
    {
      sql: `UPDATE videos SET view_count = view_count + 1 WHERE id = ?`,
      params: [videoId],
    },
  ]);
}

export type CreateVideoInput = {
  id?: string;
  title: string;
  slug: string;
  synopsis?: string | null;
  posterKey?: string | null;
  backdropKey?: string | null;
  videoKey: string;
  durationSeconds?: number;
  releaseYear?: number | null;
  isFeatured?: boolean;
  genreSlugs?: string[];
};

export async function createVideo(input: CreateVideoInput): Promise<string> {
  const id = input.id ?? crypto.randomUUID();
  const now = new Date().toISOString();
  const statements: { sql: string; params: Param[] }[] = [
    {
      sql: `INSERT INTO videos (id, slug, title, synopsis, poster_key, backdrop_key, video_key,
              duration_seconds, release_year, is_featured, status, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
      params: [
        id,
        input.slug,
        input.title,
        input.synopsis ?? null,
        input.posterKey ?? null,
        input.backdropKey ?? null,
        input.videoKey,
        input.durationSeconds ?? 0,
        input.releaseYear ?? null,
        input.isFeatured ? 1 : 0,
        now,
        now,
      ],
    },
  ];

  for (const slug of input.genreSlugs ?? []) {
    statements.push({
      sql: `INSERT OR IGNORE INTO video_genres (video_id, genre_id)
            SELECT ?, id FROM genres WHERE slug = ?`,
      params: [id, slug],
    });
  }

  await runBatch(statements);
  return id;
}

export async function deleteVideo(id: string): Promise<void> {
  await runBatch([{ sql: `DELETE FROM videos WHERE id = ?`, params: [id] }]);
}

export async function setFeatured(id: string, featured: boolean): Promise<void> {
  await runBatch([
    {
      sql: `UPDATE videos SET is_featured = ?, updated_at = ? WHERE id = ?`,
      params: [featured ? 1 : 0, new Date().toISOString(), id],
    },
  ]);
}

export async function isVideoKeyShared(
  videoKey: string,
  excludeId: string,
): Promise<boolean> {
  const row = await firstRow<{ n: number }>(
    `SELECT COUNT(*) AS n FROM videos WHERE video_key = ? AND id != ?`,
    [videoKey, excludeId],
  );
  return (row?.n ?? 0) > 0;
}

export function getVideoFileKey(
  id: string,
): Promise<{
  videoKey: string;
  posterKey: string | null;
  backdropKey: string | null;
} | null> {
  return firstRow<{
    videoKey: string;
    posterKey: string | null;
    backdropKey: string | null;
  }>(
    `SELECT video_key AS videoKey, poster_key AS posterKey,
            backdrop_key AS backdropKey FROM videos WHERE id = ?`,
    [id],
  );
}
