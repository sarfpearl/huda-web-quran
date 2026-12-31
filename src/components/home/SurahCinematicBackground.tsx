"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { resolveSurahVideoPath, getSurahVisualData } from "@/lib/data/surahChapters";
import { getAyahVideo } from "@/lib/data/surahVerseVideos";
import { getSetVideo } from "@/lib/data/surahSetVideos";
import { quranImageUrl } from "@/lib/data/quran";
import { hasVideo } from "@/lib/data/videoManifest";
import { clipUrl } from "@/lib/data/videoVersions";
import { refreshBackdrops } from "@/lib/refreshBackdrops";
import { hideBrokenImage, showLoadedImage } from "@/lib/brokenImage";
import { useClipSrc } from "@/lib/useClipSrc";

interface SurahCinematicBackgroundProps {
  surahNumber: number;
  ayahNumber?: number | null;
  videoSrc?: string | null;
  currentTime?: number;
  duration?: number;
  isPlaying?: boolean;
}

/**
 * The background clip URL for this point of a Surah, or null when it has none
 * on R2 (the Surah's image shows). In order:
 *   - the exact Ayah's own video
 *   - the thematic set covering the Ayah (set 1 before any Ayah is known)
 *   - the thematic chapter covering the Ayah
 *   - the chapter for the playback position, or the Surah's master clip
 * Also used by the Juz background, which passes the Juz's current Surah + Ayah
 * (and no duration, so a multi-chapter Surah falls back to its master clip).
 */
export function resolveSurahClip(
  surahNumber: number,
  ayahNumber: number | null,
  currentTime = 0,
  duration = 0
): string | null {
  let chosen: string | null = null;
  const setVid = getSetVideo(surahNumber, ayahNumber);
  if (ayahNumber) chosen = getAyahVideo(surahNumber, ayahNumber)?.videoPath ?? null;
  if (!chosen && hasVideo(setVid)) chosen = setVid;
  if (!chosen && ayahNumber) {
    const chapterForVerse = getSurahVisualData(surahNumber).chapters.find(
      (c) => ayahNumber >= c.fromVerse && ayahNumber <= c.toVerse
    );
    if (hasVideo(chapterForVerse?.videoPath)) chosen = chapterForVerse!.videoPath;
  }
  if (chosen) return clipUrl(chosen);
  return resolveSurahVideoPath(surahNumber, currentTime, duration) || null;
}

export function SurahCinematicBackground({
  surahNumber,
  ayahNumber = null,
  videoSrc: propVideoSrc,
  currentTime = 0,
  duration = 0,
  isPlaying = false,
}: SurahCinematicBackgroundProps) {
  // 1. Resolve active video source (see resolveSurahClip)
  const resolvedVideo = useMemo(
    () => (propVideoSrc ? clipUrl(propVideoSrc) : resolveSurahClip(surahNumber, ayahNumber, currentTime, duration)),
    [propVideoSrc, ayahNumber, surahNumber, currentTime, duration]
  );

  // Only commit a clip once it has stayed wanted briefly — rapid ayah stepping
  // or a transient ayah value must not start a crossfade per step.
  const [stableVideo, setStableVideo] = useState<string | null>(resolvedVideo);
  useEffect(() => {
    if (resolvedVideo === stableVideo) return;
    const t = setTimeout(() => setStableVideo(resolvedVideo), 350);
    return () => clearTimeout(t);
  }, [resolvedVideo, stableVideo]);

  // Dual-slot video architecture for 100% seamless, flicker-free crossfading
  const [slotA, setSlotA] = useState<{ src: string | null; loaded: boolean }>({
    src: stableVideo,
    loaded: false,
  });
  const [slotB, setSlotB] = useState<{ src: string | null; loaded: boolean }>({
    src: null,
    loaded: false,
  });
  // activeSlot: 0 = Slot A is active, 1 = Slot B is active
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);

  const { src: playableA, onError: onErrorA } = useClipSrc(slotA.src);
  const { src: playableB, onError: onErrorB } = useClipSrc(slotB.src);
  const videoRefA = useRef<HTMLVideoElement | null>(null);
  const videoRefB = useRef<HTMLVideoElement | null>(null);

  // When stableVideo changes, load it into the idle slot without blanking the active slot
  useEffect(() => {
    // No clip for this Surah / point (videoManifest): drop both slots so the
    // Surah's image shows — the previous Surah's clip must not stay on top.
    if (!stableVideo) {
      if (slotA.src) setSlotA({ src: null, loaded: false });
      if (slotB.src) setSlotB({ src: null, loaded: false });
      return;
    }

    const currentSrc = activeSlot === 0 ? slotA.src : slotB.src;
    if (stableVideo === currentSrc) return;

    // The idle slot may already hold this clip (e.g. stepping back to the
    // previous one). Its src won't change, so `canplay` won't fire again —
    // reuse it directly instead of resetting it to "not loaded" forever.
    const idle = activeSlot === 0 ? slotB : slotA;
    const idleVideo = activeSlot === 0 ? videoRefB.current : videoRefA.current;
    if (idle.src === stableVideo) {
      if (idle.loaded || (idleVideo && idleVideo.readyState >= 3)) {
        if (!idle.loaded) (activeSlot === 0 ? setSlotB : setSlotA)((prev) => ({ ...prev, loaded: true }));
        if (isPlaying && !document.hidden && idleVideo) idleVideo.play().catch(() => {});
        setActiveSlot(activeSlot === 0 ? 1 : 0);
      }
      return;
    }

    if (activeSlot === 0) {
      setSlotB({ src: stableVideo, loaded: false });
    } else {
      setSlotA({ src: stableVideo, loaded: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stableVideo, activeSlot, slotA.src, slotB.src]);

  // The src we actually want on screen. A slot may only take over if it holds
  // this src — otherwise a hidden, looping slot re-firing `canplay` would flip
  // the background back to the previous clip (visible as flicker).
  const wantedSrcRef = useRef<string | null>(stableVideo);
  wantedSrcRef.current = stableVideo;

  // When idle slot is decoded and ready to play, smoothly crossfade to it
  const handleSlotCanPlay = (slotIndex: 0 | 1) => {
    const slot = slotIndex === 0 ? slotA : slotB;
    const video = slotIndex === 0 ? videoRefA.current : videoRefB.current;
    if (!slot.loaded) {
      (slotIndex === 0 ? setSlotA : setSlotB)((prev) => ({ ...prev, loaded: true }));
    }
    if (slot.src !== wantedSrcRef.current) return;
    // The wanted clip starts here (there is no autoplay attribute) — also when
    // it is already the active slot, e.g. a clip dropped in after none.
    if (isPlaying && !document.hidden && video) video.play().catch(() => {});
    if (activeSlot !== slotIndex) setActiveSlot(slotIndex);
  };

  // A clip can finish buffering before React attaches onCanPlay (SSR/hydration,
  // cached files) — then the event is missed and the slot stays hidden. Catch
  // up from readyState whenever a slot is waiting.
  useEffect(() => {
    if (slotA.src && !slotA.loaded && (videoRefA.current?.readyState ?? 0) >= 3) handleSlotCanPlay(0);
    if (slotB.src && !slotB.loaded && (videoRefB.current?.readyState ?? 0) >= 3) handleSlotCanPlay(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slotA.src, slotA.loaded, slotB.src, slotB.loaded, playableA, playableB, activeSlot]);

  // iOS Safari: the player's glass keeps a backdrop captured before this clip
  // painted (dark, flat glass until a repaint). Recapture as the clip shows
  // and once its 700ms crossfade has finished.
  const activeLoaded = activeSlot === 0 ? slotA.loaded : slotB.loaded;
  useEffect(() => {
    if (!activeLoaded) return;
    const a = setTimeout(refreshBackdrops, 150);
    const b = setTimeout(refreshBackdrops, 850);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [activeSlot, activeLoaded]);

  // Once the incoming clip has faded in, pause the outgoing one so it stops
  // looping (and decoding) underneath.
  useEffect(() => {
    const outgoing = activeSlot === 0 ? videoRefB.current : videoRefA.current;
    if (!outgoing) return;
    const t = setTimeout(() => outgoing.pause(), 750);
    return () => clearTimeout(t);
  }, [activeSlot]);

  // Safety net: the ACTIVE clip must never sit paused while audio plays (a
  // browser/media interruption during a track switch left a frozen black
  // first frame). The outgoing clip is paused on purpose and is ignored.
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const activeSlotRef = useRef(activeSlot);
  activeSlotRef.current = activeSlot;
  const resumeIfActive = (slotIndex: 0 | 1) => {
    const v = slotIndex === 0 ? videoRefA.current : videoRefB.current;
    if (v && isPlayingRef.current && !document.hidden && activeSlotRef.current === slotIndex) {
      v.play().catch(() => {});
    }
  };

  // Sync play/pause with master audio player (and stay paused in hidden tabs
  // so background tabs do not keep decoding looping HD clips).
  useEffect(() => {
    const activeVideo = activeSlot === 0 ? videoRefA.current : videoRefB.current;
    if (!activeVideo) return;

    if (isPlaying && !document.hidden) {
      activeVideo.play().catch(() => {});
    } else {
      activeVideo.pause();
    }
  }, [isPlaying, activeSlot]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        videoRefA.current?.pause();
        videoRefB.current?.pause();
        return;
      }
      const activeVideo = activeSlotRef.current === 0 ? videoRefA.current : videoRefB.current;
      if (activeVideo && isPlayingRef.current) activeVideo.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-slate-950">
      {/* 1. Surah artwork backdrop: the clips are large (~20 MB) and stay hidden
          until they can play, so without this the scene is black for seconds on
          first open. The video fades in over it once buffered. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={quranImageUrl("surah", surahNumber)}
        alt=""
        decoding="async"
        onLoad={(e) => {
          showLoadedImage(e);
          refreshBackdrops();
        }}
        onError={hideBrokenImage}
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />

      {/* 2. Video Slot A. No `autoplay` attribute on either slot: WebKit
          (Safari, the macOS web app) force-shows its own play button over an
          autoplay video it won't start — Low Power Mode on battery — and no
          CSS hides it. play() is called from code instead (owner's video,
          2026-11-24: a play glyph sat over the verse until the clip ended). */}
      {slotA.src && playableA && (
        <video
          ref={videoRefA}
          src={playableA}
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          // Paused (the open screen): buffer just enough for the first frame
          // (~3 MB of Al-Fatihah's 20 MB clip, not ~15) — fully once playing.
          preload={isPlaying ? "auto" : "metadata"}
          onCanPlay={() => handleSlotCanPlay(0)}
          onError={onErrorA}
          onPause={() => resumeIfActive(0)}
          className={`absolute inset-0 h-full w-full object-cover object-center ${
            // active: fades in on top · loaded outgoing: stays opaque beneath
            // (no dark dip mid-fade) · still loading: hidden
            activeSlot === 0 && slotA.loaded
              ? "opacity-100 z-[2] transition-opacity duration-700 ease-in-out"
              : slotA.loaded
              ? "opacity-100 z-[1]"
              : "opacity-0 z-[1]"
          }`}
        />
      )}

      {/* 3. Video Slot B */}
      {slotB.src && playableB && (
        <video
          ref={videoRefB}
          src={playableB}
          loop
          muted
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          preload={isPlaying ? "auto" : "metadata"}
          onCanPlay={() => handleSlotCanPlay(1)}
          onError={onErrorB}
          onPause={() => resumeIfActive(1)}
          className={`absolute inset-0 h-full w-full object-cover object-center ${
            // active: fades in on top · loaded outgoing: stays opaque beneath
            // (no dark dip mid-fade) · still loading: hidden
            activeSlot === 1 && slotB.loaded
              ? "opacity-100 z-[2] transition-opacity duration-700 ease-in-out"
              : slotB.loaded
              ? "opacity-100 z-[1]"
              : "opacity-0 z-[1]"
          }`}
        />
      )}

      {/* No dim of its own: the scene's even 40% black (ImmersiveHomeClient)
          is the only overlay on the clips (owner, 2026-10-25). */}
    </div>
  );
}
