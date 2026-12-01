import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-[640px] items-center gap-2 px-4">
          <Link href="/" className="text-lg font-bold tracking-[0.22em] text-text">
            LAYAR
          </Link>
          <span className="rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
            Beta
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[640px] flex-1 pb-24">{children}</main>
      <BottomNav />
    </div>
  );
}
