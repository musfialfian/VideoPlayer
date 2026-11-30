"use client";

import { useState, useTransition } from "react";
import { AdminVideo } from "@/db/queries";

import { Genres } from "@/components/admin/genres";
import { VideoForm } from "@/components/admin/video-form";
import { AdminVideoRow } from "@/components/admin/admin-video-row";
import { AdminVideos } from "@/components/admin/admin-videos";

interface AdminPageContentProps {
  videos: AdminVideo[];
  genres: { id: number; name: string; slug: string }[];
}

export function AdminPageContent({ videos, genres }: AdminPageContentProps) {
  const [currentVideos, setCurrentVideos] = useState(videos);
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formState, setFormState] = useState<{
    title: string;
    synopsis: string;
    year: string;
    durationSeconds: string;
    rating: string;
    genreIds: number[];
    isFeatured: boolean;
    status: string;
    fileKey?: string;
    fileName?: string;
    existingVideo?: AdminVideo;
  }>({
    title: "",
    synopsis: "",
    year: new Date().getFullYear().toString(),
    durationSeconds: "",
    rating: "",
    genreIds: [],
    isFeatured: false,
    status: "draft",
  });
  const [replaceId, setReplaceId] = useState<number | null>(null);

  function resetForm() {
    setFormState({
      title: "",
      synopsis: "",
      year: new Date().getFullYear().toString(),
      durationSeconds: "",
      rating: "",
      genreIds: [],
      isFeatured: false,
      status: "draft",
    });
    setReplaceId(null);
  }

  function fillEdit(video: AdminVideo) {
    setFormState({
      title: video.title,
      synopsis: video.synopsis,
      year: video.year.toString(),
      durationSeconds: Math.round((video.durationSeconds ?? 0) / 60).toString(),
      rating: video.rating.toString(),
      genreIds: genres.filter((g) => video.genres.includes(g.name)).map((g) => g.id),
      isFeatured: video.isFeatured,
      status: video.status,
      existingVideo: video,
    });
    setEditingId(video.id);
  }

  async function handleAddVideo(file: File | null, videoKey: string | null) {
    const genreIds = formState.genreIds.length > 0 ? formState.genreIds : undefined;

    if (editingId) {
      // Mode edit: update metadata film yang ada via API.
      const res = await fetch(`/api/admin/videos/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formState.title || formState.existingVideo?.title,
          slug: slugify(formState.title || formState.existingVideo?.title || "film"),
          synopsis: formState.synopsis,
          year: parseInt(formState.year, 10) || new Date().getFullYear(),
          durationSeconds: parseInt(formState.durationSeconds, 10) * 60 || 0,
          rating: parseFloat(formState.rating) || 0,
          videoKey: file && videoKey ? videoKey : formState.existingVideo?.videoKey ?? null,
          status: formState.status,
          isFeatured: formState.isFeatured,
          genreIds,
        }),
      });
      if (!res.ok) {
        alert("Gagal menyimpan edit");
        return;
      }
      setEditingId(null);
      resetForm();
      return;
    }

    // Mode tambah baru: upload file wajib.
    if (!file || !videoKey) {
      alert("File video wajib diunggah untuk film baru");
      return;
    }

    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: slugify(formState.title || "film-baru"),
        title: formState.title || "Film baru",
        synopsis: formState.synopsis || "",
        year: parseInt(formState.year, 10) || new Date().getFullYear(),
        durationSeconds: parseInt(formState.durationSeconds, 10) * 60 || 0,
        rating: parseFloat(formState.rating) || 0,
        videoKey,
        genreIds,
        isFeatured: formState.isFeatured,
        status: formState.status,
      }),
    });

    if (!res.ok) {
      alert("Gagal menambah film");
      return;
    }

    const data = await res.json();
    setReplaceId(data.id);
    resetForm();
    setShowAdd(false);
  }

  function slugify(text: string) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "film";
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            resetForm();
            setEditingId(null);
            setShowAdd((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 bg-accent text-white shadow-card hover:bg-accent-hover focus-visible:bg-accent-hover h-11 rounded-control px-4 text-sm"
        >
          {showAdd ? "Batal" : "Tambah Film"}
        </button>
      </div>

      {showAdd && (
        <VideoForm
          genres={genres}
          formState={formState}
          setFormState={setFormState}
          onCancel={resetForm}
          onSubmit={(file, videoKey) => handleAddVideo(file, videoKey)}
          isEditing={editingId !== null}
          onStartEdit={() => {
            if (currentVideos.length > 0) {
              fillEdit(currentVideos[0]);
            }
          }}
        />
      )}

      <AdminVideos
        videos={currentVideos}
        replaceId={replaceId}
        setReplaceId={setReplaceId}
        onReplace={() => {
          if (replaceId) {
            const v = currentVideos.find((x) => x.id === replaceId);
            if (v) setCurrentVideos(currentVideos.map((x) => (x.id === replaceId ? { ...x } : x)));
          }
        }}
        onEdit={fillEdit}
        onDelete={async (id) => {
          if (editingId === id) {
            setEditingId(null);
            resetForm();
          }
        }}
      />
    </div>
  );
}
