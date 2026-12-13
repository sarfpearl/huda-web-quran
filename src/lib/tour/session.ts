/*
 * The tap-to-try tour's session (REQ-007): plain TS, no React. The tour
 * announces begin, each step's end and the end; the home screen listens,
 * snapshots its state at begin and puts it back at every step-end and at
 * the end. `window.dispatchEvent` runs listeners synchronously, so the
 * restore (and `player.pause()`) happens inside the user's tap.
 */

export const TOUR_SESSION_EVENT = "huda:tour-session";
export type TourPhase = "begin" | "step-end" | "end";
export interface TourSessionDetail {
  phase: TourPhase;
  /** The step's `data-tour` name, or null (a card with no control). */
  step: string | null;
  /** Skip while the tour's own Play is playing: it plays on — the audio
   *  (and the address with it) is not put back (owner, 2026-12-13). */
  keepAudio?: boolean;
}

let active = false;
let wasPlayingAtBegin = false;
/** The Play step's tap started playback (not playing before the tour). */
let tourPlay = false;

function dispatch(detail: TourSessionDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<TourSessionDetail>(TOUR_SESSION_EVENT, { detail }));
}

export function isTourActive(): boolean {
  return active;
}

/** wasPlaying: audio state at begin; decides whether playback may be stored. */
export function beginTourSession(wasPlaying: boolean): void {
  active = true;
  wasPlayingAtBegin = wasPlaying;
  dispatch({ phase: "begin", step: null });
}

/** A step was left (Next, Back, Skip, OK, Escape, unmount). No-op when no tour runs. */
export function endTourStep(step: string | null, keepAudio = false): void {
  if (!active) return;
  dispatch({ phase: "step-end", step, keepAudio });
}

/** The tour ended: the final restore runs, then it is no longer active. Idempotent. */
export function endTourSession(keepAudio = false): void {
  if (!active) return;
  dispatch({ phase: "end", step: null, keepAudio });
  active = false;
  endedThisVisit = true;
  wasPlayingAtBegin = false;
  tourPlay = false;
}

let endedThisVisit = false;
/** The tour ran (finished or skipped) in this visit of the page: the
 *  onboarding's Surah / Juz sheet does not open over the big player it ends
 *  on (owner, 2026-12-13). A later visit keeps the usual rule. */
export function tourEndedThisVisit(): boolean {
  return endedThisVisit;
}

/** The Play step's tap started the recitation (ignored when it was already playing before the tour). */
export function markTourPlay(): void {
  if (active && !wasPlayingAtBegin) tourPlay = true;
}

/** The tour's own Play is on: it stops by itself after the opening. */
export function isTourPlay(): boolean {
  return active && tourPlay;
}

/** The opening has played (paused, or Skip let it play on). */
export function clearTourPlay(): void {
  tourPlay = false;
}

export interface OpeningNow {
  isPrelude: boolean;
  /** The prelude clip playing: the Surah's name, Al-Fatihah's Isti'adhah, or the Bismillah. */
  preludeType: string | null;
  preludeTime: number;
  preludeDuration: number;
  surah: number | null;
  /** The recitation's clock (s) and where ayah 1's voice ends (Al-Fatihah: its Bismillah). */
  time: number;
  ayah1End: number | null;
  rate: number;
}
export type OpeningPause = { kind: "wait" } | { kind: "now" } | { kind: "in"; ms: number };

/** Stop this long before the opening's last sound ends (the clock is ~¼ s
 *  coarse, a timer a few ms late): never a moment of what comes next. */
const OPENING_LEAD_MS = 60;

/**
 * The tour's Play plays the opening only — the Isti'adhah and the Bismillah —
 * then stops by itself (owner, 2026-12-13), timed to the end of its last
 * sound: the Bismillah prelude's end; in Al-Fatihah (whose prelude is the
 * Isti'adhah only) the end of ayah 1, its Bismillah. Before ayah 2 or ayah
 * 1 of another Surah makes a sound. Pure, so it can be tested.
 */
export function openingPause(n: OpeningNow): OpeningPause {
  const rate = n.rate > 0 ? n.rate : 1;
  const inMs = (seconds: number): OpeningPause => {
    const ms = (seconds * 1000) / rate - OPENING_LEAD_MS;
    return ms <= 0 ? { kind: "now" } : { kind: "in", ms };
  };
  if (n.isPrelude) {
    // The Bismillah (not in Al-Fatihah, where ayah 1 is its Bismillah).
    if (n.preludeType === "bismillah" && n.surah !== 1 && n.preludeDuration > 0) {
      return inMs(n.preludeDuration - n.preludeTime);
    }
    return { kind: "wait" };
  }
  if (n.surah === 1 && n.ayah1End !== null) return inMs(n.ayah1End - n.time);
  // Past the opening already (or no Bismillah in this Surah): now.
  return { kind: "now" };
}

/** Playback position / "continue listening" may be stored: no tour, or audio was playing before it. */
export function shouldPersistPlayback(): boolean {
  return !active || wasPlayingAtBegin;
}
