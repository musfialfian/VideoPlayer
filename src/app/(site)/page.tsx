import { Film } from "lucide-react";
import { getFeatured, getLatest, getTrending } from "@/db/queries";
import { ContinueWatching } from "@/components/continue-watching";
import { EmptyState } from "@/components/empty-state";
import { HomeHero } from "@/components/home/home-hero";
import { MediaRow } from "@/components/media-row";
import { PosterCard } from "@/components/poster-card";
import Link from "next/link";
import { Database } from "lucide-react";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, trending, latest] = await Promise.all([
    getFeatured(),
    getTrending(12),
    getLatest(24),
  ]);

  if (latest.length === 0) {
    return (
      <div className="px-4 pt-6">
        <EmptyState
          icon={Film}
          title="Belum ada video"
          description="Katalog masih kosong. Unggah video pertama lewat panel admin."
          actionHref="/admin/login"
          actionLabel="Buka Admin"
        />
      </div>
    );
  }

  return (
    <>
      <div className="pt-4">
        {featured ? (
          <Suspense fallback={null}>
            <HomeHero video={featured} />
          </Suspense>
        ) : null}
        <ContinueWatching />
        <MediaRow title="Trending" videos={trending} />
        <section className="mt-8 px-4">
          <h2 className="mb-3 text-base font-semibold tracking-tight">Baru Ditambahkan</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5">
            {latest.map((video) => (
              <PosterCard key={video.id} video={video} />
            ))}
          </div>
        </section>
      </div>

      <footer className="mt-10 px-4 pb-6">
        <div className="flex items-center gap-2 rounded-card border border-border bg-surface px-3.5 py-3">
          <Database className="size-4 shrink-0 text-text-muted" strokeWidth={1.8} />
          <p className="text-[12px] leading-relaxed text-text-muted">
            Katalog dibaca dari database katalog dan video diputar dari media
            tersendiri. Panel admin tersedia untuk mengelola isi katalog.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between text-[11px] text-text-muted">
          <span>LAYAR v0 — Stage 4 · Rapi &amp; siap</span>
          <Link href="/design" className="underline-offset-4 hover:underline">
            Design system
          </Link>
        </div>
      </footer>
    </>
  );
}
