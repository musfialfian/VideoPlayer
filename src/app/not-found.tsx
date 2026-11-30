import Link from "next/link";
import type { Metadata } from "next";
import { House, SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col justify-center px-4 pt-safe">
      <EmptyState
        icon={SearchX}
        title="Halaman tidak ditemukan"
        description="Film yang kamu cari mungkin sudah dihapus, belum terbit, atau tautannya salah."
        action={
          <Link href="/" className={buttonVariants({ size: "md" })}>
            <House className="size-4" />
            Kembali ke Beranda
          </Link>
        }
      />
    </div>
  );
}
