"use client";

import { useEffect, useState } from "react";
import { AdminVideo } from "@/db/queries";
import { AdminPageContent } from "@/components/admin/admin-page-content";


interface Genre {
  id: number;
  name: string;
  slug: string;
}

interface AdminInteractiveProps {
  secret: string;
}

export default function AdminInteractive({ secret }: AdminInteractiveProps) {
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/admin/videos?admin_secret=${encodeURIComponent(secret)}`).then((r) => r.json()),
      fetch(`/api/admin/genres?admin_secret=${encodeURIComponent(secret)}`).then((r) => r.json()),
    ]).then(([videosData, genresData]) => {
      setVideos(videosData.videos ?? []);
      setGenres(genresData.genres ?? []);
      setLoading(false);
    });
  }, [secret]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[70dvh] max-w-md flex-col gap-6 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <div className="animate-pulse rounded-control bg-elevated h-40 w-full" />
      </div>
    );
  }

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col gap-6 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
      <h1 className="text-xl font-bold tracking-tight text-fg">Panel Admin</h1>
      <p className="text-[13px] leading-relaxed text-muted">
        Atur film di katalog LAYAR.
      </p>
      <AdminPageContent videos={videos} genres={genres} />
    </main>
  );
}
