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
}

let active = false;
let wasPlayingAtBegin = false;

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
export function endTourStep(step: string | null): void {
  if (!active) return;
  dispatch({ phase: "step-end", step });
}

/** The tour ended: the final restore runs, then it is no longer active. Idempotent. */
export function endTourSession(): void {
  if (!active) return;
  dispatch({ phase: "end", step: null });
  active = false;
  wasPlayingAtBegin = false;
}

/** Playback position / "continue listening" may be stored: no tour, or audio was playing before it. */
export function shouldPersistPlayback(): boolean {
  return !active || wasPlayingAtBegin;
}
