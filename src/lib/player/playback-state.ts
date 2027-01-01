/**
 * Keeps `navigator.mediaSession.playbackState` aligned with the app's intended
 * state when WebKit overwrites it on its own as media elements play, pause
 * (even when already paused), or end.
 */

export const PLAYBACK_STATE_CHECK_MS = 500;
const PLAYBACK_STATE_EVENTS = ["play", "playing", "pause", "ended"] as const;

export type WantedPlaybackState = "playing" | "paused" | null;

export interface PlaybackStateSession {
  playbackState: MediaSessionPlaybackState;
}

export interface PlaybackStateAudioElement {
  paused: boolean;
  ended: boolean;
}

export interface PlaybackStateDocument {
  addEventListener(type: string, listener: () => void, options?: boolean | AddEventListenerOptions): void;
  removeEventListener(type: string, listener: () => void, options?: boolean | EventListenerOptions): void;
  querySelectorAll(selector: "audio"): ArrayLike<PlaybackStateAudioElement>;
}

export interface KeepPlaybackStateDeps {
  session: PlaybackStateSession;
  doc: PlaybackStateDocument;
  wanted: () => WantedPlaybackState;
  setInterval?: (fn: () => void, ms: number) => unknown;
  clearInterval?: (id: unknown) => void;
}

function hasSoundingAudio(doc: PlaybackStateDocument): boolean {
  const els = doc.querySelectorAll("audio");
  for (let i = 0; i < els.length; i += 1) {
    const el = els[i];
    if (!el.paused && !el.ended) return true;
  }
  return false;
}

export function keepPlaybackState(deps: KeepPlaybackStateDeps): () => void {
  const { session, doc, wanted } = deps;
  const startTimer = deps.setInterval ?? ((fn: () => void, ms: number) => globalThis.setInterval(fn, ms));
  const stopTimer =
    deps.clearInterval ??
    ((id: unknown) => globalThis.clearInterval(id as ReturnType<typeof globalThis.setInterval>));

  const sync = () => {
    const target = wanted();
    if (target === null) return;
    const sounding = hasSoundingAudio(doc);
    if (sounding !== (target === "playing")) return;
    if (session.playbackState === target) return;
    try {
      session.playbackState = target;
    } catch {
      // Some browsers restrict writes while tearing down the media session.
    }
  };

  for (const type of PLAYBACK_STATE_EVENTS) {
    doc.addEventListener(type, sync, true);
  }
  const timer = startTimer(sync, PLAYBACK_STATE_CHECK_MS);

  return () => {
    for (const type of PLAYBACK_STATE_EVENTS) {
      doc.removeEventListener(type, sync, true);
    }
    stopTimer(timer);
  };
}
