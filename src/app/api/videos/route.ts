import { NextRequest, NextResponse } from "next/server";
import { getLatest, searchVideos } from "@/db/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const genre = req.nextUrl.searchParams.get("genre")?.trim() || undefined;
  const videos = q || genre ? searchVideos(q, genre) : getLatest(40);
  return NextResponse.json({ videos });
}
