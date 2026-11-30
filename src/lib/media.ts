import { statSync } from "node:fs";
import { join, normalize, sep } from "node:path";

/**
 * Penyimpanan berkas video.
 *
 * Di lokal, `video_key` dipetakan ke berkas di dalam `.data/media` dengan
 * struktur folder yang sama seperti objek R2 (`demo/sample.mp4`). Di Stage 5
 * kunci yang sama menunjuk objek di bucket R2, dan berkas dilayani lewat
 * `R2_PUBLIC_BASE_URL` atau binding R2 pada Worker.
 */

export const MEDIA_DIR =
  process.env.LAYAR_MEDIA_DIR ?? join(process.cwd(), ".data/media");

/** Kalau diisi (mis. `https://media.layar.id`), berkas diambil langsung dari R2. */
const R2_PUBLIC_BASE_URL = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(
  /\/+$/,
  "",
);

/** Hanya kunci sederhana yang boleh: tanpa `..`, tanpa karakter aneh. */
const SAFE_KEY = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

export function isSafeMediaKey(key: string): boolean {
  return SAFE_KEY.test(key) && !key.split("/").includes("..");
}

export function mediaPublicUrl(key: string): string | null {
  if (!R2_PUBLIC_BASE_URL || !isSafeMediaKey(key)) return null;
  const encoded = key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${R2_PUBLIC_BASE_URL}/${encoded}`;
}

/** Path absolut berkas lokal, atau null kalau kunci tidak aman. */
export function resolveMediaPath(key: string): string | null {
  if (!isSafeMediaKey(key)) return null;

  const root = normalize(MEDIA_DIR);
  const full = normalize(join(root, key));
  if (!full.startsWith(root.endsWith(sep) ? root : root + sep)) return null;

  return full;
}

/** Ukuran berkas dalam byte; null kalau belum ada di disk. */
export function mediaFileSize(key: string): number | null {
  const path = resolveMediaPath(key);
  if (!path) return null;

  try {
    const stats = statSync(path);
    return stats.isFile() ? stats.size : null;
  } catch {
    return null;
  }
}

/**
 * Dipakai server component untuk memutuskan apakah tombol putar aktif.
 * Di Stage 5, `R2_PUBLIC_BASE_URL` yang terisi sudah cukup.
 */
export function isMediaAvailable(key: string | null): boolean {
  if (!key) return false;
  if (mediaPublicUrl(key)) return true;
  return mediaFileSize(key) !== null;
}
