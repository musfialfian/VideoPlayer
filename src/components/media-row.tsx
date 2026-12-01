import type { VideoCard } from "@/db/queries";
import { PosterCard } from "./poster-card";

export function MediaRow({ title, videos }: { title: string; videos: VideoCard[] }) {
  if (videos.length === 0) return null;
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="mb-3 px-4 text-base font-semibold tracking-tight">{title}</h2>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {videos.map((video) => (
          <div key={video.id} className="snap-start">
            <PosterCard video={video} width={110} />
          </div>
        ))}
      </div>
    </section>
  );
}
