import { NextRequest } from "next/server";
import { getVideoFileKey } from "@/db/queries";
import { getObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function respond(req: NextRequest, ctx: Ctx, withBody: boolean) {
  const { id } = await ctx.params;
  const file = await getVideoFileKey(id);
  if (!file) return new Response("Not found", { status: 404 });

  const range = req.headers.get("range") ?? undefined;
  const obj = await getObject(file.videoKey, range);
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  headers.set("Content-Type", obj.contentType);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "private, no-store");

  if (obj.status === 206) {
    headers.set("Content-Range", `bytes ${obj.start}-${obj.end}/${obj.total}`);
    headers.set("Content-Length", String(obj.body.length));
    return new Response(withBody ? new Uint8Array(obj.body) : null, { status: 206, headers });
  }

  headers.set("Content-Length", String(obj.total));
  return new Response(withBody ? new Uint8Array(obj.body) : null, { status: 200, headers });
}

export async function GET(req: NextRequest, ctx: Ctx) {
  return respond(req, ctx, true);
}

export async function HEAD(req: NextRequest, ctx: Ctx) {
  return respond(req, ctx, false);
}
