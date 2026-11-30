import { PosterSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Kerangka Beranda: bentuknya sama dengan isi asli, jadi tidak ada layout shift. */
export function HomeSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Memuat katalog…</span>

      <div className="-mt-14 aspect-[3/4] max-h-[460px] w-full overflow-hidden">
        <Skeleton className="size-full rounded-none" />
      </div>

      <div className="px-4">
        <Skeleton className="h-6 w-2/3" />
        <div className="mt-3 flex gap-2">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-3 w-8" />
          <Skeleton className="h-3 w-12" />
        </div>
        <Skeleton className="mt-3 h-3 w-full" />
        <Skeleton className="mt-1.5 h-3 w-4/5" />
        <div className="mt-4 flex gap-2">
          <Skeleton className="h-12 flex-1 rounded-control" />
          <Skeleton className="h-12 w-28 rounded-control" />
        </div>
      </div>

      <div className="mt-7">
        <div className="mb-3 flex items-center justify-between px-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-16" />
        </div>
        <div className="flex gap-3 overflow-hidden px-4">
          {Array.from({ length: 4 }, (_, index) => (
            <PosterSkeleton key={index} className="w-[124px] shrink-0" />
          ))}
        </div>
      </div>

      <div className="mt-8 px-4">
        <Skeleton className="mb-3 h-4 w-32" />
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <PosterSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
