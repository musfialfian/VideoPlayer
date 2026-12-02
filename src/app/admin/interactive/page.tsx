import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { KeyRound, House } from "lucide-react";
import { AdminPanel } from "@/components/admin/admin-panel";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminSecret } from "@/lib/cloudflare";

export const metadata: Metadata = {
  title: "Panel Admin",
  robots: "noindex, nofollow",
};

// Panel admin memakai env server + query string, jadi tidak di-prerender.
export const instant = false;

/**
 * Halaman panel admin. Kunci hanya diterima lewat query `?admin_secret=…`
 * (sama dengan yang dipakai API admin), lalu diteruskan ke komponen klien
 * untuk dikirim sebagai header `x-admin-secret`.
 */
export default async function AdminInteractivePage({
  searchParams,
}: {
  searchParams: Promise<{ admin_secret?: string }>;
}) {
  await connection();

  const { admin_secret: providedSecret } = await searchParams;
  const requiredSecret = await getAdminSecret();

  if (requiredSecret && providedSecret !== requiredSecret) {
    return (
      <div className="px-4 pt-16">
        <EmptyState
          icon={KeyRound}
          title="Akses admin ditolak"
          description="Kunci admin tidak cocok. Buka /admin dengan kunci yang benar untuk melanjutkan."
          action={
            <Link href="/" className={buttonVariants({ variant: "secondary" })}>
              <House className="size-4" />
              Kembali ke Beranda
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col gap-6 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-fg">Panel Admin</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Atur film di katalog LAYAR.
        </p>
      </div>
      <AdminPanel adminSecret={requiredSecret ? (providedSecret ?? "") : ""} />
    </div>
  );
}
