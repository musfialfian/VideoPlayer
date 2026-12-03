import fs from "node:fs/promises";
import path from "node:path";
import { getFiles } from "@/lib/cloudflare";

const LOCAL_DIR =
  process.env.LOCAL_UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET
  );
}

function r2Url(key: string): string {
  return `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${process.env.R2_BUCKET}/${key}`;
}

async function signedRequest(method: string, key: string, init?: RequestInit) {
  const { AwsClient } = await import("aws4fetch");
  const client = new AwsClient({
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    service: "s3",
    region: "auto",
  });
  return client.fetch(r2Url(key), { method, ...init });
}

function contentTypeFor(key: string): string {
  if (key.endsWith(".png")) return "image/png";
  if (key.endsWith(".webp")) return "image/webp";
  if (key.endsWith(".jpg") || key.endsWith(".jpeg")) return "image/jpeg";
  return "video/mp4";
}

function parseRange(
  range: string | undefined,
  total: number
): { start: number; end: number } | null {
  if (!range) return null;
  const match = /bytes=(\d*)-(\d*)/.exec(range);
  if (!match) return null;
  let start = match[1] ? parseInt(match[1], 10) : 0;
  let end = match[2] ? parseInt(match[2], 10) : total - 1;
  if (Number.isNaN(start)) start = 0;
  if (Number.isNaN(end) || end >= total) end = total - 1;
  if (start > end) start = 0;
  return { start, end };
}

export type ObjectResult = {
  body: Buffer;
  status: number;
  contentType: string;
  total: number;
  start: number;
  end: number;
};

export async function putObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  // Worker: tulis langsung ke binding R2 `FILES`.
  const files = await getFiles();
  if (files) {
    await files.put(key, new Uint8Array(body), {
      httpMetadata: { contentType },
    });
    return;
  }

  if (isR2Configured()) {
    const res = await signedRequest("PUT", key, {
      body: body as BodyInit,
      headers: { "Content-Type": contentType },
    });
    if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
    return;
  }

  const filePath = path.join(LOCAL_DIR, key);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, body);
}

export async function getObject(
  key: string,
  range?: string
): Promise<ObjectResult | null> {
  const contentType = contentTypeFor(key);

  // Worker: baca dari binding R2 `FILES`.
  const files = await getFiles();
  if (files) {
    const head = (await files.head(key)) as { size?: number } | null;
    const total = head?.size ?? 0;
    if (!total) return null;

    const slice = parseRange(range, total);
    const object = await files.get(
      key,
      slice ? { range: { offset: slice.start, length: slice.end - slice.start + 1 } } : undefined
    );
    if (!object) return null;

    const buffer = Buffer.from(await new Response(object.body).arrayBuffer());
    if (slice) {
      return {
        body: buffer,
        status: 206,
        contentType,
        total,
        start: slice.start,
        end: slice.end,
      };
    }
    return { body: buffer, status: 200, contentType, total, start: 0, end: total - 1 };
  }

  if (isR2Configured()) {
    const res = await signedRequest("GET", key, {
      headers: range ? { Range: range } : undefined,
    });
    if (!res.ok && res.status !== 206) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const total = Number(res.headers.get("content-length") ?? buf.length);
    let start = 0;
    let end = buf.length - 1;
    const cr = res.headers.get("content-range");
    if (cr) {
      const m = /bytes (\d+)-(\d+)\/(\d+)/.exec(cr);
      if (m) {
        start = Number(m[1]);
        end = Number(m[2]);
        return { body: buf, status: 206, contentType, total: Number(m[3]), start, end };
      }
    }
    return { body: buf, status: res.status, contentType, total, start, end };
  }

  const filePath = path.join(LOCAL_DIR, key);
  let stat;
  try {
    stat = await fs.stat(filePath);
  } catch {
    return null;
  }
  const total = stat.size;
  const data = await fs.readFile(filePath);

  const slice = parseRange(range, total);
  if (slice) {
    const chunk = data.subarray(slice.start, slice.end + 1);
    return {
      body: chunk,
      status: 206,
      contentType,
      total,
      start: slice.start,
      end: slice.end,
    };
  }

  return { body: data, status: 200, contentType, total, start: 0, end: total - 1 };
}

export async function deleteObject(key: string): Promise<void> {
  if (!key) return;

  const files = await getFiles();
  if (files) {
    await files.delete(key);
    return;
  }

  if (isR2Configured()) {
    await signedRequest("DELETE", key);
    return;
  }

  try {
    await fs.unlink(path.join(LOCAL_DIR, key));
  } catch {
    /* already gone */
  }
}
