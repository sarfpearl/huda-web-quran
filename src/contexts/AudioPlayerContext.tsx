"use client";

import { UI_LANG_KEY, isUiLang, surahNameIn, t, type UiLang } from "@/lib/uiLang";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { BayanWithRelations } from "@/types/bayan";
import {
  isQuranTrack,
  isSurahTrackId,
  SURAH_TRACK_ID_PREFIX,
  getQuranJuzByTrackId,
  getSurahTracksForReciter,
  resolveActiveReciter,
  getSurahPreludeConfig,
  getSurahNameClip,
  getReciterAyah1TrimOffset,
  PRELUDE_AUDIO,
} from "@/lib/data/service";
import { cbrMasterUrl, reciterHasSurah } from "@/lib/data/quranReciters";
import { getSurahByTrackId } from "@/lib/data/quran";
import { alog, audioDebugOn, elInfo } from "@/lib/audioDebug";
import { loadMeaningTimings, type SurahMeaningTimings } from "@/lib/data/meaningTimings";
import { fetchSurahVerses } from "@/lib/data/quranVerses";
import { fetchSurahGlyphs } from "@/lib/data/quranGlyphs";
import type { MeaningVoice } from "@/lib/data/meaningAudio";
import type { TranslationLang } from "@/lib/data/translations";
import AudioDebugPanel from "@/components/player/AudioDebugPanel";
import { READING_SYNCED_EVENT } from "@/lib/lastRead";
import { shouldPersistPlayback } from "@/lib/tour/session";
import { nextMeaningUrl } from "@/lib/player/nextMeaning";
import { createOneCopyCoordinator, type OneCopyHandle } from "@/lib/player/oneCopy";
import { makeHoldWav } from "@/lib/player/hold";
import { computeLockMuted, type LockElementState } from "@/lib/player/lock-eligible";
import { decideLockPosition } from "@/lib/player/lock-rate";
import { createCallSensor, type CallSensor, type AudioContextLike } from "@/lib/player/call-sensor";
import { guessCallFromStateChange, OWN_ACTION_GUARD_MS } from "@/lib/player/call-guess";
import { needsElementUnlock } from "@/lib/player/element-unlock";
import { playOvertaken } from "@/lib/player/play-overtaken";
import { placeMeaningOnTimeline } from "@/lib/player/timeline-place";
import { createHoldPauseWatch, type HoldPauseWatch } from "@/lib/player/hold-pause";
import { createLeaveToIosController, type LeaveToIosController } from "@/lib/player/leave-to-ios";
import { writeResumePlace, wasLiveAtClose, writeResumeClose, type ResumePlace } from "@/lib/player/resume-place";
import { createSystemPauseController, type SystemPauseController } from "@/lib/player/system-pause";
import {
  formatLockScreenBlock,
  lockScreenBlockReason,
  type GuardedMediaAction,
} from "@/lib/player/lock-screen-guard";
import { judgeSurahEnd } from "@/lib/player/end-guard";
import { keepPlaybackState } from "@/lib/player/playback-state";

/*
 * ─────────────────────────────────────────────────────────────────────────
 *  GLOBAL AUDIO PLAYER ENGINE
 *  HTML5 Audio for the Quran streams (plus a second element for preludes).
 * ─────────────────────────────────────────────────────────────────────────
 */

const LAST_KEY = "huda-player:last";
const POSITIONS_KEY = "huda-player:positions";
const PREFS_KEY = "huda-player:prefs";
const END_MODE_KEY = "huda-player:end-mode";

/** What happens when a Surah / Juz ends: the next one, the same again, or a
 *  random other one. */
export type EndMode = "next" | "repeat" | "shuffle";
export const END_MODES: readonly EndMode[] = ["next", "repeat", "shuffle"];

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;

export interface ContinueListening {
  bayan: BayanWithRelations;
  position: number;
}

interface AudioPlayerState {
  queue: BayanWithRelations[];
  currentIndex: number;
  current: BayanWithRelations | null;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  playbackRate: number;
  isExpanded: boolean;
  continueListening: ContinueListening | null;
  // Custom prelude (Isti'adhah & Bismillah)
  isPrelude: boolean;
  preludeType: "name" | "fatihah" | "bismillah" | "none" | null;
  preludeCurrentTime: number;
  preludeDuration: number;
  // Set while a Juz is playing per-ayah in a chosen reciter's voice.
  ayahSequence: AyahSequenceState | null;
  /** Set while an ayah's meaning is read aloud (the recitation waits). */
  meaningClip: MeaningClipState | null;
  meaningCurrentTime: number;
  endMode: EndMode;
}

/** An ayah's meaning, read when a whole-Surah track reaches `at`. */
export interface MeaningCue {
  at: number;
  url: string;
  key: string;
  /** The clock the screen shows meanwhile (inside the ayah just recited:
   *  `at` can lie past its timed end). Default: just before `at`. */
  showAt?: number;
  /** Meaning only: this ayah is still recited first (Al-Fatihah's Bismillah). */
  recite?: boolean;
}

/** The meaning clip playing: `key` is the page's own (e.g. "2:255"). */
export interface MeaningClipState {
  key: string;
}

/** A short clip played before an ayah in a per-ayah Juz sequence. */
export interface AyahPrelude {
  url: string;
  type: "istiadhah" | "bismillah" | "name";
  surahNumber?: number;
}

/** Per-ayah Juz sequence state. `preType` is set while a prelude clip
 *  (Surah name announcement / Isti'adhah / Bismillah) plays before ayah `index`. */
export interface AyahSequenceState {
  index: number;
  total: number;
  preType: AyahPrelude["type"] | null;
  surahNumber?: number;
}

/** Start position: seconds, or computed from the loaded track's real duration
 *  (for reciters whose ayah positions are estimated proportionally). */
type StartAt = number | ((durationSeconds: number) => number);

interface AudioPlayerApi extends AudioPlayerState {
  /** `opts.startAt` (seconds on the track timeline — or a function of the
   *  track's real duration, resolved once metadata loads) starts there directly — skipping
   *  the Bismillah prelude — e.g. to keep the same ayah after a reciter change. */
  playBayan: (
    bayan: BayanWithRelations,
    contextList?: BayanWithRelations[],
    opts?: { startAt?: StartAt }
  ) => void;
  cueBayan: (
    bayan: BayanWithRelations,
    contextList?: BayanWithRelations[],
    opts?: { startAt?: StartAt }
  ) => void;
  /** Play a display track backed by a chained per-ayah audio sequence,
   *  optionally starting at a given ayah index (to resume across reciters). */
  playAyahSequence: (
    displayTrack: BayanWithRelations,
    ayahUrls: string[],
    startIndex?: number,
    /** Clips to play before given ayah indexes (Isti'adhah / Bismillah). */
    preludes?: Record<number, AyahPrelude[]>,
    /** Start `startAt(clipDuration)` seconds into the first ayah's clip
     *  (no preludes then) — a reciter change mid-ayah. */
    startAt?: (clipDuration: number) => number
  ) => void;
  /** Per-ayah sequence: play ayah `index` — from `startAt(clipDuration)`
   *  seconds into its clip when given (a tapped word; no preludes then). */
  jumpToAyah: (index: number, startAt?: (clipDuration: number) => number) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
  next: () => void;
  /** Per-ayah sequence: what Next does on its last ayah (the next Juz). */
  setAyahSequenceNext: (fn: (() => void) | null) => void;
  /**
   * Whole-Surah track: where the recitation stops for each ayah's meaning —
   * `at` (seconds on the track timeline, between that ayah's voice and the
   * next one's) — then carries on from there. Checked every frame, so no
   * sound of the next ayah slips out first. Each is read once per pass: a
   * seek (a tapped word) lets it be read again; passing `at` by a seek skips
   * it. The last ayah's meaning comes with the track's end (setAyahMeaning).
   */
  setMeaningCues: (cues: MeaningCue[] | null) => void;
  /** A Juz's time as the in-app player shows it, for the lock screen. */
  reportJuzTiming: (t: { elapsed: number; total: number } | null) => void;
  /** With meaning audio: all that is heard — the recitation and every ayah's
   *  meaning (meaning only: the meanings) — as one time and length; null
   *  without (the recitation's own currentTime / duration then). */
  timeline: { position: number; total: number } | null;
  /** Seek on that timeline: there, from the start of the word it lands in. */
  seekTimeline: (t: number) => void;
  /** The page's: the start of the recited word at `t` (for seekTimeline). */
  setRecitationSnap: (fn: ((t: number) => number) | null) => void;
  /** The meaning clip read after ayah `index` of a per-ayah sequence — or,
   *  with null, after a whole-Surah track's last ayah — if any. */
  setAyahMeaning: (fn: ((index: number | null) => { url: string; key: string } | null) | null) => void;
  /** The meaning `key` now sounding is read from `url` (the voice or the
   *  language changed mid-clip): heard again from its start in the new one —
   *  or, with null (a language without a voice), the recitation goes on. */
  replaceMeaning: (key: string, url: string | null) => void;
  /** Read ayah `key`'s ("2:255") meaning from `offset` s into its clip (a
   *  tapped meaning word) — now, whatever is sounding. False when that ayah
   *  has no meaning clip here (meaning audio off, a Juz, a prelude). */
  playMeaningFrom: (key: string, offset: number) => boolean;
  /** Call inside a tap that turns meaning audio on (iOS: lets it start later). */
  unlockMeaning: () => void;
  /** Inside a website tap that opens the app to play (« Listen »): start every
   *  player element on a silent clip, so iOS lets the app start the recitation
   *  by itself after the page change. Nothing loaded only. */
  primeFromTap: () => void;
  /** The browser refused to start a recitation by itself (autoplay policy):
   *  show a one-tap Play. Cleared once anything plays. */
  playRefused: boolean;
  /**
   * Meaning only: the recitation stays silent and only the meanings are read,
   * one ayah after another — a whole-Surah track goes from cue to cue (the
   * last ayah's at its end), a per-ayah sequence from meaning to meaning
   * (no preludes). The page turns it on only where every ayah has a meaning.
   */
  setMeaningOnly: (on: boolean) => void;
  /** Meaning only: the Bismillah's meaning, read after a Bismillah prelude
   *  (the Surah's, or one before a Juz ayah) and before the first ayah's. */
  setBismillahMeaning: (m: { url: string; key: string } | null) => void;
  /** Al-Fatihah's Isti'adhah meaning, read after its prelude (the Surah's,
   *  or the Juz sequence's) and before the reciter's Bismillah. */
  setIstiadhahMeaning: (m: { url: string; key: string } | null) => void;
  previous: () => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  setPlaybackRate: (r: number) => void;
  addToQueue: (bayan: BayanWithRelations) => void;
  removeFromQueue: (bayanId: string) => void;
  playFromQueue: (index: number) => void;
  clearQueue: () => void;
  setExpanded: (expanded: boolean) => void;
  dismissContinue: () => void;
  /**
   * The next moment (on the clock being shown: `preludeCurrentTime` during a
   * prelude, else `currentTime`) at which the screen changes — the next word
   * of the ayah. `timeupdate` only fires ~4× a second, so a word would light
   * up to 250ms after the voice reaches it; while playing, the clock is also
   * updated on the first animation frame past this boundary. Null = none.
   */
  setTimeBoundary: (seconds: number | null) => void;
  setEndMode: (mode: EndMode) => void;
  /** Called when a per-ayah Juz sequence ends in "next" / "shuffle" mode (the
   *  Juz list lives with the page). Returns true when it started another. */
  setSequenceEndHandler: (fn: ((mode: EndMode) => boolean) | null) => void;
}

const AudioPlayerContext = createContext<AudioPlayerApi | null>(null);

type MeaningThen = "resume" | "advance" | "prelude";

/** The quiet between an ayah's meaning and what follows it, ms (owner,
 *  2026-12-31: 0.5–0.75 s; starting the next clip adds a little). */
const AYAH_GAP_MS = 550;

/** meaningDoneRef: a whole-Surah track's last-ayah meaning has been read. */
const TRACK_MEANING_DONE = -2;
/** A meaning cue fires this early (s): a frame, and the output's latency
 *  (a pause is heard ~0.1 s late — more on Bluetooth — and a stop can lie
 *  only ~0.06 s ahead of the next ayah's voice, which then leaked in). */
const MEANING_CUE_LEAD = 0.15;
/** Before a meaning cue the recitation fades out over this long (s), so the
 *  next ayah's first sound, if it comes early, isn't heard. */
const MEANING_CUE_FADE = 0.12;
/** iOS Safari moves `currentTime` on only ~4× a second: between its steps the
 *  clock is carried on from the wall clock, by at most this much (s). */
const MAX_CLOCK_CARRY = 0.35;

/** Retries of a failed stream (same URL, same position) before giving up. */
const MAX_STREAM_RETRIES = 3;

function readPositions(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(POSITIONS_KEY) || "{}");
  } catch {
    return {};
  }
}

function writePosition(bayanId: string, seconds: number) {
  if (typeof window === "undefined") return;
  // A Play tried in the app tour isn't kept (unless it was playing before).
  if (!shouldPersistPlayback()) return;
  try {
    const map = readPositions();
    map[bayanId] = Math.floor(seconds);
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

// A split second of silence: started inside a tap to unlock the standby
// <audio> on iOS (see unlockStandby).
const SILENT_WAV =
  "data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";

/** The unavailable-Surah message for a Surah track its reciter lacks, else null. */
function surahMissingFor(bayan: BayanWithRelations): string | null {
  if (!isSurahTrackId(bayan.id)) return null;
  const num = Number(bayan.id.replace(SURAH_TRACK_ID_PREFIX, ""));
  const reciter = resolveActiveReciter(bayan);
  if (reciterHasSurah(reciter, num)) return null;
  const lang = storedUiLang();
  return t(lang, "{surah} isn't available in {reciter}'s recordings. Choose another reciter.", {
    surah: lang === "en" ? bayan.title : surahNameIn(num, lang),
    reciter: reciter.displayName,
  });
}

/** The UI language as last picked (this provider sits above the language context). */
// The home-screen app (iOS "Open as Web App"), not a browser tab.
function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone / iPad (iPadOS reports itself as a Mac, with touch). */
function isAppleTouch(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/**
 * The hold: a 300 s near-silent (+1/0, inaudible) local WAV looped on its own
 * <audio> (iPhone / iPad only) so iOS keeps the audio session up between clips.
 * Two WebKit rules shape how we manage it and the five real elements:
 * 1. On lock (MediaElementSession::visibilityChanged), WebKit interrupts any
 *    muted/volume-0/paused element; so the hold is never muted and never sought
 *    while playing (a muted playing hold was paused on lock and mistaken for a call).
 *    iOS may still pause only the hold at lock while the real clip plays on, so
 *    its `onPause` is checked by `createHoldPauseWatch` before pausing playback.
 * 2. Every `seeked`/`ended` overwrites the media session clock with that
 *    element's time, so capture listeners push our real clock back at once, and
 *    `syncLockEligible()` mutes every inactive real element (never paused standby).
 */
const HOLD_SRC = "/audio/hold-silence.mp3";
const HOLD_SECONDS = 300;
const HOLD_MAX_RESTARTS = 3;
const HOLD_RESTART_WINDOW_MS = 60_000;
/** Nothing but the hold heard for this long: the listening is over. */
const HOLD_IDLE_MS = 60_000;

/** The error set when the home-screen app gets no sound (shown as a notice too). */
export const STANDALONE_SILENT = "Sound doesn't play in the Home Screen app on this device. Open HuDa in Safari instead.";

function storedUiLang(): UiLang {
  try {
    const v = localStorage.getItem(UI_LANG_KEY);
    return isUiLang(v) ? v : "en";
  } catch {
    return "en";
  }
}

/** The next / previous Surah (wrapping 114 ↔ 1) the reciter's server has. */
function stepAvailableSurah(reciter: ReturnType<typeof resolveActiveReciter>, from: number, dir: 1 | -1): number {
  let n = from;
  for (let i = 0; i < 114; i++) {
    n = dir > 0 ? (n >= 114 ? 1 : n + 1) : n <= 1 ? 114 : n - 1;
    if (reciterHasSurah(reciter, n)) return n;
  }
  return dir > 0 ? (from >= 114 ? 1 : from + 1) : from <= 1 ? 114 : from - 1;
}

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  // The element in use. A per-ayah sequence alternates between A and B: the
  // standby one holds the next clip loaded, so each ayah starts the moment
  // the previous one ends instead of after a src swap + load on one element.
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioARef = useRef<HTMLAudioElement | null>(null);
  const audioBRef = useRef<HTMLAudioElement | null>(null);
  const standbyUrlRef = useRef<string | null>(null);
  const standbyUnlockedRef = useRef(false);
  const waitingTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const preludeAudioRef = useRef<HTMLAudioElement | null>(null);
  // Hidden muted element that warms only metadata + initial bytes of the next
  // Surah's recitation MP3 in the last ~25 s (never played).
  const warmAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastSaveRef = useRef<number>(0);
  const placeRef = useRef<ResumePlace | null>(null);
  const lastJuzSaveRef = useRef<{ juz: number; index: number; at: number } | null>(null);
  const lastMeaningPlaceSaveAtRef = useRef<number>(0);
  const retryCountRef = useRef<number>(0);
  // Stream recovery (onError): the raw position to come back to, the attempt
  // a newer load / retry cancels, and where the last retry resumed.
  const lastRawTimeRef = useRef<number>(0);
  const retryTokenRef = useRef<number>(0);
  const retryResumeRef = useRef<number>(0);
  const isPreludeRef = useRef<boolean>(false);
  const currentTrimOffsetRef = useRef<number>(0);
  // Active per-ayah recitation sequence (a Juz recited in a chosen reciter's
  // voice, streamed ayah-by-ayah from everyayah.com). Null for normal tracks.
  const ayahSeqRef = useRef<{
    urls: string[];
    index: number;
    pre: Record<number, AyahPrelude[]>;
    /** Position in pre[index] being played; -1 while the ayah itself plays. */
    preStep: number;
  } | null>(null);
  const ayahSeqNextRef = useRef<(() => void) | null>(null);
  const setAyahSequenceNext = useCallback((fn: (() => void) | null) => {
    ayahSeqNextRef.current = fn;
  }, []);
  // Meaning audio: A/B elements so Meaning only can load the next ayah on the
  // standby while the current one plays. `meaningAudioRef` is the one in use.
  const meaningARef = useRef<HTMLAudioElement | null>(null);
  const meaningBRef = useRef<HTMLAudioElement | null>(null);
  const meaningAudioRef = useRef<HTMLAudioElement | null>(null);
  const standbyMeaning = () =>
    meaningAudioRef.current === meaningBRef.current ? meaningARef.current : meaningBRef.current;
  // then: the recitation goes on ("resume"), the sequence's next clip
  // ("advance"), or the Surah after its Bismillah prelude ("prelude").
  const meaningRef = useRef<{ key: string; then: MeaningThen } | null>(null);
  const meaningUnlockedRef = useRef<WeakSet<HTMLAudioElement>>(new WeakSet());
  const ayahMeaningRef = useRef<((index: number | null) => { url: string; key: string } | null) | null>(null);
  // The sequence index whose meaning was just read (its onEnded goes on);
  // TRACK_MEANING_DONE: a whole-Surah track's last ayah.
  const meaningDoneRef = useRef(-1);
  // Bumped when what the timeline counts changes outside React state (the
  // page's meaning cues, the meaning lengths arriving): a render follows.
  const [timelineRev, setTimelineRev] = useState(0);
  const setAyahMeaning = useCallback((fn: ((index: number | null) => { url: string; key: string } | null) | null) => {
    ayahMeaningRef.current = fn;
    setTimelineRev((v) => v + 1);
  }, []);
  const meaningCuesRef = useRef<MeaningCue[]>([]);
  // Meaning only (setMeaningOnly): the recitation is muted and skipped —
  // but its Bismillah preludes are heard (then, as with Ayah + meaning, the
  // Bismillah's meaning);
  // recitingRef: a `recite` cue's ayah is heard too.
  const meaningOnlyRef = useRef(false);
  const [meaningOnly, setMeaningOnlyState] = useState(false);
  const recitingRef = useRef(false);
  const bismillahMeaningRef = useRef<{ url: string; key: string } | null>(null);
  const setBismillahMeaning = useCallback((m: { url: string; key: string } | null) => {
    bismillahMeaningRef.current = m;
  }, []);
  // Al-Fatihah's Isti'adhah: its meaning after its prelude, before the
  // reciter's Bismillah (a whole-Surah track) or the sequence's next clip.
  const istiadhahMeaningRef = useRef<{ url: string; key: string } | null>(null);
  const setIstiadhahMeaning = useCallback((m: { url: string; key: string } | null) => {
    istiadhahMeaningRef.current = m;
  }, []);
  // The Surah prelude playing (its type), and the Juz ayah whose Bismillah
  // meaning was read.
  const preludeKindRef = useRef<string | null>(null);
  // Prelude stages still to play after the one now sounding, in order — e.g.
  // the Bismillah after the Surah-name announcement. Each: { url, kind }.
  const preludeQueueRef = useRef<{ url: string; kind: string }[]>([]);
  const juzBismillahDoneRef = useRef(-1);
  const juzIstiadhahDoneRef = useRef(-1);
  const isMutedRef = useRef(false);
  const volumeRef = useRef(1);
  // The recitation is fading out ahead of a meaning cue (its volume lowered).
  const cueFadingRef = useRef(false);
  // The meaning read last on this pass (a seek clears it): not again.
  const meaningCueReadRef = useRef<string | null>(null);
  // Where the last seek landed: a cue at or before it has been passed (a word
  // tapped at an ayah's start must not read the previous ayah's meaning).
  const meaningSeekFloorRef = useRef(-1);
  const setMeaningOnly = useCallback((on: boolean) => {
    meaningOnlyRef.current = on;
    setMeaningOnlyState(on);
  }, []);
  const setMeaningCues = useCallback((cues: MeaningCue[] | null) => {
    meaningCuesRef.current = cues ?? [];
    // The timeline's length follows (a setting changed while paused: the bar
    // and the lock screen showed the old length until something played).
    setTimelineRev((v) => v + 1);
  }, []);
  // The recitation's clock between iOS's coarse `currentTime` steps.
  const clockStepRef = useRef<{ raw: number; wall: number } | null>(null);
  // Starts the cue's meaning once the clock `t` reaches it (set below).
  const checkMeaningCueRef = useRef<(t: number) => boolean>(() => false);
  // One-shot start position for the next loadCurrent (see playBayan opts).
  const pendingStartAtRef = useRef<StartAt | null>(null);
  const pendingSeekRef = useRef<number | null>(null);
  // True while loadCurrent's own onLoaded owns pendingSeekRef on the main element.
  const onLoadedPendingRef = useRef(false);
  // True between loading a track with a forced start and applying it — the
  // element reports t=0 meanwhile, which would flash ayah 1 on screen.
  const forcedSeekPendingRef = useRef(false);
  // Preserves the current load's initial start across onError retries.
  const initialLoadStartRef = useRef<{
    startFn: ((dur: number) => number) | null;
    rawStartAt: number;
    hasForcedStart: boolean;
    trimOffset: number;
    meaningOnlyStart: boolean;
    fallbackDur: number;
  } | null>(null);
  // Tracks main/standby elements unlocked with an unmuted SILENT_WAV play inside a tap.
  const unlockedMainRef = useRef<WeakSet<HTMLAudioElement>>(new WeakSet());
  // Per-ayah prefetch: the next ayahs are downloaded into memory (blob URLs)
  // while the current one plays, so each ayah starts instantly instead of
  // waiting ~0.5s on the network after the previous one ends.
  const ayahBlobRef = useRef<Map<string, string>>(new Map());
  const ayahInflightRef = useRef<Set<string>>(new Set());
  // Paused by the listener (pause / the lock screen), not by the system.
  const userPausedRef = useRef(false);
  // The system or a call stopped sound; cleared only on an explicit start/resume.
  const haltRef = useRef(false);
  const soundHalted = () => haltRef.current || userPausedRef.current;
  const pendingEndRef = useRef<{
    kind: "main" | "meaning" | "prelude";
    el: HTMLAudioElement | null;
    src: string | null;
    run: () => void;
  } | null>(null);
  const knownDurationRef = useRef<{ src: string; duration: number }>({ src: "", duration: 0 });
  const endRefusalsRef = useRef<{ src: string; at: number; n: number }>({ src: "", at: 0, n: 0 });
  const mediaPauseAtRef = useRef(0);
  const sensorLostAtRef = useRef(0);
  // When the system last paused the recitation (a phone / FaceTime call):
  // it plays on once the call ends (see the audio-session effect). 0 = not.
  const interruptedRef = useRef(0);
  // When the audio session was last seen "interrupted" (a call — headphones
  // coming out never do that) while the recitation was on. Unlike
  // interruptedRef it survives a resume that iOS refused; 0 = not.
  const callAtRef = useRef(0);
  // Last stop caused by the system or our call guess (survives tryResume clearing callAtRef).
  const autoStopAtRef = useRef(0);
  // True only after a real "interrupted" state was seen on the AudioContext
  // call sensor (so a guess without an interruption never resumes during ringing).
  const callSeenRef = useRef(false);
  // When a ringing/statechange guess silenced or marked a call: lets
  // onInterrupted confirm it even if the listener took up to 90 s to answer.
  const callGuessAtRef = useRef(0);
  // When the call sensor last left "interrupted": stop retrying 60 s later.
  const callEndedAtRef = useRef(0);
  // Last call stop timestamp (set in silenceForCall and onOver) to ignore rapid media play bounce.
  const callStopAtRef = useRef(0);
  // Set when a phone call interrupts playback; stays true until the user opens
  // the app and presses Play (or starts a track in the app). Blocks lock-screen
  // play/seek/skip actions so hang-up signals cannot restart recitation.
  const callLockedRef = useRef(false);
  const callSensorRef = useRef<CallSensor | null>(null);
  const callCallbacksRef = useRef<{ onInterrupted: () => void; onOver: (mayResume: boolean) => void }>({
    onInterrupted: () => {},
    onOver: () => {},
  });
  // iOS 18 has navigator.audioSession without its `state`: a call shows only
  // as a lock-screen "pause" action and a statechange event within a few ms
  // of each other (owner's log, 2026-10-29). When each was last seen.
  const sysPauseAtRef = useRef(0);
  const stateChangeAtRef = useRef(0);
  const lastPlayAtRef = useRef(0);
  // Owner, 2026-12-29: last own play() issued while no real clip was sounding;
  // a play() made while a real clip already sounds cannot cause a statechange.
  const lastQuietPlayAtRef = useRef(0);
  const lastOwnPauseAtRef = useRef(0);
  const playingSinceRef = useRef<WeakMap<HTMLAudioElement, number>>(new WeakMap());
  const markOwnPlay = () => {
    const now = Date.now();
    lastPlayAtRef.current = now;
    const realEls = [
      audioARef.current,
      audioBRef.current,
      meaningARef.current,
      meaningBRef.current,
      preludeAudioRef.current,
    ];
    const anyRealSounding = realEls.some(
      (el) => Boolean(el && !el.paused && !el.ended && el.readyState >= 3),
    );
    if (!anyRealSounding) lastQuietPlayAtRef.current = now;
  };
  // When the recitation last played on by itself after a "call" (0 = never).
  // A lock-screen / Control Centre pause soon after that is the listener
  // stopping it, never another call — otherwise pause → "call" → plays on
  // again, and it could not be stopped (owner's iPhone, 2026-11-18).
  const autoResumeAtRef = useRef(0);
  // The page was closed (pagehide — the home-screen app swiped away): nothing
  // may start the recitation again from here.
  const pageClosedRef = useRef(false);
  // The hold (see HOLD_SRC): its element, whether it should be playing, when
  // a real clip was last heard, and when this code last started / stopped it
  // (a pause it didn't ask for is the system's: a call, another app).
  const holdAudioRef = useRef<HTMLAudioElement | null>(null);
  const holdWantedRef = useRef(false);
  const holdHeardAtRef = useRef(0);
  const holdOwnAtRef = useRef(0);
  // Tracks only our own hold play() calls so stopHold's pause never masks iOS replaying hold.
  const holdOwnPlayAtRef = useRef(0);
  const holdBlobUrlRef = useRef<string | null>(null);
  const holdBlobFallbackDoneRef = useRef(false);
  const holdRestartTimesRef = useRef<number[]>([]);
  const holdRestartWantedRef = useRef(false);
  const restartHoldRef = useRef<(why: string) => void>(() => {});
  const holdPauseWatchRef = useRef<HoldPauseWatch | null>(null);
  const leaveToIosRef = useRef<LeaveToIosController<HTMLAudioElement> | null>(null);
  const systemPauseRef = useRef<SystemPauseController | null>(null);
  const hiddenAtRef = useRef(0);
  const lastVisibleAtRef = useRef(0);
  const unlockingElsRef = useRef<Set<HTMLAudioElement>>(new Set());
  const playingElsRef = useRef<Set<HTMLAudioElement>>(new Set());
  const syncLockEligibleRef = useRef<() => void>(() => {});
  const lastRunningRateRef = useRef<number | null>(null);
  const heldSinceRef = useRef<number | null>(null);
  const lastLockSentRef = useRef<{ trackId: string | null; position: number } | null>(null);
  const lockHoldGraceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Measured length of each ayah clip of the Juz in play (index → seconds),
  // for the lock screen's whole-Juz progress bar (see juzPosition).
  const ayahDurRef = useRef<Map<number, number>>(new Map());
  // A Juz: the in-app player's own Juz time (the page measures it), which
  // the lock screen shows too.
  const juzTimingRef = useRef<{ elapsed: number; total: number } | null>(null);

  // After a call — or the iPad home-screen app coming back from another app —
  // iOS can leave the element "playing" without sound or time moving (pause
  // icon, 0:00, silence): if it hasn't moved shortly after play, load it again
  // from there. The prelude (a few seconds of Isti'adhah / Bismillah) still
  // stuck after that hands over to the reciter instead.
  const onPreludeEndedRef = useRef<(why?: string) => void>(() => {});
  const finishMeaningRef = useRef<(why?: string) => void>(() => {});
  const startHoldRef = useRef<() => void>(() => {});
  const mainClockLog = () => {
    const m = audioRef.current;
    return m
      ? `main t=${m.currentTime.toFixed(1)} dur=${Number.isFinite(m.duration) ? m.duration.toFixed(1) : m.duration}`
      : "main=none";
  };
  const recordKnownDuration = (el: HTMLAudioElement) => {
    const src = el.getAttribute("src") ?? "";
    if (!src || !Number.isFinite(el.duration) || el.duration <= 0) return;
    if (knownDurationRef.current.src !== src) {
      knownDurationRef.current = { src, duration: el.duration };
    } else if (el.duration > knownDurationRef.current.duration) {
      knownDurationRef.current.duration = el.duration;
    }
  };
  const lastCueRawAt = () => {
    const cues = meaningCuesRef.current;
    if (!cues.length || !currentRef.current || !isSurahTrackId(currentRef.current.id)) return 0;
    const surahNum = currentRef.current.id.replace(SURAH_TRACK_ID_PREFIX, "");
    const last = cues[cues.length - 1];
    return last.key.startsWith(`${surahNum}:`) ? last.at + currentTrimOffsetRef.current : 0;
  };
  const hasAudioSessionState = () => {
    const session = (navigator as Navigator & { audioSession?: { state?: string } }).audioSession;
    return session?.state !== undefined;
  };
  const leavableActiveEl = (): HTMLAudioElement | undefined => {
    if (document.visibilityState !== "hidden" || !isAppleTouch() || hasAudioSessionState()) {
      return undefined;
    }
    const activeEl = meaningRef.current
      ? meaningAudioRef.current
      : isPreludeRef.current
        ? preludeAudioRef.current
        : audioRef.current;
    if (!activeEl || activeEl.paused || activeEl.ended) return undefined;
    return activeEl;
  };
  // Meaning only, a whole-Surah track: the next meaning from `t` (see
  // meaningOnlyFrom).
  const meaningOnlyFromRef = useRef<(t: number) => void>(() => {});
  // Meaning only: the last Surah (or the queue) read to its end. Play then
  // starts that Surah again — it found no meaning left and ended at once.
  const meaningOnlyOverRef = useRef(false);
  // Meaning only: where the Surah is (the last meaning's cue), kept here — the
  // paused recitation's own clock isn't reliable: iOS reloads a long-paused
  // element in the background, its time back at 0 and seeks on it lost; the
  // next meaning was looked up from 0 and ayahs 1 and 2 were read in turn,
  // over and over.
  const meaningOnlyAtRef = useRef<number | null>(null);
  const meaningOnlyClock = (el: HTMLAudioElement) =>
    meaningOnlyAtRef.current ?? Math.max(0, el.currentTime - currentTrimOffsetRef.current);
  const playFromQueueRef = useRef<(index: number) => void>(() => {});
  const currentIndexRef = useRef(0);
  const kickIfStuck = useCallback((el: HTMLAudioElement, retried = false) => {
    const prelude = el === preludeAudioRef.current;
    const isMeaning = el === meaningARef.current || el === meaningBRef.current;
    const isActive = () =>
      prelude
        ? isPreludeRef.current
        : isMeaning
          ? Boolean(meaningRef.current && meaningAudioRef.current === el)
          : audioRef.current === el;
    const t0 = el.currentTime;
    setTimeout(() => {
      if (!isActive() || el.paused || el.ended || userPausedRef.current) return;
      if (Math.abs(el.currentTime - t0) > 0.05 || el.readyState < 3) return;
      const src = el.getAttribute("src");
      if (!src) return;
      if (retried) {
        if (prelude) {
          el.pause();
          onPreludeEndedRef.current("stuck");
          return;
        }
        // (Not in the home-screen app: with no sound at all there, every
        // meaning would be skipped in silence. The notice below instead.)
        if (isMeaning && !isStandalone()) {
          el.pause();
          finishMeaningRef.current("stuck");
          return;
        }
        // Still frozen after a reload in the home-screen app: some iPads give
        // that app no sound at all (Safari on the same iPad plays). Say so,
        // instead of a pause icon over silence.
        if (isStandalone()) {
          userPausedRef.current = true;
          el.pause();
          setIsPlaying(false);
          setIsLoading(false);
          setError(t(storedUiLang(), STANDALONE_SILENT));
        }
        return;
      }
      el.src = src;
      el.load();
      el.addEventListener(
        "loadedmetadata",
        () => {
          // Moved on meanwhile (another track or clip on this element, a
          // pause): not this old position, and not played again.
          if (!isActive() || el.getAttribute("src") !== src || userPausedRef.current) return;
          try {
            el.currentTime = t0;
          } catch {
            /* ignore */
          }
          if (soundHalted()) return;
          syncLockEligibleRef.current();
          markOwnPlay();
          el.play().then(() => kickIfStuck(el, true)).catch(() => {});
        },
        { once: true },
      );
    }, 2000);
    // Reads only refs (and itself).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Long hold WAV created once synchronously inside a tap; falls back to the
  // static file if Blob / ObjectURL fails or play() rejects with NotSupportedError.
  const getHoldSrc = useCallback((): string => {
    if (holdBlobFallbackDoneRef.current) return HOLD_SRC;
    if (holdBlobUrlRef.current) return holdBlobUrlRef.current;
    try {
      const wav = makeHoldWav(HOLD_SECONDS);
      const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
      holdBlobUrlRef.current = url;
      return url;
    } catch {
      return HOLD_SRC;
    }
  }, []);

  const isAudioInterrupted = () => {
    const session = (navigator as Navigator & { audioSession?: { state?: string } }).audioSession;
    return session?.state === "interrupted" || callSensorRef.current?.state() === "interrupted";
  };

  // Start the hold element, falling back once per page from the blob URL to
  // the static file when iOS refuses it with NotSupportedError.
  const playHoldWithFallback = useCallback(
    (h: HTMLAudioElement, context: "start" | "prime" | "restart"): Promise<boolean> => {
      const attempt = (isFallback: boolean): Promise<boolean> => {
        holdOwnAtRef.current = Date.now();
        holdOwnPlayAtRef.current = Date.now();
        markOwnPlay();
        return h
          .play()
          .then(() => {
            if (context === "prime" && !holdWantedRef.current) {
              holdOwnAtRef.current = Date.now();
              h.pause();
            } else if (
              context === "restart" &&
              (!holdWantedRef.current || userPausedRef.current || pageClosedRef.current)
            ) {
              holdOwnAtRef.current = Date.now();
              h.pause();
              return false;
            }
            return true;
          })
          .catch((e: unknown) => {
            const name = (e as { name?: string } | null)?.name;
            if (
              !isFallback &&
              !holdBlobFallbackDoneRef.current &&
              name === "NotSupportedError" &&
              h.getAttribute("src") !== HOLD_SRC
            ) {
              holdBlobFallbackDoneRef.current = true;
              alog("hold: blob refused → static file");
              holdOwnAtRef.current = Date.now();
              h.src = HOLD_SRC;
              h.load();
              return attempt(true);
            }
            if (context === "start") alog(`hold: play() refused ${name}`);
            else if (context === "restart") alog(`hold: restart refused ${name}`);
            return false;
          });
      };
      return attempt(false);
    },
    []
  );

  // Restart the hold after a lone pause at lock, capped at 3 attempts per 60 s.
  // A refused restart never pauses playback; it waits for `playing` or `visible`.
  const restartHold = useCallback(
    (why: string) => {
      const h = holdAudioRef.current;
      if (
        !h ||
        !isAppleTouch() ||
        !holdWantedRef.current ||
        userPausedRef.current ||
        pageClosedRef.current ||
        isAudioInterrupted() ||
        holdPauseWatchRef.current?.pending()
      ) {
        return;
      }
      if (!h.paused) {
        holdRestartWantedRef.current = false;
        return;
      }
      const now = Date.now();
      const recent = holdRestartTimesRef.current.filter((t) => now - t < HOLD_RESTART_WINDOW_MS);
      holdRestartTimesRef.current = recent;
      if (recent.length >= HOLD_MAX_RESTARTS) {
        // Keep waiting so `playing` or `visible` retries once the 60 s window has room.
        holdRestartWantedRef.current = true;
        alog(`hold: restart cap reached (3/60s) (${why})`);
        return;
      }
      recent.push(now);
      holdRestartWantedRef.current = false;
      if (!h.getAttribute("src")) h.src = getHoldSrc();
      playHoldWithFallback(h, "restart")
        .then((ok) => {
          if (ok) alog(`hold: restarted (${why})`);
          else holdRestartWantedRef.current = true;
        })
        .catch(() => {
          holdRestartWantedRef.current = true;
        });
    },
    [getHoldSrc, playHoldWithFallback]
  );
  restartHoldRef.current = restartHold;

  // iOS 27 has no navigator.audioSession.state: start an unconnected
  // AudioContext inside the tap to observe "interrupted" during calls.
  const startCallSensor = useCallback(() => {
    if (!isAppleTouch() || typeof window === "undefined") return;
    const session = (navigator as Navigator & { audioSession?: { state?: string } }).audioSession;
    if (session?.state !== undefined) return;
    if (!callSensorRef.current) {
      callSensorRef.current = createCallSensor({
        create: () => {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          return Ctx ? (new Ctx() as unknown as AudioContextLike) : null;
        },
        onInterrupted: () => callCallbacksRef.current.onInterrupted(),
        onOver: (mayResume) => callCallbacksRef.current.onOver(mayResume),
        mayTakeBack: () => !haltRef.current,
        onLost: () => {
          const now = Date.now();
          sensorLostAtRef.current = now;
          if (
            !hasAudioSessionState() &&
            haltRef.current &&
            mediaPauseAtRef.current > 0 &&
            now - mediaPauseAtRef.current < 1500 &&
            !systemPauseRef.current?.armed()
          ) {
            alog(`system-pause: armed holdOnly from sensor lost (${now - mediaPauseAtRef.current}ms after media pause)`);
            systemPauseRef.current?.onSystemPause(mediaPauseAtRef.current, 0, { holdOnly: true });
          }
        },
        log: (msg) => alog(msg),
      });
    }
    callSensorRef.current.start();
  }, []);

  // The hold on (see HOLD_SRC). Inside a tap the first time (iOS starts an
  // element without one only after a tap has started it); a no-op when it
  // already plays.
  const startHold = useCallback(() => {
    startCallSensor();
    const h = holdAudioRef.current;
    if (!h || !isAppleTouch() || pageClosedRef.current) return;
    holdWantedRef.current = true;
    holdHeardAtRef.current = Date.now();
    if (!h.paused) return;
    if (!h.getAttribute("src")) h.src = getHoldSrc();
    playHoldWithFallback(h, "start").then((ok) => {
      if (ok) alog("hold: on");
    });
  }, [getHoldSrc, startCallSensor, playHoldWithFallback]);
  startHoldRef.current = startHold;
  const stopHold = useCallback((why: string) => {
    holdPauseWatchRef.current?.cancel();
    holdRestartWantedRef.current = false;
    holdWantedRef.current = false;
    syncLockEligibleRef.current();
    if (!why.startsWith("call") && why !== "system pause") {
      lastOwnPauseAtRef.current = Date.now();
      callSensorRef.current?.stop();
    }
    const h = holdAudioRef.current;
    if (!h || h.paused) return;
    holdOwnAtRef.current = Date.now();
    h.pause();
    alog(`hold: off (${why})`);
  }, []);

  const [queue, setQueue] = useState<BayanWithRelations[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  currentIndexRef.current = currentIndex;
  const [isPlaying, setIsPlaying] = useState(false);
  const [playRefused, setPlayRefused] = useState(false);
  useEffect(() => { if (isPlaying) setPlayRefused(false); }, [isPlaying]);
  /** A self-started play() the browser refused (not a load error). */
  const noteRefusal = (e: unknown) => {
    if (e instanceof DOMException && e.name === "NotAllowedError") setPlayRefused(true);
  };
  const [meaningClip, setMeaningClip] = useState<MeaningClipState | null>(null);
  const [meaningCurrentTime, setMeaningCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  // The spinner is only for a real wait. A clip hand-over, a new clip's first
  // few-ms "waiting" or a play() that is a moment late must not flash it, and
  // a stalled clip that went on playing must not leave it up (iPhone Safari
  // does not always fire `playing` again after a stall — owner's recording,
  // 2026-12-22: spinner over Al-Fatihah ayahs 4-5 while the audio ran).
  // `showLoadingIfStalled` shows it only when the clip has not moved after
  // STALL_MS; `settleIfMoving` (timeupdate / canplay) clears it as soon as
  // the clip really plays.
  const STALL_MS = 400;
  const lastMovedRef = useRef<{ el: HTMLAudioElement | null; t: number }>({ el: null, t: -1 });
  // True after the last lock-screen push sent held (rate 0.01), so
  // settleIfMoving pushes running as soon as playback moves again.
  const lockHeldRef = useRef(false);
  const showLoadingIfStalled = (getEl: () => HTMLAudioElement | null, allowPaused = false) => {
    clearTimeout(waitingTimerRef.current);
    const el0 = getEl();
    const t0 = el0?.currentTime ?? 0;
    // Start a fresh movement baseline for this wait so an older clip's time
    // never makes the new wait look like it already moved.
    if (el0) lastMovedRef.current = { el: el0, t: t0 };
    waitingTimerRef.current = setTimeout(() => {
      const el = getEl();
      if (!el || userPausedRef.current) return;
      if (!allowPaused && (el.paused || el.ended)) return;
      if (!el.paused && !el.ended && el.readyState >= 3 && el.currentTime > t0 + 0.05) return;
      setIsLoading(true);
    }, STALL_MS);
  };
  const settleIfMoving = (el: HTMLAudioElement) => {
    const prev = lastMovedRef.current;
    // Reset when the element changes OR time jumped backwards (new Surah / seek)
    // so e.g. Surah 1 ending at 45 s doesn't block Surah 2 from settling.
    if (prev.el !== el || el.currentTime < prev.t) {
      lastMovedRef.current = { el, t: el.currentTime };
      return;
    }
    const moved = el.currentTime > prev.t + 0.05;
    if (!moved) return;
    lastMovedRef.current = { el, t: el.currentTime };
    if (el.paused || el.ended) return;
    clearTimeout(waitingTimerRef.current);
    setIsLoading(false);
    if (lockHeldRef.current) pushLockPositionRef.current();
  };
  // Release any warmed MP3 buffer when the provider unmounts.
  useEffect(() => {
    return () => {
      const w = warmAudioRef.current;
      if (w) {
        w.removeAttribute("src");
        w.load();
      }
    };
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);
  const [continueListening, setContinueListening] =
    useState<ContinueListening | null>(null);

  // Custom Prelude State (Isti'adhah & Bismillah)
  const [isPrelude, setIsPrelude] = useState(false);
  const [preludeType, setPreludeType] = useState<"name" | "fatihah" | "bismillah" | "none" | null>(null);
  const [preludeCurrentTime, setPreludeCurrentTime] = useState(0);
  const [preludeDuration, setPreludeDuration] = useState(0);
  // Per-ayah Juz sequence position (for the progress bar & current-ayah verse).
  const [ayahSequence, setAyahSequence] = useState<AyahSequenceState | null>(null);
  const [endMode, setEndModeState] = useState<EndMode>("next");
  const endModeRef = useRef<EndMode>("next");
  endModeRef.current = endMode;
  const sequenceEndHandlerRef = useRef<((mode: EndMode) => boolean) | null>(null);

  const current = queue[currentIndex] ?? null;

  // Restore saved preferences & purge legacy demo references
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      if (typeof prefs.volume === "number") setVolumeState(prefs.volume);
      if (typeof prefs.playbackRate === "number")
        setPlaybackRateState(prefs.playbackRate);
      if (typeof prefs.isMuted === "boolean") setIsMuted(prefs.isMuted);
      const mode = localStorage.getItem(END_MODE_KEY);
      if (mode && (END_MODES as readonly string[]).includes(mode)) setEndModeState(mode as EndMode);

      const last = localStorage.getItem(LAST_KEY);
      if (last) {
        const parsed = JSON.parse(last);
        if (parsed?.bayan?.audioUrl?.includes("SoundHelix")) {
          localStorage.removeItem(LAST_KEY);
        } else {
          setContinueListening(parsed);
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  // The optional account brought where listening stopped on another device:
  // the home's « Continue » follows it (unless something is playing here).
  useEffect(() => {
    const reload = () => {
      if (typeof navigator !== "undefined" && navigator.mediaSession?.playbackState === "playing") return;
      try {
        const last = JSON.parse(localStorage.getItem(LAST_KEY) ?? "null") as ContinueListening | null;
        setContinueListening(last?.bayan ? last : null);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener(READING_SYNCED_EVENT, reload);
    return () => window.removeEventListener(READING_SYNCED_EVENT, reload);
  }, []);

  // Single rule deciding which <audio> elements are muted so iOS WebKit's lock
  // screen only ever follows the active clip (or the hold during gaps).
  const syncLockEligible = useCallback(() => {
    const activeEl = meaningRef.current
      ? meaningAudioRef.current
      : isPreludeRef.current
        ? preludeAudioRef.current
        : audioRef.current;

    const specs: { id: string; el: HTMLAudioElement | null; isRealClip: boolean }[] = [
      { id: "hold", el: holdAudioRef.current, isRealClip: false },
      { id: "mainA", el: audioARef.current, isRealClip: true },
      { id: "mainB", el: audioBRef.current, isRealClip: true },
      { id: "prelude", el: preludeAudioRef.current, isRealClip: true },
      { id: "meaningA", el: meaningARef.current, isRealClip: true },
      { id: "meaningB", el: meaningBRef.current, isRealClip: true },
    ];

    const isSounding = (el: HTMLAudioElement) =>
      !el.paused &&
      !el.ended &&
      el.readyState >= 3 &&
      el.getAttribute("src") !== SILENT_WAV &&
      playingElsRef.current.has(el);

    const isUnlocking = (el: HTMLAudioElement) =>
      unlockingElsRef.current.has(el) || (!el.paused && el.getAttribute("src") === SILENT_WAV);

    const juzPrelude = Boolean(ayahSeqRef.current && ayahSeqRef.current.preStep >= 0);
    const activeIsSilentMain =
      activeEl === audioRef.current &&
      !meaningRef.current &&
      !isPreludeRef.current &&
      meaningOnlyRef.current &&
      !recitingRef.current &&
      !juzPrelude;
    const effectiveUserMuted = isMutedRef.current || activeIsSilentMain;

    const input: LockElementState[] = [];
    for (const s of specs) {
      if (!s.el) continue;
      input.push({
        id: s.id,
        isRealClip: s.isRealClip,
        sounding: s.isRealClip ? isSounding(s.el) : !s.el.paused && !s.el.ended,
        isActive: s.isRealClip && s.el === activeEl,
        isUnlocking: isUnlocking(s.el),
      });
    }

    const mutedMap = computeLockMuted(input, effectiveUserMuted);
    for (const s of specs) {
      if (!s.el || !(s.id in mutedMap)) continue;
      const want = mutedMap[s.id];
      if (s.el.muted !== want) s.el.muted = want;
    }
  }, []);
  syncLockEligibleRef.current = syncLockEligible;

  // Sync volume, mute & playbackRate to HTML5 audio elements. Every new src
  // load() resets playbackRate to defaultPlaybackRate, so both are set — else
  // the next Surah (or the prelude) played at 1× while the button said 1.25×.
  useEffect(() => {
    for (const el of [audioARef.current, audioBRef.current, preludeAudioRef.current, meaningARef.current, meaningBRef.current]) {
      if (!el) continue;
      el.volume = volume;
      el.defaultPlaybackRate = playbackRate;
      el.playbackRate = playbackRate;
    }
    isMutedRef.current = isMuted;
    volumeRef.current = volume;
    cueFadingRef.current = false;
    syncLockEligible();
  }, [volume, isMuted, playbackRate, meaningOnly, syncLockEligible]);

  // Keep the screen awake while a recitation is playing (Screen Wake Lock API).
  // The browser drops the lock whenever the tab is hidden, so re-acquire on
  // return. Release is delayed briefly so ayah-to-ayah gaps don't let it lapse.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || sentinel || document.visibilityState !== "visible") return;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          lock.release().catch(() => {});
          return;
        }
        sentinel = lock;
        lock.addEventListener("release", () => {
          if (sentinel === lock) sentinel = null;
        });
      } catch {
        /* denied (e.g. battery saver) — nothing to do */
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible" && isPlaying) acquire();
    };

    if (isPlaying) {
      acquire();
      document.addEventListener("visibilitychange", onVisibility);
    }

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      const lock = sentinel;
      sentinel = null;
      if (lock) setTimeout(() => lock.release().catch(() => {}), 3000);
    };
  }, [isPlaying]);

  const persistLast = useCallback(
    (bayan: BayanWithRelations, position: number) => {
      // A Play tried in the app tour isn't kept (unless it was playing before).
      if (!shouldPersistPlayback()) return;
      try {
        localStorage.setItem(
          LAST_KEY,
          JSON.stringify({ bayan, position } satisfies ContinueListening)
        );
      } catch {
        /* ignore */
      }
    },
    []
  );

  // Stop a meaning clip without going on (the listener moved elsewhere).
  // True when one was playing.
  const cancelMeaning = useCallback((): boolean => {
    if (!meaningRef.current) return false;
    clearTimeout(waitingTimerRef.current);
    meaningRef.current = null;
    setMeaningClip(null);
    setMeaningCurrentTime(0);
    const mel = meaningAudioRef.current;
    if (mel) {
      mel.pause();
      mel.removeAttribute("src");
      mel.load();
    }
    // Keep any primed src on standby (url check in startMeaning guards stale clips),
    // only ensure it cannot keep playing.
    const sb = standbyMeaning();
    if (sb && !sb.paused) sb.pause();
    return true;
  }, []);

  // iOS lets an element start without a tap only once one has started it
  // (the meaning clip starts from an ayah's end): unlock both inside the tap.
  // Not muted: a muted start doesn't count on iOS (the meaning stayed silent
  // on iPad) — the clip is silent anyway. A failed try may try again.
  const unlockMeaning = useCallback(() => {
    if (!needsElementUnlock()) {
      for (const mel of [meaningARef.current, meaningBRef.current]) {
        if (mel) meaningUnlockedRef.current.add(mel);
      }
      syncLockEligibleRef.current();
      return;
    }
    for (const mel of [meaningARef.current, meaningBRef.current]) {
      if (!mel || meaningUnlockedRef.current.has(mel)) continue;
      // Never disturb the one in use while a meaning plays, or a primed standby clip.
      if (meaningRef.current && mel === meaningAudioRef.current) continue;
      const src = mel.getAttribute("src");
      if (meaningRef.current && src && src !== SILENT_WAV && mel.paused && !mel.error) continue;
      meaningUnlockedRef.current.add(mel);
      unlockingElsRef.current.add(mel);
      // Unmute right before playing SILENT_WAV so a play without a tap is
      // refused honestly and a tap-time play actually unlocks the element.
      mel.muted = false;
      mel.src = SILENT_WAV;
      markOwnPlay();
      // (Paused only while still on the silent clip: a meaning may have taken over.)
      mel
        .play()
        .then(() => {
          if (mel.getAttribute("src") === SILENT_WAV) mel.pause();
        })
        .catch(() => {
          meaningUnlockedRef.current.delete(mel);
        })
        .finally(() => {
          unlockingElsRef.current.delete(mel);
          syncLockEligibleRef.current();
        });
    }
  }, []);

  const primeFromTap = useCallback(() => {
    if (!needsElementUnlock()) {
      for (const el of [audioARef.current, audioBRef.current, preludeAudioRef.current]) {
        if (el) unlockedMainRef.current.add(el);
      }
      standbyUnlockedRef.current = true;
      syncLockEligibleRef.current();
      unlockMeaning();
      return;
    }
    for (const el of [audioARef.current, audioBRef.current, preludeAudioRef.current]) {
      if (!el || !el.paused || (el.getAttribute("src") && el.getAttribute("src") !== SILENT_WAV)) continue;
      // Looping silent clip, not muted: a muted start doesn't unlock the element
      // on iOS (see unlockMeaning). Looping: no `ended` reaching the player's handlers.
      const { loop } = el;
      el.loop = true;
      unlockingElsRef.current.add(el);
      // Unmute right before playing SILENT_WAV so iOS counts it as a real gesture unlock.
      el.muted = false;
      el.src = SILENT_WAV;
      markOwnPlay();
      el.play()
        .then(() => {
          unlockedMainRef.current.add(el);
          if (el === audioBRef.current) standbyUnlockedRef.current = true;
          // Only while still on the silent clip: the recitation may have taken over.
          if (el.getAttribute("src") !== SILENT_WAV) return;
          // (Our own pause: not the system's, so nothing tries to resume it.)
          userPausedRef.current = true;
          el.pause();
        })
        .catch(() => {
          unlockedMainRef.current.delete(el);
          if (el === audioBRef.current) standbyUnlockedRef.current = false;
        })
        .finally(() => {
          el.loop = loop;
          unlockingElsRef.current.delete(el);
          syncLockEligibleRef.current();
        });
    }
    // The hold too (see HOLD_SRC): started once here, so the app may start
    // it by itself with the recitation after the page change.
    startCallSensor();
    const h = holdAudioRef.current;
    if (h && h.paused && isAppleTouch()) {
      if (!h.getAttribute("src")) h.src = getHoldSrc();
      void playHoldWithFallback(h, "prime");
    }
    unlockMeaning();
  }, [unlockMeaning, getHoldSrc, startCallSensor, playHoldWithFallback]);

  /**
   * Loads a track into the HTML5 audio element (with its Surah prelude when
   * one applies). Falls back to a known-good recitation if the track has no URL.
   */
  const loadCurrent = useCallback(
    async (bayan: BayanWithRelations, autoplay: boolean) => {
      meaningOnlyOverRef.current = false;
      pendingEndRef.current = null;
      // A Surah the reciter's server doesn't have (some Audio Only reciters
      // publish only part of the Quran): say so instead of loading a 404 —
      // and never swap in another reciter's voice.
      const missing = surahMissingFor(bayan);
      if (missing) {
        pendingStartAtRef.current = null;
        // Clear any pending seek from the previous track so it never lands here.
        pendingSeekRef.current = null;
        onLoadedPendingRef.current = false;
        forcedSeekPendingRef.current = false;
        initialLoadStartRef.current = null;
        ayahSeqRef.current = null;
        setAyahSequence(null);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.removeAttribute("src");
        }
        setIsPlaying(false);
        setIsLoading(false);
        setError(missing);
        return;
      }
      const forcedStart = pendingStartAtRef.current;
      // A function start resolves against the real duration on metadata; until
      // then use the track's nominal duration so the UI shows the right ayah.
      const startFn = typeof forcedStart === "function" ? forcedStart : null;
      const nominalDur = bayan.durationSeconds || 0;
      const forcedStartAt: number | null = startFn
        ? nominalDur > 0 ? startFn(nominalDur) : 0
        : (forcedStart as number | null);
      const hasForcedStart = Boolean(startFn || (forcedStartAt && forcedStartAt > 0));
      pendingStartAtRef.current = null;
      // Clear any pending seek from the previous track so it never lands here.
      pendingSeekRef.current = null;
      onLoadedPendingRef.current = false;
      initialLoadStartRef.current = null;
      // A forced start holds the shown time from here: the old track can
      // still tick while the new one's source resolves, and its time read
      // against the new track showed another ayah (owner, 2026-12-15).
      forcedSeekPendingRef.current = hasForcedStart;
      cancelMeaning();
      // The same Surah again (a repeat, previous at its start): its cues stay
      // — the page sets them only when they change, and without them its
      // meanings were never read again.
      const again = isSurahTrackId(bayan.id) && meaningCuesRef.current[0]?.key.startsWith(`${bayan.id.replace(SURAH_TRACK_ID_PREFIX, "")}:`);
      if (!again) meaningCuesRef.current = [];
      meaningCueReadRef.current = null;
      meaningOnlyAtRef.current = null;
      meaningSeekFloorRef.current = -1;
      meaningDoneRef.current = -1;
      setError(null);
      retryCountRef.current = 0;
      retryTokenRef.current += 1;
      if (!autoplay) {
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        setIsPlaying(false);
      }
      lastRawTimeRef.current = 0;
      // Any normal load cancels an in-flight per-ayah Juz sequence.
      ayahSeqRef.current = null;
      setAyahSequence(null);
      clearStandby();
      ayahBlobRef.current.forEach((b) => URL.revokeObjectURL(b));
      ayahBlobRef.current.clear();
      const localAudioUrl =
        bayan.audioSource === "local" && bayan.audioUrl && !bayan.audioUrl.includes("SoundHelix")
          ? bayan.audioUrl
          : null;

      // ── TRACK AUDIO ─────────────────────────────────────────────────────
      if (localAudioUrl) {
        const isSurah = isSurahTrackId(bayan.id);
        const surahNum = isSurah ? Number(bayan.id.replace(SURAH_TRACK_ID_PREFIX, "")) : null;
        const preludeReciter = isSurah ? resolveActiveReciter(bayan) : null;
        const preludeCfg = surahNum ? getSurahPreludeConfig(surahNum, preludeReciter) : null;
        const trimOffset = surahNum ? getReciterAyah1TrimOffset(surahNum, bayan.speaker?.slug) : 0;
        currentTrimOffsetRef.current = trimOffset;

        // Opening preludes, in order: a Surah-name announcement ("سُورَةُ …"),
        // then the Isti'adhah / Bismillah. Resuming mid-surah (forcedStartAt)
        // skips them. Audio Only reciters get neither (both resolvers return
        // nothing), so their raw stream plays as-is.
        const nameUrl = isSurah && surahNum && !hasForcedStart ? getSurahNameClip(surahNum, preludeReciter) : null;
        const bismillah =
          preludeCfg && preludeCfg.hasPrelude && preludeCfg.url && !hasForcedStart ? preludeCfg : null;
        const stages: { url: string; kind: string }[] = [];
        if (nameUrl) stages.push({ url: nameUrl, kind: "name" });
        if (bismillah?.url) stages.push({ url: bismillah.url, kind: bismillah.type });

        if (stages.length) {
          isPreludeRef.current = true;
          preludeKindRef.current = stages[0].kind;
          preludeQueueRef.current = stages.slice(1);
          setIsPrelude(true);
          // Set initial prelude stage ("name" if announced, otherwise "fatihah" or "bismillah")
          setPreludeType(stages[0].kind as "name" | "fatihah" | "bismillah" | "none");
          setPreludeCurrentTime(0);
          // The name clip's length isn't known until it loads (onPreludeLoaded);
          // the Bismillah / Isti'adhah clip's is fixed.
          setPreludeDuration(stages[0].kind === "name" ? 0 : bismillah?.duration ?? 0);
          setCurrentTime(0);
          setDuration(bayan.durationSeconds ? Math.max(0, bayan.durationSeconds - trimOffset) : 300);

          const pel = preludeAudioRef.current;
          if (pel) {
            pel.src = stages[0].url;
            pel.currentTime = 0;
            pel.load();
            if (autoplay) {
              showLoadingIfStalled(() => preludeAudioRef.current);
              syncLockEligibleRef.current();
              markOwnPlay();
              pel.play().then(() => {
                setIsPlaying(true);
                kickIfStuck(pel);
              }).catch((e) => {
                if (playOvertaken(e)) return;
                clearTimeout(waitingTimerRef.current);
                setIsPlaying(false);
                setIsLoading(false);
                noteRefusal(e);
              });
            }
          }

          // Preload reciter stream in background — inside a tap, unlock the
          // main element with an unmuted SILENT_WAV play first (never a real
          // src, and never muted since muted starts do not unlock on iOS).
          const el = audioRef.current;
          if (el) {
            const preludeLoadToken = retryTokenRef.current;
            const inTap = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation?.isActive ?? true;
            if (autoplay && inTap && needsElementUnlock() && !unlockedMainRef.current.has(el) && !unlockingElsRef.current.has(el)) {
              unlockingElsRef.current.add(el);
              el.muted = false;
              el.src = SILENT_WAV;
              markOwnPlay();
              el.play()
                .then(() => {
                  unlockedMainRef.current.add(el);
                  if (el.getAttribute("src") === SILENT_WAV) el.pause();
                })
                .catch(() => {
                  unlockedMainRef.current.delete(el);
                })
                .finally(() => {
                  unlockingElsRef.current.delete(el);
                  if (retryTokenRef.current === preludeLoadToken && audioRef.current === el && el.getAttribute("src") === SILENT_WAV) {
                    el.preload = "auto";
                    el.src = localAudioUrl;
                    el.load();
                  }
                  syncLockEligibleRef.current();
                });
            } else {
              el.preload = "auto";
              el.src = localAudioUrl;
              el.load();
            }
          }
          return;
        }

        // Standard non-prelude track (Surah 9, Juz files, etc.)
        if (preludeAudioRef.current) {
          preludeAudioRef.current.pause();
          preludeAudioRef.current.src = "";
        }
        preludeQueueRef.current = [];
        isPreludeRef.current = false;
        setIsPrelude(false);
        setPreludeType(null);
        setPreludeCurrentTime(0);
        setPreludeDuration(0);
        currentTrimOffsetRef.current = 0;

        const el = audioRef.current;
        if (!el) return;

        // Only show the stall spinner when playback was actually requested
        // (cueBayan preloads silently without spinning before Play is tapped).
        const meaningOnlyStart = autoplay && meaningOnlyRef.current && isSurah;
        el.preload = "auto";
        el.src = localAudioUrl;
        el.load();
        // Armed after src/load so the baseline is the new clip (0), not the old Surah's time.
        if (autoplay && !meaningOnlyStart) showLoadingIfStalled(() => audioRef.current);

        const isQuran = isQuranTrack(bayan.id);
        const saved = isQuran ? 0 : (readPositions()[bayan.id] ?? 0);
        const startAt =
          forcedStartAt && forcedStartAt > 0
            ? forcedStartAt
            : saved > 0 && saved < bayan.durationSeconds - 5 ? saved : 0;
        // Forced starts are on the track timeline (ayah-1 trim offset excluded),
        // like seek(); saved positions are raw element time.
        const rawStartAt = forcedStartAt && forcedStartAt > 0 ? startAt + trimOffset : startAt;
        setCurrentTime(startAt);
        if (startFn && nominalDur > 0) setDuration(Math.max(0, nominalDur - trimOffset));
        forcedSeekPendingRef.current = hasForcedStart;

        // Start playback ASAP — meaning only: its first meaning once the
        // start is placed (onLoaded), the recitation itself not played.
        if (autoplay && !meaningOnlyStart) {
          syncLockEligibleRef.current();
          markOwnPlay();
          el.play().then(() => kickIfStuck(el)).catch((e) => {
            if (playOvertaken(e)) return;
            clearTimeout(waitingTimerRef.current);
            setIsPlaying(false);
            setIsLoading(false);
            noteRefusal(e);
          });
        }

        // Once metadata arrives, apply duration
        const loadToken = retryTokenRef.current;
        onLoadedPendingRef.current = true;
        initialLoadStartRef.current = {
          startFn,
          rawStartAt,
          hasForcedStart,
          trimOffset,
          meaningOnlyStart,
          fallbackDur: bayan.durationSeconds,
        };
        const onLoaded = () => {
          if (retryTokenRef.current !== loadToken) return;
          onLoadedPendingRef.current = false;
          let effectiveStart: number | null = null;
          if (pendingSeekRef.current !== null) {
            // The listener moved (e.g. Next/skip) while metadata was loading:
            // prefer their target over the initial start for this load.
            const pending = pendingSeekRef.current;
            pendingSeekRef.current = null;
            const rawMax = Number.isFinite(el.duration) && el.duration > 1 ? el.duration - 1 : pending;
            const clamped = Math.max(0, Math.min(pending, rawMax));
            try {
              el.currentTime = clamped;
            } catch {
              /* ignore */
            }
            effectiveStart = Math.max(0, clamped - trimOffset);
            setCurrentTime(effectiveStart);
            meaningCueReadRef.current = null;
            meaningSeekFloorRef.current = effectiveStart;
          } else {
            if (startFn) {
              const realDur = Number.isFinite(el.duration) ? el.duration - trimOffset : nominalDur;
              const t = Math.max(0, Math.min(startFn(realDur), realDur - 1));
              try {
                el.currentTime = t + trimOffset;
              } catch {
                /* ignore */
              }
              setCurrentTime(t);
            } else if (startAt > 0) {
              try {
                el.currentTime = rawStartAt;
              } catch {
                /* ignore */
              }
            } else {
              try {
                el.currentTime = 0;
              } catch {
                /* ignore */
              }
            }
            // A link's ayah: the meanings before it count as passed (2:3 opened
            // with 2:2's meaning, its stop lying just inside 2:3's start).
            if (hasForcedStart) {
              meaningCueReadRef.current = null;
              meaningSeekFloorRef.current = Math.max(0, el.currentTime - trimOffset);
            }
          }
          forcedSeekPendingRef.current = false;
          // Keep initialLoadStartRef until real playback starts (onPlaying) or
          // all retries are exhausted, so an error after metadata keeps the start.
          setDuration(
            Number.isFinite(el.duration) ? Math.max(0, el.duration - trimOffset) : bayan.durationSeconds
          );
          // On a slow network, metadata arrives before playable audio bytes
          // (readyState === 1). Only clear the spinner when not waiting to play.
          if (!autoplay || meaningOnlyStart || userPausedRef.current || (!el.paused && el.readyState >= 3)) {
            clearTimeout(waitingTimerRef.current);
            setIsLoading(false);
          }
          if (meaningOnlyStart) meaningOnlyFromRef.current(effectiveStart ?? Math.max(0, el.currentTime - trimOffset));
        };
        // Capture phase: run before React's mount-time onLoadedMetadata so pendingSeekRef is preserved.
        el.addEventListener("loadedmetadata", onLoaded, { once: true, capture: true });
        return;
      }

      // ── FALLBACK: no usable URL ────────────────────────────────────────
      const fallbackUrl = "https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/1.mp3";
      forcedSeekPendingRef.current = false;

      const el = audioRef.current;
      if (!el) return;
      setIsLoading(true);
      el.src = fallbackUrl;
      el.load();
      el.addEventListener("loadedmetadata", () => {
        setIsLoading(false);
        if (autoplay) {
          syncLockEligibleRef.current();
          markOwnPlay();
          el.play().catch((e) => {
            if (playOvertaken(e)) return;
            setIsPlaying(false);
            noteRefusal(e);
          });
        }
      }, { once: true });
    },
    [kickIfStuck, cancelMeaning]
  );

  const playBayan = useCallback(
    (bayan: BayanWithRelations, contextList?: BayanWithRelations[], opts?: { startAt?: StartAt }) => {
      let nextQueue: BayanWithRelations[];
      let index: number;

      if (contextList && contextList.length > 0) {
        nextQueue = contextList;
        index = Math.max(
          0,
          contextList.findIndex((b) => b.id === bayan.id)
        );
      } else {
        const existing = queue.findIndex((b) => b.id === bayan.id);
        if (existing >= 0) {
          nextQueue = queue;
          index = existing;
        } else {
          nextQueue = [bayan];
          index = 0;
        }
      }

      setQueue(nextQueue);
      setCurrentIndex(index);
      pendingStartAtRef.current = opts?.startAt ?? null;
      // A known start shows at once: until the new audio has loaded, the old
      // track's time read against the new one showed another ayah (a reciter
      // change flashed 3:147 before landing on 3:184). Its length too is
      // unknown until then (0 = no cap): the old track's shorter length cut
      // the new timeline there and showed its last ayah (3:119).
      if (typeof opts?.startAt === "number" && opts.startAt > 0) {
        setCurrentTime(opts.startAt);
        setDuration(0);
      }
      userPausedRef.current = false;
      haltRef.current = false;
      callLockedRef.current = false;
      pendingEndRef.current = null;
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("new track");
      leaveToIosRef.current?.forget();
      startHold();
      unlockMeaning();
      loadCurrent(nextQueue[index], true);
      persistLast(nextQueue[index], readPositions()[bayan.id] ?? 0);
      setContinueListening(null);

    },
    [queue, loadCurrent, persistLast, unlockMeaning, startHold]
  );

  const cueBayan = useCallback(
    (bayan: BayanWithRelations, contextList?: BayanWithRelations[], opts?: { startAt?: StartAt }) => {
      let nextQueue: BayanWithRelations[];
      let index: number;

      if (contextList && contextList.length > 0) {
        nextQueue = contextList;
        index = Math.max(
          0,
          contextList.findIndex((b) => b.id === bayan.id)
        );
      } else {
        const existing = queue.findIndex((b) => b.id === bayan.id);
        if (existing >= 0) {
          nextQueue = queue;
          index = existing;
        } else {
          nextQueue = [bayan];
          index = 0;
        }
      }

      setQueue(nextQueue);
      setCurrentIndex(index);
      pendingStartAtRef.current = opts?.startAt ?? null;
      // A known start shows at once: until the new audio has loaded, the old
      // track's time read against the new one showed another ayah (a reciter
      // change flashed 3:147 before landing on 3:184). Its length too is
      // unknown until then (0 = no cap): the old track's shorter length cut
      // the new timeline there and showed its last ayah (3:119).
      if (typeof opts?.startAt === "number" && opts.startAt > 0) {
        setCurrentTime(opts.startAt);
        setDuration(0);
      }
      // Cueing isn't listening: the home screen cues Al-Fatihah on every open,
      // which must not overwrite (or hide) where the listener left off.
      loadCurrent(nextQueue[index], false);
    },
    [queue, loadCurrent]
  );

  /**
   * Play a display track whose audio is a sequence of per-ayah files (a Juz
   * recited in a chosen reciter's voice). The UI shows `displayTrack` (e.g.
   * "Juz 4 • Al-Sudais") while the player chains `ayahUrls` back-to-back.
   */
  const playAyahSequence = useCallback(
    (
      displayTrack: BayanWithRelations,
      ayahUrls: string[],
      startIndex: number = 0,
      preludes: Record<number, AyahPrelude[]> = {},
      startAt?: (clipDuration: number) => number
    ) => {
      if (!ayahUrls || ayahUrls.length === 0) return;
      const startIdx = Math.max(0, Math.min(startIndex, ayahUrls.length - 1));
      // Stop any prelude and switch to the main element.
      if (preludeAudioRef.current) {
        preludeAudioRef.current.pause();
        preludeAudioRef.current.src = "";
      }
      isPreludeRef.current = false;
      setIsPrelude(false);
      setPreludeType(null);
      currentTrimOffsetRef.current = 0;
      retryCountRef.current = 0;
      // A Surah stream's pending retry must not load it back over the Juz.
      retryTokenRef.current += 1;
      onLoadedPendingRef.current = false;
      forcedSeekPendingRef.current = false;
      pendingSeekRef.current = null;
      initialLoadStartRef.current = null;
      setError(null);

      standbyUrlRef.current = null;
      userPausedRef.current = false;
      haltRef.current = false;
      callLockedRef.current = false;
      pendingEndRef.current = null;
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("new juz");
      leaveToIosRef.current?.forget();
      startHold();
      unlockStandby();
      unlockMeaning();
      cancelMeaning();
      ayahSeqRef.current = { urls: ayahUrls, index: startIdx, pre: preludes, preStep: -1 };
      ayahDurRef.current = new Map();
      setQueue([displayTrack]);
      setCurrentIndex(0);
      setContinueListening(null);
      setCurrentTime(0);
      setDuration(0);
      // A start inside the ayah (a reciter change mid-ayah) skips its preludes.
      loadAyahAt(startIdx, !startAt, startAt);
      setIsPlaying(true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Keep blobs for a small window around the current ayah; free the rest.
  const prefetchAyahsAround = useCallback((urls: string[], idx: number) => {
    const pre = ayahSeqRef.current?.pre ?? {};
    const preUrls = (i: number) => (pre[i] ?? []).map((p) => p.url);
    const ahead: string[] = [];
    for (let i = idx; i < idx + 3; i++) {
      if (i > idx && urls[i]) ahead.push(...preUrls(i), urls[i]);
    }
    const keep = new Set([...urls.slice(Math.max(0, idx - 1), idx + 3), ...preUrls(idx), ...ahead]);
    for (const [url, blobUrl] of ayahBlobRef.current) {
      if (!keep.has(url)) {
        URL.revokeObjectURL(blobUrl);
        ayahBlobRef.current.delete(url);
      }
    }
    for (const url of ahead) {
      if (ayahBlobRef.current.has(url) || ayahInflightRef.current.has(url)) continue;
      ayahInflightRef.current.add(url);
      fetch(url)
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => {
          // Only keep it if this ayah is still part of the active sequence.
          if (b && ayahSeqRef.current) {
            ayahBlobRef.current.set(url, URL.createObjectURL(b));
            // The standby element may be streaming this clip: use the blob.
            if (standbyUrlRef.current === url) primeStandby(true);
          }
        })
        .catch(() => {
          /* fall back to streaming that ayah */
        })
        .finally(() => ayahInflightRef.current.delete(url));
    }
  }, []);

  const ayahSrc = (url: string) => ayahBlobRef.current.get(url) ?? url;

  const standbyAudio = () =>
    audioRef.current === audioBRef.current ? audioARef.current : audioBRef.current;

  // The clip that follows the one now playing: the next prelude clip, the
  // ayah after its preludes, or the next ayah (its first prelude, if any).
  const nextClipUrl = (): string | null => {
    const seq = ayahSeqRef.current;
    if (!seq) return null;
    if (seq.preStep >= 0) return seq.pre[seq.index]?.[seq.preStep + 1]?.url ?? seq.urls[seq.index];
    const n = seq.index + 1;
    if (n >= seq.urls.length) return null;
    return seq.pre[n]?.[0]?.url ?? seq.urls[n];
  };

  // Load the next clip into the standby element (again with `force`, once
  // its blob has arrived) so it can start without a network / decode wait.
  const primeStandby = (force = false) => {
    const sb = standbyAudio();
    const url = nextClipUrl();
    if (!sb || !url || (!force && standbyUrlRef.current === url)) return;
    if (force && standbyUrlRef.current !== url) return;
    // Wait until an in-flight SILENT_WAV unlock finishes before loading the next clip.
    if (unlockingElsRef.current.has(sb) && sb.getAttribute("src") === SILENT_WAV) return;
    standbyUrlRef.current = url;
    sb.preload = "auto";
    sb.src = ayahSrc(url);
    sb.load();
  };

  const clearStandby = () => {
    standbyUrlRef.current = null;
    const sb = standbyAudio();
    if (sb && sb.getAttribute("src")) {
      sb.pause();
      sb.removeAttribute("src");
      sb.load();
    }
  };

  // iOS only lets an element play without a tap once it has been started from
  // one with an unmuted clip: unlock standby with SILENT_WAV before loading real audio.
  const unlockStandby = () => {
    const sb = standbyAudio();
    if (!sb || standbyUnlockedRef.current || unlockingElsRef.current.has(sb)) return;
    if (!needsElementUnlock()) {
      standbyUnlockedRef.current = true;
      syncLockEligibleRef.current();
      if (ayahSeqRef.current && !standbyUrlRef.current) primeStandby();
      return;
    }
    if (sb.getAttribute("src") && sb.getAttribute("src") !== SILENT_WAV) return;
    unlockingElsRef.current.add(sb);
    sb.muted = false;
    sb.src = SILENT_WAV;
    markOwnPlay();
    sb.play()
      .then(() => {
        standbyUnlockedRef.current = true;
        // Only pause while still on the silent clip: never interrupt a real src.
        if (sb.getAttribute("src") === SILENT_WAV) sb.pause();
      })
      .catch(() => {
        standbyUnlockedRef.current = false;
      })
      .finally(() => {
        unlockingElsRef.current.delete(sb);
        syncLockEligibleRef.current();
        if (ayahSeqRef.current && !standbyUrlRef.current) primeStandby();
      });
  };

  // A clip started part-way (a tapped word): once its length is known.
  const startClipAt = (el: HTMLAudioElement, startAt?: (dur: number) => number) => {
    if (!startAt) return;
    const go = () => {
      const t = startAt(Number.isFinite(el.duration) ? el.duration : 0);
      if (t > 0) {
        try {
          el.currentTime = t;
        } catch {
          /* ignore */
        }
      }
    };
    if (el.readyState >= 1) go();
    else el.addEventListener("loadedmetadata", go, { once: true });
  };
  // Start one clip of the sequence: hand over to the standby element when it
  // already holds this clip, else load it on the current element.
  // `prelude`: an Isti'adhah / Bismillah clip, heard with meaning only too.
  const playClip = (url: string, startAt?: (dur: number) => number, prelude = false) => {
    const cur = audioRef.current;
    const sb = standbyAudio();
    if (cur && sb && standbyUrlRef.current === url && sb.getAttribute("src") && !sb.error) {
      audioRef.current = sb; // before pausing, so cur's events are ignored
      standbyUrlRef.current = null;
      cur.pause();
      sb.volume = cur.volume;
      sb.defaultPlaybackRate = cur.playbackRate;
      sb.playbackRate = cur.playbackRate;
      try { sb.currentTime = 0; } catch { /* ignore */ }
      startClipAt(sb, startAt);
      setDuration(Number.isFinite(sb.duration) ? sb.duration : 0);
      // kickIfStuck: iOS can leave a swapped-in element "playing" with no sound
      // and the time frozen (a Bismillah / ayah that silently never advances).
      // The whole-Surah path already recovers this; the per-ayah Juz engine did
      // not, so a stuck prelude/ayah stalled the sequence. Reload it in place.
      showLoadingIfStalled(() => audioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      sb.play().then(() => kickIfStuck(sb)).catch((e) => {
        if (playOvertaken(e)) return;
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        noteRefusal(e);
      });
    } else if (cur) {
      cur.src = ayahSrc(url);
      cur.currentTime = 0;
      cur.load();
      startClipAt(cur, startAt);
      setDuration(0);
      showLoadingIfStalled(() => audioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      cur.play().then(() => kickIfStuck(cur)).catch((e) => {
        if (playOvertaken(e)) return;
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        noteRefusal(e);
      });
    }
    void prelude;
    pushLockPositionRef.current();
    // The previous clip's time must not be read against the new ayah's words
    // (it flashed the new ayah's last word and jerked the scroll).
    setCurrentTime(0);
    primeStandby();
  };

  // Load a specific ayah of the active sequence (keeps ayahSequence state in
  // sync). With `withPre`, that ayah's prelude clips (Isti'adhah / Bismillah)
  // play first; the ayah follows from onEnded (see advanceAyahSequence).
  const loadAyahAt = useCallback((i: number, withPre: boolean = true, startAt?: (dur: number) => number) => {
    const seq = ayahSeqRef.current;
    if (!seq) return;
    userPausedRef.current = false;
    haltRef.current = false;
    pendingEndRef.current = null;
    autoStopAtRef.current = 0;
    systemPauseRef.current?.cancel("new ayah");
    leaveToIosRef.current?.forget();
    const idx = Math.max(0, Math.min(i, seq.urls.length - 1));
    seq.index = idx;
    cancelMeaning();
    meaningDoneRef.current = -1;
    if (withPre) juzBismillahDoneRef.current = juzIstiadhahDoneRef.current = -1;
    // Meaning only: this ayah's meaning, not its recitation (its preludes
    // first, heard).
    const m = meaningOnlyRef.current && !(withPre && seq.pre[idx]?.length) ? ayahMeaningRef.current?.(idx) : null;
    if (m) {
      seq.preStep = -1;
      setAyahSequence({ index: idx, total: seq.urls.length, preType: null });
      audioRef.current?.pause();
      setCurrentTime(0);
      startMeaningRef.current(m.url, m.key, "advance");
      return;
    }
    const pre = withPre ? seq.pre[idx] ?? [] : [];
    seq.preStep = pre.length > 0 ? 0 : -1;
    setAyahSequence({
      index: idx,
      total: seq.urls.length,
      preType: pre[0]?.type ?? null,
      surahNumber: pre[0]?.surahNumber,
    });
    prefetchAyahsAround(seq.urls, idx);
    playClip(pre.length > 0 ? pre[0].url : seq.urls[idx], pre.length > 0 ? undefined : startAt, pre.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefetchAyahsAround]);

  // Current clip finished (or failed): next prelude clip → the ayah itself →
  // the next ayah (with its own preludes). Returns false at the sequence end.
  const advanceAyahSequence = useCallback((): boolean => {
    const seq = ayahSeqRef.current;
    if (!seq) return false;
    if (seq.preStep >= 0) {
      const pre = seq.pre[seq.index] ?? [];
      const nextStep = seq.preStep + 1;
      if (nextStep < pre.length) {
        seq.preStep = nextStep;
        setAyahSequence({
          index: seq.index,
          total: seq.urls.length,
          preType: pre[nextStep].type,
          surahNumber: pre[nextStep].surahNumber,
        });
        playClip(pre[nextStep].url, undefined, true);
        return true;
      }
      loadAyahAt(seq.index, false); // preludes done → the ayah itself
      return true;
    }
    if (seq.index + 1 < seq.urls.length) {
      loadAyahAt(seq.index + 1, true);
      return true;
    }
    return false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadAyahAt]);

  const jumpToAyah = useCallback((index: number, startAt?: (clipDuration: number) => number) => {
    if (ayahSeqRef.current) loadAyahAt(index, !startAt, startAt);
  }, [loadAyahAt]);

  // A call paused the recitation: play on once it is over (see the
  // audio-session effect), not left paused as if the listener had stopped it.
  // An unconfirmed "after-pause" guess keeps userPaused as it was until the
  // call sensor confirms a real interruption.
  const markCall = useCallback((why: string, keepUserPaused = false) => {
    if (!currentRef.current || pageClosedRef.current) return;
    callAtRef.current = Date.now();
    autoStopAtRef.current = Date.now();
    if (!keepUserPaused) {
      userPausedRef.current = false;
      callLockedRef.current = true;
    }
    haltRef.current = true;
    alog(`call detected (${why}) → ${keepUserPaused ? "waits for sensor interruption" : "resumes after the call"}`);
  }, []);

  // from "system": the lock screen's / the system's pause action, which is
  // also how iOS pauses the recitation for a call. `at` lets a delayed hold
  // pause check pass the original pause timestamp instead of a late Date.now().
  const pause = useCallback((from?: "system", at?: number, opts?: { skipPauseEl?: HTMLAudioElement }) => {
    holdPauseWatchRef.current?.cancel();
    const when = at ?? Date.now();
    const who = from === "system" ? (at !== undefined ? "hold watch" : "media action") : "button";
    alog(`pause() ${who}`);
    const wasCall = callAtRef.current;
    const els = [meaningARef.current, meaningBRef.current, preludeAudioRef.current, audioARef.current, audioBRef.current];
    const wasSounding = els.some((el) => el && !el.paused);
    userPausedRef.current = true;
    interruptedRef.current = 0;
    callAtRef.current = 0;
    if (from === "system") {
      haltRef.current = true;
      sysPauseAtRef.current = when;
      if (at === undefined) {
        leaveToIosRef.current?.forcePause("media-pause");
        mediaPauseAtRef.current = when;
        if (
          !hasAudioSessionState() &&
          sensorLostAtRef.current > 0 &&
          when - sensorLostAtRef.current >= 0 &&
          when - sensorLostAtRef.current < 1500 &&
          !systemPauseRef.current?.armed()
        ) {
          alog(`system-pause: armed holdOnly from recent sensor loss (${when - sensorLostAtRef.current}ms before pause)`);
          systemPauseRef.current?.onSystemPause(when, 0, { holdOnly: true });
        }
      }
      const session = (navigator as Navigator & { audioSession?: { state?: string } }).audioSession;
      // Owner, 2026-12-29: when the hold-pause watch stops on a statechange,
      // ignore own play() calls made while a real clip was already sounding.
      const guardPlayAt = at !== undefined ? lastQuietPlayAtRef.current : lastPlayAtRef.current;
      // Check the real interruption first so a second call within 5 min of an
      // auto-resume still keeps its marker.
      if (callSensorRef.current?.state() === "interrupted") {
        markCall("pause during an interruption");
        callSeenRef.current = true;
      }
      // Played on by itself a moment ago: this pause is the listener's.
      else if (when - autoResumeAtRef.current < 5 * 60_000) alog("pause() system: soon after an auto-resume → the listener's stop");
      // The pause + statechange guess is only for iOS 18, whose session has no
      // `state`; where it has one, a call shows as "interrupted" and a plain
      // lock-screen pause changes the state too (it was taken for a call).
      // Ignore statechanges caused by our own play() or button pause()/stopHold().
      else if (session && session.state === undefined
        && when - stateChangeAtRef.current < 300
        && when - guardPlayAt > OWN_ACTION_GUARD_MS
        && when - lastOwnPauseAtRef.current > OWN_ACTION_GUARD_MS) {
        callGuessAtRef.current = when;
        markCall("pause after statechange", true);
      }
      // Still in the same call (a second pause action, iOS already silenced
      // it): keep the marker. Sound still on means the call is over and the
      // listener is stopping it.
      else if (wasCall && !wasSounding) markCall("pause during a call", !callSeenRef.current);
      if (
        at === undefined &&
        systemPauseRef.current?.armed() &&
        Date.now() - systemPauseRef.current.armedAt() > 1000
      ) {
        systemPauseRef.current.cancel("lock screen pause");
      }
    } else {
      leaveToIosRef.current?.forcePause("button");
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("pause button");
      lastOwnPauseAtRef.current = Date.now();
      callSeenRef.current = false;
      callGuessAtRef.current = 0;
      callEndedAtRef.current = 0;
    }
    stopHold(from === "system" ? "system pause" : "pause");
    void opts;
    // Pause silences every element, not only the one in use: one still
    // playing unseen would go on with the button on Play. Also call pause()
    // on elements that already report paused so WebKit drops its own restart.
    for (const el of els) {
      if (el) {
        const label = el === meaningAudioRef.current ? "meaning" : el === meaningARef.current || el === meaningBRef.current ? "meaning-standby" : el === preludeAudioRef.current ? "prelude" : el === audioRef.current ? "main" : "standby";
        if (!el.paused) alog(`pause() ${elInfo(label, el)}`);
        el.pause();
      }
    }
    clearTimeout(waitingTimerRef.current);
    setIsLoading(false);
    setIsPlaying(false);
  }, [markCall, stopHold]);

  const resume = useCallback((opts?: { auto?: boolean }) => {
    if (opts?.auto) {
      alog("auto resume off → waits for Play");
      return;
    }
    leaveToIosRef.current?.forget();
    userPausedRef.current = false;
    haltRef.current = false;
    interruptedRef.current = 0;
    // Automatic post-call retries keep the call markers until `playing`
    // actually arrives; a listener tap on Play clears them immediately.
    if (!opts?.auto) {
      callLockedRef.current = false;
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("manual resume");
      callAtRef.current = 0;
      callSeenRef.current = false;
      callGuessAtRef.current = 0;
      callEndedAtRef.current = 0;
    }
    startHold();
    unlockMeaning();
    const pend = pendingEndRef.current;
    if (pend) {
      pendingEndRef.current = null;
      const activeEl =
        pend.kind === "meaning"
          ? meaningAudioRef.current
          : pend.kind === "prelude"
            ? preludeAudioRef.current
            : audioRef.current;
      const stillMatches =
        Boolean(pend.el && activeEl === pend.el) &&
        (pend.el?.getAttribute("src") ?? null) === pend.src &&
        (pend.kind === "meaning"
          ? Boolean(meaningRef.current)
          : pend.kind === "prelude"
            ? isPreludeRef.current
            : !meaningRef.current && !isPreludeRef.current);
      if (stillMatches) {
        alog(`resume(): running held end (${pend.kind})`);
        setIsPlaying(true);
        pend.run();
        return;
      }
    }
    const mel = meaningAudioRef.current;
    if (meaningRef.current && mel) {
      alog(`resume() ${elInfo("meaning", mel)}`);
      showLoadingIfStalled(() => meaningAudioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      mel.play().then(() => setIsPlaying(true)).catch((e) => {
        if (playOvertaken(e)) return;
        if (e instanceof DOMException && e.name === "NotAllowedError") {
          meaningUnlockedRef.current.delete(mel);
        }
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        alog(`play() refused (meaning): ${e?.name} ${e?.message ?? ""}`);
        setIsPlaying(false);
      });
      return;
    }
    if (isPreludeRef.current && preludeAudioRef.current) {
      const pel = preludeAudioRef.current;
      alog(`resume() ${elInfo("prelude", pel)}`);
      showLoadingIfStalled(() => preludeAudioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      pel
        .play()
        .then(() => {
          setIsPlaying(true);
          kickIfStuck(pel);
        })
        .catch((e) => {
          if (playOvertaken(e)) return;
          clearTimeout(waitingTimerRef.current);
          alog(`play() refused (prelude): ${e?.name} ${e?.message ?? ""}`);
          setIsLoading(false);
        });
      return;
    }
    if (!current) return alog("resume(): nothing loaded");
    const el = audioRef.current;
    if (!el) return alog("resume(): no audio element");
    alog(`resume() ${elInfo("main", el)}${el.error ? ` error=${el.error.code}` : ""}`);
    // Preserve where to reload from: last played time, else a pending seek,
    // else the load's forced start (so a failed first load doesn't reset to 0:00).
    const preserveReloadStart = () => {
      const at = lastRawTimeRef.current - currentTrimOffsetRef.current;
      if (lastRawTimeRef.current > 0 && at > 0) {
        pendingStartAtRef.current = at;
        return;
      }
      if (pendingSeekRef.current !== null) {
        const eff = Math.max(0, pendingSeekRef.current - currentTrimOffsetRef.current);
        if (eff > 0) pendingStartAtRef.current = eff;
        return;
      }
      const saved = initialLoadStartRef.current;
      if (saved?.hasForcedStart) {
        if (saved.startFn) pendingStartAtRef.current = saved.startFn;
        else {
          const eff = Math.max(0, saved.rawStartAt - saved.trimOffset);
          if (eff > 0) pendingStartAtRef.current = eff;
        }
      }
    };
    if (!el.src && current.audioUrl) {
      preserveReloadStart();
      loadCurrent(current, true);
      return;
    }
    // Gave up after a stream error (see onError): play loads it again, from
    // where it stopped (or the forced / pending start if nothing played yet).
    if (el.error && !ayahSeqRef.current) {
      preserveReloadStart();
      loadCurrent(current, true);
      return;
    }
    // Meaning only on a whole-Surah track: the next meaning, not the muted
    // recitation (see meaningOnlyFrom).
    if (meaningOnlyRef.current && !ayahSeqRef.current && !recitingRef.current) {
      if (meaningOnlyOverRef.current) {
        meaningOnlyOverRef.current = false;
        alog("meaning only: over — the Surah again from its opening");
        playFromQueueRef.current(currentIndexRef.current);
        return;
      }
      // Cued at an ayah (a /surah/2/255 link) but the stream's start isn't
      // placed yet: the clock still reads 0 and meaning only began at 2:1.
      // Wait for loadCurrent's onLoaded (registered first, so it runs first).
      if (forcedSeekPendingRef.current && el.readyState < 1) {
        alog("meaning only: waits for the cued ayah's start");
        showLoadingIfStalled(() => audioRef.current, true);
        el.addEventListener(
          "loadedmetadata",
          () => {
            if (!userPausedRef.current && meaningOnlyRef.current) meaningOnlyFromRef.current(meaningOnlyClock(el));
          },
          { once: true }
        );
        return;
      }
      meaningOnlyFromRef.current(meaningOnlyClock(el));
      return;
    }
    showLoadingIfStalled(() => audioRef.current);
    syncLockEligibleRef.current();
    markOwnPlay();
    el.play().then(() => setIsPlaying(true)).catch((e) => {
      if (playOvertaken(e)) return;
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      alog(`play() refused (main): ${e?.name} ${e?.message ?? ""}`);
      setIsPlaying(false);
    });
    kickIfStuck(el);
  }, [current, loadCurrent, kickIfStuck, unlockMeaning, startHold]);

  const togglePlay = useCallback(() => {
    if (isPlaying) pause();
    else {
      autoResumeAtRef.current = 0; // the listener's own play
      resume();
    }
  }, [isPlaying, pause, resume]);

  const seek = useCallback((seconds: number) => {
    pendingEndRef.current = null;
    meaningOnlyOverRef.current = false;
    meaningOnlyAtRef.current = null;
    // A seek during a meaning clip goes straight there (the recitation waited),
    // and that ayah's meaning is read again at its end.
    const wasInMeaning = cancelMeaning();
    meaningCueReadRef.current = null;
    meaningSeekFloorRef.current = Math.max(0, seconds);
    clockStepRef.current = null;
    // If user explicitly seeks during prelude, stop prelude and jump directly into the Surah verses
    const wasInPrelude = isPreludeRef.current;
    if (wasInPrelude) {
      if (preludeAudioRef.current) {
        preludeAudioRef.current.pause();
      }
      preludeQueueRef.current = []; // drop any remaining prelude stages
      isPreludeRef.current = false;
      setIsPrelude(false);
      setPreludeType(null);
    }
    const el = audioRef.current;
    if (!el) return;
    const offset = currentTrimOffsetRef.current;
    const target = Math.max(0, seconds) + offset;
    try {
      if (el.readyState >= 1) {
        el.currentTime = target;
        pendingSeekRef.current = null;
      } else {
        pendingSeekRef.current = target;
      }
    } catch {
      pendingSeekRef.current = target;
    }
    setCurrentTime(Math.max(0, seconds));
    if (!soundHalted()) {
      userPausedRef.current = false;
      haltRef.current = false;
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("seek");
      leaveToIosRef.current?.forget();
      startHold();
      // Keep the spinner until audio actually advances at the seeked position
      // (play() can resolve before the new byte range arrives on Slow 3G).
      showLoadingIfStalled(() => audioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      el.play().then(() => {
        setIsPlaying(true);
      }).catch((e) => {
        if (playOvertaken(e)) return;
        clearTimeout(waitingTimerRef.current);
        setIsPlaying(false);
        setIsLoading(false);
        noteRefusal(e);
      });
    }
  }, [cancelMeaning, startHold]);

  const playFromQueue = useCallback(
    (index: number) => {
      meaningOnlyAtRef.current = null;
      pendingEndRef.current = null;
      if (index < 0 || index >= queue.length) return;
      userPausedRef.current = false;
      haltRef.current = false;
      callLockedRef.current = false;
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("from queue");
      leaveToIosRef.current?.forget();
      if (preludeAudioRef.current) {
        preludeAudioRef.current.pause();
        preludeAudioRef.current.src = "";
      }
      isPreludeRef.current = false;
      setIsPrelude(false);
      setCurrentIndex(index);
      loadCurrent(queue[index], true);
      persistLast(queue[index], 0);
    },
    [queue, loadCurrent, persistLast]
  );
  playFromQueueRef.current = playFromQueue;

  const next = useCallback(() => {
    // Per-ayah Juz sequence: skip forward one ayah; on the last one, the
    // next Juz (it replayed the last ayah).
    const seq = ayahSeqRef.current;
    if (seq) {
      if (seq.index + 1 >= seq.urls.length && ayahSeqNextRef.current) ayahSeqNextRef.current();
      else loadAyahAt(seq.index + 1);
      return;
    }
    if (preludeAudioRef.current) {
      preludeAudioRef.current.pause();
      preludeAudioRef.current.src = "";
    }
    isPreludeRef.current = false;
    setIsPrelude(false);

    if (current && isSurahTrackId(current.id)) {
      const num = Number(current.id.replace(SURAH_TRACK_ID_PREFIX, ""));
      const activeReciter = resolveActiveReciter(current);
      const nextNum = stepAvailableSurah(activeReciter, num, 1);
      const surahTracks = getSurahTracksForReciter(activeReciter);
      const nextTrack = surahTracks[nextNum - 1];
      if (nextTrack) {
        playBayan(nextTrack, surahTracks);
        return;
      }
    }
    if (currentIndex < queue.length - 1) playFromQueue(currentIndex + 1);
  }, [current, currentIndex, queue.length, playFromQueue, playBayan, loadAyahAt]);

  const previous = useCallback(() => {
    // Per-ayah Juz sequence: restart the ayah, or step back one.
    const seq = ayahSeqRef.current;
    if (seq) {
      const el = audioRef.current;
      // During its meaning: that ayah again.
      if (meaningRef.current) { loadAyahAt(seq.index, false); return; }
      if (el && el.currentTime > 3) { el.currentTime = 0; return; }
      loadAyahAt(seq.index - 1);
      return;
    }
    if (preludeAudioRef.current) {
      preludeAudioRef.current.pause();
      preludeAudioRef.current.src = "";
    }
    isPreludeRef.current = false;
    setIsPrelude(false);

    const el = audioRef.current;
    // A Surah again from its start: its opening too (the Surah's name, the
    // Bismillah and its meaning), as a repeat plays it — seeking to 0 went
    // straight to the first ayah. Also after the Surah ended.
    if (current && isSurahTrackId(current.id) && ((el && el.currentTime > 3) || meaningOnlyOverRef.current)) {
      meaningOnlyOverRef.current = false;
      playFromQueue(currentIndex);
      return;
    }
    if (el && el.currentTime > 3) {
      seek(0);
      return;
    }
    if (current && isSurahTrackId(current.id)) {
      const num = Number(current.id.replace(SURAH_TRACK_ID_PREFIX, ""));
      const activeReciter = resolveActiveReciter(current);
      const prevNum = stepAvailableSurah(activeReciter, num, -1);
      const surahTracks = getSurahTracksForReciter(activeReciter);
      const prevTrack = surahTracks[prevNum - 1];
      if (prevTrack) {
        playBayan(prevTrack, surahTracks);
        return;
      }
    }
    if (currentIndex > 0) playFromQueue(currentIndex - 1);
  }, [current, currentIndex, playFromQueue, playBayan, seek, loadAyahAt]);

  // Lock screen / notification / headset controls (Media Session API): what
  // is playing, play / pause, previous / next and seeking, so a listener with
  // the phone locked or the tab in the background can still control it.
  // A Juz plays ayah by ayah, so the lock screen showed each ayah's few
  // seconds: it gets the whole Juz instead — ayahs not measured yet count as
  // the average of those that were.
  const juzPosition = (time: number) => {
    const seq = ayahSeqRef.current;
    const known = ayahDurRef.current;
    if (!seq || known.size === 0) return null;
    let sum = 0;
    for (const d of known.values()) sum += d;
    const avg = sum / known.size;
    const lens = seq.urls.map((_, i) => known.get(i) ?? avg);
    let position = time;
    for (let i = 0; i < seq.index; i++) position += lens[i];
    return { position, duration: lens.reduce((a, b) => a + b, 0), lens };
  };
  // Lock-screen seeking moves through the whole Juz too.
  const seekLockScreen = (target: number) => {
    const jp = juzPosition(currentTime);
    const seq = ayahSeqRef.current;
    if (!jp || !seq) return seek(target);
    let start = 0;
    for (let i = 0; i < jp.lens.length; i++) {
      if (target < start + jp.lens[i] || i === jp.lens.length - 1) {
        const offset = Math.max(0, target - start);
        if (i === seq.index) seek(offset);
        else jumpToAyah(i, (d) => Math.min(offset, Math.max(0, d - 0.5)));
        return;
      }
      start += jp.lens[i];
    }
  };
  const lockTime = juzPosition(currentTime)?.position ?? currentTime;
  const mediaActionsRef = useRef({ resume, pause, next, previous, seek: seekLockScreen, time: lockTime, juzPosition });
  mediaActionsRef.current = { resume, pause, next, previous, seek: seekLockScreen, time: lockTime, juzPosition };
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const act = () => mediaActionsRef.current;
    const blockMediaAction = (action: GuardedMediaAction) => {
      const now = Date.now();
      const sysSince = sysPauseAtRef.current;
      const callSince = callStopAtRef.current;
      const reason = lockScreenBlockReason({
        action,
        now,
        callLocked: callLockedRef.current,
        inCall: callSeenRef.current || (hasAudioSessionState() && callAtRef.current > 0),
        interrupted: isAudioInterrupted(),
        sysPauseAt: sysSince,
        callStopAt: callSince,
      });
      if (!reason) return false;
      alog(`media ${action} ignored (${formatLockScreenBlock(reason, now, sysSince, callSince)})`);
      return true;
    };
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", () => {
        alog("media action: play");
        if (blockMediaAction("play")) return;
        act().resume();
      }],
      ["pause", () => {
        alog("media action: pause");
        act().pause("system");
      }],
      ["stop", () => {
        alog("media action: stop");
        act().pause();
      }],
      ["previoustrack", () => {
        alog("media action: previoustrack");
        if (blockMediaAction("previoustrack")) return;
        act().previous();
      }],
      ["nexttrack", () => {
        alog("media action: nexttrack");
        if (blockMediaAction("nexttrack")) return;
        act().next();
      }],
      ["seekbackward", (d) => {
        const offset = d.seekOffset ?? 10;
        alog(`media action: seekbackward offset=${offset}`);
        if (blockMediaAction("seekbackward")) return;
        act().seek(Math.max(0, act().time - offset));
      }],
      ["seekforward", (d) => {
        const offset = d.seekOffset ?? 10;
        alog(`media action: seekforward offset=${offset}`);
        if (blockMediaAction("seekforward")) return;
        act().seek(act().time + offset);
      }],
      ["seekto", (d) => {
        alog(`media action: seekto time=${typeof d.seekTime === "number" ? d.seekTime.toFixed(1) : "-"}`);
        if (typeof d.seekTime !== "number") return;
        if (blockMediaAction("seekto")) return;
        act().seek(d.seekTime);
      }],
    ];
    for (const [action, handler] of handlers) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* action not supported here */
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, []);
  // One sound at a time across open Home Screen copies on iPhone / iPad
  // (tapping the lock screen can open a second copy; WebKit bug 267810).
  const oneCopyRef = useRef<OneCopyHandle | null>(null);
  const wasPlayingOneCopyRef = useRef(false);
  useEffect(() => {
    if (!isStandalone() || !isAppleTouch()) return;
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`;
    const handle = createOneCopyCoordinator(id, () => {
      mediaActionsRef.current.pause();
    });
    oneCopyRef.current = handle;
    return () => {
      handle.close();
      oneCopyRef.current = null;
    };
  }, []);
  useEffect(() => {
    if (isPlaying && !wasPlayingOneCopyRef.current) oneCopyRef.current?.announcePlaying();
    wasPlayingOneCopyRef.current = isPlaying;
  }, [isPlaying]);
  // Lock-screen eligibility & clock protection: native listeners attached once.
  // - playing/pause/ended/waiting/emptied/error keep only the active element
  //   (plus the hold, always unmuted) managed via syncLockEligible().
  // - seeked/ended on document (capture phase) catch ANY media element —
  //   including looping background <video>s, whose end/loop seek overwrites
  //   the media session clock with 0:00 — and push our real clock back at once.
  // - timeupdate on document also catches looping <video>s wrapping back
  //   without firing ended or seeked.
  useEffect(() => {
    const h = holdAudioRef.current;
    const realEls = [
      meaningARef.current,
      meaningBRef.current,
      preludeAudioRef.current,
      audioARef.current,
      audioBRef.current,
    ].filter((el): el is HTMLAudioElement => Boolean(el));

    const cleanups: (() => void)[] = [];
    for (const el of realEls) {
      const onPlaying = () => {
        if (el.getAttribute("src") !== SILENT_WAV) {
          playingElsRef.current.add(el);
          playingSinceRef.current.set(el, Date.now());
          const activeEl = meaningRef.current
            ? meaningAudioRef.current
            : isPreludeRef.current
              ? preludeAudioRef.current
              : audioRef.current;
          if (el === activeEl) {
            if (leaveToIosRef.current?.isWaiting(el)) {
              alog("leave-to-ios: playing during the wait, ignored");
            } else {
              // Real playback resumed: clear any pending post-call resume markers
              // and any saved initial load start that has now started playing.
              if (soundHalted() && !el.paused && callLockedRef.current) {
                alog(`playing while call-locked → pause again ${elInfo("active", el)}`);
                el.pause();
                setIsPlaying(false);
                return;
              }
              leaveToIosRef.current?.forget();
              callAtRef.current = 0;
              callSeenRef.current = false;
              callGuessAtRef.current = 0;
              callEndedAtRef.current = 0;
              if (el === audioRef.current) initialLoadStartRef.current = null;
              if (soundHalted() && !el.paused) {
                alog(`playing while halted → going on ${elInfo("active", el)}`);
                haltRef.current = false;
                userPausedRef.current = false;
                startHoldRef.current();
                setIsPlaying(true);
              }
            }
          }
          if (holdRestartWantedRef.current && holdWantedRef.current) {
            restartHoldRef.current("playing");
          }
        }
        syncLockEligibleRef.current();
      };
      const onQuiet = () => {
        playingElsRef.current.delete(el);
        playingSinceRef.current.delete(el);
        syncLockEligibleRef.current();
      };
      el.addEventListener("playing", onPlaying);
      for (const evt of ["pause", "ended", "waiting", "emptied", "error"] as const) {
        el.addEventListener(evt, onQuiet);
      }
      cleanups.push(() => {
        el.removeEventListener("playing", onPlaying);
        for (const evt of ["pause", "ended", "waiting", "emptied", "error"] as const) {
          el.removeEventListener(evt, onQuiet);
        }
      });
    }

    if (h) {
      const onHoldPlay = () => {
        alog("hold event: play");
        if (Date.now() - holdOwnPlayAtRef.current > 500 && !pageClosedRef.current) {
          systemPauseRef.current?.onHoldSelfPlay();
        }
        syncLockEligibleRef.current();
      };
      h.addEventListener("play", onHoldPlay);
      cleanups.push(() => h.removeEventListener("play", onHoldPlay));
    }

    const onCaptureClock = (e: Event) => {
      if (!(e.target instanceof HTMLMediaElement) || !currentRef.current) return;
      pushLockPositionRef.current();
    };
    const videoLastTime = new WeakMap<HTMLVideoElement, number>();
    const onCaptureTimeUpdate = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLVideoElement) || !target.loop) return;
      const prev = videoLastTime.get(target);
      const now = target.currentTime;
      videoLastTime.set(target, now);
      if (prev !== undefined && now < prev && currentRef.current) {
        pushLockPositionRef.current();
      }
    };
    document.addEventListener("seeked", onCaptureClock, true);
    document.addEventListener("ended", onCaptureClock, true);
    document.addEventListener("timeupdate", onCaptureTimeUpdate, true);
    cleanups.push(() => {
      document.removeEventListener("seeked", onCaptureClock, true);
      document.removeEventListener("ended", onCaptureClock, true);
      document.removeEventListener("timeupdate", onCaptureTimeUpdate, true);
    });

    const playingSet = playingElsRef.current;
    return () => {
      for (const fn of cleanups) fn();
      playingSet.clear();
      if (lockHoldGraceTimerRef.current !== null) {
        clearTimeout(lockHoldGraceTimerRef.current);
        lockHoldGraceTimerRef.current = null;
      }
      callSensorRef.current?.close();
      callSensorRef.current = null;
      const u = holdBlobUrlRef.current;
      if (u) {
        URL.revokeObjectURL(u);
        holdBlobUrlRef.current = null;
      }
    };
  }, []);
  // The hold stops once nothing but it has been heard for HOLD_IDLE_MS (a
  // stream that never came back, an end the player didn't see): silence
  // must not keep the phone's audio — and the lock screen's Pause — on.
  useEffect(() => {
    const id = setInterval(() => {
      const h = holdAudioRef.current;
      if (!h || h.paused) return;
      const els = [meaningARef.current, meaningBRef.current, preludeAudioRef.current, audioARef.current, audioBRef.current];
      if (els.some((el) => el && !el.paused)) holdHeardAtRef.current = Date.now();
      else if (Date.now() - holdHeardAtRef.current > HOLD_IDLE_MS) stopHold("nothing played for a minute");
    }, 5000);
    return () => clearInterval(id);
  }, [stopHold]);
  // Track visibility timestamps for the hold pause watcher and retry any
  // refused hold restart when the page becomes visible again.
  useEffect(() => {
    if (document.visibilityState === "hidden") hiddenAtRef.current = Date.now();
    else lastVisibleAtRef.current = Date.now();
    const onVisibility = () => {
      const now = Date.now();
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = now;
        systemPauseRef.current?.onHidden();
        // Refresh only the timestamp while playing or during a call so a reload
        // keeps the same place without reviving an old listener-paused track.
        const els = [meaningARef.current, meaningBRef.current, preludeAudioRef.current, audioARef.current, audioBRef.current];
        const activeOrCall = els.some((el) => el && !el.paused && !el.ended) || callAtRef.current > 0;
        if (placeRef.current && shouldPersistPlayback() && activeOrCall) {
          const refreshed = { ...placeRef.current, at: now };
          placeRef.current = refreshed;
          writeResumePlace(refreshed);
        }
      } else {
        lastVisibleAtRef.current = now;
        systemPauseRef.current?.onVisible();
        if (holdRestartWantedRef.current && holdWantedRef.current) {
          restartHoldRef.current("visible");
        }
      }
    };
    const leaveToIos = createLeaveToIosController<HTMLAudioElement, ReturnType<typeof setTimeout>>({
      now: () => Date.now(),
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (id) => clearTimeout(id),
      log: (msg) => alog(msg),
      describe: (el) =>
        elInfo(
          el === meaningAudioRef.current
            ? "meaning"
            : el === meaningARef.current || el === meaningBRef.current
              ? "meaning-standby"
              : el === preludeAudioRef.current
                ? "prelude"
                : el === audioRef.current
                  ? "main"
                  : "standby",
          el
        ),
    });
    const watch = createHoldPauseWatch({
      now: () => Date.now(),
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (id) => clearTimeout(id),
      read: () => {
        const now = Date.now();
        const activeEl = meaningRef.current
          ? meaningAudioRef.current
          : isPreludeRef.current
            ? preludeAudioRef.current
            : audioRef.current;
        const hiddenAt =
          document.visibilityState === "hidden" && hiddenAtRef.current < lastVisibleAtRef.current
            ? now
            : hiddenAtRef.current;
        // The gap after a meaning (AYAH_GAP_MS): still playing, though its
        // clip has ended.
        const inGap = Boolean(activeEl && pendingEndRef.current?.el === activeEl && !userPausedRef.current);
        return {
          interrupted: isAudioInterrupted(),
          ownPlayRecently:
            lastQuietPlayAtRef.current > 0 && now - lastQuietPlayAtRef.current <= OWN_ACTION_GUARD_MS,
          stateChangedAt: stateChangeAtRef.current,
          hiddenAt,
          active: activeEl
            ? {
                paused: activeEl.paused && !inGap,
                ended: activeEl.ended && !inGap,
                readyState: activeEl.readyState,
                currentTime: activeEl.currentTime,
              }
            : null,
        };
      },
      stop: (pausedAt) => {
        alog("hold: paused by the system (a call / another app's sound) → everything pauses");
        holdWantedRef.current = false;
        holdRestartWantedRef.current = false;
        autoStopAtRef.current = Date.now();
        // A system `play` right after this stop must not resume.
        callStopAtRef.current = Date.now();
        mediaActionsRef.current.pause("system", pausedAt);
        const session = (navigator as Navigator & { audioSession?: { state?: string } }).audioSession;
        if (session?.state === undefined) {
          systemPauseRef.current?.onSystemPause(pausedAt, stateChangeAtRef.current);
        }
      },
      keep: () => {
        alog("hold: paused alone (lock) → recitation goes on");
        restartHoldRef.current("lock");
      },
      log: (msg) => alog(msg),
    });
    const sysPause = createSystemPauseController({
      now: () => Date.now(),
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (id) => clearTimeout(id),
      visible: () => document.visibilityState === "visible",
      sensorState: () => callSensorRef.current?.state(),
      sensorClock: () => callSensorRef.current?.clock(),
      startSensor: () => callSensorRef.current?.start(),
      stopSensor: () => callSensorRef.current?.stop(),
      playing: () => {
        const els = [meaningARef.current, meaningBRef.current, preludeAudioRef.current, audioARef.current, audioBRef.current];
        return els.some((el) => Boolean(el && !el.paused && !el.ended));
      },
      resume: (why) => {
        if (pageClosedRef.current) return;
        alog(`system-pause: auto-resume (${why})`);
        autoResumeAtRef.current = Date.now();
        mediaActionsRef.current.resume({ auto: true });
      },
      log: (msg) => alog(msg),
    });
    holdPauseWatchRef.current = watch;
    leaveToIosRef.current = leaveToIos;
    systemPauseRef.current = sysPause;
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      watch.cancel();
      sysPause.cancel("unmount");
      leaveToIos.forcePause("unmount");
      if (holdPauseWatchRef.current === watch) holdPauseWatchRef.current = null;
      if (leaveToIosRef.current === leaveToIos) leaveToIosRef.current = null;
      if (systemPauseRef.current === sysPause) systemPauseRef.current = null;
    };
  }, []);
  // The page is going away (the home-screen app swiped closed, a reload, or
  // leaving the site): stop every element now. iOS could keep the sound on
  // with the page gone — nothing left to pause it from, and Control Centre's
  // pause did nothing (owner's iPhone, 2026-11-18). Hiding the app (home
  // screen, lock) is visibilitychange, not pagehide: playing on there stays.
  useEffect(() => {
    const onPageHide = (e: PageTransitionEvent) => {
      alog(`pagehide persisted=${e.persisted} → stop all audio`);
      // Refresh before callAtRef is cleared and before pause: iOS can fire a
      // call-like state change right before reloading the page.
      const now = Date.now();
      const els = [meaningARef.current, meaningBRef.current, preludeAudioRef.current, audioARef.current, audioBRef.current];
      const playing = els.some((el) => el && !el.paused && !el.ended);
      const callAt = autoStopAtRef.current;
      const live = wasLiveAtClose({ now, playing, callAt });
      const activeOrCall = playing || callAtRef.current > 0 || live;
      if (shouldPersistPlayback()) {
        writeResumeClose({ at: now, live });
        alog(`resume close: live=${live} playing=${playing} callAgo=${callAt > 0 ? now - callAt : "-"}ms`);
      }
      if (placeRef.current && shouldPersistPlayback() && activeOrCall) {
        const refreshed = { ...placeRef.current, at: now };
        placeRef.current = refreshed;
        writeResumePlace(refreshed);
        alog(
          refreshed.kind === "surah"
            ? `resume place saved on pagehide: surah ${refreshed.surah} t=${Math.floor(refreshed.position)}s reciter=${refreshed.reciter}`
            : `resume place saved on pagehide: juz ${refreshed.juz} idx=${refreshed.index} reciter=${refreshed.reciter}`
        );
      }
      pageClosedRef.current = true;
      callAtRef.current = 0;
      callSeenRef.current = false;
      callGuessAtRef.current = 0;
      callEndedAtRef.current = 0;
      interruptedRef.current = 0;
      holdPauseWatchRef.current?.cancel();
      systemPauseRef.current?.cancel("pagehide");
      leaveToIosRef.current?.forcePause("pagehide");
      mediaActionsRef.current.pause();
      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.playbackState = "none";
        } catch {
          /* ignore */
        }
      }
    };
    // Back from the back-forward cache: the page is in use again.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        pageClosedRef.current = false;
        writeResumeClose(null);
      }
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);
  // What the lock screen / Control Centre shows. iOS Safari drops metadata
  // set before the <audio> starts (each new src resets "Now Playing" — the
  // lock screen showed a blank card), so it is set again on every "playing"
  // of the active element and the prelude, not only when the track changes.
  const currentRef = useRef(current);
  currentRef.current = current;
  const metaRetryRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const applyMediaMetadata = useCallback((retry = true) => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    // iOS can still blank the card just after a new stream starts (Now Playing
    // is rebuilt from the element a moment later): set it again shortly after.
    if (retry) {
      metaRetryRef.current.forEach(clearTimeout);
      metaRetryRef.current = [500, 2000].map((ms) => setTimeout(() => applyMediaMetadata(false), ms));
    }
    const track = currentRef.current;
    if (!track) {
      navigator.mediaSession.metadata = null;
      return;
    }
    const reciter = resolveActiveReciter(track);
    const abs = (u: string) => new URL(u, window.location.href).href;
    // The scene lives on R2 (cross-origin, full-size, wide). The home-screen
    // app's lock screen skips such artwork — and can then blank the whole
    // card — and shows a wide one as a wide card, so it comes through the
    // site's own artwork route: same origin, a 512 px square.
    const cover = track.coverImageUrl;
    const art = cover ? `/api/artwork?src=${encodeURIComponent(cover)}` : null;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: reciter?.displayName ?? track.speaker?.name ?? "",
      album: "HuDa Web Quran",
      // The scene, then the logo (same origin) if the scene can't be shown.
      artwork: [
        ...(art ? [{ src: abs(art), sizes: "512x512", type: "image/jpeg" }] : []),
        { src: abs("/icon-512.png"), sizes: "512x512", type: "image/png" },
        { src: abs("/icon-192.png"), sizes: "192x192", type: "image/png" },
      ],
    });
  }, []);
  useEffect(() => {
    applyMediaMetadata();
  }, [current, applyMediaMetadata]);
  // Pending retries must not outlive the provider.
  useEffect(() => () => metaRetryRef.current.forEach(clearTimeout), []);
  // Locking the phone is when the lock screen reads it: set it as the page hides.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") applyMediaMetadata(false);
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [applyMediaMetadata]);

  // One recitation at a time: "playback" (not mixable) makes iOS pause this
  // tab when another app — Instagram, a video — starts its sound, and pause
  // that one when the recitation starts (Safari 17+; elsewhere a no-op).
  useEffect(() => {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) {
      try {
        session.type = "playback";
      } catch {
        /* not supported */
      }
    }
  }, []);
  // A phone / FaceTime call interrupts the audio session and iOS pauses the
  // recitation; it never started again after the call. When the session
  // leaves "interrupted" (checked again on return, in case the page was
  // asleep through the call), play on — only if it was the call that paused
  // it (not the listener, nor headphones coming out). It didn't on the
  // owner's iPhone: the page can sleep through the "interrupted" event, and
  // a play() iOS refuses right after the call cleared the marker. So the
  // marker stays until it really plays, and is retried on each state change
  // and each return to the page.
  useEffect(() => {
    const session = (navigator as Navigator & { audioSession?: EventTarget & { state?: string; type?: string } }).audioSession;
    if (!session || typeof session.addEventListener !== "function") {
      alog("navigator.audioSession: not supported — no resume after a call");
      return;
    }
    alog(`audioSession ready: state=${session.state} type=${session.type}`);
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Owner, 2026-12-12: the recitation sounded on while the phone was still
    // ringing and stopped only once the call was answered — iOS no longer
    // pauses the page's sound for a ringing call, nor refuses a play() then.
    // Silence every element ourselves; not as the listener's pause, so the
    // call marker stays (plays on after the call when the session or the
    // AudioContext call sensor reports it may resume).
    const silenceForCall = (why: string) => {
      haltRef.current = true;
      callLockedRef.current = true;
      callStopAtRef.current = Date.now();
      stopHold(`call (${why})`);
      for (const x of [meaningARef.current, meaningBRef.current, preludeAudioRef.current, audioARef.current, audioBRef.current]) {
        if (!x) continue;
        if (!x.paused) {
          const label = x === meaningAudioRef.current ? "meaning" : x === meaningARef.current || x === meaningBRef.current ? "meaning-standby" : x === preludeAudioRef.current ? "prelude" : "main";
          alog(`call (${why}) → pause ${elInfo(label, x)}`);
        }
        // Also on a paused element, so WebKit drops its own restart.
        x.pause();
      }
      interruptedRef.current = Date.now();
      setIsPlaying(false);
      markCall(why);
    };
    // When any of our elements last started (a play() of ours changes the
    // session state too, which must not be taken for a call).
    const onAnyPlay = (e: Event) => {
      if (e.target instanceof HTMLMediaElement) lastPlayAtRef.current = Date.now();
    };
    document.addEventListener("play", onAnyPlay, true);
    document.addEventListener("playing", onAnyPlay, true);
    let lastPollSkipKey = "";
    const logSkip = (why: string, msg: string, key = msg) => {
      if (why === "poll") {
        if (key === lastPollSkipKey) return;
        lastPollSkipKey = key;
      }
      alog(`tryResume(${why}) skip: ${msg}`);
    };
    const tryResume = (why: string) => {
      const at = callAtRef.current;
      if (pageClosedRef.current) {
        callAtRef.current = 0;
        callSeenRef.current = false;
        return;
      }
      if (!at || session.state === "interrupted" || callSensorRef.current?.state() === "interrupted" || userPausedRef.current) {
        logSkip(
          why,
          `callAt=${at ? `${Math.round((Date.now() - at) / 1000)}s ago` : 0} state=${session.state} sensor=${callSensorRef.current?.state()} userPaused=${userPausedRef.current}`,
          `callAt=${at ? "set" : 0} state=${session.state} sensor=${callSensorRef.current?.state()} userPaused=${userPausedRef.current}`
        );
        return;
      }
      // Without audioSession.state (iOS 18/27): only resume when the
      // AudioContext call sensor actually saw "interrupted" and is now
      // "running" (no 10-minute cap there). A guess without "interrupted"
      // stays paused so it can never sound while a call is ringing.
      if (session.state === undefined) {
        if (callSeenRef.current) {
          if (callSensorRef.current?.state() === "interrupted") {
            logSkip(why, "still interrupted");
            return;
          }
          if (callEndedAtRef.current > 0 && Date.now() - callEndedAtRef.current > 60_000) {
            logSkip(why, "interruption ended > 60 s ago → clear markers");
            callAtRef.current = 0;
            callSeenRef.current = false;
            callGuessAtRef.current = 0;
            callEndedAtRef.current = 0;
            return;
          }
          if (callSensorRef.current?.state() !== "running") {
            logSkip(why, `sensor=${callSensorRef.current?.state()}`);
            return;
          }
        } else {
          logSkip(why, "no audio-session state and no confirmed interruption → stays paused");
          callAtRef.current = 0;
          return;
        }
      } else if (Date.now() - at > 10 * 60_000) {
        logSkip(why, "call over 10 min ago");
        callAtRef.current = 0;
        return;
      }
      lastPollSkipKey = "";
      alog(`tryResume(${why}) → resume()`);
      autoResumeAtRef.current = Date.now();
      mediaActionsRef.current.resume({ auto: true });
    };
    callCallbacksRef.current = {
      onInterrupted: () => {
        const now = Date.now();
        sensorLostAtRef.current = now;
        if (
          !hasAudioSessionState() &&
          haltRef.current &&
          mediaPauseAtRef.current > 0 &&
          now - mediaPauseAtRef.current < 1500 &&
          !systemPauseRef.current?.armed()
        ) {
          alog(`system-pause: armed holdOnly from sensor interrupted (${now - mediaPauseAtRef.current}ms after media pause)`);
          systemPauseRef.current?.onSystemPause(mediaPauseAtRef.current, 0, { holdOnly: true });
        }
        const realEls = [
          meaningARef.current,
          meaningBRef.current,
          preludeAudioRef.current,
          audioARef.current,
          audioBRef.current,
        ];
        const wasOn =
          realEls.some((el) => el && !el.paused) ||
          holdWantedRef.current ||
          now - interruptedRef.current < 3000 ||
          now - sysPauseAtRef.current < 3000 ||
          (callGuessAtRef.current > 0 && now - callGuessAtRef.current < 90_000);
        const pausedByListener = userPausedRef.current && now - sysPauseAtRef.current >= 3000;
        if (!wasOn || pausedByListener) return;
        silenceForCall("interrupted (context)");
        callSeenRef.current = true;
        callEndedAtRef.current = 0;
      },
      onOver: (mayResume) => {
        const now = Date.now();
        callStopAtRef.current = now;
        if (mayResume) {
          if (callSeenRef.current) {
            alog("call over → pause and stay stopped until Play");
            callLockedRef.current = true;
            mediaActionsRef.current.pause();
            return;
          }
          callEndedAtRef.current = now;
        } else {
          callAtRef.current = 0;
          callSeenRef.current = false;
          callEndedAtRef.current = 0;
        }
      },
    };
    const onState = (why = "statechange") => {
      alog(`${why}: session=${session.state} visible=${document.visibilityState} ${elInfo("main", audioRef.current)} meaning=${!!meaningRef.current} prelude=${isPreludeRef.current} userPaused=${userPausedRef.current} sysPause=${interruptedRef.current ? `${Math.round((Date.now() - interruptedRef.current) / 1000)}s ago` : 0}`);
      if (why === "statechange") stateChangeAtRef.current = Date.now();
      if (session.state === "interrupted") {
        // Only if it was on: playing still, or just paused by the system.
        const el = meaningRef.current
          ? meaningAudioRef.current
          : isPreludeRef.current ? preludeAudioRef.current : audioRef.current;
        const on = (el && !el.paused) || Boolean(pendingEndRef.current) || Date.now() - interruptedRef.current < 60_000;
        if (on && !userPausedRef.current) silenceForCall("interrupted");
        return;
      }
      if (why === "statechange" && holdPauseWatchRef.current?.pending()) {
        holdPauseWatchRef.current.onStateChange();
        if (!holdPauseWatchRef.current.pending()) return;
      }
      if (why === "statechange") {
        systemPauseRef.current?.onStateChange();
      }
      // Without audioSession.state (iOS 18/27): ignore statechanges within 2 s
      // of our own play()/pause() intent, and only treat an unprompted one as
      // a call after steady sound (> 2 s since `playing`).
      const activeEl = meaningRef.current
        ? meaningAudioRef.current
        : isPreludeRef.current ? preludeAudioRef.current : audioRef.current;
      const now = Date.now();
      const guess = guessCallFromStateChange({
        now,
        why,
        hasSessionState: session.state !== undefined,
        alreadyInCall: Boolean(callAtRef.current),
        userPaused: userPausedRef.current,
        lastPlayAt: lastPlayAtRef.current,
        lastOwnPauseAt: lastOwnPauseAtRef.current,
        sysPauseAt: sysPauseAtRef.current,
        autoResumeAt: autoResumeAtRef.current,
        elementSounding: Boolean(activeEl && !activeEl.paused && !activeEl.ended),
        elementPlayingSince: activeEl ? (playingSinceRef.current.get(activeEl) ?? 0) : 0,
        elementCurrentTime: activeEl?.currentTime ?? 0,
      });
      if (
        why === "statechange" &&
        guess === "none" &&
        activeEl &&
        !activeEl.paused &&
        !activeEl.ended &&
        audioDebugOn()
      ) {
        const ago = (ts: number) => (ts > 0 ? `${Math.round((now - ts) / 1000)}s` : "-");
        const steadySince = playingSinceRef.current.get(activeEl) ?? 0;
        alog(
          `statechange ignored: play ${ago(lastPlayAtRef.current)} ago, own pause ${ago(lastOwnPauseAtRef.current)} ago, auto-resume ${ago(autoResumeAtRef.current)} ago, steady ${ago(steadySince)}`
        );
      }
      if (guess === "after-pause") {
        const guessedAt = now;
        callGuessAtRef.current = guessedAt;
        markCall("statechange after pause", true);
        timers.push(setTimeout(() => {
          if (!callSeenRef.current && callGuessAtRef.current === guessedAt) {
            callAtRef.current = 0;
            callGuessAtRef.current = 0;
          }
        }, 90_000));
        return;
      }
      if (guess === "while-sounding") {
        const guessedAt = now;
        callGuessAtRef.current = guessedAt;
        silenceForCall("statechange while sounding");
        timers.push(setTimeout(() => {
          if (!callSeenRef.current && callGuessAtRef.current === guessedAt) {
            callAtRef.current = 0;
            callGuessAtRef.current = 0;
          }
        }, 90_000));
        return;
      }
      tryResume("now");
      // iOS can refuse play() for a moment after the call hangs up.
      timers.push(setTimeout(() => tryResume("+1s"), 1000), setTimeout(() => tryResume("+3s"), 3000));
    };
    // After a call iOS doesn't always say it's over (an answered call ended
    // with no event at all in the owner's log), and a resume can "play" with
    // the clock stuck: every 2 s, until the recitation really moves again,
    // play it — iOS refuses that while the call goes on — or restart a
    // frozen one.
    let lastT = -1;
    let frozen = 0;
    const poll = setInterval(() => {
      if (!callAtRef.current) {
        lastT = -1;
        frozen = 0;
        return;
      }
      const el = meaningRef.current
        ? meaningAudioRef.current
        : isPreludeRef.current ? preludeAudioRef.current : audioRef.current;
      if (!el || el.paused) {
        lastT = -1;
        frozen = 0;
        tryResume("poll");
        return;
      }
      if (lastT >= 0 && el.currentTime - lastT > 0.5) {
        alog(`playing again after the call ${elInfo("now", el)}`);
        callAtRef.current = 0;
        lastT = -1;
        frozen = 0;
        return;
      }
      if (lastT >= 0 && ++frozen >= 2) {
        alog(`stuck after the call ${elInfo("now", el)} → play again`);
        frozen = 0;
        el.pause();
        syncLockEligibleRef.current();
        markOwnPlay();
        el.play().catch((e) => alog(`play() refused (kick): ${e?.name}`));
      }
      lastT = el.currentTime;
    }, 2000);
    const onStateChange = () => onState();
    const onShow = () => {
      if (document.visibilityState === "visible") onState("visible");
      else alog(`hidden: session=${session.state} ${elInfo("main", audioRef.current)} meaning=${!!meaningRef.current} prelude=${isPreludeRef.current} hold=${holdAudioRef.current ? !holdAudioRef.current.paused : "none"}`);
    };
    let lastBeatAt = Date.now();
    let lastBeatLogAt = 0;
    let lastBeatSummary = "";
    let lastBeatEl: HTMLAudioElement | null = null;
    let lastBeatT = 0;
    const elState = (el: HTMLAudioElement | null | undefined) => (!el ? "none" : el.paused ? "paused" : "playing");
    const beat = audioDebugOn()
      ? setInterval(() => {
          const beatNow = Date.now();
          const gap = beatNow - lastBeatAt;
          lastBeatAt = beatNow;
          if (gap > 3000) alog(`asleep ${Math.round(gap / 1000)}s (timers stopped)`);
          const activeEl = meaningRef.current
            ? meaningAudioRef.current
            : isPreludeRef.current ? preludeAudioRef.current : audioRef.current;
          const t = activeEl?.currentTime ?? 0;
          const moved = activeEl === lastBeatEl && t > lastBeatT + 0.01 ? "moving" : "still";
          lastBeatEl = activeEl;
          lastBeatT = t;
          const summary = `vis=${document.visibilityState} main=${elState(audioRef.current)} meaning=${elState(meaningAudioRef.current)} prelude=${elState(preludeAudioRef.current)} ${moved} hold=${elState(holdAudioRef.current)} sensor=${callSensorRef.current?.state() ?? "-"} call=${callAtRef.current ? "yes" : "no"} callSeen=${callSeenRef.current} userPaused=${userPausedRef.current}`;
          const anythingOn =
            Boolean(audioRef.current && !audioRef.current.paused) ||
            Boolean(meaningAudioRef.current && !meaningAudioRef.current.paused) ||
            Boolean(preludeAudioRef.current && !preludeAudioRef.current.paused) ||
            Boolean(holdAudioRef.current && !holdAudioRef.current.paused) ||
            Boolean(callAtRef.current);
          if (summary !== lastBeatSummary || (anythingOn && beatNow - lastBeatLogAt >= 15_000)) {
            lastBeatSummary = summary;
            lastBeatLogAt = beatNow;
            alog(`beat: ${summary} t=${t.toFixed(1)}`);
          }
        }, 1000)
      : null;
    session.addEventListener("statechange", onStateChange);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(poll);
      if (beat) clearInterval(beat);
      session.removeEventListener("statechange", onStateChange);
      document.removeEventListener("visibilitychange", onShow);
      document.removeEventListener("play", onAnyPlay, true);
      document.removeEventListener("playing", onAnyPlay, true);
    };
  }, [markCall, stopHold]);
  // Back from another app (the iPad home-screen app especially), iOS can
  // keep the recitation "playing" with the clock frozen and no sound: check
  // the element in use once the page shows again.
  useEffect(() => {
    if (!isPlaying) return;
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      // A meaning (translation) clip in its turn: the recitation waits paused
      // on purpose — check the meaning element, else unlocking mid-meaning
      // showed ▶ while it played on (owner's iPhone, 2026-11-27).
      const el = meaningRef.current
        ? meaningAudioRef.current
        : isPreludeRef.current
          ? preludeAudioRef.current
          : audioRef.current;
      if (!el) return;
      // Paused while the app was away without a pause event reaching us:
      // show play, so a tap starts it again.
      if (el.paused && !el.ended && el.getAttribute("src")) setIsPlaying(false);
      else kickIfStuck(el);
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
    };
    // kickIfStuck only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = current ? (isPlaying ? "playing" : "paused") : "none";
  }, [current, isPlaying]);
  // WebKit overwrites navigator.mediaSession.playbackState on its own when any
  // media element plays, pauses (even if already paused), or ends.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    return keepPlaybackState({
      session: navigator.mediaSession,
      doc: document,
      wanted: () => {
        if (!currentRef.current || pageClosedRef.current) return null;
        return isPlaying ? "playing" : "paused";
      },
    });
  }, [current, isPlaying]);
  // The lock screen's progress bar: set on play / pause / seek / length
  // changes (the OS runs it forward from there), not on every tick.
  const positionTick = Math.floor(currentTime / 15);
  const pushLockPositionRef = useRef<(forceHeld?: boolean) => void>(() => {});
  // Each meaning clip's length, measured on the files and published next to
  // the site (public/audio/meaning-lengths/…; scripts/generation/
  // build-meaning-lengths.mjs): the lock screen's total counts every meaning,
  // not only those heard so far. Loaded once per voice and language, found
  // from a clip's own URL.
  const meaningLensRef = useRef<Map<string, Record<string, number[]> | null>>(new Map());
  const heardLenRef = useRef<Map<string, number>>(new Map());
  const meaningLen = (clip: { url: string; key: string } | null | undefined): number => {
    if (!clip) return 0;
    const heard = heardLenRef.current.get(clip.key);
    if (heard) return heard;
    const at = /\/audio\/meaning\/(v\d+)\/([a-z]+)\/([a-z]+)\/\d{6}\.mp3/.exec(clip.url);
    if (at) {
      const id = `${at[1]}/${at[2]}-${at[3]}`;
      const lens = meaningLensRef.current;
      if (!lens.has(id)) {
        lens.set(id, null);
        fetch(`/audio/meaning-lengths/${id}.json`)
          .then((r) => (r.ok ? r.json() : {}))
          .catch(() => ({}))
          .then((j: Record<string, number[]>) => {
            lens.set(id, j);
            setTimelineRev((v) => v + 1);
          });
      }
      const [surah, ayah] = clip.key.split(":").map(Number);
      const d = lens.get(id)?.[String(surah)]?.[ayah - 1];
      if (d) return d;
    }
    return 5; // until the lengths are in
  };
  // ── One timeline of all that is heard ─────────────────────────────────
  // The recitation and, with meaning audio, every ayah's meaning after it (a
  // Surah of 40 s with 40 s of meanings: 1:20) — with meaning only, the
  // meanings alone. The in-app player's bar and the lock screen's both show
  // it, and both seek on it. It runs while either plays and waits through the
  // opening clips (the Surah's name, the Bismillah) and between two clips;
  // placed from where the Surah is, from the playing element's own clock, so
  // it never steps back.
  type Timeline = { position: number; total: number; rate: number; held: boolean; opening: boolean };
  const timelineNow = (): Timeline | null => {
    const seq = ayahSeqRef.current;
    const m = meaningRef.current;
    const mel = meaningAudioRef.current;
    const el = audioRef.current;
    const only = meaningOnlyRef.current;
    const sounding = (a: HTMLAudioElement | null) => Boolean(a && !a.paused && !a.ended && a.readyState >= 3);
    const opening = Boolean((m && m.then === "prelude") || isPreludeRef.current || (seq && seq.preStep >= 0 && !m));
    const inMeaning = Boolean(m && !opening);
    const reciting = !m && !opening && sounding(el);
    const running = inMeaning ? sounding(mel) : reciting;
    const rate = running ? (inMeaning ? mel?.playbackRate : el?.playbackRate) || playbackRate || 1 : 0.01;
    // (A clip that ended can read 0 again: its whole length then.)
    const melTime = !inMeaning || !mel ? 0 : mel.ended && Number.isFinite(mel.duration) ? mel.duration : Number.isFinite(mel.currentTime) ? mel.currentTime : 0;
    let position: number;
    let total: number;
    if (seq) {
      const jt = juzTimingRef.current;
      if (!only && !(jt && Number.isFinite(jt.total) && jt.total > 0)) return null;
      const ask = ayahMeaningRef.current;
      let meanings = 0;
      let before = 0;
      if (ask) {
        for (let i = 0; i < seq.urls.length; i++) {
          const d = meaningLen(ask(i));
          meanings += d;
          if (i < seq.index) before += d;
        }
      }
      total = (only ? 0 : jt!.total) + meanings;
      position = (only ? 0 : jt!.elapsed) + before + melTime;
    } else {
      // Use the active element's own metadata when available; otherwise fall
      // back to the current track's own durationSeconds (minus trim) — never
      // the previous track's React `duration` state.
      const nominalDur = currentRef.current?.durationSeconds ?? 0;
      const recDur = el && el.readyState >= 1 && Number.isFinite(el.duration) && el.duration > 0
        ? Math.max(0, el.duration - currentTrimOffsetRef.current)
        : nominalDur > 0
          ? Math.max(0, nominalDur - currentTrimOffsetRef.current)
          : 0;
      if (!(recDur > 0)) return null;
      const cues = meaningCuesRef.current;
      const lastClip = cues.length ? ayahMeaningRef.current?.(null) : null;
      const meanings = cues.reduce((a, c) => a + meaningLen(c), 0) + meaningLen(lastClip);
      total = (only ? 0 : recDur) + meanings;
      if (opening) {
        // Opening prelude holds the Surah timeline at 0:00 until Ayah 1 begins.
        return { position: 0, total, rate: 0.01, held: true, opening: true };
      } else if (m) {
        // An ayah's meaning: after the recitation up to its stop and the
        // meanings before it (an unknown key never jumps to the end unless
        // it is the Surah's final-ayah clip).
        const placed = placeMeaningOnTimeline(m.key, cues, lastClip?.key ?? null, recDur);
        const before = placed.before.reduce((a, c) => a + meaningLen(c), 0);
        position = (only ? 0 : placed.at) + before + melTime;
      } else if (only && cues.length) {
        // Between two meanings, not started yet, or over: the meanings read
        // so far (from where the Surah is — so a setting changed meanwhile
        // shows its own length and place).
        if (meaningOnlyOverRef.current) return { position: total, total, rate: 0.01, held: true, opening: false };
        const readTo = meaningOnlyAtRef.current;
        const done = readTo === null ? 0 : cues.filter((c) => c.at <= readTo + 0.01).reduce((a, c) => a + meaningLen(c), 0);
        return { position: Math.min(total, Math.max(0, done)), total, rate: 0.01, held: true, opening: false };
      } else {
        // (The element's own clock: the screen's can still be a meaning's
        // held time just after the recitation went on.)
        const r = el && el.readyState >= 1 ? Math.max(0, el.currentTime - currentTrimOffsetRef.current) : currentTime;
        position = r + cues.filter((c) => c.at <= r + 0.05).reduce((a, c) => a + meaningLen(c), 0);
        // The Surah read to its end, its last ayah's meaning too: all of it.
        if (lastClip && r >= recDur - 0.25 && meaningCueReadRef.current === lastClip.key) position += meaningLen(lastClip);
      }
    }
    if (!Number.isFinite(total) || total <= 0) return null;
    const safePos = Number.isFinite(position) ? Math.min(total, Math.max(0, position)) : 0;
    return { position: safePos, total, rate, held: !running, opening };
  };
  pushLockPositionRef.current = (forceHeld = false) => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    const clearGrace = () => {
      if (lockHoldGraceTimerRef.current !== null) {
        clearTimeout(lockHoldGraceTimerRef.current);
        lockHoldGraceTimerRef.current = null;
      }
    };
    const tl = timelineNow();
    if (!tl || !Number.isFinite(tl.total) || tl.total <= 0) {
      clearGrace();
      heldSinceRef.current = null;
      // Never send duration 0 / NaN / Infinity (throws or freezes lock screen at 0:00).
      // Only clear when nothing is loaded; otherwise keep the last valid state until
      // loadedmetadata / durationchange supplies the real duration.
      if (!currentRef.current) {
        lastLockSentRef.current = null;
        lastRunningRateRef.current = null;
        try {
          navigator.mediaSession.setPositionState();
        } catch {
          /* clearing not supported here */
        }
      }
      return;
    }
    const trackId = currentRef.current?.id ?? null;
    const decision = decideLockPosition({
      now: Date.now(),
      trackId,
      position: tl.position,
      total: tl.total,
      rate: tl.rate,
      held: tl.held,
      opening: tl.opening,
      forceHeld,
      userPaused: userPausedRef.current,
      inCall: callAtRef.current > 0,
      lastRunningRate: lastRunningRateRef.current,
      heldSince: heldSinceRef.current,
      lastSent: lastLockSentRef.current,
    });
    lastRunningRateRef.current = decision.lastRunningRate;
    heldSinceRef.current = decision.heldSince;
    lockHeldRef.current = tl.held;
    if (decision.scheduleMs !== null) {
      if (lockHoldGraceTimerRef.current === null) {
        lockHoldGraceTimerRef.current = setTimeout(() => {
          lockHoldGraceTimerRef.current = null;
          pushLockPositionRef.current(true);
        }, decision.scheduleMs);
      }
    } else {
      clearGrace();
    }
    lastLockSentRef.current = { trackId, position: decision.position };
    try {
      navigator.mediaSession.setPositionState({
        duration: tl.total,
        playbackRate: decision.rate,
        position: decision.position,
      });
    } catch {
      /* ignore unsupported values */
    }
  };
  // Meaning audio on: the timeline above is the player's own (in-app bar,
  // lock screen); off, the recitation's clock as before.
  const meaningsOn = () =>
    meaningOnlyRef.current || meaningCuesRef.current.length > 0 || Boolean(ayahSeqRef.current && ayahMeaningRef.current?.(0));

  // A drop on the timeline: there, a little before — from the start of the
  // word it lands in (a long Arabic word, a meaning's word), so it is heard
  // from its beginning.
  const recitationSnapRef = useRef<((t: number) => number) | null>(null);
  const meaningWordsRef = useRef<Map<string, SurahMeaningTimings | null>>(new Map());
  const meaningWordStart = (clip: { url: string; key: string }, offset: number): number => {
    const at = /\/audio\/meaning\/v\d+\/([a-z]+)\/([a-z]+)\/\d{6}\.mp3/.exec(clip.url);
    const [surah, ayah] = clip.key.split(":").map(Number);
    if (!at) return offset;
    const id = `${at[1]}/${at[2]}/${surah}`;
    if (!meaningWordsRef.current.has(id)) {
      meaningWordsRef.current.set(id, null);
      loadMeaningTimings(at[1] as MeaningVoice, at[2] as TranslationLang, surah).then((t) => meaningWordsRef.current.set(id, t));
    }
    const words = meaningWordsRef.current.get(id)?.[String(ayah)];
    if (!words?.length) return offset;
    let start = 0;
    for (const [, begin] of words) if (begin <= offset) start = begin;
    return Math.max(0, start - 0.05);
  };
  // A meaning clip's word timings (from its url), loaded if need be.
  const meaningWordsOf = async (url: string, key: string) => {
    const at = /\/audio\/meaning\/v\d+\/([a-z]+)\/([a-z]+)\/\d{6}\.mp3/.exec(url);
    const [surah, ayah] = key.split(":").map(Number);
    if (!at || !surah) return null;
    const t = await loadMeaningTimings(at[1] as MeaningVoice, at[2] as TranslationLang, surah);
    return t?.[String(ayah)] ?? null;
  };
  // A meaning heard from `offset` into it (set when the clip starts).
  const meaningStartAtRef = useRef<{ key: string; at: number } | null>(null);
  const seekTimeline = (t: number) => {
    const seq = ayahSeqRef.current;
    const only = meaningOnlyRef.current;
    if (seq) {
      // A Juz: to the ayah the place falls in (its recitation, then its meaning).
      const ask = ayahMeaningRef.current;
      const known = ayahDurRef.current;
      let sum = 0;
      for (const d of known.values()) sum += d;
      const avg = known.size ? sum / known.size : 6;
      let acc = 0;
      for (let i = 0; i < seq.urls.length; i++) {
        acc += (only ? 0 : known.get(i) ?? avg) + meaningLen(ask?.(i));
        if (t < acc || i === seq.urls.length - 1) {
          jumpToAyah(i);
          return;
        }
      }
      return;
    }
    const cues = meaningCuesRef.current;
    const lastClip = cues.length ? ayahMeaningRef.current?.(null) : null;
    let acc = 0;
    let from = 0;
    const parts: { rec?: [number, number]; clip?: MeaningCue | { url: string; key: string }; last?: boolean }[] = [];
    for (const c of cues) {
      if (!only) parts.push({ rec: [from, c.at] });
      parts.push({ clip: c });
      from = c.at;
    }
    if (!only) parts.push({ rec: [from, duration] });
    if (lastClip) parts.push({ clip: lastClip, last: true });
    for (let p = 0; p < parts.length; p++) {
      const part = parts[p];
      const len = part.rec ? Math.max(0, part.rec[1] - part.rec[0]) : meaningLen(part.clip);
      if (t < acc + len || p === parts.length - 1) {
        const into = Math.max(0, Math.min(len, t - acc));
        if (part.rec) {
          const r = part.rec[0] + into;
          const snapped = recitationSnapRef.current?.(r) ?? r;
          seek(Math.max(0, Math.min(r, snapped - 0.05)));
        } else if (part.clip) {
          seekMeaning(part.clip, meaningWordStart(part.clip, into), Boolean(part.last));
        }
        return;
      }
      acc += len;
    }
  };
  // Straight to an ayah's meaning, `offset` into it.
  const seekMeaning = (clip: MeaningCue | { url: string; key: string }, offset: number, last: boolean) => {
    const el = audioRef.current;
    pendingEndRef.current = null;
    meaningOnlyOverRef.current = false;
    userPausedRef.current = false;
    haltRef.current = false;
    autoStopAtRef.current = 0;
    systemPauseRef.current?.cancel("seek meaning");
    leaveToIosRef.current?.forget();
    cancelMeaning();
    if (isPreludeRef.current) {
      preludeAudioRef.current?.pause();
      preludeQueueRef.current = [];
      isPreludeRef.current = false;
      setIsPrelude(false);
      setPreludeType(null);
    }
    meaningCueReadRef.current = clip.key;
    meaningStartAtRef.current = offset > 0.1 ? { key: clip.key, at: offset } : null;
    startHold();
    if (last || !("at" in clip)) {
      meaningSeekFloorRef.current = duration;
      meaningDoneRef.current = -1;
      el?.pause();
      setCurrentTime(Math.max(0, duration - 0.5));
      startMeaning(clip.url, clip.key, "advance");
    } else {
      meaningSeekFloorRef.current = Math.max(0, clip.at - 0.01);
      startMeaning(clip.url, clip.key, "resume", clip.at, clip.showAt);
    }
  };
  // The lock screen's ±10 s and its scrubbing: on the same timeline.
  if (meaningsOn()) {
    const tl = timelineNow();
    if (tl) {
      mediaActionsRef.current.time = tl.position;
      mediaActionsRef.current.seek = seekTimeline;
    }
  }
  // The in-app player's bar (null: meaning audio off — the recitation's clock).
  const timelineHere = meaningsOn() ? timelineNow() : null;
  const tlPosition = timelineHere?.position ?? null;
  const tlTotal = timelineHere?.total ?? null;
  const seekTimelineRef = useRef(seekTimeline);
  seekTimelineRef.current = seekTimeline;
  const seekTimelineCb = useCallback((t: number) => seekTimelineRef.current(t), []);
  const setRecitationSnap = useCallback((fn: ((t: number) => number) | null) => {
    recitationSnapRef.current = fn;
  }, []);
  // The length changed (meaning on / off, meaning only, another language or
  // voice): the lock screen at once, not at the next clip.
  const tlTotalRounded = tlTotal === null ? null : Math.round(tlTotal);
  useEffect(() => {
    pushLockPositionRef.current();
  }, [tlTotalRounded, timelineRev]);
  const reportJuzTiming = useCallback((t: { elapsed: number; total: number } | null) => {
    const was = juzTimingRef.current;
    juzTimingRef.current = t;
    // First known, or the Juz's length re-estimated: the lock screen again.
    if (t && (!was || Math.abs(was.total - t.total) > 1)) pushLockPositionRef.current();
  }, []);
  useEffect(() => {
    // The first ayah has no timeupdate yet: its loaded length stands in.
    const seq = ayahSeqRef.current;
    if (duration > 0 && seq && seq.preStep < 0 && !ayahDurRef.current.has(seq.index)) ayahDurRef.current.set(seq.index, duration);
    pushLockPositionRef.current();
  }, [duration, playbackRate, isPlaying, positionTick, ayahSequence?.index, meaningClip?.key]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => setIsMuted((m) => !m), []);

  const setPlaybackRate = useCallback((r: number) => {
    setPlaybackRateState(r);
  }, []);

  const setEndMode = useCallback((mode: EndMode) => {
    setEndModeState(mode);
    try {
      localStorage.setItem(END_MODE_KEY, mode);
    } catch {
      /* ignore */
    }
  }, []);

  const setSequenceEndHandler = useCallback((fn: ((mode: EndMode) => boolean) | null) => {
    sequenceEndHandlerRef.current = fn;
  }, []);

  const addToQueue = useCallback((bayan: BayanWithRelations) => {
    setQueue((q) => (q.some((b) => b.id === bayan.id) ? q : [...q, bayan]));
  }, []);

  const removeFromQueue = useCallback(
    (bayanId: string) => {
      setQueue((q) => {
        const idx = q.findIndex((b) => b.id === bayanId);
        if (idx < 0) return q;
        const nextQ = q.filter((b) => b.id !== bayanId);
        if (idx < currentIndex) setCurrentIndex((c) => c - 1);
        return nextQ;
      });
    },
    [currentIndex]
  );

  const clearQueue = useCallback(() => {
    setQueue((q) => (current ? [current] : []));
    setCurrentIndex(0);
  }, [current]);

  const setExpanded = useCallback((expanded: boolean) => {
    setIsExpanded(expanded);
  }, []);

  const dismissContinue = useCallback(() => {
    setContinueListening(null);
    placeRef.current = null;
    writeResumePlace(null);
    try {
      localStorage.removeItem(LAST_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const onPreludeEnded = useCallback((why = "ended event") => {
    alog(`onPreludeEnded (${why}) ${mainClockLog()}`);
    // A prelude's meaning is being read (the Isti'adhah's prelude, paused
    // just before its end, still fires `ended`): on only once it is over.
    if (meaningRef.current?.then === "prelude") return;
    // With meaning audio (Ayah + meaning, meaning only): the Bismillah's
    // meaning after it, before the Surah (the screen stays on it).
    const bm = bismillahMeaningRef.current;
    if (isPreludeRef.current && preludeKindRef.current === "bismillah" && bm && !meaningRef.current) {
      startMeaningRef.current(bm.url, bm.key, "prelude");
      return;
    }
    // Al-Fatihah's Isti'adhah: its meaning (the screen stays on it).
    const im = istiadhahMeaningRef.current;
    if (isPreludeRef.current && preludeKindRef.current === "fatihah" && im && !meaningRef.current) {
      // The word clock can have stepped past its end, onto the Bismillah.
      setPreludeCurrentTime((t) => Math.min(t, PRELUDE_AUDIO.fatihah.istiadhahEndTime));
      startMeaningRef.current(im.url, im.key, "prelude");
      return;
    }
    // Another prelude stage to come (e.g. the Bismillah after the Surah-name
    // announcement): play it before handing off to the reciter.
    const nextStage = preludeQueueRef.current.shift();
    if (nextStage && preludeAudioRef.current) {
      preludeKindRef.current = nextStage.kind;
      setPreludeType(nextStage.kind as "name" | "fatihah" | "bismillah" | "none");
      setPreludeCurrentTime(0);
      setPreludeDuration(nextStage.kind === "bismillah" ? PRELUDE_AUDIO.bismillah.duration : nextStage.kind === "fatihah" ? PRELUDE_AUDIO.fatihah.duration : 0);
      const pel = preludeAudioRef.current;
      pel.src = nextStage.url;
      pel.currentTime = 0;
      pel.load();
      showLoadingIfStalled(() => preludeAudioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      pel.play().then(() => {
        setIsPlaying(true);
        kickIfStuck(pel);
      }).catch((e) => {
        if (playOvertaken(e)) return;
        clearTimeout(waitingTimerRef.current);
        setIsPlaying(false);
        setIsLoading(false);
        noteRefusal(e);
      });
      return;
    }
    preludeKindRef.current = null;
    isPreludeRef.current = false;
    setIsPrelude(false);
    setPreludeType(null);
    setPreludeCurrentTime(0);

    const el = audioRef.current;
    if (!el) return;
    const offset = currentTrimOffsetRef.current;
    try {
      el.currentTime = offset;
    } catch {
      /* ignore */
    }
    setCurrentTime(0);
    // Meaning only: straight to the first ayah's meaning — the recitation
    // itself is not played (see meaningOnlyFrom).
    if (meaningOnlyRef.current && !ayahSeqRef.current) {
      meaningOnlyFromRef.current(0);
      return;
    }
    // Handoff gap: spinner only if the reciter stream has not started shortly.
    showLoadingIfStalled(() => audioRef.current);
    pushLockPositionRef.current();
    syncLockEligibleRef.current();
    markOwnPlay();
    el.play().then(() => {
      setIsPlaying(true);
      kickIfStuck(el);
    }).catch((e) => {
      if (playOvertaken(e)) return;
      clearTimeout(waitingTimerRef.current);
      setIsPlaying(false);
      setIsLoading(false);
      noteRefusal(e);
    });
  }, [kickIfStuck]);
  onPreludeEndedRef.current = onPreludeEnded;

  const onPreludeTimeUpdate = useCallback(() => {
    const pel = preludeAudioRef.current;
    if (!pel || !isPreludeRef.current) return;
    if (!isMutedRef.current && pel.muted) syncLockEligibleRef.current();
    // Surah 1: the reciter's own audio already recites Bismillah, so we play
    // only the Isti'adhah portion of the prelude and then hand off to the
    // reciter's voice — avoiding a duplicated Bismillah while still opening with
    // "A'udhu billahi..." → the reciter's own "Bismillah..." → the ayahs.
    const src = pel.currentSrc || pel.src;
    if ((src.includes("fatihah-prelude") || src.includes("istiadhah")) && pel.currentTime >= PRELUDE_AUDIO.fatihah.istiadhahEndTime) {
      if (soundHalted()) return;
      pel.pause();
      onPreludeEnded("timeline");
      return;
    }
    setPreludeCurrentTime(pel.currentTime);
    setCurrentTime(0); // Audio counter strictly stays at 00:00 during prelude!
  }, [onPreludeEnded]);

  const onPreludeError = useCallback(() => {
    // Clearing the prelude's src (src = "") on every track switch fires an
    // `error` event too. Only a prelude that is actually playing may hand off —
    // otherwise this reset the new track to 0 (ayah 1 flashed on reciter change).
    if (!isPreludeRef.current) return;
    console.warn("[Huda Audio] Prelude playback failed, continuing to main reciter audio");
    onPreludeEnded("prelude error");
  }, [onPreludeEnded]);

  // Word-accurate clock: see setTimeBoundary in AudioPlayerApi. Only the
  // frame that crosses the boundary sets state, so the tree re-renders once
  // per word, not every frame.
  const timeBoundaryRef = useRef<number | null>(null);
  const setTimeBoundary = useCallback((seconds: number | null) => {
    timeBoundaryRef.current = seconds;
  }, []);
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    // The recitation's volume back after a fade ahead of a meaning cue.
    const restoreCueFade = (el: HTMLAudioElement) => {
      if (!cueFadingRef.current) return;
      cueFadingRef.current = false;
      el.volume = volumeRef.current;
    };
    // Fade the recitation out over the MEANING_CUE_FADE before a cue fires
    // (iOS ignores volume: there the earlier lead alone does it).
    const fadeBeforeCue = (el: HTMLAudioElement, t: number) => {
      const cue = meaningOnlyRef.current || meaningRef.current || ayahSeqRef.current
        ? undefined
        : meaningCuesRef.current.find((c) => {
            const fire = c.at - MEANING_CUE_LEAD;
            return t >= fire - MEANING_CUE_FADE && t < fire && c.at > meaningSeekFloorRef.current && c.key !== meaningCueReadRef.current;
          });
      if (!cue) return restoreCueFade(el);
      cueFadingRef.current = true;
      el.volume = volumeRef.current * Math.max(0, Math.min(1, (cue.at - MEANING_CUE_LEAD - t) / MEANING_CUE_FADE));
    };
    const frame = () => {
      if (meaningCuesRef.current.length && !forcedSeekPendingRef.current && !isPreludeRef.current) {
        const el = audioRef.current;
        // Paused (the meaning, a pause): the clock starts afresh after it.
        if (!el || el.paused) clockStepRef.current = null;
        else {
          const now = performance.now();
          const step = clockStepRef.current;
          if (!step || step.raw !== el.currentTime) clockStepRef.current = { raw: el.currentTime, wall: now };
          const { raw, wall } = clockStepRef.current!;
          const carried = Math.min(MAX_CLOCK_CARRY, ((now - wall) / 1000) * (el.playbackRate || 1));
          const t = raw + carried - currentTrimOffsetRef.current;
          if (!checkMeaningCueRef.current(t)) fadeBeforeCue(el, t);
        }
      } else if (cueFadingRef.current && audioRef.current) restoreCueFade(audioRef.current);
      const b = timeBoundaryRef.current;
      if (b !== null && !forcedSeekPendingRef.current) {
        if (meaningRef.current) {
          const mel = meaningAudioRef.current;
          if (mel && !mel.paused && mel.currentTime >= b) {
            timeBoundaryRef.current = null;
            setMeaningCurrentTime(mel.currentTime);
          }
        } else if (isPreludeRef.current) {
          const pel = preludeAudioRef.current;
          if (pel && !pel.paused && pel.currentTime >= b) {
            timeBoundaryRef.current = null;
            setPreludeCurrentTime(pel.currentTime);
          }
        } else {
          const el = audioRef.current;
          const t = el ? el.currentTime - currentTrimOffsetRef.current : -1;
          if (el && !el.paused && t >= b) {
            timeBoundaryRef.current = null;
            setCurrentTime(Math.max(0, t));
          }
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  const warmedNextRef = useRef<string | null>(null);
  // Warm everything the next Surah auto-advance needs (prelude clips, verse +
  // timing + glyph JSON through the shared loaders, and metadata/first bytes of
  // the next recitation MP3). Skipped when offline or when Save-Data is on.
  const warmNextSurah = useCallback((track: BayanWithRelations) => {
    if (endModeRef.current !== "next") return;
    if (!isSurahTrackId(track.id) || warmedNextRef.current === track.id) return;
    if (typeof navigator !== "undefined") {
      if (navigator.onLine === false) return;
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (conn?.saveData) return;
    }
    const curNum = Number(track.id.replace(SURAH_TRACK_ID_PREFIX, ""));
    if (curNum >= 114) return;
    const rc = resolveActiveReciter(track);
    const nextNum = stepAvailableSurah(rc, curNum, 1);
    if (nextNum <= curNum) return;
    warmedNextRef.current = track.id;

    // 1. Opening prelude clips (name announcement, Bismillah)
    const urls = [getSurahNameClip(nextNum, rc), getSurahPreludeConfig(nextNum, rc)?.url].filter((u): u is string => Boolean(u));
    for (const u of urls) fetch(u).catch(() => {});

    // 2. Verses + reciter timings + glyph JSON via the SAME loaders the switch
    //    uses (fills their in-memory caches; no second cache).
    void fetchSurahVerses(nextNum, rc.id);
    void fetchSurahGlyphs(nextNum);

    // 3. First bytes / metadata of the next recitation MP3 on a hidden muted
    //    <audio> (never played). Chosen over <link rel="preload" as="audio">
    //    because Safari does not support audio preload links.
    const nextTrack = getSurahTracksForReciter(rc)[nextNum - 1];
    const warmEl = warmAudioRef.current;
    if (warmEl && nextTrack?.audioUrl && warmEl.getAttribute("src") !== nextTrack.audioUrl) {
      warmEl.preload = "metadata";
      warmEl.src = nextTrack.audioUrl;
      warmEl.load();
    }
  }, []);

  const onTimeUpdate = useCallback(() => {
    const el = audioRef.current;
    if (!el || !current) return;
    if (forcedSeekPendingRef.current) return;
    // The recitation waits on its meaning clip: keep the ayah just recited.
    if (meaningRef.current) return;
    if (isPreludeRef.current) {
      setCurrentTime(0);
      return;
    }
    if (
      !isMutedRef.current &&
      el.muted &&
      !(meaningOnlyRef.current && !recitingRef.current && !(ayahSeqRef.current && ayahSeqRef.current.preStep >= 0))
    ) {
      syncLockEligibleRef.current();
    }
    const offset = currentTrimOffsetRef.current;
    // Meaning only, the Surah's cues not loaded yet: wait at its start.
    if (meaningOnlyRef.current && !ayahSeqRef.current && !meaningCuesRef.current.length && !el.paused && el.currentTime > offset + 0.3) {
      el.currentTime = offset;
      return;
    }
    const effectiveTime = Math.max(0, el.currentTime - offset);
    // A background tab gets no animation frames: the meaning cue is caught here.
    if (!el.paused && checkMeaningCueRef.current(effectiveTime)) return;
    setCurrentTime(effectiveTime);
    if (el.currentTime > 0) lastRawTimeRef.current = el.currentTime;
    // Playing well again for 30s since a recovery: later glitches get
    // their full retries.
    if (retryCountRef.current > 0 && el.currentTime > retryResumeRef.current + 30) retryCountRef.current = 0;

    // Per-ayah Juz playback: don't persist a resume position (it would be a
    // single ayah's offset, meaningless for the Juz as a whole).
    const seq = ayahSeqRef.current;
    if (seq) {
      if (seq.preStep < 0 && Number.isFinite(el.duration) && el.duration > 0) ayahDurRef.current.set(seq.index, el.duration);
      if (seq.preStep < 0 && shouldPersistPlayback()) {
        const juz = getQuranJuzByTrackId(current.id)?.id;
        const reciter = resolveActiveReciter(current)?.id;
        if (juz && reciter) {
          const nowMs = Date.now();
          const prev = lastJuzSaveRef.current;
          if (!prev || prev.juz !== juz || prev.index !== seq.index || nowMs - prev.at >= 5000) {
            lastJuzSaveRef.current = { juz, index: seq.index, at: nowMs };
            const place: ResumePlace = { kind: "juz", juz, index: seq.index, reciter, at: nowMs };
            placeRef.current = place;
            writeResumePlace(place);
          }
        }
      }
      return;
    }

    // Close to the Surah's end: warm the next Surah's opening clips, JSON data
    // (verses/timings/glyphs) and recitation metadata/first bytes.
    if (isSurahTrackId(current.id) && warmedNextRef.current !== current.id && Number.isFinite(el.duration) && el.duration - el.currentTime < 25) {
      warmNextSurah(current);
    }

    const now = Math.floor(effectiveTime);
    if (now !== lastSaveRef.current) {
      lastSaveRef.current = now;
      writePosition(current.id, effectiveTime);
      persistLast(current, effectiveTime);
      if (isSurahTrackId(current.id) && shouldPersistPlayback()) {
        const surah = getSurahByTrackId(current.id)?.number;
        const reciter = resolveActiveReciter(current)?.id;
        if (surah && reciter) {
          const place: ResumePlace = { kind: "surah", surah, reciter, position: effectiveTime, at: Date.now() };
          placeRef.current = place;
          writeResumePlace(place);
        }
      }
    }
  }, [current, persistLast, warmNextSurah]);

  // The meaning clip finished (or failed): the recitation goes on — from
  // where it waited, or with the sequence's next ayah.
  const onEndedRef = useRef<(why?: string) => void>(() => {});
  const startMeaningRef = useRef<(url: string, key: string, then: MeaningThen, resumeAt?: number, showAt?: number) => void>(() => {});
  // Meaning only, on a whole-Surah track at `t`: the next ayah's meaning —
  // or, past the last cue, on to the track's end (its last ayah's meaning).
  // True when it moved.
  const meaningOnlyNext = (t: number, tries = Infinity): boolean => {
    const el = audioRef.current;
    // Not before the track's start is placed (loadedmetadata seeks it again)
    // — once a meaning was read, the place is kept (meaningOnlyAtRef).
    if (!el || forcedSeekPendingRef.current || (el.readyState < 1 && meaningOnlyAtRef.current === null)) return false;
    // The ayah at `t`: the first whose screen time (inside it) isn't behind —
    // a start at an ayah's beginning can lie before the previous one's stop
    // (a recited one: until its stop is reached).
    const cue = meaningCuesRef.current.find(
      (c) => c.at > meaningSeekFloorRef.current && (c.recite ? c.at + 0.5 : c.showAt ?? c.at) > t && c.key !== meaningCueReadRef.current
    );
    // An ayah still recited first: heard until its stop.
    if (cue?.recite && t < cue.at - MEANING_CUE_LEAD) {
      if (!recitingRef.current) {
        recitingRef.current = true;
        syncLockEligibleRef.current();
      }
      if (el.paused) {
        syncLockEligibleRef.current();
        markOwnPlay();
        el.play().catch(() => {});
      }
      return false;
    }
    if (cue) {
      meaningCueReadRef.current = cue.key;
      if (recitingRef.current) {
        recitingRef.current = false;
        syncLockEligibleRef.current();
      }
      startMeaningRef.current(cue.url, cue.key, "resume", cue.at, cue.showAt);
      return true;
    }
    // Past the last cue: the track's end now — its last ayah's meaning, then
    // the next Surah (onEnded). It used to run the muted recitation out to
    // its end; Safari could report that end the moment it started, and the
    // whole Surah after the first was skipped to its last ayah. Only when
    // this Surah's cues are actually loaded — on a fresh next-Surah load the
    // cue list is briefly empty while React rebuilds it; ending there would
    // read the previous Surah's meaning again. Wait instead.
    // The list can still be half built just after the page opens (2:1–2:249
    // of Al-Baqarah): a /surah/2/255 link then read 2:286 and moved on.
    // Its last cue is the Surah's last-but-one ayah once complete — wait for
    // that a few seconds (meaningOnlyFrom tries again) before taking the end.
    const surah = getSurahByTrackId(currentRef.current?.id ?? "");
    const lastKey = meaningCuesRef.current[meaningCuesRef.current.length - 1]?.key;
    if (surah && lastKey && lastKey !== `${surah.number}:${surah.verses - 1}` && tries < 16) {
      alog(`meaning only: cues still loading (to ${lastKey}) — waits`);
      return false;
    }
    if (meaningCuesRef.current.length) {
      if (recitingRef.current) {
        recitingRef.current = false;
        syncLockEligibleRef.current();
      }
      el.pause();
      // The screen on the last ayah while its meaning is read: the paused
      // recitation still stood at the ayah before (An-Nas 6 read over 5).
      const d = el.duration - currentTrimOffsetRef.current;
      const lastAt = meaningCuesRef.current[meaningCuesRef.current.length - 1].at;
      if (Number.isFinite(d) && d > lastAt) setCurrentTime(Math.min(d - 0.1, Math.max(lastAt + 0.3, d - 1)));
      onEndedRef.current("last cue");
      return true;
    }
    return false;
  };
  // Meaning only, a whole-Surah track: the next ayah's meaning from `t`,
  // without playing the (muted) recitation as a clock in between — on an
  // iPhone a muted element in the background is a silent one iOS may stop,
  // and Safari mis-ended it. Waits (briefly) for the Surah's cues and its
  // stream's length when they aren't in yet. An ayah still recited first
  // (Al-Fatihah's Bismillah) plays heard, and its cue follows from the clock.
  const meaningOnlyFrom = (t: number, tries = 0) => {
    const el = audioRef.current;
    const track = currentRef.current?.id;
    if (!el || !meaningOnlyRef.current || ayahSeqRef.current || meaningRef.current || soundHalted()) return;
    if (meaningOnlyNext(t, tries)) {
      setIsLoading(false);
      return;
    }
    if (recitingRef.current) {
      setIsPlaying(true);
      return;
    }
    if (tries >= 40) {
      alog("meaning only: the Surah's meanings never came — stopped");
      setIsLoading(false);
      setIsPlaying(false);
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      if (currentRef.current?.id === track) meaningOnlyFrom(t, tries + 1);
    }, 250);
  };
  meaningOnlyFromRef.current = meaningOnlyFrom;
  const finishMeaning = useCallback((why = "ended event") => {
    alog(`finishMeaning (${why}) ${mainClockLog()}`);
    const m = meaningRef.current;
    if (!m) return;
    if (soundHalted()) {
      const mel = meaningAudioRef.current;
      pendingEndRef.current = {
        kind: "meaning",
        el: mel,
        src: mel?.getAttribute("src") ?? null,
        run: () => finishMeaningRef.current("resume"),
      };
      alog("end waits (meaning)");
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      setIsPlaying(false);
      return;
    }
    cancelMeaning();
    // The Bismillah's meaning read: on from the prelude to the Surah.
    if (m.then === "prelude") {
      preludeKindRef.current = null;
      onPreludeEndedRef.current("meaning over");
      return;
    }
    if (m.then === "advance") {
      meaningDoneRef.current = ayahSeqRef.current?.index ?? TRACK_MEANING_DONE;
      onEndedRef.current("meaning over");
      return;
    }
    const el = audioRef.current;
    // Meaning only: straight on to the next ayah's meaning.
    if (meaningOnlyRef.current && el && !ayahSeqRef.current && !recitingRef.current) {
      meaningOnlyFromRef.current(meaningOnlyClock(el));
      return;
    }
    pushLockPositionRef.current();
    syncLockEligibleRef.current();
    markOwnPlay();
    el?.play().then(() => setIsPlaying(true)).catch((e) => {
      if (playOvertaken(e)) return;
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      setIsPlaying(false);
    });
    // meaningOnlyNext reads only refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cancelMeaning]);

  // A meaning clip that failed to load or start is tried once more before the
  // recitation goes on without it (a skipped meaning sounded like ayahs read
  // with no translation between them). 0 = not yet, 1 = retry due, 2 = retried.
  // True while that one try is still to come (a failure reports twice: the
  // element's error and play()'s rejection).
  const meaningRetryRef = useRef(0);
  const retryMeaning = useCallback((): boolean => {
    const mel = meaningAudioRef.current;
    const m = meaningRef.current;
    const url = mel?.getAttribute("src");
    if (meaningRetryRef.current === 1) return true;
    if (!mel || !m || !url || meaningRetryRef.current === 2) return false;
    meaningRetryRef.current = 1;
    setTimeout(() => {
      if (meaningRef.current !== m) return;
      meaningRetryRef.current = 2;
      mel.src = url;
      mel.load();
      if (soundHalted()) return;
      syncLockEligibleRef.current();
      markOwnPlay();
      mel.play().catch((e) => {
        if (playOvertaken(e)) return;
        if (meaningRef.current === m) finishMeaningRef.current("retry failed");
      });
    }, 400);
    return true;
  }, []);
  // Meaning only: load the next meaning clip onto the standby element so it
  // starts as soon as the current one ends instead of waiting on a new fetch.
  const primeNextMeaning = (key: string, then: MeaningThen) => {
    if (!meaningOnlyRef.current) return;
    const sb = standbyMeaning();
    if (!sb) return;
    const seq = ayahSeqRef.current;
    const track = currentRef.current;
    const surahNumber =
      track && isSurahTrackId(track.id) ? track.id.replace(SURAH_TRACK_ID_PREFIX, "") : null;
    const nextIdx = seq ? seq.index + 1 : -1;
    const nextHasPreludes = seq ? Boolean(seq.pre[nextIdx]?.length) : false;
    const url = nextMeaningUrl({
      key,
      then,
      cues: meaningCuesRef.current,
      surahNumber,
      lastMeaning: seq ? null : (ayahMeaningRef.current?.(null) ?? null),
      juz:
        seq && seq.preStep < 0
          ? {
              index: seq.index,
              total: seq.urls.length,
              nextHasPreludes,
              nextMeaning: !nextHasPreludes && nextIdx < seq.urls.length ? (ayahMeaningRef.current?.(nextIdx) ?? null) : null,
            }
          : null,
    });
    if (!url) return;
    if (sb.getAttribute("src") === url && !sb.error) return;
    sb.preload = "auto";
    sb.src = url;
    sb.load();
  };

  // Keep the saved resume place moving while a meaning clip plays (the main
  // element stays paused, especially in Meaning only mode).
  const saveMeaningPlace = useCallback((key: string) => {
    if (!shouldPersistPlayback()) return;
    const track = currentRef.current;
    if (!track) return;
    const nowMs = Date.now();
    const seq = ayahSeqRef.current;
    if (seq) {
      const juz = getQuranJuzByTrackId(track.id)?.id;
      const reciter = resolveActiveReciter(track)?.id;
      if (!juz || !reciter) return;
      const place: ResumePlace = { kind: "juz", juz, index: seq.index, reciter, at: nowMs };
      lastJuzSaveRef.current = { juz, index: seq.index, at: nowMs };
      lastMeaningPlaceSaveAtRef.current = nowMs;
      placeRef.current = place;
      writeResumePlace(place);
      return;
    }
    if (!isSurahTrackId(track.id)) return;
    const cue = meaningCuesRef.current.find((c) => c.key === key);
    if (cue) {
      const surah = getSurahByTrackId(track.id)?.number;
      const reciter = resolveActiveReciter(track)?.id;
      if (!surah || !reciter) return;
      const position = cue.recite ? Math.max(0, cue.at) : Math.max(0, (cue.showAt ?? cue.at) - 0.05);
      const place: ResumePlace = { kind: "surah", surah, reciter, position, at: nowMs };
      lastMeaningPlaceSaveAtRef.current = nowMs;
      placeRef.current = place;
      writeResumePlace(place);
      return;
    }
    if (placeRef.current) {
      const refreshed = { ...placeRef.current, at: nowMs };
      lastMeaningPlaceSaveAtRef.current = nowMs;
      placeRef.current = refreshed;
      writeResumePlace(refreshed);
    }
  }, []);

  const startMeaning = useCallback(
    (url: string, key: string, then: MeaningThen, resumeAt?: number, showAt?: number) => {
      const cur = meaningAudioRef.current;
      const sb = standbyMeaning();
      if (!cur) return;
      // Set first: the recitation's own pause / seek events check it.
      meaningRef.current = { key, then };
      saveMeaningPlace(key);
      if (meaningOnlyRef.current && then === "resume" && resumeAt !== undefined && !ayahSeqRef.current) meaningOnlyAtRef.current = resumeAt;
      meaningRetryRef.current = 0;
      setMeaningClip({ key });
      // From a tapped word / a place: the screen there at once (at 0 the first
      // word lit while the clip loaded).
      const from = meaningStartAtRef.current;
      setMeaningCurrentTime(from && from.key === key ? from.at : 0);

      let mel = cur;
      let swappedFrom: HTMLAudioElement | null = null;
      if (sb && sb.getAttribute("src") === url && !sb.error) {
        // Make standby active BEFORE pausing the previous element so its pause
        // event is ignored by fromActiveMeaning.
        meaningAudioRef.current = sb;
        swappedFrom = cur;
        cur.pause();
        sb.volume = cur.volume;
        sb.defaultPlaybackRate = cur.defaultPlaybackRate;
        sb.playbackRate = cur.playbackRate;
        if (sb.currentTime > 0) {
          try {
            sb.currentTime = 0;
          } catch {
            /* ignore */
          }
        }
        mel = sb;
        syncLockEligibleRef.current();
      }

      // (A clip fetched ahead whose load failed — a dropped connection — is
      // loaded again: playing it as it was skipped that ayah's meaning.)
      if (mel.getAttribute("src") !== url || mel.error) {
        mel.src = url;
        mel.load();
      } else if (mel.currentTime > 0) {
        mel.currentTime = 0;
      }
      // Dropped inside this meaning on the timeline: from there.
      const startAt = meaningStartAtRef.current;
      if (startAt && startAt.key !== key) meaningStartAtRef.current = null;
      else if (startAt && mel.readyState >= 1) {
        try {
          mel.currentTime = startAt.at;
        } catch {
          /* ignore */
        }
        meaningStartAtRef.current = null;
      }
      // Meaning-only mode doesn't run onTimeUpdate near the end of the Surah:
      // warm the next Surah once we reach the final two meaning cues.
      if (meaningOnlyRef.current && currentRef.current && !ayahSeqRef.current) {
        const cues = meaningCuesRef.current;
        const idx = cues.findIndex((c) => c.key === key);
        if (then === "advance" || (idx >= 0 && cues.length - idx <= 2)) warmNextSurah(currentRef.current);
      }
      // Show the spinner only if the meaning clip hasn't started advancing after STALL_MS.
      showLoadingIfStalled(() => meaningAudioRef.current);
      syncLockEligibleRef.current();
      markOwnPlay();
      const handlePlayError = (e: unknown, failedEl: HTMLAudioElement) => {
        if (playOvertaken(e)) return;
        if (e instanceof DOMException && e.name === "NotAllowedError") {
          // Allow the next tap to unlock this meaning element again.
          meaningUnlockedRef.current.delete(failedEl);
        }
        if (meaningRef.current?.key !== key) return;
        // Not refused by the browser (a load that failed or was cut off): once more.
        if (!(e instanceof DOMException && e.name === "NotAllowedError") && retryMeaning()) return;
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        if (!meaningOnlyRef.current) return finishMeaning();
        audioRef.current?.pause();
        setIsPlaying(false);
      };
      // Can't start (no tap yet on iOS, say): carry on without it — or, with
      // meaning only (nothing else to hear), wait for play.
      mel
        .play()
        .then(() => kickIfStuck(mel))
        .catch((e: unknown) => {
          // If the swapped-in standby was refused by autoplay policy, fall back
          // once to the previous element and load the clip there.
          if (
            swappedFrom &&
            e instanceof DOMException &&
            e.name === "NotAllowedError" &&
            meaningRef.current?.key === key &&
            meaningAudioRef.current === mel
          ) {
            meaningUnlockedRef.current.delete(mel);
            const prev = swappedFrom;
            meaningAudioRef.current = prev;
            prev.src = url;
            prev.load();
            const fallbackStart = meaningStartAtRef.current;
            if (fallbackStart && fallbackStart.key === key) {
              prev.addEventListener(
                "loadedmetadata",
                () => {
                  if (meaningRef.current?.key !== key || meaningAudioRef.current !== prev) return;
                  meaningStartAtRef.current = null;
                  try {
                    prev.currentTime = fallbackStart.at;
                  } catch {
                    /* ignore */
                  }
                },
                { once: true },
              );
            }
            syncLockEligibleRef.current();
            markOwnPlay();
            prev
              .play()
              .then(() => kickIfStuck(prev))
              .catch((err: unknown) => handlePlayError(err, prev));
            return;
          }
          handlePlayError(e, mel);
        });
      // Only now the recitation waits: iOS lets a clip start by itself more
      // readily while the page's audio is still playing.
      const el = audioRef.current;
      if (then === "resume" && el) {
        el.pause();
        // Paused: its volume back for when it goes on.
        if (cueFadingRef.current) {
          cueFadingRef.current = false;
          el.volume = volumeRef.current;
        }
        if (resumeAt !== undefined) {
          try {
            el.currentTime = resumeAt + currentTrimOffsetRef.current;
          } catch {
            /* ignore */
          }
          // Inside the ayah just recited, so the screen stays on it.
          setCurrentTime(Math.max(0, showAt ?? resumeAt - 0.05));
        }
      }
    },
    [finishMeaning, retryMeaning, warmNextSurah, kickIfStuck, saveMeaningPlace]
  );
  startMeaningRef.current = startMeaning;
  finishMeaningRef.current = finishMeaning;

  // The voice or the language changed while a meaning sounded: the old clip
  // went on under the new text and its word timings (Tamil heard while the
  // English words lit, or the other voice's pace), so it is swapped.
  const replaceMeaning = useCallback(
    (key: string, url: string | null) => {
      const m = meaningRef.current;
      const mel = meaningAudioRef.current;
      if (!m || m.key !== key || !mel) return;
      // Read to its end, in the gap before the next ayah: nothing to swap.
      if (pendingEndRef.current?.el === mel) return;
      if (!url) return finishMeaning();
      if (mel.getAttribute("src") === url) return;
      // Drop any primed standby from the old voice / language.
      const sb = standbyMeaning();
      if (sb && sb.getAttribute("src")) {
        sb.pause();
        sb.removeAttribute("src");
        sb.load();
      }
      const sounding = !mel.paused;
      const oldUrl = mel.getAttribute("src") ?? "";
      const heard = mel.currentTime;
      const swap = (at: number) => {
        if (meaningRef.current !== m) return;
        alog(`meaning: voice or language changed, ${key} again from ${at.toFixed(2)} s`);
        meaningRetryRef.current = 0;
        meaningStartAtRef.current = at > 0.1 ? { key, at } : null;
        mel.src = url;
        mel.load();
        setMeaningCurrentTime(at);
        if (sounding) {
          syncLockEligibleRef.current();
          markOwnPlay();
          mel.play().catch((e) => {
            if (playOvertaken(e)) return;
            if (meaningRef.current === m) finishMeaningRef.current();
          });
        }
      };
      // Owner, 2026-12-15: on from the same place in the new language, a
      // little before rather than past it (the two languages' words don't
      // match one to one): as far through its words as the old one was,
      // one word earlier, from that word's start.
      if (heard < 0.3) return swap(0);
      Promise.all([meaningWordsOf(oldUrl, key), meaningWordsOf(url, key)])
        .then(([was, now]) => {
          if (!was?.length || !now?.length) return swap(0);
          let i = 0;
          for (let w = 0; w < was.length; w++) if (was[w][1] <= heard) i = w;
          const j = Math.max(0, Math.floor((i / was.length) * now.length) - 1);
          swap(j === 0 ? 0 : Math.max(0, now[j][1] - 0.05));
        })
        .catch(() => swap(0));
    },
    [finishMeaning]
  );

  // A meaning word tapped: that ayah's meaning from there (owner, 2026-12-15).
  const playMeaningFrom = (key: string, offset: number): boolean => {
    if (ayahSeqRef.current || !/^\d+:\d+$/.test(key)) return false;
    const at = Math.max(0, offset);
    pendingEndRef.current = null;
    const m = meaningRef.current;
    const mel = meaningAudioRef.current;
    // Its meaning is already the one sounding (or waiting, paused): move in it.
    if (m && m.key === key && mel) {
      try {
        mel.currentTime = at;
      } catch {
        /* ignore */
      }
      setMeaningCurrentTime(at);
      userPausedRef.current = false;
      haltRef.current = false;
      autoStopAtRef.current = 0;
      systemPauseRef.current?.cancel("play meaning");
      leaveToIosRef.current?.forget();
      if (mel.paused) {
        syncLockEligibleRef.current();
        markOwnPlay();
        mel.play().then(() => setIsPlaying(true)).catch(() => {});
      }
      return true;
    }
    const cue = meaningCuesRef.current.find((c) => c.key === key);
    const last = cue ? null : ayahMeaningRef.current?.(null);
    const clip = cue ?? (last?.key === key ? last : null);
    if (!clip) return false;
    seekMeaning(clip, at, !cue);
    setIsPlaying(true);
    return true;
  };
  const playMeaningFromRef = useRef(playMeaningFrom);
  playMeaningFromRef.current = playMeaningFrom;
  const playMeaningFromCb = useCallback((key: string, offset: number) => playMeaningFromRef.current(key, offset), []);

  checkMeaningCueRef.current = (t) => {
    if (soundHalted()) return false;
    if (ayahSeqRef.current || isPreludeRef.current || meaningRef.current) return false;
    // Meaning only: no recitation to wait through — the ayah's meaning now.
    if (meaningOnlyRef.current) return meaningOnlyNext(t);
    const cues = meaningCuesRef.current;
    // Reached (not passed by a seek: within 0.5 s) and not read on this pass.
    const cue = cues.find(
      (c) => t >= c.at - MEANING_CUE_LEAD && t <= c.at + 0.5 && c.at > meaningSeekFloorRef.current && c.key !== meaningCueReadRef.current
    );
    if (!cue) {
      // Fetch the coming clip ahead, so it starts as the recitation stops.
      const next = cues.find((c) => c.at > t && c.at - t < 4);
      const mel = meaningAudioRef.current;
      // (Not while the silent unlock clip is still playing.)
      if (next && mel && mel.paused && mel.getAttribute("src") !== next.url) {
        mel.preload = "auto";
        mel.src = next.url;
      }
      return false;
    }
    meaningCueReadRef.current = cue.key;
    startMeaning(cue.url, cue.key, "resume", cue.at, cue.showAt);
    return true;
  };

  const onEnded = useCallback((why = "ended event") => {
    alog(`onEnded (${why}) ${mainClockLog()}`);
    // Per-ayah Juz sequence: advance to the next ayah in the chosen voice.
    const seq = ayahSeqRef.current;
    if (seq) {
      // With meaning audio: a Bismillah clip ended — its meaning before the ayah.
      const bm = bismillahMeaningRef.current;
      if (bm && seq.preStep >= 0 && seq.pre[seq.index]?.[seq.preStep]?.type === "bismillah" && juzBismillahDoneRef.current !== seq.index) {
        juzBismillahDoneRef.current = seq.index;
        startMeaning(bm.url, bm.key, "advance");
        return;
      }
      const im = istiadhahMeaningRef.current;
      if (im && seq.preStep >= 0 && seq.pre[seq.index]?.[seq.preStep]?.type === "istiadhah" && juzIstiadhahDoneRef.current !== seq.index) {
        juzIstiadhahDoneRef.current = seq.index;
        startMeaning(im.url, im.key, "advance");
        return;
      }
      // The ayah itself ended (not a prelude): its meaning first, when wanted.
      if (seq.preStep < 0 && meaningDoneRef.current !== seq.index) {
        const m = ayahMeaningRef.current?.(seq.index);
        if (m) {
          startMeaning(m.url, m.key, "advance");
          return;
        }
      }
      if (advanceAyahSequence()) return;
      // The Juz is over: again from its first ayah, or the page starts the
      // next / a random Juz.
      if (endMode === "repeat") {
        loadAyahAt(0);
        return;
      }
      if (sequenceEndHandlerRef.current?.(endMode)) return;
      ayahSeqRef.current = null;
      setAyahSequence(null);
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      setIsPlaying(false);
      stopHold("the Juz is over");
      return;
    }
    // A whole-Surah track: its last ayah's meaning before going on.
    if (meaningDoneRef.current !== TRACK_MEANING_DONE) {
      const m = ayahMeaningRef.current?.(null);
      // The accessor is a React closure that updates a tick after the track
      // flips; during a next-Surah load it can still hand back the PREVIOUS
      // Surah's meaning. Its key is `${surah}:${ayah}` — only read it when it
      // belongs to the Surah now playing, so the old Surah is never re-read
      // over the new one.
      const trackSurah =
        current && isSurahTrackId(current.id) ? current.id.replace(SURAH_TRACK_ID_PREFIX, "") : null;
      const belongsHere = !trackSurah || (m ? m.key.startsWith(`${trackSurah}:`) : false);
      if (m && belongsHere && m.key !== meaningCueReadRef.current) {
        meaningCueReadRef.current = m.key;
        startMeaning(m.url, m.key, "advance");
        return;
      }
    }
    meaningDoneRef.current = -1;
    if (current) writePosition(current.id, 0);
    if (current && isSurahTrackId(current.id)) {
      if (endMode === "repeat") {
        playFromQueue(currentIndex);
        return;
      }
      const num = Number(current.id.replace(SURAH_TRACK_ID_PREFIX, ""));
      if (endMode === "shuffle") {
        const reciter = resolveActiveReciter(current);
        const tracks = getSurahTracksForReciter(reciter);
        const pool = tracks.filter((tr, i) => i + 1 !== num && reciterHasSurah(reciter, i + 1));
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) {
          playBayan(pick, tracks);
          return;
        }
      }
      if (num < 114) {
        next();
        return;
      }
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      setIsPlaying(false);
      placeRef.current = null;
      writeResumePlace(null);
      stopHold("the last Surah is over");
      meaningOnlyOverRef.current = meaningOnlyRef.current;
      return;
    }
    if (endMode === "repeat") playFromQueue(currentIndex);
    else if (currentIndex < queue.length - 1) next();
    else {
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      setIsPlaying(false);
      placeRef.current = null;
      writeResumePlace(null);
      stopHold("the queue is over");
      meaningOnlyOverRef.current = meaningOnlyRef.current;
    }
  }, [current, currentIndex, queue.length, next, advanceAyahSequence, endMode, loadAyahAt, playFromQueue, playBayan, startMeaning, stopHold]);
  onEndedRef.current = onEnded;

  const onError = useCallback(() => {
    // A single missing/failed ayah file must not kill a Juz sequence — skip it.
    const seq = ayahSeqRef.current;
    if (seq) {
      if (!advanceAyahSequence()) {
        ayahSeqRef.current = null;
        setAyahSequence(null);
        setIsPlaying(false);
      }
      return;
    }
    // A stream that fails (network drop, server hiccup) is retried — the
    // same recording, from where it stopped, so the word timings still fit.
    // Never another reciter's file: its voice wouldn't match the reciter
    // shown or the highlight. Offline: wait for the connection to come back.
    const el = audioRef.current;
    const failed = el?.getAttribute("src");
    // Our R2 CBR copy of a VBR master failing (e.g. r2.dev throttling): carry
    // on from the master — the same recording, so the timings still fit.
    const url = (failed && cbrMasterUrl(failed)) || failed;
    if (current && el && url && retryCountRef.current < MAX_STREAM_RETRIES) {
      retryCountRef.current += 1;
      const token = ++retryTokenRef.current;
      const resumeAt = lastRawTimeRef.current;
      // Only a stream that was playing plays again. A cued (or paused) Surah
      // whose stream failed is just loaded again: it started by itself, unseen
      // under the prelude's Play button, and Pause couldn't stop it.
      const wasPlaying = !el.paused;
      if (wasPlaying) setIsLoading(true);
      const attempt = () => {
        if (retryTokenRef.current !== token || audioRef.current !== el) return;
        const playOn = wasPlaying || !el.paused;
        retryResumeRef.current = resumeAt;
        el.src = url;
        el.load();
        el.addEventListener(
          "loadedmetadata",
          () => {
            if (retryTokenRef.current !== token) return;
            const pendingStart = initialLoadStartRef.current;
            const trimOffset = pendingStart?.trimOffset ?? currentTrimOffsetRef.current;
            let effectiveStart: number | null = null;
            if (pendingSeekRef.current !== null) {
              const pending = pendingSeekRef.current;
              pendingSeekRef.current = null;
              const rawMax = Number.isFinite(el.duration) && el.duration > 1 ? el.duration - 1 : pending;
              const clamped = Math.max(0, Math.min(pending, rawMax));
              try {
                el.currentTime = clamped;
              } catch {
                /* ignore */
              }
              effectiveStart = Math.max(0, clamped - trimOffset);
              setCurrentTime(effectiveStart);
              meaningCueReadRef.current = null;
              meaningSeekFloorRef.current = effectiveStart;
              // Keep this target across subsequent retries until playback starts.
              initialLoadStartRef.current = {
                startFn: null,
                rawStartAt: clamped,
                hasForcedStart: true,
                trimOffset,
                meaningOnlyStart: Boolean(pendingStart?.meaningOnlyStart),
                fallbackDur: pendingStart?.fallbackDur ?? current.durationSeconds,
              };
            } else if (resumeAt > 0) {
              try {
                el.currentTime = resumeAt;
              } catch {
                /* ignore */
              }
            } else if (pendingStart) {
              if (pendingStart.startFn) {
                const realDur = Number.isFinite(el.duration) ? el.duration - trimOffset : pendingStart.fallbackDur;
                const t = Math.max(0, Math.min(pendingStart.startFn(realDur), realDur - 1));
                try {
                  el.currentTime = t + trimOffset;
                } catch {
                  /* ignore */
                }
                effectiveStart = t;
                setCurrentTime(t);
              } else if (pendingStart.rawStartAt > 0) {
                try {
                  el.currentTime = pendingStart.rawStartAt;
                } catch {
                  /* ignore */
                }
                effectiveStart = Math.max(0, pendingStart.rawStartAt - trimOffset);
                setCurrentTime(effectiveStart);
              }
              if (pendingStart.hasForcedStart) {
                meaningCueReadRef.current = null;
                meaningSeekFloorRef.current = effectiveStart ?? Math.max(0, el.currentTime - trimOffset);
              }
            }
            onLoadedPendingRef.current = false;
            forcedSeekPendingRef.current = false;
            // Keep initialLoadStartRef until real playback arrives (onPlaying) or
            // all retries are exhausted, so a 2nd failure still keeps the start.
            if (pendingStart) {
              setDuration(Number.isFinite(el.duration) ? Math.max(0, el.duration - trimOffset) : pendingStart.fallbackDur);
              if (pendingStart.meaningOnlyStart) {
                setIsLoading(false);
                meaningOnlyFromRef.current(effectiveStart ?? Math.max(0, el.currentTime - trimOffset));
                return;
              }
            }
            // Paused meanwhile, prelude plays first, or a meaning has its turn.
            if (!playOn || userPausedRef.current || isPreludeRef.current || meaningRef.current) return setIsLoading(false);
            syncLockEligibleRef.current();
            markOwnPlay();
            el.play().catch((e) => {
              if (playOvertaken(e)) return;
              setIsLoading(false);
            });
          },
          { once: true },
        );
      };
      console.warn(`[HuDa Audio] Stream error — retry ${retryCountRef.current}/${MAX_STREAM_RETRIES} from ${resumeAt.toFixed(1)}s`);
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        window.addEventListener("online", attempt, { once: true });
      } else {
        setTimeout(attempt, 1000 * retryCountRef.current);
      }
      return;
    }
    retryCountRef.current = 0;
    onLoadedPendingRef.current = false;
    forcedSeekPendingRef.current = false;
    // Keep initialLoadStartRef so a later Play still resumes from the forced start;
    // loadCurrent / playAyahSequence clear it when a different track or Juz loads.
    setIsPlaying(false);
    setIsLoading(false);
    setError(t(storedUiLang(), "Couldn't load this audio. Check your connection and press play to try again."));
  }, [current, advanceAyahSequence]);

  const value = useMemo<AudioPlayerApi>(
    () => ({
      queue,
      currentIndex,
      current,
      isPlaying,
      isLoading,
      error,
      currentTime,
      duration,
      volume,
      isMuted,
      playbackRate,
      isExpanded,
      continueListening,
      isPrelude,
      preludeType,
      preludeCurrentTime,
      preludeDuration,
      ayahSequence,
      meaningClip,
      meaningCurrentTime,
      endMode,
      playBayan,
      cueBayan,
      playAyahSequence,
      jumpToAyah,
      togglePlay,
      pause,
      resume,
      seek,
      next,
      setAyahSequenceNext,
      setMeaningCues,
      reportJuzTiming,
      timeline: tlPosition !== null && tlTotal !== null ? { position: tlPosition, total: tlTotal } : null,
      seekTimeline: seekTimelineCb,
      setRecitationSnap,
      setAyahMeaning,
      replaceMeaning,
      playMeaningFrom: playMeaningFromCb,
      unlockMeaning,
      primeFromTap,
      playRefused,
      setMeaningOnly,
      setBismillahMeaning,
      setIstiadhahMeaning,
      previous,
      setVolume,
      toggleMute,
      setPlaybackRate,
      addToQueue,
      removeFromQueue,
      playFromQueue,
      clearQueue,
      setExpanded,
      dismissContinue,
      setTimeBoundary,
      setEndMode,
      setSequenceEndHandler,
          }),
    [
      queue,
      currentIndex,
      current,
      isPlaying,
      isLoading,
      error,
      currentTime,
      duration,
      volume,
      isMuted,
      playbackRate,
      isExpanded,
      continueListening,
      isPrelude,
      preludeType,
      preludeCurrentTime,
      preludeDuration,
      ayahSequence,
      meaningClip,
      meaningCurrentTime,
      endMode,
      playBayan,
      cueBayan,
      playAyahSequence,
      jumpToAyah,
      togglePlay,
      pause,
      resume,
      seek,
      next,
      setAyahSequenceNext,
      setMeaningCues,
      reportJuzTiming,
      tlPosition,
      tlTotal,
      seekTimelineCb,
      setRecitationSnap,
      setAyahMeaning,
      replaceMeaning,
      playMeaningFromCb,
      unlockMeaning,
      primeFromTap,
      playRefused,
      setMeaningOnly,
      setBismillahMeaning,
      setIstiadhahMeaning,
      previous,
      setVolume,
      toggleMute,
      setPlaybackRate,
      addToQueue,
      removeFromQueue,
      playFromQueue,
      clearQueue,
      setExpanded,
      dismissContinue,
      setTimeBoundary,
      setEndMode,
      setSequenceEndHandler,
          ]
  );

  // Events of the standby <audio> (per-ayah double buffer) are ignored.
  const fromActive =
    <E extends React.SyntheticEvent<HTMLAudioElement>>(fn: (e: E) => void) =>
    (e: E) => {
      if (e.currentTarget === audioRef.current) fn(e);
    };
  // One voice at a time. Back from another app, iOS could start an element
  // again that the sequence had already handed over from (the standby, or
  // the main one while the prelude plays): two recitations at once. Any
  // element that starts while it isn't the one in use is stopped.
  const strayStarted = (el: HTMLAudioElement) => {
    // (While the prelude is on — playing or paused — the reciter waits for it.)
    const stray = el !== audioRef.current || isPreludeRef.current || meaningRef.current !== null;
    // unlockStandby's muted silent clip pauses itself.
    if (stray && el.getAttribute("src") !== SILENT_WAV) el.pause();
    return stray;
  };
  const mainAudioEvents = {
    onPlay: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      if (strayStarted(e.currentTarget)) return;
      if (!isPreludeRef.current) {
        setIsPlaying(true);
        pushLockPositionRef.current();
      }
    },
    onPause: fromActive((e) => {
      // Ignoring the unlock SILENT_WAV clip's own pause so it never looks like a system pause.
      if (e.currentTarget.getAttribute("src") === SILENT_WAV) return;
      // Paused for its meaning clip: still playing.
      if (meaningRef.current) return;
      // An ayah clip reaching its end pauses too, right before the next one
      // starts: keep the pause icon instead of flashing play for a frame.
      if (ayahSeqRef.current && e.currentTarget.ended) return;
      alog(`pause event ${elInfo("main", e.currentTarget)} userPaused=${userPausedRef.current} prelude=${isPreludeRef.current}`);
      // Not the listener: the system (a call) — see the audio-session effect.
      if (!userPausedRef.current && !e.currentTarget.ended && !isPreludeRef.current) interruptedRef.current = Date.now();
      if (!isPreludeRef.current) {
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        setIsPlaying(false);
      }
      pushLockPositionRef.current();
    }),
    onPlaying: fromActive((e) => {
      alog(`playing ${elInfo("main", e.currentTarget)}`);
      // Release the hidden warmer once the real element plays this URL.
      const warmEl = warmAudioRef.current;
      if (warmEl && warmEl.getAttribute("src") && warmEl.getAttribute("src") === e.currentTarget.getAttribute("src")) {
        warmEl.removeAttribute("src");
        warmEl.load();
      }
      applyMediaMetadata();
      // The new clip took over the lock screen: the Juz's (Surah's) bar again.
      pushLockPositionRef.current();
      const waitIgnored = Boolean(leaveToIosRef.current?.isWaiting(e.currentTarget));
      if (!e.currentTarget.paused && !waitIgnored) userPausedRef.current = false;
      if (!onLoadedPendingRef.current && pendingSeekRef.current !== null && e.currentTarget.readyState >= 1) {
        try {
          e.currentTarget.currentTime = pendingSeekRef.current;
          pendingSeekRef.current = null;
        } catch {
          /* ignore */
        }
      }
      if (!isPreludeRef.current) {
        clearTimeout(waitingTimerRef.current);
        if (!waitIgnored) setIsPlaying(true);
        setIsLoading(false);
        setError(null);
      }
    }),
    onLoadedMetadata: fromActive((e) => {
      recordKnownDuration(e.currentTarget);
      if (!onLoadedPendingRef.current && pendingSeekRef.current !== null && e.currentTarget.readyState >= 1) {
        const pending = pendingSeekRef.current;
        pendingSeekRef.current = null;
        const rawMax = Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 1 ? e.currentTarget.duration - 1 : pending;
        const clamped = Math.max(0, Math.min(pending, rawMax));
        try {
          e.currentTarget.currentTime = clamped;
        } catch {
          /* ignore */
        }
        const effective = Math.max(0, clamped - currentTrimOffsetRef.current);
        setCurrentTime(effective);
        meaningCueReadRef.current = null;
        meaningSeekFloorRef.current = effective;
        if (
          meaningOnlyRef.current &&
          !ayahSeqRef.current &&
          !recitingRef.current &&
          !isPreludeRef.current &&
          !userPausedRef.current &&
          !meaningRef.current
        ) {
          e.currentTarget.pause();
          meaningOnlyFromRef.current(effective);
        }
      }
      pushLockPositionRef.current();
    }),
    onCanPlay: fromActive((e) => {
      // Clear a stale spinner after a Safari stall once the element has enough
      // data OR has actually moved past the stall point (an early canplay at t0
      // on Slow 3G must not cancel the 400 ms stall timer before sound moves).
      const el = e.currentTarget;
      const movedPastWait = lastMovedRef.current.el === el && el.currentTime > lastMovedRef.current.t + 0.05;
      if (!isPreludeRef.current && !meaningRef.current && !el.paused && (el.readyState >= 4 || movedPastWait)) {
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
      }
      if (!onLoadedPendingRef.current && pendingSeekRef.current !== null && el.readyState >= 1) {
        try {
          el.currentTime = pendingSeekRef.current;
          pendingSeekRef.current = null;
        } catch {
          /* ignore */
        }
      }
    }),
    onWaiting: fromActive(() => {
      // Only a real stall shows the spinner — each ayah clip reports a
      // few-ms "waiting" as it starts, which flashed it at every ayah.
      if (isPreludeRef.current || meaningRef.current) return;
      showLoadingIfStalled(() => audioRef.current);
      pushLockPositionRef.current();
    }),
    onStalled: fromActive((e) => {
      if (isPreludeRef.current || meaningRef.current) return;
      if (!e.currentTarget.paused && !e.currentTarget.ended && !userPausedRef.current) {
        showLoadingIfStalled(() => audioRef.current);
      }
      pushLockPositionRef.current();
    }),
    onTimeUpdate: fromActive((e) => {
      if (!isPreludeRef.current && !meaningRef.current) settleIfMoving(e.currentTarget);
      onTimeUpdate();
    }),
    onSeeked: fromActive(() => {
      onTimeUpdate();
      pushLockPositionRef.current();
    }),
    onRateChange: fromActive(() => {
      pushLockPositionRef.current();
    }),
    onDurationChange: fromActive((e) => {
      // A pending forced start applies duration + time together on
      // loadedmetadata; updating duration alone first flashed a wrong ayah.
      if (forcedSeekPendingRef.current) return;
      // Safari can report Infinity while a stream loads: the ring and slider
      // (time ÷ duration) then sat at 0 for the whole Surah. Keep the length
      // known so far; a real one follows with the next durationchange.
      if (e.currentTarget.duration === Infinity) return;
      recordKnownDuration(e.currentTarget);
      const rawDur = e.currentTarget.duration || 0;
      const offset = currentTrimOffsetRef.current;
      setDuration(Math.max(0, rawDur - offset));
      pushLockPositionRef.current();
    }),
    onEnded: fromActive((e) => {
      const el = e.currentTarget;
      if (el.getAttribute("src") === SILENT_WAV) return;
      if (ayahSeqRef.current) {
        if (meaningRef.current) {
          alog(`ended ignored (meaning up during Juz) ${elInfo("main", el)}`);
          return;
        }
        if (soundHalted()) {
          pendingEndRef.current = {
            kind: "main",
            el,
            src: el.getAttribute("src"),
            run: () => onEndedRef.current("resume"),
          };
          alog("end waits (main)");
          return;
        }
        onEnded("ended event");
        return;
      }
      const src = el.getAttribute("src") ?? "";
      const knownDuration = knownDurationRef.current.src === src ? knownDurationRef.current.duration : 0;
      const prev = endRefusalsRef.current;
      const refusals = prev.src === src && Math.abs(el.currentTime - prev.at) <= 3 ? prev.n : 0;
      const verdict = isPreludeRef.current
        ? "refuse"
        : judgeSurahEnd({
            at: el.currentTime,
            duration: el.duration,
            knownDuration,
            lastCueAt: lastCueRawAt(),
            meaningUp: Boolean(meaningRef.current),
            refusals,
          });
      if (verdict === "refuse") {
        endRefusalsRef.current = { src, at: el.currentTime, n: refusals + 1 };
        alog(`ended ignored (not the end) ${elInfo("main", el)} dur=${el.duration} known=${knownDuration}`);
        if (!src) return;
        const at = isPreludeRef.current ? currentTrimOffsetRef.current : lastRawTimeRef.current || currentTrimOffsetRef.current;
        const playOn =
          !isPreludeRef.current &&
          !meaningRef.current &&
          !userPausedRef.current &&
          !haltRef.current &&
          (!meaningOnlyRef.current || recitingRef.current);
        el.src = src;
        el.load();
        el.addEventListener(
          "loadedmetadata",
          () => {
            if (audioRef.current !== el || el.getAttribute("src") !== src) return;
            try {
              el.currentTime = at;
            } catch {
              /* ignore */
            }
            if (playOn && !soundHalted()) {
              syncLockEligibleRef.current();
              markOwnPlay();
              el.play().catch(() => {});
            }
          },
          { once: true },
        );
        return;
      }
      if (verdict === "stop") {
        alog(`ended stopped (false end) ${elInfo("main", el)} dur=${el.duration} known=${knownDuration}`);
        const at = lastRawTimeRef.current || currentTrimOffsetRef.current;
        setIsLoading(false);
        setIsPlaying(false);
        userPausedRef.current = true;
        stopHold("false end");
        mediaActionsRef.current.pause();
        if (src) {
          lastRawTimeRef.current = at;
          el.src = src;
          el.load();
          el.addEventListener(
            "loadedmetadata",
            () => {
              if (audioRef.current !== el || el.getAttribute("src") !== src) return;
              try {
                el.currentTime = at;
              } catch {
                /* ignore */
              }
            },
            { once: true },
          );
        }
        return;
      }
      endRefusalsRef.current = { src: "", at: 0, n: 0 };
      if (soundHalted()) {
        pendingEndRef.current = {
          kind: "main",
          el,
          src: el.getAttribute("src"),
          run: () => onEndedRef.current("resume"),
        };
        alog("end waits (main)");
        return;
      }
      onEnded("ended event");
    }),
    onError: fromActive(onError),
  };

  const fromActiveMeaning =
    <E extends React.SyntheticEvent<HTMLAudioElement>>(fn: (e: E) => void) =>
    (e: E) => {
      if (e.currentTarget === meaningAudioRef.current) fn(e);
    };
  const meaningAudioEvents = {
    onTimeUpdate: fromActiveMeaning((e) => {
      if (meaningRef.current) {
        if (!isMutedRef.current && e.currentTarget.muted) syncLockEligibleRef.current();
        settleIfMoving(e.currentTarget);
      }
      // (Still to be moved to its start place: its 0 isn't the place.)
      if (meaningRef.current && meaningStartAtRef.current?.key !== meaningRef.current.key) {
        setMeaningCurrentTime(e.currentTarget.currentTime);
      }
      if (meaningRef.current && Date.now() - lastMeaningPlaceSaveAtRef.current >= 5000) {
        saveMeaningPlace(meaningRef.current.key);
      }
    }),
    onSeeked: fromActiveMeaning((e) => {
      if (meaningRef.current) {
        setMeaningCurrentTime(e.currentTarget.currentTime);
        pushLockPositionRef.current();
      }
    }),
    onLoadedMetadata: fromActiveMeaning((e) => {
      const startAt = meaningStartAtRef.current;
      if (!startAt || meaningRef.current?.key !== startAt.key) {
        if (meaningRef.current) pushLockPositionRef.current();
        return;
      }
      meaningStartAtRef.current = null;
      try {
        e.currentTarget.currentTime = startAt.at;
      } catch {
        /* ignore */
      }
      pushLockPositionRef.current();
    }),
    onPlaying: fromActiveMeaning((e) => {
      alog(`playing ${elInfo("meaning", e.currentTarget)}`);
      const m = meaningRef.current;
      if (!m) return;
      applyMediaMetadata();
      const mdur = e.currentTarget.duration;
      if (Number.isFinite(mdur) && mdur > 0) heardLenRef.current.set(m.key, mdur);
      // After the clip took over the lock screen: the Surah's (Juz's) bar again.
      pushLockPositionRef.current();
      if (!leaveToIosRef.current?.isWaiting(e.currentTarget)) setIsPlaying(true);
      clearTimeout(waitingTimerRef.current);
      setIsLoading(false);
      primeNextMeaning(m.key, m.then);
    }),
    onCanPlay: fromActiveMeaning((e) => {
      const el = e.currentTarget;
      const movedPastWait = lastMovedRef.current.el === el && el.currentTime > lastMovedRef.current.t + 0.05;
      if (meaningRef.current && !el.paused && (el.readyState >= 4 || movedPastWait)) {
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
      }
    }),
    onWaiting: fromActiveMeaning(() => {
      if (meaningRef.current) {
        showLoadingIfStalled(() => meaningAudioRef.current);
        pushLockPositionRef.current();
      }
    }),
    onStalled: fromActiveMeaning((e) => {
      if (meaningRef.current && !e.currentTarget.paused && !e.currentTarget.ended && !userPausedRef.current) {
        showLoadingIfStalled(() => meaningAudioRef.current);
        pushLockPositionRef.current();
      }
    }),
    // Paused from outside (a call, another app's sound): show play.
    onPause: fromActiveMeaning((e) => {
      const el = e.currentTarget;
      alog(`pause event ${elInfo("meaning", el)} userPaused=${userPausedRef.current}`);
      if (meaningRef.current && !el.ended && el.getAttribute("src")) {
        if (!userPausedRef.current) interruptedRef.current = Date.now();
        clearTimeout(waitingTimerRef.current);
        setIsLoading(false);
        setIsPlaying(false);
      }
      if (meaningRef.current) pushLockPositionRef.current();
    }),
    // Started by the system when no meaning is due (or on the standby element): pause it.
    onPlay: (e: React.SyntheticEvent<HTMLAudioElement>) => {
      const el = e.currentTarget;
      const active = el === meaningAudioRef.current && Boolean(meaningRef.current);
      if (!active && el.getAttribute("src") !== SILENT_WAV) el.pause();
    },
    onEnded: fromActiveMeaning((e) => {
      const el = e.currentTarget;
      if (el.getAttribute("src") === SILENT_WAV) return;
      if (
        el.currentTime < 0.3 ||
        (Number.isFinite(el.duration) && el.duration > 1.5 && el.currentTime < el.duration - 1)
      ) {
        alog(`meaning ended ignored (false end) ${elInfo("meaning", el)} dur=${el.duration}`);
        if (retryMeaning()) return;
      }
      const m = meaningRef.current;
      const src = el.getAttribute("src");
      const held = { kind: "meaning" as const, el, src, run: () => finishMeaningRef.current("resume") };
      if (soundHalted()) {
        pendingEndRef.current = held;
        alog("end waits (meaning)");
        return;
      }
      // Locked with nothing else sounding, iOS could end the audio session in
      // the gap: straight on then.
      const hold = holdAudioRef.current;
      if (document.hidden && isAppleTouch() && (!hold || hold.paused)) {
        finishMeaning("ended event");
        return;
      }
      // A breath before the next ayah (AYAH_GAP_MS). The end is held meanwhile,
      // so a pause in the gap waits and play goes on from here; moving
      // elsewhere drops it.
      pendingEndRef.current = held;
      const go = () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onHide);
        if (pendingEndRef.current !== held) return;
        if (soundHalted()) return;
        pendingEndRef.current = null;
        if (meaningRef.current !== m || meaningAudioRef.current !== el || el.getAttribute("src") !== src) return;
        finishMeaningRef.current("ended event");
      };
      // Locked inside the gap: straight on, before iOS puts the page to sleep.
      const onHide = () => {
        if (document.hidden) go();
      };
      const timer = setTimeout(go, AYAH_GAP_MS);
      document.addEventListener("visibilitychange", onHide);
    }),
    // A clip that fails to load is tried once more, then skipped.
    onError: fromActiveMeaning(() => {
      if (meaningRef.current && !retryMeaning()) finishMeaning("error");
    }),
  };

  return (
    <AudioPlayerContext.Provider value={value}>
      <AudioDebugPanel />
      {/* The hold (see HOLD_SRC): keeps an iPhone's audio session up between
          clips. On lock iOS can pause only the hold while the real clip plays
          on, so hold-pause.ts checks the active clip before stopping. */}
      <audio
        ref={holdAudioRef}
        data-hold=""
        loop
        preload="none"
        onPause={() => {
          alog("hold event: pause");
          const notOurs = Date.now() - holdOwnAtRef.current >= 500;
          if (notOurs) systemPauseRef.current?.onHoldPause();
          if (!holdWantedRef.current || !notOurs) return;
          holdPauseWatchRef.current?.onHoldPause();
        }}
      />
      {/* Dedicated HTML5 audio element for custom prelude (Isti'adhah & Bismillah) */}
      <audio
        ref={preludeAudioRef}
        preload="auto"
        // The Surah-name clip's length isn't known in advance: fill the prelude
        // progress from the element once it loads.
        onLoadedMetadata={(e) => {
          if (isPreludeRef.current && Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setPreludeDuration(e.currentTarget.duration);
          }
          if (isPreludeRef.current) pushLockPositionRef.current();
        }}
        onTimeUpdate={(e) => {
          if (isPreludeRef.current) settleIfMoving(e.currentTarget);
          onPreludeTimeUpdate();
        }}
        onWaiting={() => {
          if (isPreludeRef.current) {
            showLoadingIfStalled(() => preludeAudioRef.current);
            pushLockPositionRef.current();
          }
        }}
        onStalled={(e) => {
          if (isPreludeRef.current && !e.currentTarget.paused && !e.currentTarget.ended && !userPausedRef.current) {
            showLoadingIfStalled(() => preludeAudioRef.current);
            pushLockPositionRef.current();
          }
        }}
        onPlaying={(e) => {
          alog(`playing ${elInfo("prelude", e.currentTarget)}`);
          applyMediaMetadata();
          if (isPreludeRef.current) {
            clearTimeout(waitingTimerRef.current);
            setIsLoading(false);
          }
          pushLockPositionRef.current();
        }}
        // Paused from outside (another app's sound, a call): show play. Not
        // when a switch already started it again, or it was emptied.
        onPause={(e) => {
          const el = e.currentTarget;
          alog(`pause event ${elInfo("prelude", el)} userPaused=${userPausedRef.current}`);
          // (Paused for the Isti'adhah's meaning: not that.)
          if (isPreludeRef.current && !meaningRef.current && el.paused && !el.ended && el.getAttribute("src")) {
            if (!userPausedRef.current) interruptedRef.current = Date.now();
            clearTimeout(waitingTimerRef.current);
            setIsLoading(false);
            setIsPlaying(false);
          }
          if (isPreludeRef.current) pushLockPositionRef.current();
        }}
        // Started by the system after the prelude was over: not again.
        onPlay={(e) => {
          if (!isPreludeRef.current) e.currentTarget.pause();
          else pushLockPositionRef.current();
        }}
        onCanPlay={(e) => {
          const el = e.currentTarget;
          const movedPastWait = lastMovedRef.current.el === el && el.currentTime > lastMovedRef.current.t + 0.05;
          if (isPreludeRef.current && !el.paused && (el.readyState >= 4 || movedPastWait)) {
            clearTimeout(waitingTimerRef.current);
            setIsLoading(false);
          }
        }}
        onEnded={(e) => {
          const el = e.currentTarget;
          if (soundHalted()) {
            pendingEndRef.current = {
              kind: "prelude",
              el,
              src: el.getAttribute("src"),
              run: () => onPreludeEndedRef.current("resume"),
            };
            alog("end waits (prelude)");
            return;
          }
          onPreludeEnded("ended event");
        }}
        onError={onPreludeError}
      />

      {/* Meaning audio: A/B pair so Meaning only primes the next ayah on the
          standby while the current one plays. */}
      {[meaningARef, meaningBRef].map((r, n) => (
        <audio
          key={`meaning-${n}`}
          ref={(node) => {
            r.current = node;
            if (n === 0 && node && !meaningAudioRef.current) meaningAudioRef.current = node;
          }}
          preload="auto"
          {...meaningAudioEvents}
        />
      ))}

      {/* Persistent HTML5 audio elements for direct local MP3 audio (A is the
          default; B is the standby for gapless per-ayah playback). Events of
          the element not in use are ignored. */}
      {[audioARef, audioBRef].map((r, n) => (
        <audio
          key={n}
          ref={(node) => {
            r.current = node;
            if (n === 0 && node && !audioRef.current) audioRef.current = node;
          }}
          preload="none"
          {...mainAudioEvents}
        />
      ))}

      {/* Hidden muted warmer for next Surah metadata / initial bytes (never played). */}
      <audio ref={warmAudioRef} data-warm="" preload="metadata" muted aria-hidden="true" />

      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer(): AudioPlayerApi {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error("useAudioPlayer must be used within an AudioPlayerProvider");
  }
  return ctx;
}
