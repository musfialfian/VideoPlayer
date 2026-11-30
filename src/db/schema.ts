import { sql } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

/**
 * Skema katalog — dialek SQLite, sama persis dengan Cloudflare D1.
 * Migrasi SQL ada di `drizzle/`, dijalankan lewat `npm run db:setup`.
 */

export const genres = sqliteTable("genres", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const videos = sqliteTable(
  "videos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    synopsis: text("synopsis").notNull().default(""),
    year: integer("year").notNull(),
    /** Detik, bukan menit: pemutar video butuh presisi untuk resume (Fitur 3). */
    durationSeconds: integer("duration_seconds").notNull().default(0),
    rating: real("rating").notNull().default(0),
    viewCount: integer("view_count").notNull().default(0),
    /** Kunci objek R2; null = pakai poster generatif sementara. */
    posterKey: text("poster_key"),
    backdropKey: text("backdrop_key"),
    videoKey: text("video_key"),
    /** draft | published — hanya "published" yang tampil di situs publik. */
    status: text("status").notNull().default("draft"),
    isFeatured: integer("is_featured", { mode: "boolean" })
      .notNull()
      .default(false),
    publishedAt: integer("published_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [
    index("videos_status_published_idx").on(table.status, table.publishedAt),
    index("videos_view_count_idx").on(table.viewCount),
  ],
);

export const videoGenres = sqliteTable(
  "video_genres",
  {
    videoId: integer("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    genreId: integer("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.videoId, table.genreId] })],
);

/** Log tayangan untuk hitungan populer (dipakai Fitur 6). */
export const videoViews = sqliteTable(
  "video_views",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    videoId: integer("video_id")
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    viewedAt: integer("viewed_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    sessionHash: text("session_hash"),
  },
  (table) => [index("video_views_video_idx").on(table.videoId, table.viewedAt)],
);

export type VideoRow = typeof videos.$inferSelect;
export type GenreRow = typeof genres.$inferSelect;
