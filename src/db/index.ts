import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dbPath =
  process.env.DATABASE_PATH || path.join(process.cwd(), "data", "layar.db");

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export function ensureSchema() {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id               TEXT PRIMARY KEY,
      slug             TEXT NOT NULL UNIQUE,
      title            TEXT NOT NULL,
      synopsis         TEXT,
      poster_key       TEXT,
      backdrop_key     TEXT,
      video_key        TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL DEFAULT 0,
      release_year     INTEGER,
      is_featured      INTEGER NOT NULL DEFAULT 0,
      status           TEXT NOT NULL DEFAULT 'published',
      view_count       INTEGER NOT NULL DEFAULT 0,
      created_at       TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_videos_featured ON videos(is_featured, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_videos_title ON videos(title);
    CREATE TABLE IF NOT EXISTS genres (
      id    TEXT PRIMARY KEY,
      slug  TEXT NOT NULL UNIQUE,
      name  TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS video_genres (
      video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      genre_id TEXT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
      PRIMARY KEY (video_id, genre_id)
    );
    CREATE INDEX IF NOT EXISTS idx_video_genres_genre ON video_genres(genre_id);
    CREATE TABLE IF NOT EXISTS video_views (
      id         TEXT PRIMARY KEY,
      video_id   TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
      viewed_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_views_video_time ON video_views(video_id, viewed_at);
  `);
}

ensureSchema();
