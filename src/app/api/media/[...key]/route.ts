import { NextRequest } from "next/server";
import { getObject } from "@/lib/storage";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ key: string[] }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const { key } = await ctx.params;
  const objectKey = key.join("/");
  if (objectKey.includes("..")) return new Response("Not found", { status: 404 });
  const obj = await getObject(objectKey);
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  headers.set("Content-Type", obj.contentType);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("Content-Length", String(obj.body.length));
  return new Response(new Uint8Array(obj.body), { status: 200, headers });
}
