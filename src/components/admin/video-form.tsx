"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { Genres } from "./genres";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { AdminVideo } from "@/db/queries";

export type AdminFormState = {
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

interface VideoFormProps {
  genres: { id: number; name: string; slug: string }[];
  formState: AdminFormState;
  setFormState: (state: AdminFormState) => void;
  onCancel: () => void;
  onSubmit: (file: File | null, videoKey: string | null) => Promise<void>;
  isEditing?: boolean;
  adminSecret: string;
}

const TEXTAREA_CLASS =
  "min-h-24 w-full rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg transition-colors duration-150 placeholder:text-muted/70 hover:border-[#3a3a42] focus:border-accent/60 focus:bg-elevated focus:outline-none";

export function VideoForm({
  genres,
  formState,
  setFormState,
  onCancel,
  onSubmit,
  isEditing,
  adminSecret,
}: VideoFormProps) {
  const { toast } = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    setFile(event.target.files?.[0] ?? null);
  }

  function handleDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragActive(false);
    setFile(event.dataTransfer.files?.[0] ?? null);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);

    try {
      let videoKey: string | null = null;

      if (file) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          headers: adminSecret ? { "x-admin-secret": adminSecret } : undefined,
          body: formData,
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          toast({
            tone: "error",
            title: "Upload gagal",
            description: data?.error ?? "Berkas tidak bisa diunggah. Coba lagi.",
          });
          return;
        }

        const data = (await res.json()) as { videoKey?: string };
        videoKey = data.videoKey ?? null;
      }

      await onSubmit(file, videoKey);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-control border border-line bg-surface/50 p-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="admin-title" className="text-[12px] font-medium text-muted">
          Judul
        </label>
        <Input
          id="admin-title"
          type="text"
          value={formState.title}
          onChange={(event) =>
            setFormState({ ...formState, title: event.target.value })
          }
          placeholder="Judul film"
          autoComplete="off"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="admin-synopsis"
          className="text-[12px] font-medium text-muted"
        >
          Sinopsis
        </label>
        <textarea
          id="admin-synopsis"
          value={formState.synopsis}
          onChange={(event) =>
            setFormState({ ...formState, synopsis: event.target.value })
          }
          placeholder="Ringkasan cerita…"
          rows={3}
          className={TEXTAREA_CLASS}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="admin-year"
            className="text-[12px] font-medium text-muted"
          >
            Tahun
          </label>
          <Input
            id="admin-year"
            type="number"
            value={formState.year}
            onChange={(event) =>
              setFormState({ ...formState, year: event.target.value })
            }
            min={1900}
            max={2100}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="admin-duration"
            className="text-[12px] font-medium text-muted"
          >
            Durasi (menit)
          </label>
          <Input
            id="admin-duration"
            type="number"
            value={formState.durationSeconds}
            onChange={(event) =>
              setFormState({ ...formState, durationSeconds: event.target.value })
            }
            min={0}
            max={9999}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="admin-rating"
          className="text-[12px] font-medium text-muted"
        >
          Rating
        </label>
        <Input
          id="admin-rating"
          type="number"
          value={formState.rating}
          onChange={(event) =>
            setFormState({ ...formState, rating: event.target.value })
          }
          min={0}
          max={10}
          step={0.1}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] font-medium text-muted">Genre</span>
        <Genres
          genres={genres}
          selectedIds={formState.genreIds}
          onToggle={(id) => {
            const next = formState.genreIds.includes(id)
              ? formState.genreIds.filter((genreId) => genreId !== id)
              : [...formState.genreIds, id];
            setFormState({ ...formState, genreIds: next });
          }}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] font-medium text-muted">
          File Video (MP4)
        </span>
        <div
          className={`relative rounded-control border-2 border-dashed px-4 py-6 text-center transition-colors ${
            file || dragActive
              ? "border-accent/60 bg-accent/5"
              : "border-line bg-elevated/50"
          }`}
          onDrop={handleDrop}
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
        >
          <input
            type="file"
            accept="video/mp4,.mp4"
            onChange={handleFileChange}
            aria-label="Pilih berkas video MP4"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          {file ? (
            <div className="flex flex-col items-center gap-1">
              <span className="max-w-full truncate text-sm font-medium text-accent">
                {file.name}
              </span>
              <span className="text-[11px] text-muted">
                {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <Upload className="size-7 text-muted" strokeWidth={1.75} />
              <span className="text-[12px] text-muted">
                Tarik file ke sini atau pilih
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <label className="flex min-h-11 items-center gap-2 text-[12px] text-muted">
          <input
            type="checkbox"
            checked={formState.isFeatured}
            onChange={(event) =>
              setFormState({ ...formState, isFeatured: event.target.checked })
            }
            className="size-4 rounded border-line bg-elevated accent-accent"
          />
          Featured
        </label>
        <label className="flex min-h-11 items-center gap-2 text-[12px] text-muted">
          <input
            type="radio"
            name="status"
            value="draft"
            checked={formState.status === "draft"}
            onChange={(event) =>
              setFormState({ ...formState, status: event.target.value })
            }
            className="size-4 border-line bg-elevated accent-accent"
          />
          Draft
        </label>
        <label className="flex min-h-11 items-center gap-2 text-[12px] text-muted">
          <input
            type="radio"
            name="status"
            value="published"
            checked={formState.status === "published"}
            onChange={(event) =>
              setFormState({ ...formState, status: event.target.value })
            }
            className="size-4 border-line bg-elevated accent-accent"
          />
          Published
        </label>
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={saving || (!formState.title && !file)}
        >
          {saving ? "Menyimpan…" : isEditing ? "Simpan Edit" : "Upload + Tambah"}
        </Button>
      </div>
    </form>
  );
}
