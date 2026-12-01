import { Skeleton } from "@/components/ui/skeleton";

export function PosterSkeleton({ width }: { width?: number }) {
  return (
    <div className="shrink-0" style={width ? { width } : undefined}>
      <Skeleton className="aspect-[2/3] w-full rounded-xl" />
      <Skeleton className="mt-2 h-3 w-4/5 rounded" />
      <Skeleton className="mt-1.5 h-2.5 w-1/3 rounded" />
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="mt-8">
      <Skeleton className="mb-3 ml-4 h-4 w-28 rounded" />
      <div className="flex gap-3 overflow-hidden px-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <PosterSkeleton key={i} width={110} />
        ))}
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 px-4">
      {Array.from({ length: count }).map((_, i) => (
        <PosterSkeleton key={i} />
      ))}
    </div>
  );
}
