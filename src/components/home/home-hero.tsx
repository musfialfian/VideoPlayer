import Link from "next/link";
import { Info, Play, Star } from "lucide-react";
import { PosterArt } from "@/components/poster-art";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDuration } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { VideoCard } from "@/db/queries";

/** Judul unggulan: poster 3:4 dengan scrim ke warna latar halaman. */
export function HomeHero({ video }: { video: VideoCard & { synopsis?: string | null; genre?: string } }) {
  return (
    <section className="relative -mt-14 aspect-[3/4] max-h-[460px] w-full overflow-hidden">
      <PosterArt seed={video.slug} title={video.title} variant="backdrop" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-bg/70" />

      <div className="absolute inset-x-0 bottom-0 px-4 pb-5">
        <Badge variant="accent" className="mb-2">
          Pilihan Utama
        </Badge>
        <h1 className="text-[26px] font-extrabold leading-[1.1] tracking-tight text-white">
          {video.title}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] font-medium text-white/70">
          <span className="inline-flex items-center gap-1 text-gold">
            <Star className="size-3 fill-current" />
            {video.rating.toFixed(1)}
          </span>
          <span>{video.releaseYear}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDuration(video.durationSeconds)}</span>
          <span aria-hidden="true">·</span>
          <span>{video.genre}</span>
          <span aria-hidden="true">·</span>
          <span>{video.viewCount} tayangan</span>
        </div>

        {video.synopsis ? (
          <p className="mt-2 line-clamp-2 max-w-[92%] text-[13px] leading-relaxed text-white/70">
            {video.synopsis}
          </p>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <Link
            href={`/watch/${video.slug}`}
            className={cn(buttonVariants({ size: "lg" }), "flex-1")}
          >
            <Play className="size-4 fill-current" />
            Putar
          </Link>
          <Link
            href={`/watch/${video.slug}`}
            className={buttonVariants({ variant: "secondary", size: "lg" })}
          >
            <Info className="size-4" />
            Detail
          </Link>
        </div>
      </div>
    </section>
  );
}
