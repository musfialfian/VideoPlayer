"use client";

import { useState, useTransition } from "react";
import { Genres } from "./genres";
import type { AdminVideo } from "@/db/queries";


interface VideoFormProps {
  genres: { id: number; name: string; slug: string }[];
  formState: {
    title: string;
    synopsis: string;
    year: string;
    durationSeconds: string;
    rating: string;
    genreIds: number[];
    isFeatured: boolean;
    status: string;
    existingVideo?: AdminVideo;
  };
  setFormState: (state: VideoFormProps["formState"]) => void;
  onCancel: () => void;
  onSubmit: (file: File | null, videoKey: string | null) => void;
  isEditing?: boolean;
  onStartEdit?: () => void;
}

export function VideoForm({
  genres,
  formState,
  setFormState,
  onCancel,
  onSubmit,
  isEditing,
  onStartEdit,
}: VideoFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null;
    setFile(next);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const next = e.dataTransfer.files?.[0] ?? null;
    setFile(next);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(true);
  }

  function handleDragLeave() {
    setDragActive(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      let videoKey: string | null = null;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) {
          const data = await res.json();
          alert(data.error || "Upload gagal");
          return;
        }
        const data = await res.json();
        videoKey = data.videoKey;
      }
      onSubmit(file, videoKey);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-control border border-line bg-surface/50 p-4">
      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-muted">Judul</label>
        <input
          type="text"
          value={formState.title}
          onChange={(e) => setFormState({ ...formState, title: e.target.value })}
          placeholder="Judul film"
          className="h-10 w-full rounded-control border border-line bg-elevated px-3 text-sm text-fg outline-none transition-focus focus:border-accent focus:ring-1 focus:ring-accent/40 placeholder:text-muted/60"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-muted">Sinopsis</label>
        <textarea
          value={formState.synopsis}
          onChange={(e) => setFormState({ ...formState, synopsis: e.target.value })}
          placeholder="Ringkasan cerita..."
          rows={3}
          className="resize-none rounded-control border border-line bg-elevated px-3 py-2 text-sm text-fg outline-none transition-focus focus:border-accent focus:ring-1 focus:ring-accent/40 placeholder:text-muted/60"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-medium text-muted">Tahun</label>
          <input
            type="number"
            value={formState.year}
            onChange={(e) => setFormState({ ...formState, year: e.target.value })}
            min={1900}
            max={2100}
            className="h-10 w-full rounded-control border border-line bg-elevated px-3 text-sm text-fg outline-none transition-focus focus:border-accent focus:ring-1 focus:ring-accent/40 placeholder:text-muted/60"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-medium text-muted">Durasi (menit)</label>
          <input
            type="number"
            value={formState.durationSeconds}
            onChange={(e) => setFormState({ ...formState, durationSeconds: e.target.value })}
            min={0}
            max={9999}
            className="h-10 w-full rounded-control border border-line bg-elevated px-3 text-sm text-fg outline-none transition-focus focus:border-accent focus:ring-1 focus:ring-accent/40 placeholder:text-muted/60"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-muted">Rating</label>
        <input
          type="number"
          value={formState.rating}
          onChange={(e) => setFormState({ ...formState, rating: e.target.value })}
          min={0}
          max={10}
          step={0.1}
          className="h-10 w-full rounded-control border border-line bg-elevated px-3 text-sm text-fg outline-none transition-focus focus:border-accent focus:ring-1 focus:ring-accent/40 placeholder:text-muted/60"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-muted">Genre</label>
        <Genres
          genres={genres}
          selectedIds={formState.genreIds}
          onToggle={(id) => {
            const next = formState.genreIds.includes(id)
              ? formState.genreIds.filter((x) => x !== id)
              : [...formState.genreIds, id];
            setFormState({ ...formState, genreIds: next });
          }}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[12px] font-medium text-muted">File Video (MP4)</label>
        <div
          className={`relative rounded-control border-2 border-dashed px-4 py-6 text-center transition-colors ${
            file ? "border-accent/60 bg-accent/5" : dragActive ? "border-accent/60 bg-accent/5" : "border-line bg-elevated/50"
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <input
            type="file"
            accept="video/mp4,.mp4"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          {file ? (
            <div className="flex flex-col items-center gap-1">
              <span className="text-sm text-accent font-medium">{file.name}</span>
              <span className="text-[11px] text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <svg
                className="size-8 text-muted"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
                <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              </svg>
              <span className="text-[12px] text-muted">Tarik file ke sini atau pilih</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-[12px] text-muted">
          <input
            type="checkbox"
            checked={formState.isFeatured}
            onChange={(e) => setFormState({ ...formState, isFeatured: e.target.checked })}
            className="h-4 w-4 rounded border-line bg-elevated text-accent focus:ring-accent/40"
          />
          Featured
        </label>
        <label className="flex items-center gap-2 text-[12px] text-muted">
          <input
            type="radio"
            name="status"
            value="draft"
            checked={formState.status === "draft"}
            onChange={(e) => setFormState({ ...formState, status: e.target.value })}
            className="h-4 w-4 border-line bg-elevated text-accent focus:ring-accent/40"
          />
          Draft
        </label>
        <label className="flex items-center gap-2 text-[12px] text-muted">
          <input
            type="radio"
            name="status"
            value="published"
            checked={formState.status === "published"}
            onChange={(e) => setFormState({ ...formState, status: e.target.value })}
            className="h-4 w-4 border-line bg-elevated text-accent focus:ring-accent/40"
          />
          Published
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center gap-2 h-11 rounded-control border border-line bg-elevated px-4 text-sm font-medium text-fg transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] hover:bg-elevated/80"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isPending || (!formState.title && !file)}
          className="inline-flex items-center justify-center gap-2 h-11 rounded-control bg-accent text-white shadow-card transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 hover:bg-accent-hover focus-visible:bg-accent-hover px-4 text-sm font-semibold"
        >
          {isPending ? "Menyimpan..." : isEditing ? "Simpan Edit" : "Upload + Tambah"}
        </button>
      </div>
    </form>
  );
}
