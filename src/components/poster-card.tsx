import Link from "next/link";
import type { VideoCard } from "@/db/queries";
import { formatDuration } from "@/lib/format";

export function PosterCard({ video, width }: { video: VideoCard; width?: number }) {
  const initial = video.title.trim().charAt(0).toUpperCase();
  return (
    <Link
      href={`/watch/${video.slug}`}
      className="group block shrink-0 focus-visible:outline-none"
      style={width ? { width } : undefined}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-border bg-surface-2">
        {video.posterKey ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/media/${video.posterKey}`}
            alt={`Poster ${video.title}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-2 px-2 text-center">
            <span className="text-3xl font-bold text-text-muted/60">{initial}</span>
            <span className="line-clamp-2 text-[11px] font-medium text-text-muted">
              {video.title}
            </span>
          </div>
        )}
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
