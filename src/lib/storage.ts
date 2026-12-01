import fs from "node:fs/promises";
import path from "node:path";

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

export async function getObject(key: string, range?: string): Promise<ObjectResult | null> {
  const contentType = contentTypeFor(key);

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

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      let start = match[1] ? parseInt(match[1], 10) : 0;
      let end = match[2] ? parseInt(match[2], 10) : total - 1;
      if (Number.isNaN(start)) start = 0;
      if (Number.isNaN(end) || end >= total) end = total - 1;
      if (start > end) start = 0;
      const chunk = data.subarray(start, end + 1);
      return { body: chunk, status: 206, contentType, total, start, end };
    }
  }

  return { body: data, status: 200, contentType, total, start: 0, end: total - 1 };
}

export async function deleteObject(key: string): Promise<void> {
  if (!key) return;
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
