import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import * as schema from "./schema";

/**
 * Klien database untuk pengembangan lokal.
 *
 * Produksi memakai Cloudflare D1 (`drizzle-orm/d1` dengan binding `env.DB`),
 * dan Stage 5 tinggal menukar modul ini. Skema, tipe, dan query di
 * `src/db/queries.ts` tidak berubah karena keduanya memakai dialek SQLite.
 *
 * SQLite lokal memakai modul bawaan Node (`node:sqlite`), jadi tidak ada
 * dependensi native yang perlu dikompilasi.
 */

const DB_PATH = process.env.LAYAR_DB_PATH ?? ".data/layar.db";

function createClient() {
  const sqlite = new DatabaseSync(DB_PATH);
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec("PRAGMA busy_timeout = 5000;");

  return drizzle(
    async (sqlText, params, method) => {
      const statement = sqlite.prepare(sqlText);
      // Baris sebagai array posisional, sesuai kontrak driver proxy Drizzle.
      statement.setReturnArrays(true);
      const values = params.map((value) => (value === undefined ? null : value));

      if (method === "run") {
        statement.run(...values);
        return { rows: [] };
      }

      if (method === "get") {
        const row = statement.get(...values) as unknown[] | undefined;
        return { rows: (row ?? []) as unknown[] };
      }

      return { rows: statement.all(...values) as unknown[] };
    },
    { schema },
  );
}

type Client = ReturnType<typeof createClient>;

// Satu koneksi per proses: HMR `next dev` bisa memuat modul ini berkali-kali.
const globalForDb = globalThis as unknown as { layarDb?: Client };

export const db: Client = globalForDb.layarDb ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForDb.layarDb = db;
}
