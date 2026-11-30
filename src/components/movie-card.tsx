import Link from "next/link";
import { Play, Star } from "lucide-react";
import { PosterArt } from "@/components/poster-art";
import { cn, formatDuration } from "@/lib/utils";
import type { VideoSummary } from "@/lib/video";

export function MovieCard({
  video,
  className,
}: {
  video: VideoSummary;
  className?: string;
}) {
  return (
    <Link
      href={`/watch/${video.slug}`}
      className={cn("group block focus-visible:outline-none", className)}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <PosterArt seed={video.slug} title={video.title} />

        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-gold backdrop-blur-sm">
          <Star className="size-2.5 fill-current" />
          {video.rating.toFixed(1)}
        </span>

        <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-2 pb-1.5 pt-6">
          <span className="text-[10px] font-semibold text-white/85">
            {formatDuration(video.duration)}
          </span>
          <span className="flex size-6 items-center justify-center rounded-full bg-accent text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Play className="size-3 fill-current" />
          </span>
        </span>
      </div>

      <h3 className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-fg transition-colors duration-150 group-hover:text-accent-hover">
        {video.title}
      </h3>
      <p className="mt-0.5 text-[11px] font-medium text-muted">
        {video.year} · {video.genre}
      </p>
    </Link>
  );
}
