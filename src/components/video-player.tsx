"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { clearProgress, getProgress, saveProgress } from "@/lib/progress";

type Props = {
  videoId: string;
  slug: string;
  title: string;
  posterKey: string | null;
};

export function VideoPlayer({ videoId, slug, title, posterKey }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(0);
  const viewSent = useRef(false);
  const [resumed, setResumed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const onLoaded = () => {
      const saved = getProgress(videoId);
      if (saved && saved.seconds > 30 && saved.seconds < video.duration - 5) {
        video.currentTime = saved.seconds;
        setResumed(true);
      }
    };

    const onTime = () => {
      if (Math.abs(video.currentTime - lastSaved.current) < 5) return;
      lastSaved.current = video.currentTime;
      saveProgress(videoId, {
        seconds: video.currentTime,
        updatedAt: Date.now(),
        title,
        slug,
        posterKey,
      });
    };

    const onEnded = () => {
      clearProgress(videoId);
    };

    const onError = () => {
      toast.error("Video gagal dimuat. Coba lagi sebentar lagi.");
    };

    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);

    return () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
    };
  }, [videoId, title, slug, posterKey]);

  const onPlay = useCallback(() => {
    if (viewSent.current) return;
    viewSent.current = true;
    const sessionKey = `layar:viewed:${videoId}`;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
      sessionStorage.setItem(sessionKey, "1");
    } catch {
      /* ignore */
    }
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId }),
    }).catch(() => {});
  }, [videoId]);

  const restart = () => {
    const video = ref.current;
    if (!video) return;
    video.currentTime = 0;
    clearProgress(videoId);
    setResumed(false);
    void video.play();
  };

  return (
    <div className="relative">
      <div className="aspect-video w-full overflow-hidden bg-black">
        <video
          ref={ref}
          controls
          playsInline
          preload="metadata"
          poster={posterKey ? `/api/media/${posterKey}` : undefined}
          className="h-full w-full bg-black"
          onPlay={onPlay}
        >
          <source src={`/api/stream/${videoId}`} type="video/mp4" />
        </video>
      </div>
      {resumed ? (
        <button
          type="button"
          onClick={restart}
          className="absolute bottom-16 left-3 flex items-center gap-1.5 rounded-lg bg-black/70 px-3 py-2 text-xs font-medium text-text backdrop-blur transition-colors hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <RotateCcw className="size-3.5" />
          Mulai dari awal
        </button>
      ) : null}
    </div>
  );
}
