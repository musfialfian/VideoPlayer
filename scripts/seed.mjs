import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const seed = JSON.parse(
  fs.readFileSync(new URL("../src/db/seed-data.json", import.meta.url), "utf8")
);

function ensureSample() {
  const file = path.join(process.cwd(), "data", "uploads", "videos", "sample.mp4");
  if (fs.existsSync(file)) return;
  let ffmpeg;
  try {
    ffmpeg = require("ffmpeg-static");
  } catch {
    console.warn("ffmpeg-static tidak tersedia; video contoh tidak dibuat.");
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const res = spawnSync(
    ffmpeg,
    [
      "-y",
      "-f", "lavfi",
      "-i", "testsrc2=size=1280x720:rate=24:duration=20",
      "-c:v", "libx264",
      "-pix_fmt", "yuv420p",
      "-profile:v", "main",
      "-b:v", "1500k",
      "-movflags", "+faststart",
      file,
    ],
    { stdio: "ignore" }
  );
  if (res.status === 0) console.log("Video contoh sample.mp4 dibuat.");
  else console.warn("Gagal membuat video contoh.");
}

ensureSample();

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "layar.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, synopsis TEXT,
    poster_key TEXT, backdrop_key TEXT, video_key TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL DEFAULT 0, release_year INTEGER,
    is_featured INTEGER NOT NULL DEFAULT 0, rating REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'published',
    view_count INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS genres (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS video_genres (
    video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    genre_id TEXT NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (video_id, genre_id)
  );
  CREATE TABLE IF NOT EXISTS video_views (
    id TEXT PRIMARY KEY, video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
    viewed_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const insertGenre = db.prepare(
  "INSERT OR IGNORE INTO genres (id, slug, name) VALUES (?, ?, ?)"
);
const genreIds = {};
for (const genre of seed.genres) {
  insertGenre.run(crypto.randomUUID(), genre.slug, genre.name);
  genreIds[genre.slug] = db.prepare("SELECT id FROM genres WHERE slug = ?").get(genre.slug).id;
}

const existing = db.prepare("SELECT COUNT(*) AS n FROM videos").get().n;
if (existing > 0) {
  console.log(`Seed dilewati: sudah ada ${existing} video.`);
  process.exit(0);
}

const videoKey = "videos/sample.mp4";

const insertVideo = db.prepare(`
  INSERT INTO videos (id, slug, title, synopsis, video_key, duration_seconds, release_year, is_featured, rating, status, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', datetime('now', ?), datetime('now'))
`);
const insertLink = db.prepare(
  "INSERT OR IGNORE INTO video_genres (video_id, genre_id) VALUES (?, ?)"
);

seed.videos.forEach((video, index) => {
  const id = crypto.randomUUID();
  const offset = `-${index} hours`;
  insertVideo.run(
    id,
    video.slug,
    video.title,
    video.synopsis,
    videoKey,
    video.duration,
    video.year,
    video.featured,
    video.rating ?? 0,
    offset
  );
  for (const genre of video.genres) insertLink.run(id, genreIds[genre]);
});

console.log(`Seed selesai: ${seed.videos.length} video, ${seed.genres.length} genre.`);
