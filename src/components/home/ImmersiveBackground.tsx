"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { SurahCinematicBackground, resolveSurahClip } from "./SurahCinematicBackground";
import { JuzCinematicBackground } from "./JuzCinematicBackground";
import { quranImageUrl } from "@/lib/data/service";
import { mediaUrl } from "@/lib/media";
import { refreshBackdrops } from "@/lib/refreshBackdrops";
import { hideBrokenImage } from "@/lib/brokenImage";

interface ImmersiveBackgroundProps {
  categorySlug: string;
  activeSurahNumber?: number | null;
  activeJuzNumber?: number | null;
  /** The Juz's current Surah + Ayah: the Juz reuses that Surah's clips. */
  juzSurahNumber?: number | null;
  juzAyahNumber?: number | null;
  ayahNumber?: number | null;
  videoSrc?: string | null;
  currentTime?: number;
  duration?: number;
  isPlaying?: boolean;
  visualMode?: "video" | "image";
  /** The Surah / Juz clip can play ("Play video" stops loading). */
  onFirstFrame?: () => void;
  /** The Surah / Juz clip failed to load. */
  onVideoError?: () => void;
  /** "Play video" tapped on this page: load the clip now, even while paused. */
  eagerVideo?: boolean;
}

/**
 * The still replacing a playing video (mobile data, REQ-006): a 200 ms fade
 * in instead of a cut; none with Reduce Motion. Same size and crop as the
 * video, so nothing on the page moves.
 */
function FadeFromVideo({ active, children }: { active: boolean; children: ReactNode }) {
  const [shown, setShown] = useState(!active);
  useEffect(() => {
    if (shown) return;
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, [shown]);
  return (
    <div
      className={`absolute inset-0 transition-opacity duration-200 ease-out motion-reduce:transition-none ${
        shown ? "opacity-100" : "opacity-0"
      }`}
    >
      {children}
    </div>
  );
}

export function ImmersiveBackground({
  categorySlug,
  activeSurahNumber,
  activeJuzNumber = null,
  juzSurahNumber = null,
  juzAyahNumber = null,
  ayahNumber = null,
  videoSrc = null,
  currentTime = 0,
  duration = 0,
  isPlaying = false,
  visualMode = "video",
  onFirstFrame,
  onVideoError,
  eagerVideo = false,
}: ImmersiveBackgroundProps) {
  const [mounted, setMounted] = useState(false);
  // Video → image on the same page (the connection turned metered): fade.
  const lastModeRef = useRef(visualMode);
  const fromVideo = lastModeRef.current === "video" && visualMode === "image";
  useEffect(() => {
    lastModeRef.current = visualMode;
  }, [visualMode]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // iOS Safari: glass (backdrop-filter) over the scene can keep a backdrop
  // captured before the scene painted — dark, flat panels until a repaint.
  // Recapture after the scene (image, video or category art) settles; also on
  // every change of scene or image/video mode. See refreshBackdrops.
  useEffect(() => {
    const t = [300, 1200, 2500].map((ms) => setTimeout(refreshBackdrops, ms));
    return () => t.forEach(clearTimeout);
  }, [categorySlug, activeSurahNumber, activeJuzNumber, visualMode]);

  // 1. If a Surah is active and in VIDEO mode: render cinematic video background
  //    (an audio-only reciter's estimated Ayah too — its clip may switch a few
  //    seconds early or late, but the Surah's visuals stay; owner, 2026-10-25)
  if (activeSurahNumber && visualMode === "video") {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
        <SurahCinematicBackground
          surahNumber={activeSurahNumber}
          ayahNumber={ayahNumber}
          videoSrc={videoSrc}
          currentTime={currentTime}
          duration={duration}
          isPlaying={isPlaying}
          onFirstFrame={onFirstFrame}
          onVideoError={onVideoError}
          eager={eagerVideo}
        />
      </div>
    );
  }

  // 2. If a Surah is active in IMAGE mode:
  //    render crisp static HD artwork
  if (activeSurahNumber) {
    const surahImageSrc = quranImageUrl("surah", activeSurahNumber);
    return (
      <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
        <FadeFromVideo active={fromVideo}>
        <AnimatePresence initial={false}>
          <motion.div
            key={`surah-img-${activeSurahNumber}`}
            initial={mounted ? { opacity: 0, scale: 1.02 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
            className="absolute inset-0 h-full w-full"
          >
            <Image
              src={surahImageSrc}
              alt=""
              fill
              priority
              unoptimized={true}
              onError={hideBrokenImage}
              className="object-cover object-center [image-rendering:-webkit-optimize-contrast] contrast-[1.06] saturate-[1.04]"
            />
          </motion.div>
        </AnimatePresence>
        </FadeFromVideo>
        {/* No dim of its own: like video mode, the scene overlay
            (SceneOverlay, set in Settings) is the only dim (owner, 2026-11-12). */}
      </div>
    );
  }

  // 3. A Juz in VIDEO mode reuses the clips of the Surah it is in (thematic
  //    set for the current Ayah, else that Surah's clip) — no separate Juz
  //    videos. Where that Surah has no clip, the Juz scene below shows.
  if (
    activeJuzNumber &&
    visualMode === "video" &&
    juzSurahNumber &&
    resolveSurahClip(juzSurahNumber, juzAyahNumber)
  ) {
    return (
      <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
        <SurahCinematicBackground
          surahNumber={juzSurahNumber}
          ayahNumber={juzAyahNumber}
          isPlaying={isPlaying}
          onFirstFrame={onFirstFrame}
          onVideoError={onVideoError}
          eager={eagerVideo}
        />
      </div>
    );
  }

  // 4. If a Juz is active:
  if (activeJuzNumber) {
    const juzImageSrc = quranImageUrl("juz", activeJuzNumber);
    const hasJuzVideo = activeJuzNumber === 1;

    if (visualMode === "video" && hasJuzVideo) {
      return (
        <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
          <div className="absolute inset-0 h-full w-full">
            <Image
              src={juzImageSrc}
              alt={`Juz ${activeJuzNumber}`}
              fill
              priority
              unoptimized={true}
              onError={hideBrokenImage}
              className="object-cover object-center [image-rendering:-webkit-optimize-contrast] contrast-[1.06] saturate-[1.04]"
            />
          </div>
          <JuzCinematicBackground
            juzNumber={activeJuzNumber}
            isPlaying={isPlaying}
            onFirstFrame={onFirstFrame}
            onVideoError={onVideoError}
            eager={eagerVideo}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/45 pointer-events-none" />
        </div>
      );
    }

    // Image mode or Juz 2-30: Pure bespoke 8K Retina artwork
    return (
      <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
        <FadeFromVideo active={fromVideo}>
        <AnimatePresence initial={false}>
          <motion.div
            key={`juz-img-${activeJuzNumber}`}
            initial={mounted ? { opacity: 0, scale: 1.02 } : false}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
            className="absolute inset-0 h-full w-full"
          >
            <Image
              src={juzImageSrc}
              alt={`Juz ${activeJuzNumber}`}
              fill
              priority
              unoptimized={true}
              onError={hideBrokenImage}
              className="object-cover object-center [image-rendering:-webkit-optimize-contrast] contrast-[1.06] saturate-[1.04]"
            />
          </motion.div>
        </AnimatePresence>
        </FadeFromVideo>
        {/* No dim of its own: like video mode, the scene overlay
            (SceneOverlay, set in Settings) is the only dim (owner, 2026-11-12). */}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
      <AnimatePresence initial={false}>
        <motion.div
          key={categorySlug}
          initial={mounted ? { opacity: 0, scale: 1.04 } : false}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: [0.25, 1, 0.5, 1] }}
          className="absolute inset-0 h-full w-full"
        >
          <SceneElements categorySlug={categorySlug} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SceneElements({ categorySlug }: { categorySlug: string }) {
  const sceneImages: Record<string, string> = {
    "quran": "/assets/images/bayan/quran.jpg",
    "quran-recitation": "/assets/images/bayan/quran.jpg",
  };

  const rawImageSrc = sceneImages[categorySlug];
  const imageSrc = rawImageSrc ? mediaUrl(rawImageSrc) : undefined;

  if (imageSrc) {
    return (
      <div className="relative h-full w-full">
        <Image
          src={imageSrc}
          alt=""
          fill
          priority
          onError={hideBrokenImage}
          className="object-cover object-center"
        />
        {/* Vignette Overlay */}
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[0.5px]" />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-gradient-to-b from-[#02130e] via-[#05261d] to-[#010906]">
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#34d399_1px,transparent_1px)] [background-size:32px_32px]" />
    </div>
  );
}
