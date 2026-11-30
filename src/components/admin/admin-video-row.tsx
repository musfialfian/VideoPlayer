"use client";

import { useState, useTransition } from "react";
import { AdminVideo } from "@/db/queries";

interface AdminVideoRowProps {
  video: AdminVideo;
  isNew?: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
}

export function AdminVideoRow({
  video,
  isNew,
  onEdit,
  onDelete,
  onTogglePublish,
}: AdminVideoRowProps) {
  const [isPending, startTransition] = useTransition();
  const [menuOpen, setMenuOpen] = useState(false);

  const isPublished = video.status === "published";

  function handleTogglePublish() {
    startTransition(async () => {
      const newStatus = isPublished ? "draft" : "published";
      const res = await fetch(`/api/admin/videos/${video.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        onTogglePublish();
      } else {
        alert("Gagal mengubah status");
      }
    });
  }

  function handleDelete() {
    if (!confirm(`Hapus "${video.title}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    startTransition(async () => {
      const res = await fetch(`/api/admin/videos/${video.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        alert("Film dihapus");
        onDelete();
      } else {
        alert("Gagal menghapus film");
      }
    });
  }

  return (
    <div
      className={`flex items-start gap-3 rounded-control border border-line bg-surface/50 p-3 transition-opacity ${
        isNew ? "border-accent/60 bg-accent/5" : ""
      }`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            isPublished
              ? "bg-green-500/15 text-green-500 border border-green-500/30"
              : "bg-muted/10 text-muted border border-line/50"
          }`}>
            {isPublished ? "Published" : "Draft"}
          </span>
          {video.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold bg-gold/15 text-gold border border-gold/30">
              Featured
            </span>
          )}
        </div>
        <h3 className="mt-1 truncate text-sm font-semibold text-fg">{video.title}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span className="text-muted">{video.year}</span>
          <span className="text-muted">·</span>
          <span className="text-muted">{video.genres.join(", ") || "Tanpa genre"}</span>
          {video.rating > 0 && (
            <>
              <span className="text-muted">·</span>
              <span className="text-gold font-semibold">{video.rating.toFixed(1)}</span>
            </>
          )}
          {video.videoKey && (
            <>
              <span className="text-muted">·</span>
              <span className="text-muted">Berkas: {video.videoKey}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleTogglePublish}
          disabled={isPending}
          className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-control border border-line bg-elevated px-3 text-[12px] font-medium text-fg transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] hover:bg-elevated/80 disabled:pointer-events-none disabled:opacity-40 ${
            isPublished ? "text-muted" : "text-accent"
          }`}
        >
          {isPublished ? "Unpublish" : "Publish"}
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center justify-center gap-1.5 h-9 rounded-control border border-line bg-elevated px-3 text-[12px] font-medium text-fg transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] hover:bg-elevated/80"
        >
          Edit
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-elevated text-muted transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] hover:bg-elevated/80"
            aria-label="Menu"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M12 16V4M4 16h16" />
            </svg>
          </button>
          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-9 z-20 w-36 rounded-control border border-line bg-elevated shadow-card py-1">
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); handleDelete(); }}
                  className="w-full px-3 py-1.5 text-left text-[12px] font-medium text-red-400 hover:bg-red-500/10"
                >
                  Hapus
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
