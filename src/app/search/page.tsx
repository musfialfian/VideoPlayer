"use client";

import * as React from "react";
import Link from "next/link";
import { SearchX, Search as SearchIcon, WifiOff, X } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { MovieCard } from "@/components/movie-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PosterSkeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { GENRES } from "@/lib/mock";
import type { SearchResult } from "@/db/queries";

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
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);

  const hasFilters = query.trim().length > 0 || genre !== "Semua";

  function beginSearch() {
    setLoading(true);
    setError(false);
  }

  // Debounced fetch dari API. State loading diubah dari event handler, bukan
  // di dalam effect, supaya tidak memicu render berantai.
  React.useEffect(() => {
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("q", query.trim());
        if (genre !== "Semua") params.set("genre", genre);
        // Saat "Coba lagi" ditekan, URL dibuat unik agar tidak memakai cache.
        if (attempt > 0) params.set("retry", String(attempt));

        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Pencarian gagal");

        const data = (await res.json()) as { results?: SearchResult[] };
        setResults(data.results ?? []);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setResults([]);
        setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, genre, attempt]);

  return (
    <>
      <AppHeader />

      <div className="sticky top-14 z-20 bg-bg/95 pt-3 backdrop-blur-xl">
        <div className="px-4">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(event) => {
                beginSearch();
                setQuery(event.target.value);
              }}
              placeholder="Cari film, serial, atau genre…"
              aria-label="Cari film dan serial"
              className="pl-9 pr-12"
              autoComplete="off"
            />
            {query.length > 0 ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => {
                  beginSearch();
                  setQuery("");
                }}
                className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-fg"
              >
                <X className="size-4" />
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
                onClick={() => {
                  beginSearch();
                  setGenre(item);
                }}
                aria-pressed={active}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-[12px] font-semibold transition-colors duration-150",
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
        <p
          aria-live="polite"
          className="mb-3 text-[12px] font-medium text-muted"
        >
          {loading
            ? "Mencari…"
            : error
              ? "Pencarian gagal"
              : `${results.length} hasil${hasFilters ? " untuk filter ini" : ""}`}
        </p>

        {loading ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <PosterSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <EmptyState
            icon={WifiOff}
            title="Pencarian gagal"
            description="Hasil tidak bisa diambil dari server. Periksa koneksi, lalu coba lagi."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  beginSearch();
                  setAttempt((value) => value + 1);
                }}
              >
                Coba lagi
              </Button>
            }
          />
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
        <p className="text-[11px] leading-relaxed text-muted">
          Pencarian memakai database (Fitur 5). Kata kunci dicari di judul dan
          sinopsis; genre difilter secara terpisah.
          <Link href="/" className="underline underline-offset-4">
            {" "}
            Kembali ke beranda
          </Link>
        </p>
      </div>
    </>
  );
}
