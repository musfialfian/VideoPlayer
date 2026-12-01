"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Film, LogOut, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { VideoCard } from "@/db/queries";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";
import { formatDate, formatViews } from "@/lib/format";

export function AdminDashboard({ videos }: { videos: VideoCard[] }) {
  const router = useRouter();
  const [pending, setPending] = useState<VideoCard | null>(null);
  const [busy, setBusy] = useState(false);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function toggleFeatured(video: VideoCard) {
    try {
      const res = await fetch("/api/admin/videos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: video.id, featured: !video.isFeatured }),
      });
      if (!res.ok) throw new Error();
      toast.success(video.isFeatured ? "Dilepas dari Trending" : "Ditandai Trending");
      router.refresh();
    } catch {
      toast.error("Gagal memperbarui status");
    }
  }

  async function confirmDelete() {
    if (!pending) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/videos", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pending.id }),
      });
      if (!res.ok) throw new Error();
      toast.success("Video dihapus");
      setPending(null);
      router.refresh();
    } catch {
      toast.error("Gagal menghapus video");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="px-4 pb-16 pt-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Kelola Katalog</h1>
          <p className="mt-0.5 text-xs text-text-muted">{videos.length} judul terdaftar</p>
        </div>
        <Button variant="ghost" size="sm" onClick={logout} className="text-text-muted">
          <LogOut className="size-4" /> Keluar
        </Button>
      </div>

      <div className="mt-4 flex gap-2">
        <Link href="/admin/upload" className={cn(buttonVariants({ size: "default" }), "h-10 flex-1 text-sm font-semibold")}>
          <Plus className="size-4" /> Upload Video
        </Link>
        <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "h-10 text-sm")}>
          Lihat Situs
        </Link>
      </div>

      <div className="mt-6 space-y-2">
        {videos.length === 0 ? (
          <EmptyState
            icon={Film}
            title="Katalog kosong"
            description="Mulai dengan mengunggah video pertama Anda."
            actionHref="/admin/upload"
            actionLabel="Upload Video"
          />
        ) : (
          videos.map((video) => (
            <div
              key={video.id}
              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5"
            >
              <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded-md bg-surface-2">
                {video.posterKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${video.posterKey}`}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-text-muted/60">
                    {video.title.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium">{video.title}</p>
                <p className="mt-0.5 text-[11px] text-text-muted">
                  {video.releaseYear ?? "—"} · {formatViews(video.viewCount)} tayangan ·{" "}
                  {formatDate(video.createdAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleFeatured(video)}
                aria-label={video.isFeatured ? "Lepas dari Trending" : "Jadikan Trending"}
                className={cn(
                  "flex size-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  video.isFeatured
                    ? "border-gold/40 bg-gold/10 text-gold"
                    : "border-border text-text-muted hover:text-text"
                )}
              >
                <Star className="size-4" fill={video.isFeatured ? "currentColor" : "none"} />
              </button>
              <button
                type="button"
                onClick={() => setPending(video)}
                aria-label="Hapus video"
                className="flex size-9 items-center justify-center rounded-lg border border-border text-text-muted transition-colors hover:border-error/40 hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus video?</DialogTitle>
            <DialogDescription>
              &ldquo;{pending?.title}&rdquo; akan dihapus permanen beserta file videonya. Tindakan
              ini tidak bisa dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={busy}>
              Batal
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={busy}>
              {busy ? "Menghapus…" : "Hapus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
