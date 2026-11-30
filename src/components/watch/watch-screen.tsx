import { CalendarDays, Clock, Eye, Star, Tag } from "lucide-react";
import { VideoRow } from "@/components/video-row";
import { WatchPlayer } from "@/components/watch/watch-player";
import type { CatalogVideo, VideoDetail } from "@/db/queries";
import { formatCount, formatDuration } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function WatchScreen({
  video,
  related,
  playable,
}: {
  video: VideoDetail;
  related: CatalogVideo[];
  playable: boolean;
}) {
  const info = [
    { icon: CalendarDays, label: "Tahun", value: String(video.year) },
    { icon: Clock, label: "Durasi", value: formatDuration(video.duration) },
    { icon: Tag, label: "Genre", value: video.genres.join(", ") || "Lainnya" },
    { icon: Star, label: "Rating", value: video.rating.toFixed(1) },
    { icon: Eye, label: "Tayangan", value: formatCount(video.viewCount) },
    {
      icon: CalendarDays,
      label: "Ditambahkan",
      value: dateFormat.format(video.publishedAt),
    },
  ];

  return (
    <>
      <WatchPlayer
        slug={video.slug}
        title={video.title}
        year={video.year}
        rating={video.rating}
        genres={video.genres}
        durationMinutes={video.duration}
        playable={playable}
      />

      <div className="px-4 pt-6">
        <section>
          <h2 className="text-sm font-bold tracking-tight text-fg">Sinopsis</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            {video.synopsis}
          </p>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-bold tracking-tight text-fg">Info</h2>
          <dl className="mt-2 divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {info.map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <dt className="flex items-center gap-2 text-[12px] text-muted">
                    <Icon className="size-3.5 shrink-0" strokeWidth={1.8} />
                    {row.label}
                  </dt>
                  <dd className="text-right text-[12px] font-medium text-fg">
                    {row.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </section>
      </div>

      {related.length > 0 ? (
        <VideoRow title="Film Serupa" videos={related} seeAllHref="/search" />
      ) : null}

      <div className="h-8" />
    </>
  );
}
