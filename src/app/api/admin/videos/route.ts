import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteVideo, getVideoFileKey, isVideoKeyShared, setFeatured } from "@/db/queries";
import { deleteObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== "string" || typeof body.featured !== "boolean") {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  await setFeatured(body.id, body.featured);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== "string") {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 });
  }
  const files = await getVideoFileKey(body.id);
  if (!files) {
    return NextResponse.json({ error: "Video tidak ditemukan" }, { status: 404 });
  }
  const shared = await isVideoKeyShared(files.videoKey, body.id);
  await deleteVideo(body.id);
  await Promise.all([
    shared ? Promise.resolve() : deleteObject(files.videoKey),
    files.posterKey ? deleteObject(files.posterKey) : Promise.resolve(),
    files.backdropKey ? deleteObject(files.backdropKey) : Promise.resolve(),
  ]);
  return NextResponse.json({ ok: true });
}
