import Link from "next/link";
import { Star } from "lucide-react";
import { PosterArt } from "@/components/poster-art";
import { formatDuration } from "@/lib/format";
import type { VideoCard } from "@/db/queries";

export function PosterCard({ video, width }: { video: VideoCard; width?: number }) {
  return (
    <Link
      href={`/watch/${video.slug}`}
      className="group block shrink-0 focus-visible:outline-none"
      style={width ? { width } : undefined}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-border bg-surface-2">
        <PosterArt seed={video.slug} title={video.title} />

        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold text-gold backdrop-blur-sm">
          <Star className="size-2.5 fill-current" />
          {video.rating.toFixed(1)}
        </span>

        <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-text">
          {formatDuration(video.durationSeconds)}
        </span>

        {video.isFeatured ? (
          <span className="absolute left-1.5 top-1.5 rounded bg-gold px-1.5 py-0.5 text-[10px] font-semibold text-black">
            Trending
          </span>
        ) : null}
      </div>
      <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-snug text-text group-hover:text-white">
        {video.title}
      </p>
      {video.releaseYear ? (
        <p className="mt-0.5 text-[11px] text-text-muted">{video.releaseYear}</p>
      ) : null}
    </Link>
  );
}
