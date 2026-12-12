"use client";

import { useEffect, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { TOUR_SESSION_EVENT, type TourSessionDetail } from "./session";

type Set<T> = Dispatch<SetStateAction<T>>;
interface PlayerLike {
  isPlaying: boolean;
  isLoading: boolean;
  isPrelude: boolean;
  error: string | null;
  currentTime: number;
  current: { id: string } | null;
  pause: () => void;
  resume: () => void;
  seek: (seconds: number) => void;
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

interface Snapshot {
  showTranslation: boolean;
  showTajweed: boolean;
  landFocus: boolean;
  readerFocus: boolean;
  hasPlayed: boolean;
  audio: { wasPlaying: boolean; trackId: string | null; time: number };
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
  /** A seek back to the snapshot's time, once the pause has rendered. */
  const pendingSeek = useRef<{ t: number; at: number } | null>(null);

  useEffect(() => {
    const restore = () => {
      const s = snap.current;
      if (!s) return;
      const h = live.current;
      if (h.showTranslation !== s.showTranslation) h.setShowTranslation(s.showTranslation);
      if (h.showTajweed !== s.showTajweed) h.setShowTajweed(s.showTajweed);
      if (h.landFocus !== s.landFocus) h.setLandFocus(s.landFocus);
      if (h.readerFocus !== s.readerFocus) h.setReaderFocus(s.readerFocus);
      const p = h.player;
      if (!s.audio.wasPlaying) {
        // Paused inside the tap; the seek back waits for the paused render
        // (a seek on a player still marked playing would start it again).
        // (A Play that failed offline still holds the audio session: paused too.)
        if (p.isPlaying || p.isLoading || p.error) p.pause();
        if (p.current && p.current.id === s.audio.trackId) pendingSeek.current = { t: s.audio.time, at: Date.now() };
        h.keepGreeting.current = !s.hasPlayed;
        if (h.hasPlayed !== s.hasPlayed) h.setHasPlayed(s.hasPlayed);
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
        pendingSeek.current = null;
        snap.current = {
          showTranslation: h.showTranslation,
          showTajweed: h.showTajweed,
          landFocus: h.landFocus,
          readerFocus: h.readerFocus,
          hasPlayed: h.hasPlayed,
          audio: { wasPlaying: h.player.isPlaying, trackId: h.player.current?.id ?? null, time: h.player.currentTime },
        };
        return;
      }
      restore();
      if (d.phase === "end") snap.current = null;
    };
    window.addEventListener(TOUR_SESSION_EVENT, onTour);
    return () => window.removeEventListener(TOUR_SESSION_EVENT, onTour);
  }, [pendingSeek]);

  // The seek back, on the paused player (no prelude: a seek ends it by playing on).
  const { isPlaying, isLoading, isPrelude, currentTime } = host.player;
  useEffect(() => {
    const want = pendingSeek.current;
    if (!want || isPlaying || isLoading) return;
    pendingSeek.current = null;
    // Only right after the tour's pause (not a later pause of the listener's).
    if (isPrelude || Date.now() - want.at > 1500) return;
    if (Math.abs(currentTime - want.t) > 0.5) live.current.player.seek(want.t);
  }, [isPlaying, isLoading, isPrelude, currentTime, pendingSeek]);
}
