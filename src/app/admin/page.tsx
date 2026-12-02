import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { KeyRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminSecret } from "@/lib/cloudflare";

export const metadata: Metadata = {
  title: "Panel Admin · LAYAR",
  robots: "noindex, nofollow",
};

// Gerbang ini sengaja memblokir prerender: keputusannya bergantung pada env
// server dan query string, bukan pada build.
export const instant = false;

/**
 * Gerbang panel admin. Tanpa `ADMIN_SECRET` panel dianggap nonaktif; dengan
 * secret, kunci diteruskan ke `/admin/interactive` dan divalidasi di sana.
 */
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ admin_secret?: string }>;
}) {
  await connection();

  const secret = await getAdminSecret();
  const { admin_secret: providedSecret } = await searchParams;

  if (!secret) {
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col gap-6 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-fg">
            Panel Admin
          </h1>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            ADMIN_SECRET belum di-set. Panel admin tidak aktif.
          </p>
        </div>
        <div>
          <EmptyState
            icon={KeyRound}
            title="Panel belum aktif"
            description="Set ADMIN_SECRET di lingkungan server, lalu buka /admin?admin_secret=KUNCI."
          />
        </div>
        <Link
          href="/"
          className={buttonVariants({ variant: "secondary" })}
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  redirect(
    providedSecret
      ? `/admin/interactive?admin_secret=${encodeURIComponent(providedSecret)}`
      : "/admin/interactive",
  );
}
