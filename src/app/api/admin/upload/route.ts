import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { MEDIA_DIR, isSafeMediaKey } from "@/lib/media";

/** Upload video dari panel admin ke penyimpanan lokal.
 * Nanti di Stage 5, kunci yang sama menunjuk objek R2 dan route stream
 * dialihkan ke `R2_PUBLIC_BASE_URL`.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  // Proteksi ringan (tanpa login): cek ADMIN_SECRET environment.
  // Di development, set ADMIN_SECRET di `.env.local` atau pass via header
  // `x-admin-secret` / query param `?admin_secret=...`.
  const adminSecret =
    req.headers.get("x-admin-secret") ??
    req.nextUrl.searchParams.get("admin_secret") ??
    "";

  if (process.env.ADMIN_SECRET) {
    if (adminSecret !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  } else if (
    req.headers.get("x-forwarded-for")?.trim() !== "127.0.0.1" &&
    !req.nextUrl.hostname?.endsWith(".local")
  ) {
    // Tanpa secret yang di-set, hanya izinkan localhost/localhost-name.
    // (Di production nanti admin auth diganti Sign in with Freebuff.)
    return NextResponse.json({ error: "Admin not enabled" }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    return NextResponse.json(
      { error: "File video wajib diunggah" },
      { status: 400 },
    );
  }

  // Validasi sederhana: hanya MP4.
  const name = (file.name ?? "").trim().toLowerCase();
  const type = (file.type ?? "").toLowerCase();
  if (!name.endsWith(".mp4") && !type.includes("video/mp4")) {
    return NextResponse.json(
      { error: "Hanya file MP4 yang diterima" },
      { status: 400 },
    );
  }

  // Video key unik dengan struktur folder seperti R2.
  const uuid = crypto.randomUUID();
  const videoKey = `uploads/${uuid}.mp4`;

  if (!isSafeMediaKey(videoKey)) {
    return NextResponse.json(
      { error: "Kunci media tidak valid" },
      { status: 500 },
    );
  }

  const targetDir = join(MEDIA_DIR, "uploads");
  const targetPath = join(targetDir, `${uuid}.mp4`);

  try {
    await mkdir(targetDir, { recursive: true });
    const bytes = await file.arrayBuffer();
    await writeFile(targetPath, Buffer.from(bytes));
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan berkas" },
      { status: 500 },
    );
  }

  return NextResponse.json({ videoKey, filename: file.name });
}
