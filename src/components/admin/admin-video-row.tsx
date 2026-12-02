"use client";

import { useState } from "react";
import { MoreVertical, Trash2 } from "lucide-react";
import type { AdminVideo } from "@/db/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AdminVideoRowProps {
  video: AdminVideo;
  isNew?: boolean;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onTogglePublish: () => Promise<void>;
}

export function AdminVideoRow({
  video,
  isNew,
  onEdit,
  onDelete,
  onTogglePublish,
}: AdminVideoRowProps) {
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const isPublished = video.status === "published";

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-control border border-line bg-surface/50 p-3 sm:flex-row sm:items-start",
        isNew && "border-accent/60 bg-accent/5",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isPublished ? "success" : "default"}>
            {isPublished ? "Published" : "Draft"}
          </Badge>
          {video.isFeatured ? <Badge tone="gold">Featured</Badge> : null}
        </div>
        <h3 className="mt-1 truncate text-sm font-semibold text-fg">
          {video.title}
        </h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
          <span>{video.year}</span>
          <span aria-hidden="true">·</span>
          <span>{video.genres.join(", ") || "Tanpa genre"}</span>
          {video.rating > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-gold">
                {video.rating.toFixed(1)}
              </span>
            </>
          ) : null}
          {video.videoKey ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="max-w-full truncate">
                Berkas: {video.videoKey}
              </span>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          size="sm"
          variant={isPublished ? "secondary" : "primary"}
          onClick={() => void run(onTogglePublish)}
          disabled={busy}
          aria-label={
            isPublished
              ? `Jadikan draf: ${video.title}`
              : `Terbitkan: ${video.title}`
          }
        >
          {busy ? "Menyimpan…" : isPublished ? "Unpublish" : "Publish"}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={onEdit}
          disabled={busy}
          aria-label={`Edit: ${video.title}`}
        >
          Edit
        </Button>

        <div className="relative">
          <Button
            size="icon"
            variant="secondary"
            onClick={() => {
              setMenuOpen((open) => !open);
              setConfirming(false);
            }}
            aria-label={`Menu untuk ${video.title}`}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <MoreVertical className="size-4" />
          </Button>

          {menuOpen ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Tutup menu"
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => {
                  setMenuOpen(false);
                  setConfirming(false);
                }}
              />
              <div
                role="menu"
                className="absolute right-0 top-12 z-20 w-48 rounded-control border border-line bg-elevated py-1 shadow-sheet"
              >
                {confirming ? (
                  <div className="px-3 py-2">
                    <p className="text-[12px] leading-relaxed text-muted">
                      Hapus film ini permanen?
                    </p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                          setMenuOpen(false);
                          setConfirming(false);
                          void run(onDelete);
                        }}
                      >
                        Hapus
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirming(false)}
                      >
                        Batal
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setConfirming(true)}
                    className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-[12px] font-medium text-error transition-colors hover:bg-error/10"
                  >
                    <Trash2 className="size-3.5" />
                    Hapus
                  </button>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
