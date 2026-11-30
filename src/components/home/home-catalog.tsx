import { Clapperboard } from "lucide-react";
import { ContinueWatching } from "@/components/home/continue-watching";
import { HomeHero } from "@/components/home/home-hero";
import { MovieCard } from "@/components/movie-card";
import { VideoRow } from "@/components/video-row";
import { EmptyState } from "@/components/ui/empty-state";
import { getHomeCatalog } from "@/db/queries";

/** Isi Beranda dari database katalog (D1). Dirender di dalam <Suspense>. */
export async function HomeCatalog() {
  const { featured, trending, latest, total } = await getHomeCatalog();

  if (!featured || total === 0) {
    return (
      <div className="px-4 pt-8">
        <EmptyState
          icon={Clapperboard}
          title="Katalog belum terisi"
          description="Belum ada video yang berstatus terbit. Katalog akan muncul di sini begitu video pertama dipublikasikan."
        />
      </div>
    );
  }

  return (
    <>
      <HomeHero video={featured} />

      <ContinueWatching />

      {trending.length > 0 ? (
        <VideoRow
          title="Trending Sekarang"
          videos={trending}
          seeAllHref="/search"
        />
      ) : null}

      {latest.length > 0 ? (
        <section className="mt-8 px-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-bold tracking-tight text-fg">
              Baru Ditambahkan
            </h2>
            <span className="text-[11px] font-medium text-muted">
              {total} judul
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
            {latest.map((video) => (
              <MovieCard key={video.slug} video={video} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
