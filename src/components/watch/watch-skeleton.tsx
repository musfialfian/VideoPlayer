import { PosterSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Kerangka halaman detail: bentuknya sama dengan isi asli. */
export function WatchSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Memuat detail film…</span>

      <Skeleton className="aspect-video w-full rounded-none" />

      <div className="px-4 pt-4">
        <Skeleton className="h-6 w-3/4" />

        <div className="mt-3 flex gap-1.5">
          <Skeleton className="h-5 w-12 rounded-full" />
          <Skeleton className="h-5 w-11 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>

        <Skeleton className="mt-4 h-12 w-full rounded-control" />

        <Skeleton className="mt-6 h-4 w-24" />
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-1.5 h-3 w-full" />
        <Skeleton className="mt-1.5 h-3 w-2/3" />

        <Skeleton className="mt-6 h-4 w-16" />
        <Skeleton className="mt-2 h-40 w-full rounded-card" />
      </div>

      <div className="mt-7">
        <div className="mb-3 px-4">
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="flex gap-3 overflow-hidden px-4">
          {Array.from({ length: 4 }, (_, index) => (
            <PosterSkeleton key={index} className="w-[124px] shrink-0" />
          ))}
        </div>
      </div>
    </div>
  );
}
