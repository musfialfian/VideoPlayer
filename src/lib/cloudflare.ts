import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Tipe binding Cloudflare yang dipakai LAYAR (Stage 5).
 *
 * D1 dan R2 dideklarasikan struktural karena kita hanya memakai beberapa
 * method. Saat berjalan di Node (`next dev`, `next build`) binding tidak ada,
 * sehingga semua pemanggil harus siap jatuh ke SQLite/disk lokal.
 */

export type D1Result<T> = { results: T[] };

export type D1PreparedStatementLike = {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = unknown>(columnName?: string): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<unknown>;
};

export type D1Binding = {
  prepare(query: string): D1PreparedStatementLike;
  exec(query: string): Promise<unknown>;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
};

export type R2ObjectLike = {
  size: number;
  body: ReadableStream;
};

export type R2Binding = {
  head(key: string): Promise<unknown | null>;
  get(
    key: string,
    options?: { range?: { offset?: number; length?: number } },
  ): Promise<R2ObjectLike | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | Uint8Array | string,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
};

export type AssetsBinding = {
  fetch(input: Request | URL | string): Promise<Response>;
};

export type LayarEnv = {
  DB: D1Binding;
  FILES: R2Binding;
  ASSETS?: AssetsBinding;
  ADMIN_SECRET?: string;
  APP_ORIGIN?: string;
  R2_PUBLIC_BASE_URL?: string;
};

/** Semua binding runtime (D1, R2, variabel rahasia) lewat satu pintu ini. */
export async function getEnv(): Promise<LayarEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as LayarEnv;
}

/**
 * Binding D1 kalau kode sedang berjalan di Worker/OpenNext.
 *
 * Di Node (`next dev`, `next build`, `next start`) atau saat binding belum
 * diinisialisasi, fungsi ini mengembalikan `null` supaya pemanggil memakai
 * SQLite lokal.
 */
export async function getD1(): Promise<D1Binding | null> {
  try {
    const env = await getEnv();
    return env?.DB ?? null;
  } catch {
    return null;
  }
}

/** Binding R2 kalau tersedia; `null` berarti pakai disk lokal. */
export async function getFiles(): Promise<R2Binding | null> {
  try {
    const env = await getEnv();
    return env?.FILES ?? null;
  } catch {
    return null;
  }
}

/** ADMIN_SECRET dari binding Worker; fallback ke env proses saat dev lokal. */
export async function getAdminSecret(): Promise<string | undefined> {
  const env = await getEnv().catch(() => null);
  return env?.ADMIN_SECRET ?? process.env.ADMIN_SECRET;
}
