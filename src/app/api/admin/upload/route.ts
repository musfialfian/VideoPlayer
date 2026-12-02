import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import crypto from "node:crypto";
import { isAdmin } from "@/lib/auth";
import { putObject } from "@/lib/storage";
import { createVideo } from "@/db/queries";
import { slugify } from "@/lib/format";
import { sqlite } from "@/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_VIDEO_BYTES = 500 * 1024 * 1024;

const schema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(200),
  slug: z.string().trim().max(120).optional(),
  synopsis: z.string().trim().max(4000).optional(),
  releaseYear: z.string().optional(),
  durationMinutes: z.string().optional(),
  genres: z.string().optional(),
  isFeatured: z.string().optional(),
});

function extFor(name: string, fallback: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? m[1].toLowerCase() : fallback;
}

function uniqueSlug(base: string): string {
  const root = base || "video";
  let slug = root;
  let n = 2;
  const stmt = sqlite.prepare("SELECT id FROM videos WHERE slug = ?");
  while (stmt.get(slug)) slug = `${root}-${n++}`;
  return slug;
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Tolak lebih awal sebelum seluruh badan multipart dibuffer ke memori.
  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_VIDEO_BYTES + 10 * 1024 * 1024) {
    return NextResponse.json(
      { error: "Ukuran video melebihi 500 MB. Encode ulang ke 720p." },
      { status: 413 }
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Form tidak valid" }, { status: 400 });
  }

  const text = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : undefined;
  };

  const parsed = schema.safeParse({
    title: text("title") ?? "",
    slug: text("slug"),
    synopsis: text("synopsis"),
    releaseYear: text("releaseYear"),
    durationMinutes: text("durationMinutes"),
    genres: text("genres"),
    isFeatured: text("isFeatured"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const video = form.get("video");
  if (!(video instanceof File) || video.size === 0) {
    return NextResponse.json({ error: "File video wajib dipilih" }, { status: 400 });
  }
  if (!video.type.startsWith("video/") && !video.name.toLowerCase().endsWith(".mp4")) {
    return NextResponse.json({ error: "Video harus berformat MP4" }, { status: 400 });
  }
  if (video.size > MAX_VIDEO_BYTES) {
    return NextResponse.json(
      { error: "Ukuran video melebihi 500 MB. Encode ulang ke 720p." },
      { status: 413 }
    );
  }

  const id = crypto.randomUUID();
  const slug = uniqueSlug(slugify(data.slug || data.title));
  const videoKey = `videos/${id}.mp4`;

  try {
    await putObject(videoKey, Buffer.from(await video.arrayBuffer()), "video/mp4");

    let posterKey: string | null = null;
    const poster = form.get("poster");
    if (poster instanceof File && poster.size > 0) {
      posterKey = `posters/${id}.${extFor(poster.name, "jpg")}`;
      await putObject(
        posterKey,
        Buffer.from(await poster.arrayBuffer()),
        poster.type || "image/jpeg"
      );
    }

    let backdropKey: string | null = null;
    const backdrop = form.get("backdrop");
    if (backdrop instanceof File && backdrop.size > 0) {
      backdropKey = `backdrops/${id}.${extFor(backdrop.name, "jpg")}`;
      await putObject(
        backdropKey,
        Buffer.from(await backdrop.arrayBuffer()),
        backdrop.type || "image/jpeg"
      );
    }

    let genreSlugs: string[] = [];
    if (data.genres) {
      try {
        const arr = JSON.parse(data.genres);
        if (Array.isArray(arr)) {
          genreSlugs = arr.filter((x): x is string => typeof x === "string");
        }
      } catch {
        genreSlugs = data.genres.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }

    const year = data.releaseYear ? parseInt(data.releaseYear, 10) : null;
    const minutes = data.durationMinutes ? parseFloat(data.durationMinutes) : 0;

    createVideo({
      id,
      title: data.title,
      slug,
      synopsis: data.synopsis || null,
      posterKey,
      backdropKey,
      videoKey,
      durationSeconds: Number.isFinite(minutes) ? Math.round(minutes * 60) : 0,
      releaseYear: year && Number.isFinite(year) ? year : null,
      isFeatured: data.isFeatured === "true",
      genreSlugs,
    });

    return NextResponse.json({ ok: true, id, slug });
  } catch (err) {
    console.error("upload error", err);
    return NextResponse.json({ error: "Gagal menyimpan video" }, { status: 500 });
  }
}
