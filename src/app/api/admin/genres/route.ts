import { NextRequest, NextResponse } from "next/server";
import { getAllGenres } from "@/db/queries";

function checkAdmin(req: NextRequest): NextResponse | null {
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
  return null;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const denied = checkAdmin(req);
  if (denied) return denied;

  const genres = await getAllGenres();
  return NextResponse.json({ genres });
}
