"use client";

export type WatchProgress = {
  seconds: number;
  updatedAt: number;
  title: string;
  slug: string;
  posterKey?: string | null;
};

const key = (videoId: string) => `layar:progress:${videoId}`;

export function getProgress(videoId: string): WatchProgress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key(videoId));
    return raw ? (JSON.parse(raw) as WatchProgress) : null;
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
      const parsed = JSON.parse(raw) as WatchProgress;
      out.push({ videoId: k.replace("layar:progress:", ""), ...parsed });
    }
  } catch {
    return out;
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}
