import Link from "next/link";
import { Search } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[640px] items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-[7px] bg-accent text-[13px] font-extrabold leading-none text-white">
              L
            </span>
            <span className="text-[15px] font-extrabold tracking-[0.18em] text-text">
              LAYAR
            </span>
          </Link>
          <Link
            href="/search"
            aria-label="Cari film dan serial"
            className="flex size-11 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-surface hover:text-text active:scale-95"
          >
            <Search className="size-[19px] strokeWidth={1.9}" />
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[640px] flex-1 pb-24">{children}</main>
      <BottomNav />
    </div>
  );
}
