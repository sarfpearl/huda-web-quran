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
  wasPlayingAtBegin = false;
  tourPlay = false;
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

/**
 * The tour's Play plays the opening only — the Isti'adhah and the Bismillah —
 * then stops by itself (owner, 2026-12-13). The opening is the prelude; in
 * Al-Fatihah the Bismillah is ayah 1 (its prelude is the Isti'adhah only),
 * so there it ends when ayah 2 begins.
 */
export function openingDone(now: { isPrelude: boolean; surah: number | null; ayah: number | null }): boolean {
  if (now.isPrelude) return false;
  if (now.surah === 1) return (now.ayah ?? 0) >= 2;
  return true;
}

/** Playback position / "continue listening" may be stored: no tour, or audio was playing before it. */
export function shouldPersistPlayback(): boolean {
  return !active || wasPlayingAtBegin;
}
