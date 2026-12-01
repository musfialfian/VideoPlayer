import { GridSkeleton, RowSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <div className="pt-4">
      <RowSkeleton />
      <div className="mt-8">
        <div className="mx-4 mb-3 h-4 w-32 animate-pulse rounded bg-surface-2" />
        <GridSkeleton />
      </div>
    </div>
  );
}
