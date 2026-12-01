"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import type { GenreRef } from "@/db/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

type GenreWithCount = GenreRef & { count: number };

export function UploadForm({ genres }: { genres: GenreWithCount[] }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [releaseYear, setReleaseYear] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [backdropFile, setBackdropFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  function toggleGenre(s: string) {
    setSelectedGenres((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!videoFile) {
      toast.error("Pilih file video MP4 terlebih dahulu");
      return;
    }
    if (videoFile.size > 500 * 1024 * 1024) {
      toast.error("Ukuran video melebihi 500 MB. Encode ulang ke 720p.");
      return;
    }

    const form = new FormData();
    form.set("title", title);
    form.set("slug", slug || slugify(title));
    form.set("synopsis", synopsis);
    form.set("releaseYear", releaseYear);
    form.set("durationMinutes", durationMinutes);
    form.set("genres", JSON.stringify(selectedGenres));
    form.set("isFeatured", featured ? "true" : "false");
    form.set("video", videoFile);
    if (posterFile) form.set("poster", posterFile);
    if (backdropFile) form.set("backdrop", backdropFile);

    setUploading(true);
    setProgress(0);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100));
    };
    xhr.onload = () => {
      setUploading(false);
      let data: { error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* ignore */
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        toast.success("Video berhasil diunggah");
        router.push("/admin");
        router.refresh();
      } else {
        toast.error(data.error ?? "Upload gagal");
        setProgress(0);
      }
    };
    xhr.onerror = () => {
      setUploading(false);
      toast.error("Koneksi terputus saat upload");
      setProgress(0);
    };
    xhr.send(form);
  }

  return (
    <form onSubmit={onSubmit} className="px-4 pb-16 pt-4">
      <Link
        href="/admin"
        className="mb-4 inline-flex items-center gap-1 text-sm text-text-muted transition-colors hover:text-text"
      >
        <ChevronLeft className="size-4" /> Kembali
      </Link>

      <h1 className="text-xl font-bold tracking-tight">Upload Video</h1>
      <p className="mt-0.5 text-xs text-text-muted">
        Gunakan MP4 720p (+faststart) agar ringan diputar di HP.
      </p>

      <div className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="title">Judul *</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Senja di Pelabuhan"
            className="h-11"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="slug">Slug URL</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder={slugify(title) || "otomatis-dari-judul"}
            className="h-11 font-mono text-xs"
          />
          <p className="text-[11px] text-text-muted">
            Kosongkan untuk membuat otomatis. Contoh: /watch/senja-di-pelabuhan
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="synopsis">Sinopsis</Label>
          <Textarea
            id="synopsis"
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            rows={4}
            placeholder="Ceritakan singkat isi video…"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="year">Tahun</Label>
            <Input
              id="year"
              type="number"
              value={releaseYear}
              onChange={(e) => setReleaseYear(e.target.value)}
              placeholder="2025"
              className="h-11"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="duration">Durasi (menit)</Label>
            <Input
              id="duration"
              type="number"
              step="0.1"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              placeholder="90"
              className="h-11"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Genre</Label>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => {
              const active = selectedGenres.includes(g.slug);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGenre(g.slug)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    active
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-surface text-text-muted hover:text-text"
                  )}
                >
                  {g.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="video">File Video (MP4) *</Label>
          <input
            id="video"
            type="file"
            accept="video/mp4,video/*"
            onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
            className="block w-full cursor-pointer rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-text"
          />
          {videoFile ? (
            <p className="text-[11px] text-text-muted">
              {videoFile.name} · {(videoFile.size / (1024 * 1024)).toFixed(1)} MB
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="poster">Poster (2:3)</Label>
            <input
              id="poster"
              type="file"
              accept="image/*"
              onChange={(e) => setPosterFile(e.target.files?.[0] ?? null)}
              className="block w-full cursor-pointer rounded-lg border border-border bg-surface px-3 py-2.5 text-xs text-text-muted file:mr-2 file:rounded-md file:border-0 file:bg-surface-2 file:px-2 file:py-1.5 file:text-xs file:font-medium file:text-text"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="backdrop">Backdrop (16:9)</Label>
            <input
              id="backdrop"
              type="file"
              accept="image/*"
              onChange={(e) => setBackdropFile(e.target.files?.[0] ?? null)}
              className="block w-full cursor-pointer rounded-lg border border-border bg-surface px-3 py-2.5 text-xs text-text-muted file:mr-2 file:rounded-md file:border-0 file:bg-surface-2 file:px-2 file:py-1.5 file:text-xs file:font-medium file:text-text"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-3 text-sm">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="size-4 accent-[var(--accent)]"
          />
          Tampilkan di baris Trending
        </label>

        {uploading ? (
          <div className="space-y-1.5">
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-center text-xs text-text-muted">{progress}% terunggah</p>
          </div>
        ) : null}

        <Button type="submit" disabled={uploading} className="h-12 w-full text-sm font-semibold">
          <UploadCloud className="size-4" />
          {uploading ? "Mengunggah…" : "Simpan & Publikasikan"}
        </Button>
      </div>
    </form>
  );
}
