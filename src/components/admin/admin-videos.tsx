"use client";

import { AdminVideo } from "@/db/queries";
import { AdminVideoRow } from "./admin-video-row";

interface AdminVideosProps {
  videos: AdminVideo[];
  replaceId: number | null;
  setReplaceId: (id: number | null) => void;
  onReplace: () => void;
  onEdit: (video: AdminVideo) => void;
  onDelete: (id: number) => void;
}

export function AdminVideos({
  videos,
  replaceId,
  setReplaceId,
  onReplace,
  onEdit,
  onDelete,
}: AdminVideosProps) {
  if (videos.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-control border border-dashed border-line bg-surface/40 px-6 py-10 text-center">
        <svg
          className="size-10 text-muted"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M13.5 8.5 5 17a2 2 0 0 0 0 2.83l.01-.01M13.5 8.5 21.5 8.5" />
          <path d="M13.5 8.5 21.5 16.5M13.5 8.5 5 0.5" />
        </svg>
        <p className="text-sm font-medium text-fg">Belum ada film</p>
        <p className="text-[12px] text-muted max-w-[220px]">
          Tambah film pertama untuk memulai katalog.
        </p>
      </div>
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
            isNew={replaceId === video.id}
            onEdit={() => onEdit(video)}
            onDelete={() => onDelete(video.id)}
            onTogglePublish={() => {
              setReplaceId(video.id);
              onReplace();
            }}
          />
        ))}
      </div>
    </div>
  );
}
