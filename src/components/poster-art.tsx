import { hueFromSeed } from "@/lib/utils";
import { cn } from "@/lib/utils";

/**
 * Placeholder poster artwork (Stage 2).
 * Real poster images from R2 replace this in Stage 3 (Fitur 1 & 4).
 */
export function PosterArt({
  seed,
  title,
  className,
  variant = "poster",
}: {
  seed: string;
  title: string;
  className?: string;
  variant?: "poster" | "backdrop";
}) {
  const hue = hueFromSeed(seed);
  const isBackdrop = variant === "backdrop";

  return (
    <div
      aria-hidden="true"
      className={cn("absolute inset-0 overflow-hidden", className)}
      style={{
        background: `linear-gradient(155deg, hsl(${hue} 32% 22%) 0%, hsl(${(hue + 24) % 360} 26% 12%) 48%, hsl(${(hue + 48) % 360} 20% 7%) 100%)`,
      }}
    >
      <div
        className="absolute -right-10 -top-12 size-40 rounded-full opacity-40 blur-2xl"
        style={{ background: `hsl(${(hue + 320) % 360} 60% 45%)` }}
      />
      <div
        className="absolute -bottom-16 -left-10 size-48 rounded-full opacity-25 blur-3xl"
        style={{ background: `hsl(${(hue + 180) % 360} 55% 50%)` }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

      {isBackdrop ? null : (
        <span className="absolute inset-0 flex items-center justify-center px-4 text-center">
          <span className="line-clamp-3 text-[13px] font-extrabold uppercase leading-tight tracking-[0.14em] text-white/35">
            {title}
          </span>
        </span>
      )}
    </div>
  );
}
