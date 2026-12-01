import Database from "better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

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
    is_featured INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'published',
    view_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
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

const genres = [
  ["aksi", "Aksi"],
  ["drama", "Drama"],
  ["komedi", "Komedi"],
  ["thriller", "Thriller"],
  ["romansa", "Romansa"],
  ["dokumenter", "Dokumenter"],
];

const insertGenre = db.prepare(
  "INSERT OR IGNORE INTO genres (id, slug, name) VALUES (?, ?, ?)"
);
const genreIds = {};
for (const [slug, name] of genres) {
  const id = crypto.randomUUID();
  insertGenre.run(id, slug, name);
  genreIds[slug] = db.prepare("SELECT id FROM genres WHERE slug = ?").get(slug).id;
}

const existing = db.prepare("SELECT COUNT(*) AS n FROM videos").get().n;
if (existing > 0) {
  console.log(`Seed dilewati: sudah ada ${existing} video.`);
  process.exit(0);
}

const videoKey = "videos/sample.mp4";

const videos = [
  {
    title: "Senja di Pelabuhan",
    slug: "senja-di-pelabuhan",
    synopsis:
      "Seorang nelayan muda kembali ke kampung halamannya dan menemukan rahasia lama yang tersimpan di balik dermaga tua.",
    year: 2025,
    duration: 5420,
    featured: 1,
    genres: ["drama", "romansa"],
  },
  {
    title: "Operasi Tengah Malam",
    slug: "operasi-tengah-malam",
    synopsis:
      "Tim kecil harus menyusup ke gedung yang dijaga ketat sebelum fajar, dengan waktu yang terus menipis.",
    year: 2024,
    duration: 6180,
    featured: 1,
    genres: ["aksi", "thriller"],
  },
  {
    title: "Kopi dan Hujan",
    slug: "kopi-dan-hujan",
    synopsis:
      "Dua orang asing bertemu di kedai kopi kecil setiap kali hujan turun, tanpa pernah bertukar nama.",
    year: 2025,
    duration: 4680,
    featured: 0,
    genres: ["romansa", "drama"],
  },
  {
    title: "Tawa di Lantai Tiga",
    slug: "tawa-di-lantai-tiga",
    synopsis:
      "Kantor yang seharusnya sepi berubah kacau ketika sebuah kesalahpahaman kecil menyebar ke seluruh lantai.",
    year: 2023,
    duration: 5100,
    featured: 0,
    genres: ["komedi"],
  },
  {
    title: "Jejak di Hutan Kabut",
    slug: "jejak-di-hutan-kabut",
    synopsis:
      "Sekelompok pendaki tersesat dan mulai menyadari bahwa mereka tidak sendirian di dalam kabut.",
    year: 2024,
    duration: 5760,
    featured: 1,
    genres: ["thriller", "aksi"],
  },
  {
    title: "Nusantara dari Udara",
    slug: "nusantara-dari-udara",
    synopsis:
      "Perjalanan sinematik melintasi pulau-pulau Indonesia, dari puncak gunung hingga garis pantai yang tersembunyi.",
    year: 2025,
    duration: 3900,
    featured: 0,
    genres: ["dokumenter"],
  },
  {
    title: "Rumah Tanpa Nama",
    slug: "rumah-tanpa-nama",
    synopsis:
      "Seorang arsitek muda harus merenovasi rumah warisan keluarganya sambil menghadapi masa lalu yang belum selesai.",
    year: 2022,
    duration: 6600,
    featured: 0,
    genres: ["drama"],
  },
  {
    title: "Balapan Terakhir",
    slug: "balapan-terakhir",
    synopsis:
      "Pembalap veteran kembali ke lintasan untuk satu balapan terakhir, melawan rival lama dan bayangannya sendiri.",
    year: 2024,
    duration: 5940,
    featured: 0,
    genres: ["aksi", "drama"],
  },
];

const insertVideo = db.prepare(`
  INSERT INTO videos (id, slug, title, synopsis, video_key, duration_seconds, release_year, is_featured, status, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', datetime('now', ?), datetime('now'))
`);
const insertLink = db.prepare(
  "INSERT OR IGNORE INTO video_genres (video_id, genre_id) VALUES (?, ?)"
);

videos.forEach((v, i) => {
  const id = crypto.randomUUID();
  const offset = `-${i} hours`;
  insertVideo.run(
    id,
    v.slug,
    v.title,
    v.synopsis,
    videoKey,
    v.duration,
    v.year,
    v.featured,
    offset
  );
  for (const g of v.genres) insertLink.run(id, genreIds[g]);
});

console.log(`Seed selesai: ${videos.length} video, ${genres.length} genre.`);
