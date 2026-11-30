import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-control bg-elevated",
        "bg-gradient-to-r from-elevated via-[#232329] to-elevated bg-[length:200%_100%]",
        className,
      )}
      {...props}
    />
  );
}

/** Matches the footprint of <MovieCard /> so loading causes no layout shift. */
export function PosterSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("w-full", className)}>
      <Skeleton className="aspect-[2/3] w-full rounded-card" />
      <Skeleton className="mt-2 h-3 w-4/5" />
      <Skeleton className="mt-1.5 h-2.5 w-2/5" />
    </div>
  );
}
