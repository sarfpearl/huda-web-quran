"use client";

import { useCallback, useEffect, useState } from "react";
import { mediaUrl } from "@/lib/media";
import type { TranslationLang } from "./translations";
import manifest from "./meaningAudioManifest.json";
import revisions from "./meaningAudioRevisions.json";

/*
 * Meaning audio: after each ayah, a voice reads its meaning — the translation
 * text shown beside it, word for word. One clip per ayah, per voice and
 * language, generated once with Gemini TTS
 * (scripts/generation/build-meaning-audio.mjs) and served from R2:
 *   /audio/meaning/v<version>/<voice>/<lang>/<SSS><AAA>.mp3
 * meaningAudioManifest.json lists the Surahs whose clips are uploaded; the
 * script updates it. Nothing listed → the option stays hidden.
 */

/** Voices the clips were made in. Lora's files stay on R2 but are no longer played (owner, 2026-12-11). */
export type MeaningVoice = "cruz" | "lora";
export type MeaningLang = Extract<TranslationLang, "en" | "ta" | "hi" | "ur" | "id" | "bn">;

const MEANING_LANGS: readonly TranslationLang[] = ["en", "ta", "hi", "ur", "id", "bn"];
export const isMeaningLang = (lang: TranslationLang): lang is MeaningLang => MEANING_LANGS.includes(lang);

/**
 * The voices a listener can hear in a language. One male voice (Cruz) for
 * every language since 2026-12-11 (REQ-005), so there is no voice choice. A
 * language that gets a second voice later lists it here.
 */
export function meaningVoicesFor(_lang?: TranslationLang): readonly MeaningVoice[] {
  return PLAYED_VOICES;
}
const PLAYED_VOICES: readonly MeaningVoice[] = ["cruz"];

/**
 * The voice that really plays for a saved preference in a language: the saved
 * one when that language offers it, else its first voice. Every URL, "has" and
 * timing helper goes through it, so no caller can request an unplayed voice
 * (a saved "lora" is heard as Cruz).
 */
export function effectiveMeaningVoice(pref: unknown, lang?: TranslationLang): MeaningVoice {
  const voices = meaningVoicesFor(lang);
  return voices.find((v) => v === pref) ?? voices[0];
}

type Manifest = {
  version: number;
  surahs: Record<MeaningVoice, Partial<Record<MeaningLang, number[]>>>;
  istiadhah?: Partial<Record<MeaningVoice, MeaningLang[]>>;
};
const MANIFEST = manifest as Manifest;
const READY = new Map<string, Set<number>>();
for (const [voice, langs] of Object.entries(MANIFEST.surahs)) {
  if (!PLAYED_VOICES.includes(voice as MeaningVoice)) continue; // listed in the manifest, not played
  for (const [lang, surahs] of Object.entries(langs)) READY.set(`${voice}/${lang}`, new Set(surahs));
}

/** Any clips uploaded at all (else the option isn't shown). */
export const MEANING_AUDIO_PUBLISHED = [...READY.values()].some((s) => s.size > 0);

/** Whether a Surah's meaning clips exist in this voice and language. */
export function hasMeaningAudio(voice: MeaningVoice, lang: TranslationLang, surah: number): boolean {
  return isMeaningLang(lang) && Boolean(READY.get(`${effectiveMeaningVoice(voice, lang)}/${lang}`)?.has(surah));
}

const pad3 = (n: number) => String(n).padStart(3, "0");

/**
 * Clips replaced in place on the media server. Clips are cached as immutable
 * for a year, so a replaced clip gets a query mark (?r=<n>) that browsers
 * have not cached yet. Tamil 26:126–205 were one ayah ahead (source text
 * skipped 26:126) and were re-cut on 2026-12-13; the clips listed in
 * meaningAudioRevisions.json were made again (doubled or missing phrases on
 * 2026-12-13; laughter, sighs and acted sounds on 2026-12-14; those clips
 * re-cut at word boundaries and checked word by word on 2026-12-15).
 */
const REVISIONS: Record<string, number> = revisions;
function replacedMark(lang: TranslationLang, surah: number, ayah: number): string {
  const r = REVISIONS[`${lang}/${surah}:${ayah}`] ?? (lang === "ta" && surah === 26 && ayah >= 126 && ayah <= 205 ? 2 : 0);
  return r > 1 ? `?r=${r}` : "";
}

/** The meaning clip of one ayah, or null when it isn't uploaded. */
export function meaningAudioUrl(voice: MeaningVoice, lang: TranslationLang, surah: number, ayah: number): string | null {
  if (!hasMeaningAudio(voice, lang, surah)) return null;
  // TEST BUILD 3401 ONLY: 4:34 English with its doubled opening cut out.
  if (lang === "en" && surah === 4 && ayah === 34) return "/test-audio/en-004034-cut.mp3";
  return mediaUrl(
    `/audio/meaning/v${MANIFEST.version}/${effectiveMeaningVoice(voice, lang)}/${lang}/${pad3(surah)}${pad3(ayah)}.mp3${replacedMark(lang, surah, ayah)}`,
  );
}

/**
 * Al-Fatihah's Isti'adhah (not an ayah) read in this voice and language — its
 * clip is "ayah 0" of Surah 1 — or null when it isn't uploaded.
 */
export function istiadhahMeaningUrl(voice: MeaningVoice, lang: TranslationLang): string | null {
  if (!isMeaningLang(lang)) return null;
  const v = effectiveMeaningVoice(voice, lang);
  if (!MANIFEST.istiadhah?.[v]?.includes(lang)) return null;
  return mediaUrl(`/audio/meaning/v${MANIFEST.version}/${v}/${lang}/001000.mp3`);
}

/**
 * Where a reciter's voice of each ayah of a Surah really ends — [after 1,
 * after 2, …] in seconds on the recording, measured on it by
 * scripts/generation/build-meaning-stops.mjs — or null (not measured).
 */
export function meaningStopsFor(reciterId: string, surah: number): number[] | null {
  return STOPS?.[reciterId]?.[String(surah)] ?? null;
}

// meaningStops.json is ~390 KB (≈170 KB gzipped), over half of the player's
// main script when it was a static import, and only needed while meaning
// audio plays. It loads as its own chunk instead: at once when meaning audio
// is on, otherwise once the page is idle after loading. Until then
// meaningStopsFor() returns null, the same as an unmeasured Surah (the cue
// falls back to just after the last timed word).
type Stops = Record<string, Record<string, number[]>>;
let STOPS: Stops | null = null;
let stopsLoad: Promise<void> | null = null;
function loadMeaningStops(): Promise<void> {
  stopsLoad ??= import("./meaningStops.json").then(
    (m) => {
      STOPS = m.default as Stops;
    },
    () => {
      stopsLoad = null; // offline / failed chunk: try again next time
    },
  );
  return stopsLoad;
}

/** True once meaningStops.json is loaded; `now` loads it straight away. */
export function useMeaningStopsReady(now: boolean): boolean {
  const [ready, setReady] = useState(STOPS !== null);
  useEffect(() => {
    if (ready) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
      void loadMeaningStops().then(() => {
        if (alive && STOPS) setReady(true);
      });
    };
    const later = () => {
      timer = setTimeout(go, 1500);
    };
    if (now) go();
    else if (document.readyState === "complete") later();
    else window.addEventListener("load", later, { once: true });
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener("load", later);
    };
  }, [now, ready]);
  return ready;
}

// ── The listener's choice ──────────────────────────────────────────────────

export interface MeaningAudioPrefs {
  on: boolean;
  /** Always a played voice (a saved "lora" or anything unknown reads as Cruz). */
  voice: MeaningVoice;
  /** Meaning only: the meanings one after another, no recitation. */
  only: boolean;
}

const PREFS_KEY = "huda:meaning-audio";
const DEFAULT_PREFS: MeaningAudioPrefs = { on: false, voice: "cruz", only: false };

function readPrefs(): MeaningAudioPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null") as Record<string, unknown> | null;
    if (!p || typeof p !== "object") return DEFAULT_PREFS;
    return {
      on: p.on === true,
      only: p.only === true,
      voice: effectiveMeaningVoice(p.voice),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** Meaning audio on / off and Meaning only, kept in localStorage. */
export function useMeaningAudioPrefs() {
  const [prefs, setPrefs] = useState<MeaningAudioPrefs>(DEFAULT_PREFS);
  useEffect(() => setPrefs(readPrefs()), []);
  const update = useCallback((patch: Partial<MeaningAudioPrefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return [prefs, update] as const;
}
