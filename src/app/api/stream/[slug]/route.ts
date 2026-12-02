import type { NextRequest } from "next/server";
import { getVideoBySlug } from "@/db/queries";
import { getMediaObject, mediaObjectSize, mediaPublicUrl } from "@/lib/media";

/**
 * Menyajikan berkas video per slug dari R2 dengan dukungan HTTP Range, supaya
 * pemutar bisa melompat ke tengah video tanpa mengunduh seluruh berkas.
 *
 * Kalau `R2_PUBLIC_BASE_URL` diatur, request dialihkan (302) ke URL objek R2.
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

export async function GET(request: NextRequest, { params }: RouteContext) {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);

  if (!video?.videoKey) {
    return jsonError("Video tidak ditemukan", 404);
  }

  const remoteUrl = await mediaPublicUrl(video.videoKey);
  if (remoteUrl) {
    return Response.redirect(remoteUrl, 302);
  }

  const size = await mediaObjectSize(video.videoKey);
  if (size === null) {
    return jsonError("Berkas video belum tersedia", 404);
  }

  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=0, must-revalidate",
  });

  const range = request.headers.get("range");
  if (!range) {
    const object = await getMediaObject(video.videoKey);
    if (!object) return jsonError("Berkas video belum tersedia", 404);

    headers.set("Content-Length", String(size));
    return new Response(object.body, { status: 200, headers });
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
    end = rawEnd === "" ? size - 1 : Math.min(Number(rawEnd), size - 1);

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start > end ||
      start >= size
    ) {
      return rangeNotSatisfiable(size);
    }
  }

  const object = await getMediaObject(video.videoKey, {
    offset: start,
    length: end - start + 1,
  });

  if (!object) {
    return jsonError("Berkas video belum tersedia", 404);
  }

  const offset = object.range?.offset ?? start;
  const length = object.range?.length ?? end - start + 1;

  headers.set(
    "Content-Range",
    `bytes ${offset}-${offset + length - 1}/${size}`,
  );
  headers.set("Content-Length", String(length));
  if (object.httpEtag) headers.set("ETag", object.httpEtag);

  return new Response(object.body, { status: 206, headers });
}
