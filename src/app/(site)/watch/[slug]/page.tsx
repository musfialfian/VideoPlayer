import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Eye } from "lucide-react";
import { getVideoBySlug } from "@/db/queries";
import { VideoPlayer } from "@/components/video-player";
import { formatDuration, formatViews } from "@/lib/format";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) return { title: "Video tidak ditemukan — LAYAR" };
  return {
    title: `${video.title} — LAYAR`,
    description: video.synopsis ?? undefined,
    openGraph: {
      title: video.title,
      description: video.synopsis ?? undefined,
      images: video.backdropKey ? [{ url: `/api/media/${video.backdropKey}` }] : undefined,
    },
  };
}

export default async function WatchPage({ params }: Params) {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) notFound();

  return (
    <div>
      <div className="relative">
        <Link
          href="/"
          aria-label="Kembali"
          className="absolute left-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-black/60 text-text backdrop-blur transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <VideoPlayer
          videoId={video.id}
          slug={video.slug}
          title={video.title}
          posterKey={video.posterKey}
        />
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-2xl font-bold leading-tight tracking-tight">{video.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-text-muted">
          {video.releaseYear ? <span>{video.releaseYear}</span> : null}
          <span aria-hidden>·</span>
          <span>{formatDuration(video.durationSeconds)}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            <Eye className="size-3.5" />
            {formatViews(video.viewCount)}
          </span>
        </div>

        {video.genres.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {video.genres.map((g) => (
              <Link
                key={g.id}
                href={`/genre/${g.slug}`}
                className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text-muted transition-colors hover:border-accent hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {g.name}
              </Link>
            ))}
          </div>
        ) : null}

        {video.synopsis ? (
          <p className="mt-4 text-sm leading-relaxed text-text-muted">{video.synopsis}</p>
        ) : null}
      </div>
    </div>
  );
}
