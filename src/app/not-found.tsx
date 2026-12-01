import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <Compass className="size-10 text-text-muted" strokeWidth={1.5} />
      <h1 className="text-2xl font-bold tracking-tight">Halaman tidak ditemukan</h1>
      <p className="max-w-xs text-sm leading-relaxed text-text-muted">
        Video atau halaman yang Anda cari mungkin sudah dihapus atau tautannya salah.
      </p>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "mt-2 h-11 px-5")}>
        Kembali ke Beranda
      </Link>
    </div>
  );
}
