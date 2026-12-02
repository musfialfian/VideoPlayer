"use client";

import * as React from "react";
import Link from "next/link";
import { SearchX, Search as SearchIcon, X } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { MovieCard } from "@/components/movie-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PosterSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { GENRES } from "@/lib/mock";

function emptyDescription(query: string, genre: string) {
  const term = query.trim();
  if (term && genre !== "Semua") {
    return `Tidak ada judul yang cocok dengan "${term}" di genre ${genre}.`;
  }
  if (term) {
    return `Tidak ada judul yang cocok dengan "${term}". Coba kata kunci lain.`;
  }
  if (genre !== "Semua") {
    return `Belum ada judul di genre ${genre}.`;
  }
  return "Belum ada judul yang bisa ditampilkan saat ini. Coba lagi nanti.";
}

export default function SearchPage() {
  const [query, setQuery] = React.useState("");
  const [genre, setGenre] = React.useState<string>("Semua");
  const [results, setResults] = React.useState<
    { slug: string; title: string; year: number; duration: number; rating: number; genre: string; synopsis: string; viewCount: number; videoKey: string | null }[]
  >([]);
  const [loading, setLoading] = React.useState(false);
  const [hasFilters, setHasFilters] = React.useState(false);

  // Debounced fetch dari API.
  React.useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (genre !== "Semua") params.set("genre", genre);

        const res = await fetch(`/api/search?${params.toString()}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, genre]);

  React.useEffect(() => {
    setHasFilters(query.trim().length > 0 || genre !== "Semua");
  }, [query, genre]);

  return (
    <>
      <AppHeader />

      <div className="sticky top-14 z-20 bg-bg/95 pt-3 backdrop-blur-xl">
        <div className="px-4">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari film, serial, atau genre…"
              aria-label="Cari film dan serial"
              className="pl-9 pr-9"
              autoComplete="off"
            />
            {query.length > 0 ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-fg"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="scrollbar-none mt-3 flex gap-2 overflow-x-auto px-4 pb-3">
          {GENRES.map((item) => {
            const active = genre === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setGenre(item)}
                aria-pressed={active}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors duration-150",
                  active
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-surface text-muted hover:border-[#3a3a42] hover:text-fg",
                )}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      <section className="px-4 pt-4">
        <p className="mb-3 text-[12px] font-medium text-muted">
          {loading
            ? "Mencari…"
            : `${results.length} hasil${hasFilters ? " untuk filter ini" : ""}`}
        </p>

        {loading ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <PosterSkeleton key={index} />
            ))}
          </div>
        ) : results.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {results.map((video) => (
              <MovieCard key={video.slug} video={video} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={SearchX}
            title="Tidak ada hasil"
            description={emptyDescription(query, genre)}
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setQuery("");
                    setGenre("Semua");
                  }}
                >
                  Hapus filter
                </Button>
              ) : undefined
            }
          />
        )}
      </section>

      <div className="mt-8 px-4 pb-6">
        <p className="text-[11px] leading-relaxed text-muted/70">
          Pencarian memakai database (Fitur 5). Kata kunci dicari di judul dan
          sinopsis; genre difilter secara terpisah.
          <Link href="/" className="underline underline-offset-4">
            {" "}Kembali ke beranda
          </Link>
        </p>
      </div>
    </>
  );
}
