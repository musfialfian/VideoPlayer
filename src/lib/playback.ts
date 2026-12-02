/**
 * Progres tontonan per judul.
 *
 * Katalog publik tidak memakai akun (Fase 1B), jadi posisi tonton disimpan di
 * perangkat lewat `localStorage` — satu entri per slug video. Semua fungsi di
 * sini aman dipanggil dari browser maupun saat render server (mengembalikan
 * kosong di server).
 */

export type PlaybackEntry = {
  slug: string;
  title: string;
  /** Posisi terakhir, dalam detik. */
  position: number;
  /** Durasi total video, dalam detik; 0 kalau metadata belum terbaca. */
  duration: number;
  /** Milidetik sejak epoch — dipakai untuk urutan "Lanjut Nonton". */
  updatedAt: number;
};

const STORAGE_KEY = "layar:progress:v1";

/** Di bawah ini belum layak ditawarkan sebagai "lanjut tonton". */
export const MIN_RESUME_SECONDS = 5;

/** Sisa tayangan di bawah 5% dianggap sudah selesai. */
const COMPLETE_RATIO = 0.95;

/** Batas entri agar penyimpanan tetap kecil. */
const MAX_ENTRIES = 30;

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    // Mode privat atau penyimpanan diblokir browser.
    return null;
  }
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function readPlaybackMap(): Record<string, PlaybackEntry> {
  const store = storage();
  if (!store) return {};

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return {};

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const entries: Record<string, PlaybackEntry> = {};
    for (const [slug, value] of Object.entries(parsed)) {
      if (!value || typeof value !== "object") continue;

      const entry = value as Partial<PlaybackEntry>;
      if (!isString(entry.title) || !isFiniteNumber(entry.position)) continue;

      entries[slug] = {
        slug,
        title: entry.title,
        position: entry.position,
        duration: isFiniteNumber(entry.duration) ? entry.duration : 0,
        updatedAt: isFiniteNumber(entry.updatedAt) ? entry.updatedAt : 0,
      };
    }

    return entries;
  } catch {
    return {};
  }
}

export const PLAYBACK_EVENT = "layar:playback";

function notifyPlaybackChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PLAYBACK_EVENT));
}

/** Berlangganan perubahan progres, termasuk perubahan dari tab lain. */
export function subscribePlayback(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("storage", onChange);
  window.addEventListener(PLAYBACK_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(PLAYBACK_EVENT, onChange);
  };
}

function writePlaybackMap(entries: Record<string, PlaybackEntry>) {
  const store = storage();
  if (!store) return;

  try {
    store.setItem(STORAGE_KEY, JSON.stringify(entries));
    notifyPlaybackChanged();
  } catch {
    // Kuota penuh: progres dilewati, pemutaran tetap berjalan.
  }
}

export function readPlayback(slug: string): PlaybackEntry | null {
  return readPlaybackMap()[slug] ?? null;
}

export function savePlayback(entry: Omit<PlaybackEntry, "updatedAt">): void {
  if (!storage()) return;
  if (!isFiniteNumber(entry.position) || entry.position < MIN_RESUME_SECONDS) {
    return;
  }

  const entries = readPlaybackMap();
  entries[entry.slug] = { ...entry, updatedAt: Date.now() };

  const kept = Object.values(entries)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_ENTRIES);

  writePlaybackMap(Object.fromEntries(kept.map((item) => [item.slug, item])));
}

export function clearPlayback(slug: string): void {
  if (!storage()) return;

  const entries = readPlaybackMap();
  if (!(slug in entries)) return;

  delete entries[slug];
  writePlaybackMap(entries);
}

export function isResumable(entry: PlaybackEntry | null): entry is PlaybackEntry {
  if (!entry) return false;
  if (entry.position < MIN_RESUME_SECONDS) return false;
  if (entry.duration <= 0) return true;
  return entry.position / entry.duration < COMPLETE_RATIO;
}

/** Baris "Lanjut Nonton" di Beranda: yang paling baru ditonton lebih dulu. */
export function listContinueWatching(limit = 8): PlaybackEntry[] {
  return Object.values(readPlaybackMap())
    .filter((entry) => isResumable(entry))
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit);
}

export const EMPTY_PLAYBACK: PlaybackEntry[] = [];

// Snapshot stabil untuk useSyncExternalStore: nilainya hanya berubah saat isi
// localStorage benar-benar berubah, sehingga React tidak berputar terus.
let entrySnapshotRaw = "";
let entrySnapshotMap: Record<string, PlaybackEntry> = {};
let continueSnapshotRaw = "";
let continueSnapshot: PlaybackEntry[] = EMPTY_PLAYBACK;

export function getPlaybackSnapshot(slug: string): PlaybackEntry | null {
  const raw = storage()?.getItem(STORAGE_KEY) ?? "";
  if (raw !== entrySnapshotRaw) {
    entrySnapshotRaw = raw;
    entrySnapshotMap = readPlaybackMap();
  }
  return entrySnapshotMap[slug] ?? null;
}

export function getContinueWatchingSnapshot(): PlaybackEntry[] {
  const raw = storage()?.getItem(STORAGE_KEY) ?? "";
  if (raw !== continueSnapshotRaw) {
    continueSnapshotRaw = raw;
    continueSnapshot = listContinueWatching(8);
  }
  return continueSnapshot;
}

export function playbackPercent(entry: PlaybackEntry): number {
  if (entry.duration <= 0) return 0;
  const percent = Math.round((entry.position / entry.duration) * 100);
  return Math.min(100, Math.max(0, percent));
}

/** 83 -> "1:23", 3723 -> "1:02:03" */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(
    0,
    Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0),
  );
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`;
}
