"use client";

import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { TOUR_SESSION_EVENT, type TourSessionDetail } from "./session";

type Set<T> = Dispatch<SetStateAction<T>>;
type Track = { id: string };
interface PlayerLike {
  isPlaying: boolean;
  isLoading: boolean;
  isPrelude: boolean;
  error: string | null;
  currentTime: number;
  current: Track | null;
  queue: Track[];
  ayahSequence: { index: number } | null;
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
  /** Loads a track paused at its start, or at `startAt` (never plays). */
  cueBayan(bayan: Track, contextList?: Track[], opts?: { startAt?: number }): void;
}
export interface TourRestoreHost {
  player: PlayerLike;
  showTranslation: boolean;
  setShowTranslation: Set<boolean>;
  showTajweed: boolean;
  setShowTajweed: Set<boolean>;
  landFocus: boolean;
  setLandFocus: Set<boolean>;
  readerFocus: boolean;
  setReaderFocus: Set<boolean>;
  hasPlayed: boolean;
  setHasPlayed: Set<boolean>;
  /** Set true while the greeting was put back (a Play tried in the tour
   *  must not count as "has played"); the host's effect clears it on play. */
  keepGreeting: MutableRefObject<boolean>;
}

export interface AudioSnapshot {
  wasPlaying: boolean;
  trackId: string | null;
  time: number;
  /** Per-ayah sequence (a Juz): the clip it was on. */
  seqIndex: number | null;
}
interface Snapshot {
  showTranslation: boolean;
  showTajweed: boolean;
  landFocus: boolean;
  readerFocus: boolean;
  hasPlayed: boolean;
  audio: AudioSnapshot;
  /** The address and the tab title: a Play tried in the tour changes both. */
  path: string;
  title: string;
}

export type AudioRestore = { kind: "none" } | { kind: "seek"; t: number } | { kind: "cue" } | { kind: "cueAt"; t: number };

/**
 * How the paused player goes back to where it was before the tour (pure, so
 * it can be tested). Run once the pause has rendered.
 * - nothing was loaded before: the tour's track is cued again from its start
 *   (a cue never plays; the next Play starts with the Isti'adhah again);
 * - same track: a seek back to the old time — never during the prelude (a
 *   seek there ends it by playing on), and for a per-ayah sequence only
 *   inside the same clip (another clip needs jumpToAyah, which plays);
 * - same track, paused in its opening (the tour's Play started it from the
 *   top, m12): loaded again paused where it was (a cue never plays);
 * - another track: left alone.
 */
export function planAudioRestore(
  snap: AudioSnapshot,
  now: { trackId: string | null; time: number; isPrelude: boolean; seqIndex: number | null }
): AudioRestore {
  if (snap.wasPlaying || !now.trackId) return { kind: "none" };
  if (snap.trackId === null) return { kind: "cue" };
  if (now.trackId !== snap.trackId) return { kind: "none" };
  if (now.isPrelude) return snap.time > 0.5 && snap.seqIndex === null ? { kind: "cueAt", t: snap.time } : { kind: "none" };
  if (snap.seqIndex !== now.seqIndex) return { kind: "none" };
  return Math.abs(now.time - snap.time) > 0.5 ? { kind: "seek", t: snap.time } : { kind: "none" };
}

/**
 * The tap-to-try tour (REQ-007) on the home screen: a snapshot at its begin,
 * and everything put back at every step's end and at its end — inside the
 * tap (the session's events run their listeners synchronously). Nothing is
 * written to storage here.
 */
export function useTourRestore(host: TourRestoreHost) {
  const live = useRef(host);
  live.current = host;
  const snap = useRef<Snapshot | null>(null);
  /** The player's way back, once the pause has rendered. */
  const pendingAudio = useRef<{ audio: AudioSnapshot; at: number } | null>(null);

  useEffect(() => {
    const restore = (keepAudio: boolean) => {
      const s = snap.current;
      if (!s) return;
      const h = live.current;
      if (h.showTranslation !== s.showTranslation) h.setShowTranslation(s.showTranslation);
      if (h.showTajweed !== s.showTajweed) h.setShowTajweed(s.showTajweed);
      if (h.landFocus !== s.landFocus) h.setLandFocus(s.landFocus);
      if (h.readerFocus !== s.readerFocus) h.setReaderFocus(s.readerFocus);
      const p = h.player;
      // Skip while the tour's Play plays: it plays on, where it is.
      if (keepAudio) return;
      if (!s.audio.wasPlaying) {
        // Paused inside the tap; the way back waits for the paused render
        // (a seek on a player still marked playing would start it again).
        // (A Play that failed offline still holds the audio session: paused too.)
        if (p.isPlaying || p.isLoading || p.error) p.pause();
        if (p.current) pendingAudio.current = { audio: s.audio, at: Date.now() };
        h.keepGreeting.current = !s.hasPlayed;
        if (h.hasPlayed !== s.hasPlayed) h.setHasPlayed(s.hasPlayed);
        // The address follows what plays (/surah/1/3) and the title with it:
        // both back to what they were (a reload must not land on the tour's ayah).
        const path = window.location.pathname + window.location.search;
        if (path !== s.path) window.history.replaceState(window.history.state, "", s.path);
        if (document.title !== s.title) document.title = s.title;
      } else if (!p.isPlaying && !p.isLoading) {
        // Listening before the tour (Settings › App tour): it plays on.
        p.resume();
      }
    };
    const onTour = (e: Event) => {
      const d = (e as CustomEvent<TourSessionDetail>).detail;
      if (!d) return;
      if (d.phase === "begin") {
        const h = live.current;
        h.keepGreeting.current = false;
        pendingAudio.current = null;
        snap.current = {
          showTranslation: h.showTranslation,
          showTajweed: h.showTajweed,
          landFocus: h.landFocus,
          readerFocus: h.readerFocus,
          hasPlayed: h.hasPlayed,
          audio: {
            wasPlaying: h.player.isPlaying,
            trackId: h.player.current?.id ?? null,
            time: h.player.currentTime,
            seqIndex: h.player.ayahSequence?.index ?? null,
          },
          path: window.location.pathname + window.location.search,
          title: document.title,
        };
        return;
      }
      restore(Boolean(d.keepAudio));
      if (d.phase === "end") snap.current = null;
    };
    window.addEventListener(TOUR_SESSION_EVENT, onTour);
    return () => window.removeEventListener(TOUR_SESSION_EVENT, onTour);
  }, []);

  // The way back, on the paused player.
  const { isPlaying, isLoading, isPrelude, currentTime } = host.player;
  useEffect(() => {
    const want = pendingAudio.current;
    if (!want || isPlaying || isLoading) return;
    pendingAudio.current = null;
    // Only right after the tour's pause (not a later pause of the listener's).
    if (Date.now() - want.at > 1500) return;
    const p = live.current.player;
    const plan = planAudioRestore(want.audio, {
      trackId: p.current?.id ?? null,
      time: currentTime,
      isPrelude,
      seqIndex: p.ayahSequence?.index ?? null,
    });
    if (plan.kind === "seek") p.seek(plan.t);
    else if (plan.kind === "cue" && p.current) p.cueBayan(p.current, p.queue);
    else if (plan.kind === "cueAt" && p.current) p.cueBayan(p.current, p.queue, { startAt: plan.t });
  }, [isPlaying, isLoading, isPrelude, currentTime]);
}
