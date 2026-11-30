/**
 * Mengisi database katalog lokal: menerapkan migrasi `drizzle/*.sql`
 * lalu menulis genre + video contoh secara idempoten (aman dijalankan ulang).
 *
 *   npm run db:setup
 */

import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SEED_GENRES, SEED_VIDEOS } from "../src/db/seed-data.ts";

const DB_PATH = process.env.LAYAR_DB_PATH ?? ".data/layar.db";
const MIGRATIONS_DIR = join(process.cwd(), "drizzle");

/**
 * Klip contoh untuk pemutar lokal (`npm run media:setup` mengunduhnya ke
 * `.data/media/demo/sample.mp4`). Panel admin di Fitur 4 menggantinya dengan
 * `video_key` hasil unggahan sungguhan.
 */
const DEMO_VIDEO_KEY = "demo/sample.mp4";

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

mkdirSync(dirname(DB_PATH), { recursive: true });

const sqlite = new DatabaseSync(DB_PATH);
sqlite.exec("PRAGMA foreign_keys = ON;");
sqlite.exec("PRAGMA busy_timeout = 5000;");
sqlite.exec(
  `CREATE TABLE IF NOT EXISTS __migrations (
     name TEXT PRIMARY KEY,
     applied_at INTEGER NOT NULL DEFAULT (unixepoch())
   )`,
);

const migrationFiles = readdirSync(MIGRATIONS_DIR)
  .filter((file) => file.endsWith(".sql"))
  .sort();

if (migrationFiles.length === 0) {
  fail("Belum ada file migrasi. Jalankan `npm run db:generate` dulu.");
}

const applied = new Set(
  (
    sqlite.prepare("SELECT name FROM __migrations").all() as { name: string }[]
  ).map((row) => row.name),
);

let appliedNow = 0;
for (const file of migrationFiles) {
  if (applied.has(file)) continue;

  try {
    sqlite.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  } catch (error) {
    fail(
      `Migrasi ${file} gagal: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  sqlite.prepare("INSERT INTO __migrations (name) VALUES (?)").run(file);
  appliedNow += 1;
}

const now = Math.floor(Date.now() / 1000);

sqlite.exec("BEGIN");
try {
  const upsertGenre = sqlite.prepare(
    `INSERT INTO genres (slug, name, sort_order) VALUES (?, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       name = excluded.name,
       sort_order = excluded.sort_order`,
  );
  SEED_GENRES.forEach((name, index) => {
    upsertGenre.run(slugify(name), name, index);
  });

  const genreIdBySlug = new Map(
    (
      sqlite.prepare("SELECT id, slug FROM genres").all() as {
        id: number;
        slug: string;
      }[]
    ).map((row) => [row.slug, row.id] as const),
  );

  const upsertVideo = sqlite.prepare(
    `INSERT INTO videos (
       slug, title, synopsis, year, duration_seconds, rating, view_count,
       video_key, status, is_featured, published_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       title = excluded.title,
       synopsis = excluded.synopsis,
       year = excluded.year,
       duration_seconds = excluded.duration_seconds,
       rating = excluded.rating,
       view_count = excluded.view_count,
       video_key = excluded.video_key,
       status = excluded.status,
       is_featured = excluded.is_featured`,
  );

  const linkGenre = sqlite.prepare(
    "INSERT INTO video_genres (video_id, genre_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
  );
  const findVideoId = sqlite.prepare("SELECT id FROM videos WHERE slug = ?");

  SEED_VIDEOS.forEach((video, index) => {
    // Beri jarak waktu terbit supaya urutan "Baru Ditambahkan" bermakna.
    const publishedAt = now - index * 2 * 86_400;

    upsertVideo.run(
      video.slug,
      video.title,
      video.synopsis,
      video.year,
      Math.round(video.duration * 60),
      video.rating,
      video.views,
      video.videoKey ?? DEMO_VIDEO_KEY,
      video.isFeatured ? 1 : 0,
      publishedAt,
    );

    const row = findVideoId.get(video.slug) as { id: number } | undefined;
    if (!row) fail(`Video ${video.slug} gagal disimpan.`);

    const genreId = genreIdBySlug.get(slugify(video.genre));
    if (!genreId) fail(`Genre "${video.genre}" tidak ada di daftar seed.`);

    linkGenre.run(row.id, genreId);
  });

  sqlite.exec("COMMIT");
} catch (error) {
  sqlite.exec("ROLLBACK");
  throw error;
}

const totals = sqlite
  .prepare(
    `SELECT
       (SELECT COUNT(*) FROM genres) AS genres,
       (SELECT COUNT(*) FROM videos) AS videos,
       (SELECT COUNT(*) FROM videos WHERE status = 'published') AS published,
       (SELECT COUNT(*) FROM video_genres) AS links`,
  )
  .get() as { genres: number; videos: number; published: number; links: number };

sqlite.close();

console.log(`✓ Migrasi: ${appliedNow} baru, ${migrationFiles.length} total`);
console.log(`✓ Genre: ${totals.genres}`);
console.log(`✓ Video: ${totals.videos} (${totals.published} terbit)`);
console.log(`✓ Relasi video–genre: ${totals.links}`);
console.log(`\nDatabase lokal: ${DB_PATH}`);
