"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { getAllProgress, type WatchProgress } from "@/lib/progress";
import { formatDuration } from "@/lib/format";

type Item = { videoId: string } & WatchProgress;

const EMPTY = "[]";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getSnapshot(): string {
  try {
    return JSON.stringify(getAllProgress().slice(0, 8));
  } catch {
    return EMPTY;
  }
}

export function ContinueWatching() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const items = useMemo(() => JSON.parse(raw) as Item[], [raw]);

  if (items.length === 0) return null;

  return (
    <section className="mt-8">
      <h2 className="mb-3 flex items-center gap-1.5 px-4 text-base font-semibold tracking-tight">
        <Clock className="size-4 text-text-muted" />
        Lanjutkan Menonton
      </h2>
      <div className="flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <Link
            key={item.videoId}
            href={`/watch/${item.slug}`}
            className="group w-[180px] shrink-0 snap-start"
          >
            <div className="relative aspect-video overflow-hidden rounded-lg border border-border bg-surface-2">
              {item.posterKey ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/media/${item.posterKey}`}
                  alt={item.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-text-muted/60">
                  {item.title.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-text">
                {formatDuration(Math.floor(item.seconds))}
              </span>
            </div>
            <p className="mt-1.5 line-clamp-1 text-[12px] font-medium text-text">{item.title}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
