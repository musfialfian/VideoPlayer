import { drizzle } from "drizzle-orm/d1";
import { getEnv, type D1Binding } from "@/lib/cloudflare";
import { ensureDatabase } from "./bootstrap";
import * as schema from "./schema";

/**
 * Klien database untuk Cloudflare D1 (binding `DB`).
 *
 * Satu instance Drizzle per pemanggilan: pembungkusnya tipis, dan D1 tetap
 * satu-satunya sumber koneksi. `ensureDatabase` membuat tabel + katalog contoh
 * saat database masih kosong, sehingga deploy pertama langsung berisi data.
 *
 * Di lokal, `next dev` memakai D1 emulasi Wrangler lewat
 * `initOpenNextCloudflareForDev` di `next.config.ts`.
 */

type Client = ReturnType<typeof createClient>;

function createClient(binding: D1Binding) {
  // Union struktural kita setara dengan `D1Database` milik Cloudflare.
  return drizzle(binding as unknown as Parameters<typeof drizzle>[0], {
    schema,
  });
}

export async function getDb(): Promise<Client> {
  const env = await getEnv();

  if (!env.DB) {
    throw new Error(
      "Binding D1 `DB` tidak tersedia. Jalankan lewat Wrangler / OpenNext, atau `next dev` dengan initOpenNextCloudflareForDev.",
    );
  }

  await ensureDatabase(env);
  return createClient(env.DB);
}
