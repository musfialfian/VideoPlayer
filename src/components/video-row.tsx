import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { MovieCard } from "@/components/movie-card";
import type { VideoSummary } from "@/lib/video";

export function VideoRow({
  title,
  videos,
  seeAllHref,
}: {
  title: string;
  videos: VideoSummary[];
  seeAllHref?: string;
}) {
  return (
    <section className="mt-7">
      <div className="mb-3 flex items-center justify-between px-4">
        <h2 className="text-[15px] font-bold tracking-tight text-fg">{title}</h2>
        {seeAllHref ? (
          <Link
            href={seeAllHref}
            className="-my-3 -mr-1 flex items-center gap-0.5 py-3 pl-1 pr-2 text-[12px] font-medium text-muted transition-colors hover:text-fg"
          >
            Lihat semua
            <ChevronRight className="size-3.5" />
          </Link>
        ) : null}
      </div>

      <div className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
        {videos.map((video) => (
          <MovieCard
            key={video.slug}
            video={video}
            className="w-[124px] shrink-0 snap-start"
          />
        ))}
      </div>
    </section>
  );
}
