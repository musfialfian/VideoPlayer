"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { History, Play } from "lucide-react";
import { PosterArt } from "@/components/poster-art";
import {
  formatClock,
  listContinueWatching,
  playbackPercent,
  type PlaybackEntry,
} from "@/lib/playback";

/**
 * Baris "Lanjut Nonton" di Beranda. Datanya dari localStorage, jadi baru bisa
 * dibaca setelah komponen ter-mount — sebelum itu tidak ada yang dirender.
 */
export function ContinueWatching() {
  const [entries, setEntries] = useState<PlaybackEntry[]>([]);

  useEffect(() => {
    setEntries(listContinueWatching(8));
  }, []);

  if (entries.length === 0) return null;

  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between px-4">
        <h2 className="flex items-center gap-1.5 text-[15px] font-bold tracking-tight text-fg">
          <History className="size-4 text-accent" strokeWidth={2} />
          Lanjut Nonton
        </h2>
        <span className="text-[11px] font-medium text-muted">
          {entries.length} judul
        </span>
      </div>

      <div className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
        {entries.map((entry) => {
          const percent = playbackPercent(entry);

          return (
            <Link
              key={entry.slug}
              href={`/watch/${entry.slug}`}
              className="group w-[124px] shrink-0 snap-start focus-visible:outline-none"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-card border border-line bg-surface shadow-card">
                <PosterArt seed={entry.slug} title={entry.title} />

                <span className="absolute inset-x-1.5 bottom-2.5 flex justify-center">
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm transition-colors duration-150 group-hover:bg-accent">
                    <Play className="size-2.5 fill-current" />
                    {formatClock(entry.position)}
                  </span>
                </span>

                <span className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                  <span
                    className="block h-full bg-accent"
                    style={{ width: `${percent}%` }}
                  />
                </span>
              </div>

              <h3 className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-fg transition-colors duration-150 group-hover:text-accent-hover">
                {entry.title}
              </h3>
              <p className="mt-0.5 text-[11px] font-medium text-muted">
                {percent}% ditonton
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
