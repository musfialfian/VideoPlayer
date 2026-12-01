"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <TriangleAlert className="size-10 text-warning" strokeWidth={1.5} />
      <h1 className="text-xl font-bold tracking-tight">Terjadi kesalahan</h1>
      <p className="max-w-xs text-sm leading-relaxed text-text-muted">
        Sesuatu tidak berjalan semestinya. Coba muat ulang halaman ini.
      </p>
      <Button onClick={reset} variant="outline" className="mt-2 h-11 px-5">
        Coba Lagi
      </Button>
    </div>
  );
}
