/**
 * The tour's Play step (owner, 2026-12-13): tapping the real Play button
 * plays one short "As-salamu alaykum" clip instead of the recitation (no
 * Surah name, Isti'adhah or Bismillah during the tour). Its own audio
 * element, apart from the player: the player, its background-audio hold and
 * its timeline are untouched. Started synchronously inside the user's tap
 * (iPhone needs the gesture); it stops by itself when the clip ends, and
 * plays on to its end if the tour is skipped meanwhile.
 */
export const TOUR_CLIP_SRC = "/audio/tour/salam.mp3";

let el: HTMLAudioElement | null = null;
let on = false;
const subs = new Set<(on: boolean) => void>();

function set(v: boolean) {
  if (on === v) return;
  on = v;
  for (const f of subs) f(v);
}

/** Loads the clip ahead of the tap (so it starts at once). */
export function prepareTourClip(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (!el) {
    el = new Audio();
    el.preload = "auto";
    el.src = TOUR_CLIP_SRC;
    el.addEventListener("ended", () => set(false));
    el.addEventListener("pause", () => set(false));
    // Missing or unplayable (not yet added): nothing plays, nothing breaks.
    el.addEventListener("error", () => set(false));
  }
  return el;
}

/** Plays the clip from its start; call inside the tap. */
export function playTourClip(): void {
  const a = prepareTourClip();
  if (!a) return;
  try {
    a.currentTime = 0;
  } catch {
    /* not loaded yet */
  }
  set(true);
  const p = a.play();
  if (p) p.catch(() => set(false));
}

/** Stops the clip (its ⏸ tapped). */
export function stopTourClip(): void {
  el?.pause();
  set(false);
}

/** The clip is playing now. */
export function isTourClipOn(): boolean {
  return on;
}

/** Told when the clip starts or stops; returns the unsubscribe. */
export function onTourClip(f: (on: boolean) => void): () => void {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}
