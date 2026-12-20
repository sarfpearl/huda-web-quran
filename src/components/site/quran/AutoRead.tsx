"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SiteIcon } from "@/components/site/icons";
import { useSiteLang } from "@/lib/site/lang";
import { fetchSurahGlyphs, fetchSurahWords } from "@/lib/data/quranGlyphs";
import { useQuranScript } from "./MushafReader";
import { navBottom, scrollToSmooth } from "./stickyTop";

/*
 * Auto scroll (owner, 2026-11-26): no audio — the words of an ayah light up
 * one by one in gold at a reading pace; when the ayah is done the page glides
 * to the next one and carries on. A button beside the reading settings starts
 * it; a small bar at the bottom pauses it, changes the pace, or stops it.
 * The visitor scrolling by hand pauses it; Play picks up from the first ayah
 * in sight.
 */

export interface AutoItem {
  /** Element id of the ayah (its row). */
  id: string;
  surah: number;
  ayah: number;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const SPEED_KEY = "huda-site-auto-speed";
/** Letters only: the length that sets a word's time. */
const letters = (w: string) => w.replace(/[ً-ٰٟۖ-ۭـ\s]/g, "").length;
/** One word at 1×: a base plus a little per letter (≈ a calm reading pace). */
const wordMs = (w: string) => 380 + 85 * Math.min(letters(w), 9);

const COPY = {
  en: { start: "Auto scroll", pause: "Pause", play: "Play", stop: "Stop auto scroll", speed: "Reading pace" },
  ta: { start: "தானியங்கி scroll", pause: "இடைநிறுத்து", play: "தொடர்", stop: "தானியங்கி scroll-ஐ நிறுத்து", speed: "படிக்கும் வேகம்" },
};

/** The ayah's words as the page shows them: the IndoPak text splits into its own words. */
async function wordsOf(surah: number, ayah: number, indoPak: boolean): Promise<string[]> {
  const v = (await (indoPak ? fetchSurahWords(surah, "indopak") : fetchSurahGlyphs(surah)))?.find((x) => x.a === ayah);
  return v ? v.w.map((w) => String(w[2] ?? "")) : [];
}

/** The rows' ids in page order; the first one in sight below the sticky bars. */
function firstInSight(items: AutoItem[], top: number) {
  for (let i = 0; i < items.length; i++) {
    const el = document.getElementById(items[i].id);
    if (el && el.getBoundingClientRect().bottom > top + 40) return i;
  }
  return 0;
}

/**
 * `flow`: the reading mode (the Mushaf's flowing lines). The page doesn't glide to every ayah
 * there — it follows the lit word, moving on only once it nears the bottom of the screen.
 */
/** Comfortably in sight: below the sticky bars and above the lower third of the screen. */
function inComfort(el: Element, top: number) {
  const r = el.getBoundingClientRect();
  return r.top >= navBottom() + top && r.bottom <= window.innerHeight * 0.68;
}

export function useAutoRead(items: AutoItem[], topOffset: () => number, flow = false) {
  const [on, setOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  idxRef.current = idx;
  const [word, setWord] = useState(-1);
  const [speed, setSpeedState] = useState(1);
  const words = useRef<string[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const flowRef = useRef(flow);
  flowRef.current = flow;
  const [script] = useQuranScript();
  const scriptRef = useRef(script);
  scriptRef.current = script;

  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(SPEED_KEY));
      if (SPEEDS.includes(v)) setSpeedState(v);
    } catch {}
  }, []);
  const setSpeed = (v: number) => {
    setSpeedState(v);
    try {
      localStorage.setItem(SPEED_KEY, String(v));
    } catch {}
  };

  /** Bring ayah i into place and light its first word. */
  const goTo = useCallback(
    async (i: number) => {
      const it = itemsRef.current[i];
      if (!it) {
        setOn(false);
        setWord(-1);
        return;
      }
      setIdx(i);
      setWord(-1);
      const el = document.getElementById(it.id);
      if (el && !(flowRef.current && inComfort(el, topOffset()))) scrollToSmooth(el, topOffset());
      words.current = await wordsOf(it.surah, it.ayah, scriptRef.current === "indopak");
      setWord(0);
    },
    [topOffset],
  );

  // The script switched while it runs: the words differ — the same ayah again, in the new words.
  const onRef = useRef(on);
  onRef.current = on;
  useEffect(() => {
    if (onRef.current) goTo(idxRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script]);

  const start = () => {
    setOn(true);
    setPaused(false);
    goTo(firstInSight(itemsRef.current, topOffset()));
  };
  const stop = () => {
    setOn(false);
    setPaused(false);
    setWord(-1);
  };
  const toggle = () => {
    if (!paused) return setPaused(true);
    setPaused(false);
    // Scrolled away meanwhile: carry on from what is in sight.
    const el = document.getElementById(itemsRef.current[idx]?.id ?? "");
    const r = el?.getBoundingClientRect();
    if (!r || r.bottom < topOffset() || r.top > window.innerHeight) goTo(firstInSight(itemsRef.current, topOffset()));
  };

  // The clock: one word at a time; past the last word, the next ayah.
  useEffect(() => {
    if (!on || paused || word < 0) return;
    const w = words.current;
    const last = word >= w.length - 1;
    const ms = (last ? wordMs(w[word] ?? "") + 450 : wordMs(w[word] ?? "")) / speed;
    const id = window.setTimeout(() => (last ? goTo(idx + 1) : setWord(word + 1)), ms);
    return () => window.clearTimeout(id);
  }, [on, paused, word, idx, speed, goTo]);

  // The visitor scrolling by hand pauses it (the page's own glides don't count).
  useEffect(() => {
    if (!on || paused) return;
    const hand = () => setPaused(true);
    const key = (e: KeyboardEvent) => ["ArrowUp", "ArrowDown", "PageUp", "PageDown", " ", "Home", "End"].includes(e.key) && setPaused(true);
    window.addEventListener("wheel", hand, { passive: true });
    window.addEventListener("touchmove", hand, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("wheel", hand);
      window.removeEventListener("touchmove", hand);
      window.removeEventListener("keydown", key);
    };
  }, [on, paused]);

  // Keep the lit word in sight as the lines run down the page (a long ayah, or the reading mode).
  useEffect(() => {
    if (!on || word < 0) return;
    const el = document.querySelector<HTMLElement>('[data-on="1"]');
    if (el && !inComfort(el, topOffset())) scrollToSmooth(el, topOffset() + 24);
  }, [on, word, idx, topOffset]);

  /** The word to light in this row (-1: none). */
  const activeFor = (id: string) => (on && itemsRef.current[idx]?.id === id ? word : -1);
  const cur = itemsRef.current[idx];
  /** The lit word for the reading mode (MushafReader's `active`). */
  const active = on && cur && word >= 0 ? { surah: cur.surah, ayah: cur.ayah, word } : null;
  return { on, paused, speed, start, stop, toggle, setSpeed, activeFor, active };
}

export type AutoRead = ReturnType<typeof useAutoRead>;

/** The start button: in the toolbar (wider screens) or the nav beside the settings (phones). */
export function AutoReadButton({ auto, className = "", compact = false }: { auto: AutoRead; className?: string; compact?: boolean }) {
  const { lang } = useSiteLang();
  const c = COPY[lang === "ta" ? "ta" : "en"];
  return (
    <button
      type="button"
      aria-pressed={auto.on}
      aria-label={auto.on ? c.stop : c.start}
      data-tip={auto.on ? c.stop : c.start}
      data-tip-align={compact ? "end" : undefined}
      onClick={() => (auto.on ? auto.stop() : auto.start())}
      className={`items-center justify-center gap-2 font-[inherit] text-sm font-medium ${
        compact
          ? `h-[46px] w-[46px] rounded-[14px] border shadow-[0_2px_8px_rgba(15,46,37,.06)] ${auto.on ? "border-primary-700 bg-primary-700 text-white" : "border-sand-200 bg-white text-primary-700"}`
          : `inline-flex h-11 min-w-11 rounded-xl border px-3 ${auto.on ? "border-primary-700 bg-primary-700 text-white" : "border-sand-300 bg-sand-50 text-primary-900"} ${lang === "ta" ? "font-site-tamil" : ""}`
      } cursor-pointer ${className}`}
    >
      <SiteIcon name="autoScroll" size={compact ? 22 : 18} />
      {!compact && <span className="max-[1399px]:sr-only">{c.start}</span>}
    </button>
  );
}

/** While it runs: pause / play, the pace, stop — a small bar at the bottom of the screen. */
export function AutoReadBar({ auto }: { auto: AutoRead }) {
  const { lang } = useSiteLang();
  const c = COPY[lang === "ta" ? "ta" : "en"];
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!auto.on || !mounted) return null;
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(auto.speed) + 1) % SPEEDS.length];
  const btn = "grid h-11 min-w-11 cursor-pointer place-items-center rounded-full border-0 font-[inherit] text-sm font-semibold";
  return createPortal(
    <div className="fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-[70] flex justify-center px-4">
      <div role="toolbar" aria-label={c.start} className="flex items-center gap-1 rounded-full border border-white/10 bg-[rgba(15,46,37,.94)] p-1.5 text-white shadow-[0_14px_34px_rgba(8,27,22,.35)] backdrop-blur-md">
        <button type="button" onClick={auto.toggle} aria-label={auto.paused ? c.play : c.pause} data-tip={auto.paused ? c.play : c.pause} data-tip-pos="above" className={`${btn} bg-gold-400 text-primary-900`}>
          <SiteIcon name={auto.paused ? "play" : "pause"} size={18} />
        </button>
        <button type="button" onClick={() => auto.setSpeed(nextSpeed)} aria-label={`${c.speed}: ${auto.speed}×`} data-tip={c.speed} data-tip-pos="above" className={`${btn} bg-transparent px-3 text-white hover:bg-white/10`}>
          {auto.speed}×
        </button>
        <button type="button" onClick={auto.stop} aria-label={c.stop} data-tip={c.stop} data-tip-pos="above" data-tip-align="end" className={`${btn} bg-transparent text-white hover:bg-white/10`}>
          <SiteIcon name="close" size={18} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
