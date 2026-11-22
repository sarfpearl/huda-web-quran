"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { SiteIcon } from "@/components/site/icons";
import { quranImageUrl } from "@/lib/data/quran";

/*
 * The "HuDa Web Quran" card's preview on /home: Ar-Rahman 55:13 recited by
 * Mishary Alafasy, each word lighting up as it is heard, the meaning below.
 * It starts by itself when it scrolls into view, with sound on by default
 * (owner, 2026-11-22); the speaker button turns the sound off and is
 * remembered. Browsers refuse sound before the visitor has touched the page,
 * so it then plays silently and the sound joins at the first tap or key.
 */

const SRC = "https://everyayah.com/data/Alafasy_128kbps/055013.mp3";
const WORDS = ["فَبِأَيِّ", "ءَالَآءِ", "رَبِّكُمَا", "تُكَذِّبَانِ"];
/** Where each word starts, as a share of the clip (by letters, after a short lead-in). */
const STARTS = (() => {
  const len = WORDS.map((w) => w.replace(/[ً-ٰٟۖ-ۭ]/g, "").length);
  const total = len.reduce((a, b) => a + b, 0);
  const lead = 0.06;
  let at = lead;
  return len.map((l) => {
    const s = at;
    at += (l / total) * (0.97 - lead);
    return s;
  });
})();
const SOUND_KEY = "huda-site-preview-sound";

export interface WebPreviewCopy {
  open: string;
  now: string;
  surah: string;
  meaning: string;
  soundOn: string;
  soundOff: string;
  play: string;
  pause: string;
}

export function WebPreview({ t, className = "" }: { t: WebPreviewCopy; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [sound, setSound] = useState(true);
  const soundRef = useRef(true);
  const inView = useRef(false);
  const started = useRef(false);

  useEffect(() => {
    try {
      const off = localStorage.getItem(SOUND_KEY) === "off";
      setSound(!off);
      soundRef.current = !off;
    } catch {}
  }, []);

  const start = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    if (a.ended || a.currentTime >= (a.duration || Infinity) - 0.05) a.currentTime = 0;
    a.muted = !soundRef.current;
    a.play().catch(() => {
      // Sound is not allowed yet: play silently, and let the first touch bring the sound in.
      a.muted = true;
      a.play().catch(() => {});
      const join = () => {
        if (soundRef.current && audio.current) audio.current.muted = false;
      };
      window.addEventListener("pointerdown", join, { once: true, capture: true });
      window.addEventListener("keydown", join, { once: true, capture: true });
    });
  }, []);

  // Start once when the preview is well into view; pause when it leaves.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        inView.current = e.isIntersecting;
        if (e.isIntersecting && !started.current) {
          started.current = true;
          start();
        } else if (!e.isIntersecting) audio.current?.pause();
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [start]);

  // Follow the recitation.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const a = audio.current;
      if (a && a.duration) setPos(a.currentTime / a.duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const toggleSound = () => {
    const v = !sound;
    setSound(v);
    soundRef.current = v;
    if (audio.current) audio.current.muted = !v;
    try {
      localStorage.setItem(SOUND_KEY, v ? "on" : "off");
    } catch {}
  };
  const togglePlay = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) start();
    else a.pause();
  };

  let word = -1;
  if (playing || (pos > 0 && pos < 1)) for (let i = 0; i < STARTS.length; i++) if (pos >= STARTS[i]) word = i;

  return (
    <div
      ref={box}
      className={`webprev relative aspect-[4/5] overflow-hidden rounded-[20px] bg-[#081b16] text-white shadow-[0_24px_50px_rgba(0,0,0,.35)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wp-img absolute inset-0 h-full w-full object-cover" src={quranImageUrl("surah", 55)} alt="" loading="lazy" />
      <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,27,22,.15)_0%,rgba(8,27,22,.35)_45%,rgba(8,27,22,.92)_100%)]" />
      {/* The whole picture opens HuDa Web; the buttons sit above this link. */}
      <a href="/" aria-label={t.open} className="absolute inset-0 z-[1]" />
      <audio
        ref={audio}
        src={SRC}
        preload="none"
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setPos(1);
        }}
      />

      <span className="pointer-events-none absolute left-3.5 top-3.5 z-[2] inline-flex items-center gap-2 rounded-full border border-white/[.14] bg-[rgba(8,27,22,.55)] px-3 py-1.5 text-[12px] font-semibold backdrop-blur-md">
        <span aria-hidden="true" className={`wp-eq inline-flex h-3.5 items-end ${playing ? "" : "off"}`}>
          <i />
          <i />
          <i />
          <i />
        </span>
        {t.now}
      </span>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={sound}
        aria-label={sound ? t.soundOff : t.soundOn}
        title={sound ? t.soundOff : t.soundOn}
        className="absolute right-3.5 top-3.5 z-[2] inline-grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/[.14] bg-[rgba(8,27,22,.55)] p-0 text-white backdrop-blur-md hover:bg-[rgba(8,27,22,.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
      >
        {sound ? <VolumeIcon width={20} height={20} /> : <MuteIcon width={20} height={20} />}
      </button>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex flex-col gap-2.5 px-5 pb-[18px] pt-5">
        <p lang="ar" dir="rtl" className="ar m-0 flex flex-wrap justify-center gap-x-[.35em] text-center text-[clamp(24px,3.4cqi,32px)] leading-[1.9]">
          {WORDS.map((w, i) => (
            <span
              key={i}
              className={`transition-[color,text-shadow] duration-200 ${i === word ? "text-[#fcd34d] [text-shadow:0_0_18px_rgba(251,191,36,.6),0_1px_3px_rgba(0,0,0,.9)]" : "text-white/80 [text-shadow:0_1px_3px_rgba(0,0,0,.9)]"}`}
            >
              {w}
            </span>
          ))}
        </p>
        <p className="m-0 text-center text-[13px] leading-normal text-[#e9e2d3]">{t.meaning}</p>
        <div className="mt-1.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? t.pause : t.play}
            className="pointer-events-auto inline-grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-[#d9b871] p-0 text-[#0f2e25] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <SiteIcon name={playing ? "pause" : "play"} size={18} />
          </button>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex justify-between text-[11.5px] text-[#d8cdb8]">
              <span>{t.surah}</span>
              <span>Mishary Alafasy</span>
            </span>
            <span className="h-1 overflow-hidden rounded bg-white/[.18]">
              <span className="block h-full rounded bg-[#d9b871]" style={{ width: `${Math.max(0, Math.min(1, pos)) * 100}%` }} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
