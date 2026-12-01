"use client";

import { useEffect, useRef, useState } from "react";
import { Search, SearchX } from "lucide-react";
import type { GenreRef, VideoCard } from "@/db/queries";
import { EmptyState } from "./empty-state";
import { GridSkeleton } from "./skeletons";
import { PosterCard } from "./poster-card";

type GenreWithCount = GenreRef & { count: number };

export function SearchClient({
  genres,
  initialQuery,
}: {
  genres: GenreWithCount[];
  initialQuery: string;
}) {
  const [q, setQ] = useState(initialQuery);
  const [genre, setGenre] = useState<string | null>(null);
  const [results, setResults] = useState<VideoCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [touched, setTouched] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (genre) params.set("genre", genre);
      try {
        const res = await fetch(`/api/videos?${params.toString()}`);
        const data = (await res.json()) as { videos: VideoCard[] };
        setResults(data.videos ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q, genre]);

  const showEmpty = !loading && results.length === 0;

  return (
    <div className="pt-4">
      <div className="sticky top-14 z-20 bg-bg/95 px-4 pb-3 pt-1 backdrop-blur">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setTouched(true);
            }}
            placeholder="Cari judul atau sinopsis"
            className="h-11 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Cari video"
          />
        </div>

        {genres.length > 0 ? (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {genres.map((g) => {
              const active = genre === g.slug;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenre(active ? null : g.slug)}
                  className={
                    "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent " +
                    (active
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-surface text-text-muted hover:text-text")
                  }
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="px-4 pt-2">
        {loading ? (
          <GridSkeleton />
        ) : showEmpty ? (
          <EmptyState
            icon={SearchX}
            title={q.trim() ? `Tidak ada hasil untuk "${q.trim()}"` : "Tidak ada hasil"}
            description="Coba kata kunci lain atau hapus filter genre."
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            {results.map((video) => (
              <PosterCard key={video.id} video={video} />
            ))}
          </div>
        )}
        {touched && !loading ? (
          <p className="sr-only" aria-live="polite">
            {results.length} hasil ditemukan
          </p>
        ) : null}
      </div>
    </div>
  );
}
