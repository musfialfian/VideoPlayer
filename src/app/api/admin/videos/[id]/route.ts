import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { videos, videoGenres } from "@/db/schema";
import { updateVideo } from "@/db/queries";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  req: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {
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
    return NextResponse.json({ error: "Admin not enabled" }, { status: 403 });
  }

  const { id } = await params;
  const numericId = parseInt(id, 10);
  if (isNaN(numericId) || numericId < 1) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  const existing = await db
    .select({ id: videos.id, slug: videos.slug })
    .from(videos)
    .where(eq(videos.id, numericId))
    .limit(1);

  if (existing.length === 0) {
    return NextResponse.json({ error: "Film tidak ditemukan" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({})) as Record<string, unknown>;

  const patch: Parameters<typeof updateVideo>[1] = {};

  if (body.title !== undefined) patch.title = body.title as string;
  if (body.slug !== undefined) patch.slug = body.slug as string;
  if (body.synopsis !== undefined) patch.synopsis = body.synopsis as string;
  if (body.year !== undefined) patch.year = body.year as number;
  if (body.durationSeconds !== undefined)
    patch.durationSeconds = body.durationSeconds as number;
  if (body.rating !== undefined) patch.rating = body.rating as number;
  if (body.videoKey !== undefined) patch.videoKey = body.videoKey as string | null;
  if (body.status !== undefined) patch.status = body.status as string;
  if (body.isFeatured !== undefined) patch.isFeatured = body.isFeatured as boolean;
  if (body.genreIds !== undefined)
    patch.genreIds = body.genreIds as number[];

  await updateVideo(numericId, patch);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: RouteParams,
): Promise<NextResponse> {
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
    return NextResponse.json({ error: "Admin not enabled" }, { status: 403 });
  }

  const { id } = await params;
  const numericId = parseInt(id, 10);
  if (isNaN(numericId) || numericId < 1) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  await db.delete(videoGenres).where(eq(videoGenres.videoId, numericId));
  await db.delete(videos).where(eq(videos.id, numericId));

  return NextResponse.json({ ok: true });
}
