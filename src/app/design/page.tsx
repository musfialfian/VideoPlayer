"use client";

import { Clapperboard, Play, Plus, Star, Trash2 } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PosterSkeleton, Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8 px-4">
      <h2 className="text-[15px] font-bold tracking-tight text-fg">{title}</h2>
      {hint ? (
        <p className="mt-1 text-[12px] leading-relaxed text-muted">{hint}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  const { toast } = useToast();

  return (
    <>
      <AppHeader />

      <div className="px-4 pt-5">
        <h1 className="text-xl font-extrabold tracking-tight">Design System</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          Halaman uji komponen Stage 2. Semua state (hover, focus, disabled,
          loading, empty) harus tampil benar di sini sebelum masuk Stage 3.
        </p>
      </div>

      <Section title="Warna & Token">
        <div className="grid grid-cols-2 gap-2">
          {[
            ["Background", "#0B0B0D", "bg-bg"],
            ["Surface", "#141417", "bg-surface"],
            ["Elevated", "#1C1C21", "bg-elevated"],
            ["Accent", "#E11D2E", "bg-accent"],
            ["Gold", "#F5B942", "bg-gold"],
            ["Border", "#26262C", "bg-line"],
          ].map(([name, hex, bg]) => (
            <div
              key={name}
              className="flex items-center gap-2 rounded-control border border-line p-2"
            >
              <span
                className={`size-8 shrink-0 rounded-[6px] border border-line ${bg}`}
              />
              <span className="min-w-0">
                <span className="block text-[12px] font-semibold">{name}</span>
                <span className="block text-[10px] uppercase text-muted">
                  {hex}
                </span>
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tombol" hint="Primary, secondary, outline, ghost, danger.">
        <div className="flex flex-wrap items-center gap-2">
          <Button>
            <Play className="size-4 fill-current" />
            Putar
          </Button>
          <Button variant="secondary">
            <Plus className="size-4" />
            Tonton nanti
          </Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">
            <Trash2 className="size-4" />
            Hapus
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="icon" aria-label="Putar">
            <Play className="size-4 fill-current" />
          </Button>
        </div>
      </Section>

      <Section title="Input & Badge">
        <Input placeholder="Judul video…" />
        <Input placeholder="Disabled" disabled className="mt-2" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge>Default</Badge>
          <Badge tone="accent">Baru</Badge>
          <Badge tone="gold">
            <Star className="size-2.5 fill-current" />
            8.7
          </Badge>
          <Badge tone="outline">Outline</Badge>
        </div>
      </Section>

      <Section title="Toast Notification" hint="Tidak pernah memakai alert() bawaan browser.">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({ tone: "success", title: "Video berhasil diunggah" })
            }
          >
            Success
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                tone: "error",
                title: "Gagal mengunggah",
                description: "Koneksi terputus. Coba lagi.",
              })
            }
          >
            Error
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              toast({
                tone: "info",
                title: "Tersimpan di perangkat",
                description: "Lanjutkan dari menit 12:04.",
              })
            }
          >
            Info
          </Button>
        </div>
      </Section>

      <Section title="Skeleton Loading" hint="Bentuknya sama dengan kartu asli agar tidak ada layout shift.">
        <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
          <PosterSkeleton />
          <PosterSkeleton />
          <PosterSkeleton />
        </div>
        <div className="mt-4 space-y-2">
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </Section>

      <Section title="Empty State">
        <EmptyState
          icon={Clapperboard}
          title="Belum ada video"
          description="Katalog masih kosong. Unggah video pertama lewat panel admin."
          action={<a href="/admin" className="inline-flex items-center justify-center gap-2 h-9 rounded-control bg-accent text-white shadow-card transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] hover:bg-accent-hover focus-visible:bg-accent-hover px-3 text-xs font-semibold">Buka panel admin</a>}
        />
      </Section>

      <div className="mt-10 px-4 pb-6 text-[11px] text-muted/70">
        Stage 2 selesai bila seluruh state di halaman ini terlihat benar di HP
        Anda.
      </div>
    </>
  );
}
