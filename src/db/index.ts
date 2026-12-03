import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";

const dbPath =
  process.env.DATABASE_PATH || path.join(process.cwd(), "data", "layar.db");

let instance: Database.Database | null = null;

/**
 * Koneksi SQLite lokal (dev/Node).
 *
 * Sengaja lazy: di Cloudflare Workers modul `better-sqlite3` tidak boleh
 * dibuka. Kode memanggil fungsi ini hanya ketika binding D1 tidak tersedia.
 */
export function getSqlite(): Database.Database {
  if (instance) return instance;

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  ensureSchema(db);
  instance = db;
  return db;
}

function ensureSchema(sqlite: Database.Database) {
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
      rating           REAL NOT NULL DEFAULT 0,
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
