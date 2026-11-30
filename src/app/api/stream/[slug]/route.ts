import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { getVideoBySlug } from "@/db/queries";
import {
  mediaFileSize,
  mediaPublicUrl,
  resolveMediaPath,
} from "@/lib/media";

/**
 * Menyajikan berkas video per slug dengan dukungan HTTP Range, supaya pemutar
 * bisa melompat ke tengah video tanpa mengunduh seluruh berkas.
 *
 * Sumber berkas:
 * - `R2_PUBLIC_BASE_URL` terisi → dialihkan ke URL objek R2 (Stage 5).
 * - Selain itu dibaca dari `.data/media/<video_key>` (pengembangan lokal).
 */

type RouteContext = { params: Promise<{ slug: string }> };

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function rangeNotSatisfiable(size: number) {
  return new Response(null, {
    status: 416,
    headers: { "Content-Range": `bytes */${size}` },
  });
}

function toWebStream(filePath: string, start?: number, end?: number) {
  const nodeStream =
    start === undefined
      ? createReadStream(filePath)
      : createReadStream(filePath, { start, end });

  return Readable.toWeb(nodeStream) as unknown as ReadableStream<Uint8Array>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);

  if (!video?.videoKey) {
    return jsonError("Video tidak ditemukan", 404);
  }

  const remoteUrl = mediaPublicUrl(video.videoKey);
  if (remoteUrl) {
    return Response.redirect(remoteUrl, 302);
  }

  const filePath = resolveMediaPath(video.videoKey);
  const size = mediaFileSize(video.videoKey);

  if (!filePath || size === null) {
    return jsonError("Berkas video belum tersedia", 404);
  }

  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=0, must-revalidate",
  });

  const range = request.headers.get("range");
  if (!range) {
    headers.set("Content-Length", String(size));
    return new Response(toWebStream(filePath), { status: 200, headers });
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!match) return rangeNotSatisfiable(size);

  const [, rawStart, rawEnd] = match;
  let start: number;
  let end: number;

  if (rawStart === "") {
    // Bentuk sufiks: "bytes=-500" berarti 500 byte terakhir.
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) {
      return rangeNotSatisfiable(size);
    }
    start = Math.max(size - suffix, 0);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Number(rawEnd);

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start > end ||
      start >= size
    ) {
      return rangeNotSatisfiable(size);
    }

    end = Math.min(end, size - 1);
  }

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));

  return new Response(toWebStream(filePath, start, end), {
    status: 206,
    headers,
  });
}
