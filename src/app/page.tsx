import Link from "next/link";
import { Suspense } from "react";
import { Database } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { HomeCatalog } from "@/components/home/home-catalog";
import { HomeSkeleton } from "@/components/home/home-skeleton";

export default function HomePage() {
  return (
    <>
      <AppHeader />

      {/* Shell langsung tampil, katalog di-stream dari database setelah siap. */}
      <Suspense fallback={<HomeSkeleton />}>
        <HomeCatalog />
      </Suspense>

      <footer className="mt-10 px-4 pb-6">
        <div className="flex items-center gap-2 rounded-card border border-line bg-surface px-3.5 py-3">
          <Database className="size-4 shrink-0 text-muted" strokeWidth={1.8} />
          <p className="text-[12px] leading-relaxed text-muted">
            Katalog dibaca dari database (D1) dan video diputar dari media
            tersendiri (R2). Panel admin menyusul di Fitur 4.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between text-[11px] text-muted/70">
          <span>LAYAR v0 — Stage 3 · Pemutar</span>
          <Link href="/design" className="underline-offset-4 hover:underline">
            Design system
          </Link>
        </div>
      </footer>
    </>
  );
}
