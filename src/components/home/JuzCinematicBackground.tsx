"use client";

import { useEffect, useRef, useState } from "react";
import { getJuzVideoPath } from "@/lib/data/quranJuzVideos";
import { mediaUrl } from "@/lib/media";
import { useClipSrc } from "@/lib/useClipSrc";

interface JuzCinematicBackgroundProps {
  juzNumber: number;
  isPlaying?: boolean;
}

export function JuzCinematicBackground({
  juzNumber,
  isPlaying = false,
}: JuzCinematicBackgroundProps) {
  const rawVideo = getJuzVideoPath(juzNumber);
  const videoSrc = rawVideo ? mediaUrl(rawVideo) : null;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const { src: playableSrc, onError: handleVideoError } = useClipSrc(videoSrc, () => setHasError(true));

  useEffect(() => {
    setVideoLoaded(false);
    setHasError(false);
  }, [videoSrc]);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || hasError) return;

    if (isPlaying && !document.hidden) {
      video.play().catch(() => {
        /* autoplay handled */
      });
    } else {
      video.pause();
    }
  }, [isPlaying, hasError, videoLoaded, playableSrc]);

  useEffect(() => {
    const onVisibility = () => {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) video.pause();
      else if (isPlayingRef.current) video.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (!videoSrc || hasError) {
    return null;
  }

  return (
    // NOTE: no opaque background here — the identical bespoke Juz artwork is rendered
    // directly behind this layer (see ImmersiveBackground). Keeping this layer transparent
    // lets that still fill the ~8ms decode gap at every loop seek, so the loop wrap no
    // longer flashes black.
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {playableSrc && (
        <video
          ref={videoRef}
          src={playableSrc}
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload={isPlaying ? "auto" : "metadata"}
          onCanPlay={() => setVideoLoaded(true)}
          onError={handleVideoError}
          className={`h-full w-full object-cover object-center transition-opacity duration-700 ease-in-out ${
            videoLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
      {/* Atmospheric Contrast Overlay */}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/15 to-black/45 pointer-events-none" />
      {/* Video scrim — same as SurahCinematicBackground: keeps the compressed clip subtle. */}
      <div className="absolute inset-0 z-10 bg-black/20 pointer-events-none" />
    </div>
  );
}
