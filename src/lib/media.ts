import { getEnv } from "./cloudflare";

/**
 * Penyimpanan berkas video di R2 (binding `FILES`).
 *
 * `video_key` adalah kunci objek, dengan struktur folder yang sama seperti
 * dulu di disk (`demo/sample.mp4`, `uploads/<uuid>.mp4`). Berkas dilayani
 * lewat `GET /api/stream/[slug]`, yang mendukung HTTP Range.
 */

/** Hanya kunci sederhana yang boleh: tanpa `..`, tanpa karakter aneh. */
const SAFE_KEY = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

export function isSafeMediaKey(key: string): boolean {
  return SAFE_KEY.test(key) && !key.split("/").includes("..");
}

/**
 * URL publik R2 opsional. Kalau `R2_PUBLIC_BASE_URL` di-set, stream dialihkan
 * ke domain itu (mis. custom domain bucket) alih-alih membaca lewat binding.
 */
export async function mediaPublicUrl(key: string): Promise<string | null> {
  if (!isSafeMediaKey(key)) return null;

  const env = await getEnv().catch(() => null);
  const base = (env?.R2_PUBLIC_BASE_URL ?? process.env.R2_PUBLIC_BASE_URL ?? "")
    .replace(/\/+$/, "");

  if (!base) return null;

  const encoded = key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${base}/${encoded}`;
}

/** Ukuran objek video (byte), atau null kalau objek belum ada. */
export async function mediaObjectSize(key: string): Promise<number | null> {
  if (!isSafeMediaKey(key)) return null;

  const env = await getEnv().catch(() => null);
  if (!env?.FILES) return null;

  const head = await env.FILES.head(key).catch(() => null);
  if (!head) return null;

  return (head as { size?: number }).size ?? null;
}

/** Ambil objek video; `range` memakai offset + panjang byte. */
export async function getMediaObject(
  key: string,
  range?: { offset?: number; length?: number },
) {
  if (!isSafeMediaKey(key)) return null;

  const env = await getEnv();
  if (!env.FILES) return null;

  return env.FILES.get(key, range ? { range } : undefined);
}

/** Simpan berkas ke R2. Dipakai panel admin saat upload. */
export async function putMediaObject(
  key: string,
  value: ReadableStream | ArrayBuffer | Uint8Array,
) {
  if (!isSafeMediaKey(key)) {
    throw new Error("Kunci media tidak valid");
  }

  const env = await getEnv();
  if (!env.FILES) {
    throw new Error("Binding R2 `FILES` belum tersedia");
  }

  await env.FILES.put(key, value, {
    httpMetadata: { contentType: "video/mp4" },
  });
}

/**
 * Dipakai server component untuk memutuskan apakah tombol putar aktif.
 * Kalau URL publik dikonfigurasi, objek dianggap ada tanpa HEAD ke R2.
 */
export async function isMediaAvailable(key: string | null): Promise<boolean> {
  if (!key) return false;
  if (await mediaPublicUrl(key)) return true;

  const env = await getEnv().catch(() => null);
  if (!env?.FILES) return false;

  const head = await env.FILES.head(key).catch(() => null);
  return head !== null;
}
