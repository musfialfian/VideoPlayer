import Link from "next/link";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function AppHeader({ className }: { className?: string }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 border-b border-line/60 bg-bg/80 pt-safe backdrop-blur-xl",
        className,
      )}
    >
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-[7px] bg-accent text-[13px] font-extrabold leading-none text-white">
            L
          </span>
          <span className="text-[15px] font-extrabold tracking-[0.18em] text-fg">
            LAYAR
          </span>
        </Link>

        <Link
          href="/search"
          aria-label="Cari film dan serial"
          className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-fg active:scale-95"
        >
          <Search className="size-[19px]" strokeWidth={1.9} />
        </Link>
      </div>
    </header>
  );
}
