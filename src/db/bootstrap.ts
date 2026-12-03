import { getEnv, type D1Binding, type D1PreparedStatementLike } from "@/lib/cloudflare";
import seed from "./seed-data.json";

/**
 * Menyiapkan database D1 pada deploy pertama (Stage 5).
 *
 * Skema di sini identik dengan `drizzle/` dan `src/db/index.ts` versi SQLite
 * lokal: id berupa teks (UUID), bukan integer, supaya kode UI yang sama bisa
 * dipakai di dua runtime.
 *
 * - Tabel dibuat dengan `IF NOT EXISTS`, aman dijalankan tiap isolate.
 * - Katalog contoh hanya diisi kalau tabel `videos` masih kosong.
 *
 * Satu promise per isolate: request bersamaan berbagi proses yang sama.
 */

const DDL = [
  `CREATE TABLE IF NOT EXISTS videos (
     id TEXT PRIMARY KEY,
     slug TEXT NOT NULL UNIQUE,
     title TEXT NOT NULL,
     synopsis TEXT,
     poster_key TEXT,
     backdrop_key TEXT,
     video_key TEXT NOT NULL,
     duration_seconds INTEGER NOT NULL DEFAULT 0,
     release_year INTEGER,
     is_featured INTEGER NOT NULL DEFAULT 0,
     status TEXT NOT NULL DEFAULT 'published',
     rating REAL NOT NULL DEFAULT 0,
     view_count INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     updated_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  "CREATE INDEX IF NOT EXISTS idx_videos_created ON videos(created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_videos_featured ON videos(is_featured, created_at DESC)",
  "CREATE INDEX IF NOT EXISTS idx_videos_title ON videos(title)",
  `CREATE TABLE IF NOT EXISTS genres (
     id TEXT PRIMARY KEY,
     slug TEXT NOT NULL UNIQUE,
     name TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS video_genres (
     video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
     genre_id TEXT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
     PRIMARY KEY (video_id, genre_id)
   )`,
  "CREATE INDEX IF NOT EXISTS idx_video_genres_genre ON video_genres(genre_id)",
  `CREATE TABLE IF NOT EXISTS video_views (
     id TEXT PRIMARY KEY,
     video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
     viewed_at TEXT NOT NULL DEFAULT (datetime('now'))
   )`,
  "CREATE INDEX IF NOT EXISTS idx_views_video_time ON video_views(video_id, viewed_at)",
];

/** Klip contoh yang dibuat `npm run db:seed` (dipakai semua judul seed). */
const DEMO_VIDEO_KEY = "videos/sample.mp4";
/** Aset publik yang disalin ke R2 saat seed D1 pertama kali. */
const DEMO_SOURCE = "/demo/sample.mp4";

let ready: Promise<void> | null = null;

export function ensureDatabase(db: D1Binding): Promise<void> {
  if (!ready) {
    ready = initialize(db).catch((error) => {
      // Jangan menandai siap kalau gagal: request berikutnya mencoba lagi.
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function initialize(db: D1Binding) {
  await db.batch(DDL.map((statement) => db.prepare(statement)));

  const total = await db
    .prepare("SELECT COUNT(*) AS total FROM videos")
    .first<{ total: number }>();

  if ((total?.total ?? 0) > 0) return;

  const now = Date.now();
  const statements: D1PreparedStatementLike[] = [];

  for (const genre of seed.genres) {
    statements.push(
      db
        .prepare("INSERT OR IGNORE INTO genres (id, slug, name) VALUES (?, ?, ?)")
        .bind(crypto.randomUUID(), genre.slug, genre.name),
    );
  }

  seed.videos.forEach((video, index) => {
    const createdAt = new Date(now - index * 3600_000).toISOString();

    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO videos (
             id, slug, title, synopsis, video_key, duration_seconds,
             release_year, is_featured, rating, status, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)`,
        )
        .bind(
          crypto.randomUUID(),
          video.slug,
          video.title,
          video.synopsis,
          DEMO_VIDEO_KEY,
          video.duration,
          video.year,
          video.featured,
          video.rating ?? 0,
          createdAt,
          createdAt,
        ),
    );

    for (const genreSlug of video.genres) {
      statements.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO video_genres (video_id, genre_id)
             SELECT v.id, g.id FROM videos v, genres g
             WHERE v.slug = ? AND g.slug = ?`,
          )
          .bind(video.slug, genreSlug),
      );
    }
  });

  await db.batch(statements);
  await publishDemoMedia();
}

/**
 * Salin klip demo ke R2 untuk kunci yang dipakai katalog contoh, supaya
 * pemutar di hasil deploy punya berkas nyata. Dilewati kalau binding ASSETS
 * atau FILES tidak tersedia (mis. saat dev Node).
 */
async function publishDemoMedia() {
  const env = await getEnv().catch(() => null);
  if (!env?.ASSETS || !env.FILES) return;

  try {
    const source = await env.ASSETS.fetch(
      new URL(DEMO_SOURCE, env.APP_ORIGIN ?? "https://layar.local"),
    );
    if (!source.ok) return;

    const existing = await env.FILES.head(DEMO_VIDEO_KEY);
    if (existing) return;

    await env.FILES.put(DEMO_VIDEO_KEY, await source.arrayBuffer(), {
      httpMetadata: { contentType: "video/mp4" },
    });
  } catch (error) {
    console.warn("Gagal menyalin klip demo ke R2:", error);
  }
}
