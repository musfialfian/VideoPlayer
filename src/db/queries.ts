import { sqlite } from "./index";
import crypto from "node:crypto";

export type VideoCard = {
  id: string;
  slug: string;
  title: string;
  posterKey: string | null;
  backdropKey: string | null;
  durationSeconds: number;
  releaseYear: number | null;
  isFeatured: number;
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

const CARD_COLUMNS = `id, slug, title, poster_key AS posterKey, backdrop_key AS backdropKey,
  duration_seconds AS durationSeconds, release_year AS releaseYear, is_featured AS isFeatured,
  view_count AS viewCount, created_at AS createdAt`;

export function getLatest(limit = 24): VideoCard[] {
  return sqlite
    .prepare(
      `SELECT ${CARD_COLUMNS} FROM videos WHERE status = 'published'
       ORDER BY datetime(created_at) DESC LIMIT ?`
    )
    .all(limit) as VideoCard[];
}

export function getTrending(limit = 12): VideoCard[] {
  const rows = sqlite
    .prepare(
      `SELECT ${CARD_COLUMNS},
        (SELECT COUNT(*) FROM video_views v
          WHERE v.video_id = videos.id
          AND datetime(v.viewed_at) >= datetime('now','-7 days')) AS recentViews
       FROM videos WHERE status = 'published'
       ORDER BY recentViews DESC, is_featured DESC, view_count DESC, datetime(created_at) DESC
       LIMIT ?`
    )
    .all(limit) as VideoCard[];
  return rows;
}

export function getVideoBySlug(slug: string): VideoDetail | null {
  const row = sqlite
    .prepare(
      `SELECT ${CARD_COLUMNS}, synopsis, video_key AS videoKey, status
       FROM videos WHERE slug = ? AND status = 'published'`
    )
    .get(slug) as (VideoCard & { synopsis: string | null; videoKey: string; status: string }) | undefined;
  if (!row) return null;
  return { ...row, genres: getGenresForVideo(row.id) };
}

export function getVideoById(id: string): (VideoDetail & { synopsis: string | null }) | null {
  const row = sqlite
    .prepare(
      `SELECT ${CARD_COLUMNS}, synopsis, video_key AS videoKey, status
       FROM videos WHERE id = ?`
    )
    .get(id) as (VideoCard & { synopsis: string | null; videoKey: string; status: string }) | undefined;
  if (!row) return null;
  return { ...row, genres: getGenresForVideo(row.id) };
}

export function getGenresForVideo(videoId: string): GenreRef[] {
  return sqlite
    .prepare(
      `SELECT g.id, g.slug, g.name FROM genres g
       JOIN video_genres vg ON vg.genre_id = g.id
       WHERE vg.video_id = ? ORDER BY g.name`
    )
    .all(videoId) as GenreRef[];
}

export function getGenres(): (GenreRef & { count: number })[] {
  return sqlite
    .prepare(
      `SELECT g.id, g.slug, g.name,
        (SELECT COUNT(*) FROM video_genres vg JOIN videos v ON v.id = vg.video_id
          WHERE vg.genre_id = g.id AND v.status = 'published') AS count
       FROM genres g ORDER BY g.name`
    )
    .all() as (GenreRef & { count: number })[];
}

export function searchVideos(q: string, genre?: string, limit = 40): VideoCard[] {
  const like = `%${q.trim()}%`;
  if (genre) {
    return sqlite
      .prepare(
        `SELECT ${CARD_COLUMNS} FROM videos
         WHERE status = 'published'
           AND (title LIKE ? COLLATE NOCASE OR synopsis LIKE ? COLLATE NOCASE)
           AND id IN (SELECT vg.video_id FROM video_genres vg JOIN genres g ON g.id = vg.genre_id WHERE g.slug = ?)
         ORDER BY datetime(created_at) DESC LIMIT ?`
      )
      .all(like, like, genre, limit) as VideoCard[];
  }
  return sqlite
    .prepare(
      `SELECT ${CARD_COLUMNS} FROM videos
       WHERE status = 'published'
         AND (title LIKE ? COLLATE NOCASE OR synopsis LIKE ? COLLATE NOCASE)
       ORDER BY datetime(created_at) DESC LIMIT ?`
    )
    .all(like, like, limit) as VideoCard[];
}

export function getVideosByGenre(slug: string, limit = 40): VideoCard[] {
  return sqlite
    .prepare(
      `SELECT videos.id, videos.slug, videos.title, videos.poster_key AS posterKey,
         videos.backdrop_key AS backdropKey, videos.duration_seconds AS durationSeconds,
         videos.release_year AS releaseYear, videos.is_featured AS isFeatured,
         videos.view_count AS viewCount, videos.created_at AS createdAt
       FROM videos
       JOIN video_genres vg ON vg.video_id = videos.id
       JOIN genres g ON g.id = vg.genre_id
       WHERE g.slug = ? AND videos.status = 'published'
       ORDER BY datetime(videos.created_at) DESC LIMIT ?`
    )
    .all(slug, limit) as VideoCard[];
}

export function getGenreBySlug(slug: string): GenreRef | null {
  return (
    (sqlite.prepare(`SELECT id, slug, name FROM genres WHERE slug = ?`).get(slug) as
      | GenreRef
      | undefined) ?? null
  );
}

export function getAllVideos(): VideoCard[] {
  return sqlite
    .prepare(`SELECT ${CARD_COLUMNS} FROM videos ORDER BY datetime(created_at) DESC`)
    .all() as VideoCard[];
}

export function recordView(videoId: string): void {
  const exists = sqlite.prepare(`SELECT id FROM videos WHERE id = ?`).get(videoId);
  if (!exists) return;
  const id = crypto.randomUUID();
  sqlite.prepare(`INSERT INTO video_views (id, video_id) VALUES (?, ?)`).run(id, videoId);
  sqlite.prepare(`UPDATE videos SET view_count = view_count + 1 WHERE id = ?`).run(videoId);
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

export function createVideo(input: CreateVideoInput): string {
  const id = input.id ?? crypto.randomUUID();
  const now = new Date().toISOString();
  sqlite
    .prepare(
      `INSERT INTO videos (id, slug, title, synopsis, poster_key, backdrop_key, video_key,
        duration_seconds, release_year, is_featured, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`
    )
    .run(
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
      now
    );

  if (input.genreSlugs?.length) {
    const find = sqlite.prepare(`SELECT id FROM genres WHERE slug = ?`);
    const link = sqlite.prepare(
      `INSERT OR IGNORE INTO video_genres (video_id, genre_id) VALUES (?, ?)`
    );
    for (const slug of input.genreSlugs) {
      const g = find.get(slug) as { id: string } | undefined;
      if (g) link.run(id, g.id);
    }
  }
  return id;
}

export function deleteVideo(id: string): void {
  sqlite.prepare(`DELETE FROM videos WHERE id = ?`).run(id);
}

export function setFeatured(id: string, featured: boolean): void {
  sqlite
    .prepare(`UPDATE videos SET is_featured = ?, updated_at = ? WHERE id = ?`)
    .run(featured ? 1 : 0, new Date().toISOString(), id);
}

export function isVideoKeyShared(videoKey: string, excludeId: string): boolean {
  const row = sqlite
    .prepare(`SELECT COUNT(*) AS n FROM videos WHERE video_key = ? AND id != ?`)
    .get(videoKey, excludeId) as { n: number };
  return row.n > 0;
}

export function getVideoFileKey(id: string): { videoKey: string; posterKey: string | null; backdropKey: string | null } | null {
  return (
    (sqlite
      .prepare(`SELECT video_key AS videoKey, poster_key AS posterKey, backdrop_key AS backdropKey FROM videos WHERE id = ?`)
      .get(id) as { videoKey: string; posterKey: string | null; backdropKey: string | null } | undefined) ?? null
  );
}
