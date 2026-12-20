"use client";

import { useEffect, useState } from "react";
import type { TranslationLang } from "./translations";
import { effectiveMeaningVoice, isMeaningLang, type MeaningVoice } from "./meaningAudio";
import { dataUrl } from "@/lib/media";

export type MeaningWordTuple = [word: string, begin: number, end: number];
export type SurahMeaningTimings = Record<string, MeaningWordTuple[]>;

/** Languages with meaning audio (and so word timings). */
const MEANING_TIMING_LANGS: TranslationLang[] = ["ta", "en"];
const TIMING_CACHE = new Map<string, Promise<SurahMeaningTimings | null>>();
/** Settled results, readable on the first render (no frame of the plain text). */
const RESOLVED = new Map<string, SurahMeaningTimings | null>();

function timingKey(voice: MeaningVoice, lang: TranslationLang, surah: number): string {
  return `${effectiveMeaningVoice(voice, lang)}/${lang}/${surah}`;
}

/**
 * Lazy-fetch per-surah word timings for the active voice and language.
 * Result is cached in memory so each Surah is requested at most once per session.
 */
export async function loadMeaningTimings(
  voice: MeaningVoice,
  lang: TranslationLang,
  surah: number
): Promise<SurahMeaningTimings | null> {
  if (!isMeaningLang(lang) || !surah || surah < 1 || surah > 114) return null;
  // The voice that plays (never an unplayed one such as Lora).
  const key = timingKey(voice, lang, surah);
  const existing = TIMING_CACHE.get(key);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(dataUrl(`/data/meaning-timings/${key}.json`));
      if (!res.ok) return null;
      const json = (await res.json()) as SurahMeaningTimings;
      RESOLVED.set(key, json);
      return json;
    } catch {
      return null;
    }
  })();

  TIMING_CACHE.set(key, promise);
  return promise;
}

/**
 * Word list for an ayah from loaded surah timings, or null when absent.
 */
export function getAyahMeaningTimings(
  timings: SurahMeaningTimings | null,
  ayah: number | undefined
): MeaningWordTuple[] | null {
  // Ayah 0 is Al-Fatihah's Isti'adhah (its meaning clip is 001000).
  if (!timings || ayah === undefined || ayah < 0) return null;
  return timings[String(ayah)] ?? null;
}

/**
 * Active word index in the translation.
 * Rule: last word with begin <= currentTime (so zero/short words don't stall).
 * Returns -1 when currentTime is before the first word or words are absent.
 */
export function getActiveMeaningWordIndex(
  words: MeaningWordTuple[] | null | undefined,
  currentTime: number
): number {
  if (!words || words.length === 0) return -1;
  let activeIdx = -1;
  for (let i = 0; i < words.length; i++) {
    if (currentTime >= words[i][1]) {
      activeIdx = i;
    } else {
      break;
    }
  }
  return activeIdx;
}

/**
 * Next boundary time in seconds (word begin or end) after currentTime.
 * Used for frame-accurate requestAnimationFrame boundary triggering.
 */
export function getNextMeaningBoundary(
  words: MeaningWordTuple[] | null | undefined,
  currentTime: number
): number | null {
  if (!words || words.length === 0) return null;
  let next = Infinity;
  for (const [, begin, end] of words) {
    if (begin > currentTime && begin < next) next = begin;
    if (end > currentTime && end < next) next = end;
  }
  return Number.isFinite(next) ? next : null;
}

/**
 * React hook to fetch and provide meaning word timings for a given surah & ayah.
 */
export function useMeaningTimings(
  voice: MeaningVoice,
  lang: TranslationLang,
  surah: number | undefined,
  ayah: number | undefined,
  enabled: boolean = true
) {
  const key = enabled && surah && isMeaningLang(lang) ? timingKey(voice, lang, surah) : "";
  const [loaded, setLoaded] = useState<{ key: string; timings: SurahMeaningTimings | null } | null>(null);

  useEffect(() => {
    if (!key || !surah) return;
    let cancelled = false;
    loadMeaningTimings(voice, lang, surah).then((res) => {
      if (!cancelled) setLoaded({ key, timings: res });
      // Ready before they're needed: the next Surah, and Al-Fatihah (each
      // Surah opens with its Bismillah, whose meaning comes from 1:1).
      if (surah < 114) loadMeaningTimings(voice, lang, surah + 1);
      loadMeaningTimings(voice, lang, 1);
      // The other meaning languages for this Surah too: switching language
      // mid-ayah then shows its words at once (they were hidden ~0.3 s).
      for (const other of MEANING_TIMING_LANGS) if (other !== lang) loadMeaningTimings(voice, other, surah);
    });
    return () => {
      cancelled = true;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // Owner, 2026-12-15: the meaning must not change shape once on screen. An
  // ayah showed the book text for a frame, then the audio's own wording (a
  // different text, other lines); and on a new Surah the last Surah's words
  // for the same ayah number. Only this Surah's timings count, read straight
  // from the settled cache when they're already loaded.
  const timings = !key ? null : loaded?.key === key ? loaded.timings : RESOLVED.get(key) ?? null;
  const words = getAyahMeaningTimings(timings, ayah);
  // Still loading: the caller keeps the meaning out of sight, so it never
  // shows one text and then swaps to another.
  // A slow network: after a while the book's text shows rather than nothing.
  const [gaveUp, setGaveUp] = useState("");
  useEffect(() => {
    if (!key || RESOLVED.has(key)) return;
    const timer = window.setTimeout(() => setGaveUp(key), 2500);
    return () => window.clearTimeout(timer);
  }, [key]);
  const pending = Boolean(key) && loaded?.key !== key && !RESOLVED.has(key) && gaveUp !== key;
  return { timings, words, pending };
}
