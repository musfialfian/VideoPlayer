"use client";

import { useState } from "react";
import type { AdminVideo } from "@/db/queries";
import { VideoForm, type AdminFormState } from "@/components/admin/video-form";
import { AdminVideos } from "@/components/admin/admin-videos";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

interface AdminPageContentProps {
  videos: AdminVideo[];
  genres: { id: number; name: string; slug: string }[];
  adminSecret: string;
  /** Dipanggil setelah mutasi berhasil supaya daftar diambil ulang dari server. */
  onChanged: () => Promise<void>;
}

function emptyForm(): AdminFormState {
  return {
    title: "",
    synopsis: "",
    year: new Date().getFullYear().toString(),
    durationSeconds: "",
    rating: "",
    genreIds: [],
    isFeatured: false,
    status: "draft",
  };
}

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "film"
  );
}

function adminHeaders(adminSecret: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(adminSecret ? { "x-admin-secret": adminSecret } : {}),
  };
}

async function readError(res: Response) {
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  return data?.error ?? "Server tidak merespons dengan benar.";
}

export function AdminPageContent({
  videos,
  genres,
  adminSecret,
  onChanged,
}: AdminPageContentProps) {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);
  const [formState, setFormState] = useState<AdminFormState>(emptyForm);

  function resetForm() {
    setFormState(emptyForm());
  }

  function closeForm() {
    resetForm();
    setEditingId(null);
    setShowForm(false);
  }

  function fillEdit(video: AdminVideo) {
    setFormState({
      title: video.title,
      synopsis: video.synopsis,
      year: video.year.toString(),
      durationSeconds: Math.round((video.durationSeconds ?? 0) / 60).toString(),
      rating: video.rating.toString(),
      genreIds: genres
        .filter((genre) => video.genres.includes(genre.name))
        .map((genre) => genre.id),
      isFeatured: video.isFeatured,
      status: video.status,
      existingVideo: video,
    });
    setEditingId(video.id);
    setShowForm(true);
  }

  async function saveVideo(file: File | null, videoKey: string | null) {
    const year = parseInt(formState.year, 10) || new Date().getFullYear();
    const minutes = parseInt(formState.durationSeconds, 10) || 0;
    const rating = parseFloat(formState.rating) || 0;

    if (editingId !== null) {
      const res = await fetch(`/api/admin/videos/${editingId}`, {
        method: "PATCH",
        headers: adminHeaders(adminSecret),
        body: JSON.stringify({
          title: formState.title || formState.existingVideo?.title,
          slug: slugify(
            formState.title || formState.existingVideo?.title || "film",
          ),
          synopsis: formState.synopsis,
          year,
          durationSeconds: minutes * 60,
          rating,
          videoKey:
            file && videoKey
              ? videoKey
              : (formState.existingVideo?.videoKey ?? null),
          status: formState.status,
          isFeatured: formState.isFeatured,
          genreIds: formState.genreIds,
        }),
      });

      if (!res.ok) {
        toast({
          tone: "error",
          title: "Gagal menyimpan perubahan",
          description: await readError(res),
        });
        return;
      }

      toast({ tone: "success", title: "Perubahan disimpan" });
      closeForm();
      await onChanged();
      return;
    }

    if (!file || !videoKey) {
      toast({
        tone: "error",
        title: "Berkas video wajib diunggah",
        description: "Pilih berkas MP4 untuk film baru.",
      });
      return;
    }

    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: adminHeaders(adminSecret),
      body: JSON.stringify({
        slug: slugify(formState.title || "film-baru"),
        title: formState.title || "Film baru",
        synopsis: formState.synopsis || "",
        year,
        durationSeconds: minutes * 60,
        rating,
        videoKey,
        genreIds: formState.genreIds.length > 0 ? formState.genreIds : undefined,
        isFeatured: formState.isFeatured,
        status: formState.status,
      }),
    });

    if (!res.ok) {
      toast({
        tone: "error",
        title: "Gagal menambah film",
        description: await readError(res),
      });
      return;
    }

    const data = (await res.json()) as { id?: number };
    if (typeof data.id === "number") setHighlightId(data.id);

    toast({ tone: "success", title: "Film ditambahkan" });
    closeForm();
    await onChanged();
  }

  async function togglePublish(video: AdminVideo) {
    const nextStatus = video.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/videos/${video.id}`, {
      method: "PATCH",
      headers: adminHeaders(adminSecret),
      body: JSON.stringify({ status: nextStatus }),
    });

    if (!res.ok) {
      toast({
        tone: "error",
        title: "Gagal mengubah status",
        description: await readError(res),
      });
      return;
    }

    toast({
      tone: "success",
      title:
        nextStatus === "published"
          ? `"${video.title}" diterbitkan`
          : `"${video.title}" disimpan sebagai draf`,
    });
    await onChanged();
  }

  async function removeVideo(video: AdminVideo) {
    const res = await fetch(`/api/admin/videos/${video.id}`, {
      method: "DELETE",
      headers: adminHeaders(adminSecret),
    });

    if (!res.ok) {
      toast({
        tone: "error",
        title: "Gagal menghapus film",
        description: await readError(res),
      });
      return;
    }

    if (editingId === video.id) closeForm();
    toast({ tone: "success", title: `"${video.title}" dihapus` });
    await onChanged();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Button
          variant={showForm ? "secondary" : "primary"}
          onClick={() => {
            if (showForm) {
              closeForm();
              return;
            }
            resetForm();
            setEditingId(null);
            setShowForm(true);
          }}
        >
          {showForm ? "Batal" : "Tambah Film"}
        </Button>
      </div>

      {showForm ? (
        <VideoForm
          genres={genres}
          formState={formState}
          setFormState={setFormState}
          onCancel={closeForm}
          onSubmit={saveVideo}
          isEditing={editingId !== null}
          adminSecret={adminSecret}
        />
      ) : null}

      <AdminVideos
        videos={videos}
        highlightId={highlightId}
        onEdit={fillEdit}
        onDelete={removeVideo}
        onTogglePublish={togglePublish}
      />
    </div>
  );
}
