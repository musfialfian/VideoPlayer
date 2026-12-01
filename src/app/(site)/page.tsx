import { Film } from "lucide-react";
import { getLatest, getTrending } from "@/db/queries";
import { ContinueWatching } from "@/components/continue-watching";
import { EmptyState } from "@/components/empty-state";
import { MediaRow } from "@/components/media-row";
import { PosterCard } from "@/components/poster-card";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const trending = getTrending(12);
  const latest = getLatest(24);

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
    <div className="pt-4">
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
  );
}
