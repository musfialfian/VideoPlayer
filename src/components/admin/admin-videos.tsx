"use client";

import { Clapperboard } from "lucide-react";
import type { AdminVideo } from "@/db/queries";
import { AdminVideoRow } from "./admin-video-row";
import { EmptyState } from "@/components/ui/empty-state";

interface AdminVideosProps {
  videos: AdminVideo[];
  highlightId: number | null;
  onEdit: (video: AdminVideo) => void;
  onDelete: (video: AdminVideo) => Promise<void>;
  onTogglePublish: (video: AdminVideo) => Promise<void>;
}

export function AdminVideos({
  videos,
  highlightId,
  onEdit,
  onDelete,
  onTogglePublish,
}: AdminVideosProps) {
  if (videos.length === 0) {
    return (
      <EmptyState
        icon={Clapperboard}
        title="Belum ada film"
        description="Tambah film pertama untuk memulai katalog."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">
        {videos.length} film
      </h2>
      <div className="flex flex-col gap-2">
        {videos.map((video) => (
          <AdminVideoRow
            key={video.id}
            video={video}
            isNew={highlightId === video.id}
            onEdit={() => onEdit(video)}
            onDelete={() => onDelete(video)}
            onTogglePublish={() => onTogglePublish(video)}
          />
        ))}
      </div>
    </div>
  );
}
