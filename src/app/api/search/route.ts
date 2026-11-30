import { NextRequest, NextResponse } from "next/server";
import { searchVideos } from "@/db/queries";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("q") ?? "";
  const genre = searchParams.get("genre") ?? "";

  const results = await searchVideos(query, genre || undefined);

  return NextResponse.json({ results });
}
