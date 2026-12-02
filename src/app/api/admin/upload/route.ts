import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin";
import { isSafeMediaKey, putMediaObject } from "@/lib/media";

/**
 * Upload video dari panel admin ke R2 (binding `FILES`).
 * Kunci objek yang sama dipakai `GET /api/stream/[slug]` untuk melayani berkas.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  // Video key unik dengan struktur folder seperti objek R2.
  const uuid = crypto.randomUUID();
  const videoKey = `uploads/${uuid}.mp4`;

  if (!isSafeMediaKey(videoKey)) {
    return NextResponse.json(
      { error: "Kunci media tidak valid" },
      { status: 500 },
    );
  }

  try {
    await putMediaObject(videoKey, await file.arrayBuffer());
  } catch (err) {
    console.error("Upload failed:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan berkas" },
      { status: 500 },
    );
  }

  return NextResponse.json({ videoKey, filename: file.name });
}
