"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(data.error ?? "Gagal masuk");
        return;
      }
      toast.success("Berhasil masuk");
      router.push("/admin");
      router.refresh();
    } catch {
      toast.error("Tidak dapat menghubungi server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col px-4 pt-4">
      <Link
        href="/"
        className="mb-10 inline-flex w-fit items-center gap-1 text-sm text-text-muted transition-colors hover:text-text"
      >
        <ChevronLeft className="size-4" /> Kembali
      </Link>

      <div className="mx-auto w-full max-w-sm">
        <div className="mb-6 flex size-11 items-center justify-center rounded-xl bg-surface-2">
          <Lock className="size-5 text-accent" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Masuk Admin</h1>
        <p className="mt-1 text-sm text-text-muted">
          Kelola katalog video LAYAR. Hanya untuk pemilik situs.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="h-11"
            />
          </div>
          <Button type="submit" disabled={loading} className="h-11 w-full text-sm font-semibold">
            {loading ? "Memeriksa…" : "Masuk"}
          </Button>
        </form>
      </div>
    </div>
  );
}
