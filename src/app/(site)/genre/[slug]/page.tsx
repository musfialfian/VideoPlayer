import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Clapperboard } from "lucide-react";
import { getGenreBySlug, getVideosByGenre } from "@/db/queries";
import { EmptyState } from "@/components/empty-state";
import { PosterCard } from "@/components/poster-card";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const genre = await getGenreBySlug(slug);
  return { title: genre ? `${genre.name} — LAYAR` : "Genre tidak ditemukan — LAYAR" };
}

export default async function GenrePage({ params }: Params) {
  const { slug } = await params;
  const genre = await getGenreBySlug(slug);
  if (!genre) notFound();
  const videos = await getVideosByGenre(slug);

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center gap-2">
        <Link
          href="/"
          aria-label="Kembali"
          className="flex size-8 items-center justify-center rounded-full bg-surface text-text-muted transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <h1 className="text-xl font-bold tracking-tight">{genre.name}</h1>
        <span className="text-xs text-text-muted">({videos.length})</span>
      </div>

      {videos.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Clapperboard}
            title="Belum ada judul"
            description={`Belum ada video di genre ${genre.name}.`}
            actionHref="/"
            actionLabel="Ke Beranda"
          />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-5">
          {videos.map((video) => (
            <PosterCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
