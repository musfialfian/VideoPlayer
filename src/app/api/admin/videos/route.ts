import { NextRequest, NextResponse } from "next/server";
import { getAdminVideos, createVideo } from "@/db/queries";
import { isAdminRequest } from "@/lib/admin";

export async function GET(req: NextRequest): Promise<NextResponse> {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const videos = await getAdminVideos();
  return NextResponse.json({ videos });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const data = {
    slug: body.slug as string,
    title: body.title as string,
    synopsis: body.synopsis as string | undefined,
    year: body.year as number | undefined,
    durationSeconds: body.durationSeconds as number | undefined,
    rating: body.rating as number | undefined,
    videoKey: body.videoKey as string | null | undefined,
    genreIds: body.genreIds as number[] | undefined,
    isFeatured: body.isFeatured as boolean | undefined,
    status: body.status as string | undefined,
  };

  if (!data.slug || !data.title) {
    return NextResponse.json(
      { error: "Judul dan slug wajib diisi" },
      { status: 400 },
    );
  }

  const id = await createVideo(data);
  return NextResponse.json({ id, ok: true });
}
