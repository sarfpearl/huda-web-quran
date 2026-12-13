/**
 * The tour's Play step (owner, 2026-12-13): tapping the real Play button
 * plays a short "As-salamu alaykum" clip, then the tagline ("Guidance for
 * every moment") in English for now, instead of the recitation (no Surah
 * name, Isti'adhah or Bismillah during the tour). The two are one sequence:
 * ⏸ shows for both, ⏸ stops both, it stops by itself after the tagline, and
 * plays on to its end if the tour is skipped meanwhile.
 *
 * Its own audio element, apart from the player: the player, its
 * background-audio hold and its timeline are untouched. The first clip is
 * started synchronously inside the user's tap (iPhone needs the gesture);
 * the tagline is chained on the same element (no new tap needed), its file
 * fetched ahead so there is no gap. A missing tagline file: the English one.
 */
export const TOUR_CLIP_SRC = "/audio/tour/salam.mp3";
/** English only for now (owner, 2026-12-13): the other languages' clips come
 *  later, once each is checked. Add a language here with its tagline-<lang>.mp3. */
export const TOUR_TAGLINE_LANGS = ["en"] as const;

/** The tagline clip for a UI language (English when there is none). */
export function taglineSrc(lang: string | undefined): string {
  const l = (lang ?? "en").toLowerCase().split("-")[0];
  return `/audio/tour/tagline-${(TOUR_TAGLINE_LANGS as readonly string[]).includes(l) ? l : "en"}.mp3`;
}

/** Which clip plays now: the greeting, the tagline, or none. */
export type TourClipPart = "salam" | "tagline" | null;

let el: HTMLAudioElement | null = null;
let warm: HTMLAudioElement | null = null;
let part: TourClipPart = null;
let tagline = taglineSrc("en");
let triedEn = false;
const subs = new Set<(on: boolean) => void>();
const partSubs = new Set<(p: TourClipPart) => void>();

function setPart(p: TourClipPart) {
  if (part === p) return;
  const wasOn = part !== null;
  part = p;
  for (const f of partSubs) f(p);
  if (wasOn !== (p !== null)) for (const f of subs) f(p !== null);
}

function playFrom(a: HTMLAudioElement, src: string) {
  if (!a.src.endsWith(src)) a.src = src;
  try {
    a.currentTime = 0;
  } catch {
    /* not loaded yet */
  }
  const p = a.play();
  if (p) p.catch(() => setPart(null));
}

/** Loads the clips ahead of the tap (so each starts at once). */
export function prepareTourClip(lang?: string): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  const want = taglineSrc(lang);
  if (want !== tagline) {
    tagline = want;
    triedEn = false;
    if (warm) warm.src = tagline;
  }
  if (!warm) {
    // Only fetches the tagline ahead (into the cache): it plays on `el`.
    warm = new Audio();
    warm.preload = "auto";
    warm.muted = true;
    warm.src = tagline;
    warm.addEventListener("error", () => {
      if (warm && !warm.src.endsWith("tagline-en.mp3")) warm.src = taglineSrc("en");
    });
  }
  if (!el) {
    el = new Audio();
    el.preload = "auto";
    el.src = TOUR_CLIP_SRC;
    el.addEventListener("ended", () => {
      // The greeting ended: the tagline, on the same element (no new tap).
      if (part === "salam" && el) {
        setPart("tagline");
        playFrom(el, tagline);
      } else setPart(null);
    });
    // ⏸ (or the system) paused it — not the pause that comes with its end.
    el.addEventListener("pause", () => {
      if (el && !el.ended) setPart(null);
    });
    el.addEventListener("error", () => {
      // A tagline file not there yet: the English one; else nothing more.
      if (part === "tagline" && el && !triedEn && !el.src.endsWith("tagline-en.mp3")) {
        triedEn = true;
        playFrom(el, taglineSrc("en"));
        return;
      }
      setPart(null);
    });
  }
  return el;
}

/** Plays the sequence from its start; call inside the tap. */
export function playTourClip(lang?: string): void {
  const a = prepareTourClip(lang);
  if (!a) return;
  triedEn = false;
  setPart("salam");
  playFrom(a, TOUR_CLIP_SRC);
}

/** Stops the sequence (its ⏸ tapped). */
export function stopTourClip(): void {
  setPart(null);
  el?.pause();
}

/** The sequence is playing now (either clip). */
export function isTourClipOn(): boolean {
  return part !== null;
}

/** Which clip of the sequence plays now. */
export function tourClipPart(): TourClipPart {
  return part;
}

/** Told when the sequence starts or stops; returns the unsubscribe. */
export function onTourClip(f: (on: boolean) => void): () => void {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

/** Told when the clip playing changes (greeting → tagline → none). */
export function onTourClipPart(f: (p: TourClipPart) => void): () => void {
  partSubs.add(f);
  return () => {
    partSubs.delete(f);
  };
}
