import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const videos = sqliteTable("videos", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  synopsis: text("synopsis"),
  posterKey: text("poster_key"),
  backdropKey: text("backdrop_key"),
  videoKey: text("video_key").notNull(),
  durationSeconds: integer("duration_seconds").notNull().default(0),
  releaseYear: integer("release_year"),
  isFeatured: integer("is_featured").notNull().default(0),
  rating: real("rating").notNull().default(0),
  status: text("status").notNull().default("published"),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: text("created_at").notNull().default("(datetime('now'))"),
  updatedAt: text("updated_at").notNull().default("(datetime('now'))"),
});

export const genres = sqliteTable("genres", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const videoGenres = sqliteTable("video_genres", {
  videoId: text("video_id")
    .notNull()
    .references(() => videos.id, { onDelete: "cascade" }),
  genreId: text("genre_id")
    .notNull()
    .references(() => genres.id, { onDelete: "cascade" }),
});

export const videoViews = sqliteTable("video_views", {
  id: text("id").primaryKey(),
  videoId: text("video_id")
    .notNull()
    .references(() => videos.id, { onDelete: "cascade" }),
  viewedAt: text("viewed_at").notNull().default("(datetime('now'))"),
});

export type Video = typeof videos.$inferSelect;
export type Genre = typeof genres.$inferSelect;
export type NewVideo = typeof videos.$inferInsert;
