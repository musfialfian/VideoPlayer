/**
 * Mengunduh klip contoh untuk pemutar video lokal.
 *
 *   npm run media:setup
 *
 * Panel admin (Fitur 4) nanti mengunggah berkas asli; sampai itu semua judul
 * contoh menunjuk klip demo yang sama di `.data/media/demo/sample.mp4`.
 */

import { createWriteStream, existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const MEDIA_DIR = process.env.LAYAR_MEDIA_DIR ?? join(process.cwd(), ".data/media");
const TARGET = join(MEDIA_DIR, "demo/sample.mp4");
const SOURCE =
  process.env.LAYAR_DEMO_MEDIA_URL ??
  "https://download.samplelib.com/mp4/sample-30s.mp4";

if (existsSync(TARGET) && statSync(TARGET).size > 0) {
  console.log(`✓ Klip contoh sudah ada: ${TARGET}`);
  process.exit(0);
}

console.log(`↓ Mengunduh klip contoh dari ${SOURCE}`);

const response = await fetch(SOURCE);

if (!response.ok || !response.body) {
  console.error(`✗ Gagal mengunduh (HTTP ${response.status}).`);
  process.exit(1);
}

mkdirSync(dirname(TARGET), { recursive: true });
await pipeline(
  Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]),
  createWriteStream(TARGET),
);

const size = statSync(TARGET).size;
if (size === 0) {
  console.error("✗ Berkas hasil unduhan kosong.");
  process.exit(1);
}

console.log(`✓ Klip contoh siap: ${TARGET} (${(size / 1_048_576).toFixed(1)} MB)`);
