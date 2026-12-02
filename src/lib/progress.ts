"use client";

export type WatchProgress = {
  seconds: number;
  updatedAt: number;
  title: string;
  slug: string;
  posterKey?: string | null;
};

const key = (videoId: string) => `layar:progress:${videoId}`;

/** Entry lama/rusak di localStorage tidak boleh menjatuhkan UI. */
function parseProgress(raw: string): WatchProgress | null {
  try {
    const parsed = JSON.parse(raw) as Partial<WatchProgress> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.title !== "string" || typeof parsed.slug !== "string") return null;
    if (typeof parsed.seconds !== "number" || !Number.isFinite(parsed.seconds)) return null;
    return {
      seconds: parsed.seconds,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : 0,
      title: parsed.title,
      slug: parsed.slug,
      posterKey: typeof parsed.posterKey === "string" ? parsed.posterKey : null,
    };
  } catch {
    return null;
  }
}

export function getProgress(videoId: string): WatchProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key(videoId));
    return raw ? parseProgress(raw) : null;
  } catch {
    return null;
  }
}

export function saveProgress(videoId: string, data: WatchProgress) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key(videoId), JSON.stringify(data));
  } catch {
    /* storage full or unavailable */
  }
}

export function clearProgress(videoId: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key(videoId));
  } catch {
    /* ignore */
  }
}

export function getAllProgress(): Array<{ videoId: string } & WatchProgress> {
  if (typeof window === "undefined") return [];
  const out: Array<{ videoId: string } & WatchProgress> = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith("layar:progress:")) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const parsed = parseProgress(raw);
      if (!parsed) continue;
      out.push({ videoId: k.replace("layar:progress:", ""), ...parsed });
    }
  } catch {
    return out;
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}
