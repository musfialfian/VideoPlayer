"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Star,
  VideoOff,
  X,
} from "lucide-react";
import { PosterArt } from "@/components/poster-art";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MIN_RESUME_SECONDS,
  clearPlayback,
  formatClock,
  getPlaybackSnapshot,
  isResumable,
  savePlayback,
  subscribePlayback,
} from "@/lib/playback";
import { formatDuration } from "@/lib/utils";

const SKIP_SECONDS = 10;
const NOTICE_MS = 4000;

/**
 * Pemutar video + tombol putar/lanjut tonton.
 *
 * Progres disimpan di perangkat setiap ~5 detik sekali (dan saat jeda/tutup),
 * lalu ditawarkan lagi sebagai "Lanjut tonton" ketika film ini dibuka kembali.
 */
export function WatchPlayer({
  slug,
  title,
  year,
  rating,
  genres,
  durationMinutes,
  playable,
}: {
  slug: string;
  title: string;
  year: number;
  rating: number;
  genres: string[];
  /** Durasi dari katalog, dalam menit. */
  durationMinutes: number;
  /** False kalau berkas video untuk judul ini belum tersedia. */
  playable: boolean;
}) {
  const router = useRouter();
  const shellRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pendingSeekRef = useRef<number | null>(null);
  const lastSavedRef = useRef(0);
  // Satu tab hanya mengirim satu tayangan; server tetap men-dedupe per 30 menit.
  const countedRef = useRef(false);

  const [started, setStarted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  // Progres hanya ada di perangkat. Snapshot kosong dipakai saat render server,
  // lalu diganti data perangkat setelah hidrasi.
  const storedResume = useSyncExternalStore(
    subscribePlayback,
    () => getPlaybackSnapshot(slug),
    () => null,
  );
  const resume = isResumable(storedResume) ? storedResume : null;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === shellRef.current);

    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const persist = useCallback(
    (force = false) => {
      const element = videoRef.current;
      if (!element) return;

      const position = element.currentTime;
      if (!Number.isFinite(position) || position < MIN_RESUME_SECONDS) return;
      if (!force && Math.abs(position - lastSavedRef.current) < 5) return;

      lastSavedRef.current = position;
      savePlayback({
        slug,
        title,
        position,
        duration: Number.isFinite(element.duration) ? element.duration : 0,
      });
    },
    [slug, title],
  );

  // Simpan juga saat tab disembunyikan atau halaman ditinggalkan.
  useEffect(() => {
    const handler = () => persist(true);
    document.addEventListener("visibilitychange", handler);
    window.addEventListener("pagehide", handler);

    return () => {
      document.removeEventListener("visibilitychange", handler);
      window.removeEventListener("pagehide", handler);
    };
  }, [persist]);

  const reportView = useCallback(() => {
    if (countedRef.current) return;
    countedRef.current = true;

    void fetch(`/api/views/${slug}`, { method: "POST" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data: { counted?: boolean } | null) => {
        // Angka di halaman Info berasal dari server; muat ulang hanya bila
        // tayangan ini benar-benar menambah hitungan.
        if (data?.counted) router.refresh();
      })
      .catch(() => {
        // Jaringan putus: percobaan berikutnya (saat putar lagi) boleh mencatat.
        countedRef.current = false;
      });
  }, [router, slug]);

  const start = useCallback(
    (from: number | null, scroll = false) => {
      if (!playable) return;

      pendingSeekRef.current = from && from > 0 ? from : null;
      setFailed(false);
      setStarted(true);

      if (from && from > 0) {
        setNotice(`Melanjutkan dari ${formatClock(from)}`);
      }

      if (scroll) {
        shellRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [playable],
  );

  const handleLoadedMetadata = () => {
    const element = videoRef.current;
    if (!element) return;

    if (Number.isFinite(element.duration)) setDuration(element.duration);

    const target = pendingSeekRef.current;
    pendingSeekRef.current = null;

    if (target && element.duration && target < element.duration - 2) {
      element.currentTime = target;
      setCurrentTime(target);
    }

    void element.play().catch(() => setPlaying(false));
  };

  const togglePlay = useCallback(() => {
    const element = videoRef.current;
    if (!element) return;

    if (element.ended) element.currentTime = 0;

    if (element.paused) {
      void element.play().catch(() => setPlaying(false));
    } else {
      element.pause();
    }
  }, []);

  const seekTo = useCallback((seconds: number) => {
    const element = videoRef.current;
    if (!element) return;

    const total = Number.isFinite(element.duration) ? element.duration : 0;
    const next = Math.min(Math.max(seconds, 0), total || 0);

    element.currentTime = next;
    setCurrentTime(next);
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const element = videoRef.current;
      if (!element) return;
      seekTo(element.currentTime + delta);
    },
    [seekTo],
  );

  const toggleFullscreen = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;

    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }

    void shell
      .requestFullscreen?.()
      .catch(() => setNotice("Layar penuh tidak didukung browser ini."));
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLVideoElement>) => {
    const key = event.key.toLowerCase();

    if (event.key === " " || key === "k") {
      event.preventDefault();
      togglePlay();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      seekBy(-SKIP_SECONDS);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      seekBy(SKIP_SECONDS);
    } else if (key === "f") {
      event.preventDefault();
      toggleFullscreen();
    }
  };

  const retry = () => {
    pendingSeekRef.current = currentTime > 0 ? currentTime : null;
    setFailed(false);
    setBuffering(false);
    setAttempt((value) => value + 1);
  };

  const resumePosition = resume?.position ?? 0;
  const resumePercent =
    resume && resume.duration > 0
      ? Math.min(100, Math.round((resume.position / resume.duration) * 100))
      : 0;

  return (
    <>
      <div
        ref={shellRef}
        className="relative aspect-video w-full overflow-hidden bg-black"
      >
        {started ? (
          <>
            <video
              key={attempt}
              ref={videoRef}
              src={`/api/stream/${slug}`}
              className="size-full bg-black object-contain"
              playsInline
              preload="metadata"
              tabIndex={0}
              aria-label={`Pemutar video ${title}`}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={() => {
                const element = videoRef.current;
                if (!element) return;
                setCurrentTime(element.currentTime);
                persist();
              }}
              onPlay={() => {
                setPlaying(true);
                reportView();
              }}
              onPause={() => {
                setPlaying(false);
                persist(true);
              }}
              onWaiting={() => setBuffering(true)}
              onPlaying={() => setBuffering(false)}
              onCanPlay={() => setBuffering(false)}
              onSeeking={() => setBuffering(true)}
              onSeeked={() => setBuffering(false)}
              onEnded={() => {
                setPlaying(false);
                setBuffering(false);
                lastSavedRef.current = 0;
                clearPlayback(slug);
              }}
              onError={() => {
                setFailed(true);
                setPlaying(false);
                setBuffering(false);
              }}
              onClick={togglePlay}
              onKeyDown={handleKeyDown}
            />

            {buffering && !failed ? (
              <LoaderCircle
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 animate-spin text-white/80"
              />
            ) : null}

            {failed ? (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-1.5 bg-black/85 px-6 text-center">
                <VideoOff className="size-6 text-error" strokeWidth={1.8} />
                <p className="text-[13px] font-semibold text-white">
                  Video gagal diputar
                </p>
                <p className="text-[11px] leading-relaxed text-white/60">
                  Periksa koneksi, lalu coba lagi.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-1.5"
                  onClick={retry}
                >
                  Coba lagi
                </Button>
              </div>
            ) : null}

            <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3 pb-2 pt-10">
              <input
                type="range"
                min={0}
                max={duration > 0 ? duration : 1}
                step={0.1}
                value={Math.min(currentTime, duration > 0 ? duration : 1)}
                onChange={(event) => seekTo(Number(event.target.value))}
                aria-label="Posisi tontonan"
                className="block h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/25 accent-accent"
              />

              <div className="mt-1 flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "Jeda" : "Putar"}
                  className="flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 active:scale-95 disabled:opacity-40"
                >
                  {playing ? (
                    <Pause className="size-5 fill-current" />
                  ) : (
                    <Play className="size-5 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(-SKIP_SECONDS)}
                  aria-label={`Mundur ${SKIP_SECONDS} detik`}
                  className="flex size-11 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95 disabled:opacity-40"
                >
                  <RotateCcw className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekBy(SKIP_SECONDS)}
                  aria-label={`Maju ${SKIP_SECONDS} detik`}
                  className="flex size-11 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95 disabled:opacity-40"
                >
                  <RotateCw className="size-4" />
                </button>

                <span className="ml-1 text-[11px] font-semibold tabular-nums text-white/85">
                  {formatClock(currentTime)}
                  <span className="px-0.5 text-white/40">/</span>
                  {formatClock(duration)}
                </span>

                <span className="flex-1" />

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={
                    fullscreen ? "Keluar dari layar penuh" : "Layar penuh"
                  }
                  className="flex size-11 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white active:scale-95"
                >
                  {fullscreen ? (
                    <Minimize className="size-4" />
                  ) : (
                    <Maximize className="size-4" />
                  )}
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <PosterArt seed={slug} title={title} variant="backdrop" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/50" />

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => start(resumePosition || null)}
                disabled={!playable}
                className="flex size-16 items-center justify-center rounded-full border border-white/25 bg-accent/90 text-white shadow-card transition-[background-color,transform,opacity] duration-150 hover:bg-accent-hover active:scale-95 disabled:cursor-not-allowed disabled:border-line disabled:bg-elevated disabled:text-muted disabled:opacity-90"
              >
                {playable ? (
                  <Play className="size-6 fill-current" />
                ) : (
                  <VideoOff className="size-6" strokeWidth={1.8} />
                )}
              </button>

              <span className="px-6 text-center text-[12px] font-semibold text-white/90">
                {playable
                  ? resume
                    ? `Lanjut tonton · ${formatClock(resume.position)}`
                    : "Putar"
                  : "Video belum tersedia"}
              </span>
            </div>

            {resume ? (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                <div
                  className="h-full bg-accent"
                  style={{ width: `${resumePercent}%` }}
                />
              </div>
            ) : null}
          </>
        )}

        {notice ? (
          <div className="absolute left-14 right-3 top-3 z-30 flex items-center justify-between gap-2 rounded-control border border-white/15 bg-black/75 px-3 py-1.5 backdrop-blur">
            <p className="text-[11px] font-medium text-white/85">{notice}</p>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white active:scale-95"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ) : null}

        {fullscreen ? null : (
          <Link
            href="/"
            aria-label="Kembali ke beranda"
            className="absolute left-3 top-3 z-20 flex size-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition-colors hover:bg-black/75 active:scale-95"
          >
            <ArrowLeft className="size-4" />
          </Link>
        )}
      </div>

      <div className="px-4 pt-4">
        <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-fg">
          {title}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge tone="gold">
            <Star className="size-2.5 fill-current" />
            {rating.toFixed(1)}
          </Badge>
          <Badge tone="outline">{year}</Badge>
          <Badge tone="outline">{formatDuration(durationMinutes)}</Badge>
          {genres.slice(0, 3).map((genre) => (
            <Badge key={genre} tone="accent">
              {genre}
            </Badge>
          ))}
        </div>

        <div className="mt-4 flex items-stretch gap-2">
          <Button
            size="lg"
            className="flex-1"
            disabled={!playable}
            onClick={() => start(resumePosition || null, true)}
          >
            <Play className="size-4 fill-current" />
            {resume
              ? `Lanjut tonton · ${formatClock(resume.position)}`
              : "Putar"}
          </Button>

          {resume && playable ? (
            <Button
              variant="secondary"
              size="lg"
              onClick={() => start(null, true)}
              aria-label="Putar dari awal"
            >
              <RotateCcw className="size-4" />
              Awal
            </Button>
          ) : null}
        </div>

        <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">
          {playable
            ? "Progres tontonan tersimpan otomatis di perangkat ini."
            : "Berkas video untuk judul ini belum diunggah."}
        </p>
      </div>
    </>
  );
}
