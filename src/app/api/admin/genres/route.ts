import { NextRequest, NextResponse } from "next/server";
import { getAllGenres } from "@/db/queries";
import { isAdminRequest } from "@/lib/admin";

export async function GET(req: NextRequest): Promise<NextResponse> {
  if (!(await isAdminRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const genres = await getAllGenres();
  return NextResponse.json({ genres });
}
