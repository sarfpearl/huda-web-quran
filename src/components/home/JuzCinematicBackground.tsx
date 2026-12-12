"use client";

import { useEffect, useRef, useState } from "react";
import { getJuzVideoPath } from "@/lib/data/quranJuzVideos";
import { mediaUrl } from "@/lib/media";

interface JuzCinematicBackgroundProps {
  juzNumber: number;
  isPlaying?: boolean;
  /** The clip can play (once per clip): "Play video" stops loading. */
  onFirstFrame?: () => void;
  /** The clip failed to load (the Juz artwork behind stays). */
  onVideoError?: () => void;
  /** "Play video" tapped: load fully even while paused; first frame = ready. */
  eager?: boolean;
}

export function JuzCinematicBackground({
  juzNumber,
  isPlaying = false,
  onFirstFrame,
  onVideoError,
  eager = false,
}: JuzCinematicBackgroundProps) {
  const markLoaded = () => {
    if (!videoLoaded) onFirstFrame?.();
    setVideoLoaded(true);
  };
  const rawVideo = getJuzVideoPath(juzNumber);
  const videoSrc = rawVideo ? mediaUrl(rawVideo) : null;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setVideoLoaded(false);
    setHasError(false);
  }, [videoSrc]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || hasError) return;

    if (isPlaying) {
      video.play().catch(() => {
        /* autoplay handled */
      });
    } else {
      video.pause();
    }
  }, [isPlaying, hasError, videoLoaded]);

  if (!videoSrc || hasError) {
    return null;
  }

  return (
    // NOTE: no opaque background here — the identical bespoke Juz artwork is rendered
    // directly behind this layer (see ImmersiveBackground). Keeping this layer transparent
    // lets that still fill the ~8ms decode gap at every loop seek, so the loop wrap no
    // longer flashes black.
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      <video
        ref={videoRef}
        src={videoSrc}
        loop
        muted
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        // Paused: just the first frame's worth; fully once playing (as Surah clips).
        preload={isPlaying || eager ? "auto" : "metadata"}
        onCanPlay={markLoaded}
        onLoadedData={() => eager && markLoaded()}
        onError={() => {
          setHasError(true);
          onVideoError?.();
        }}
        className={`h-full w-full object-cover object-center transition-opacity duration-700 ease-in-out ${
          videoLoaded ? "opacity-100" : "opacity-0"
        }`}
      />
      {/* Atmospheric Contrast Overlay */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/15 to-black/45 pointer-events-none" />
      {/* Video scrim — same as SurahCinematicBackground: keeps the compressed clip subtle. */}
      <div className="absolute inset-0 z-10 bg-black/20 pointer-events-none" />
    </div>
  );
}
