/**
 * Pure guard deciding whether an audioSession `statechange` (on iOS versions
 * without `audioSession.state`) is likely a phone call rather than our own
 * play() / pause() changing the session state.
 */

export const OWN_ACTION_GUARD_MS = 2000;
export const STEADY_SOUND_MS = 2000;
export const SYS_PAUSE_WINDOW_MS = 300;
/** Keeps a listener's lock-screen pause soon after an auto-resume from looking like a call. */
export const AUTO_RESUME_GUARD_MS = 5 * 60_000;
/** Short settle window after an auto-resume before an unprompted statechange counts as a call. */
export const AUTO_RESUME_SOUNDING_GUARD_MS = 10_000;

export type CallGuessKind = "none" | "after-pause" | "while-sounding";

export interface CallGuessInput {
  now: number;
  why: string;
  hasSessionState: boolean;
  alreadyInCall: boolean;
  userPaused: boolean;
  lastPlayAt: number;
  lastOwnPauseAt: number;
  sysPauseAt: number;
  autoResumeAt: number;
  elementSounding: boolean;
  elementPlayingSince: number;
  elementCurrentTime: number;
}

export function guessCallFromStateChange(input: CallGuessInput): CallGuessKind {
  const {
    now,
    why,
    hasSessionState,
    alreadyInCall,
    userPaused,
    lastPlayAt,
    lastOwnPauseAt,
    sysPauseAt,
    autoResumeAt,
    elementSounding,
    elementPlayingSince,
    elementCurrentTime,
  } = input;

  if (why !== "statechange" || hasSessionState || alreadyInCall) return "none";

  // Ignore session flips caused by our own play() or button pause()/stopHold().
  if (lastPlayAt > 0 && now - lastPlayAt <= OWN_ACTION_GUARD_MS) return "none";
  if (lastOwnPauseAt > 0 && now - lastOwnPauseAt <= OWN_ACTION_GUARD_MS) return "none";

  // iOS paused us itself (e.g. hold pause) just before this statechange.
  // Keep the 5 min guard here so a listener stop soon after an auto-resume
  // is not mistaken for another call (and never falls through to while-sounding).
  if (sysPauseAt > 0 && now - sysPauseAt < SYS_PAUSE_WINDOW_MS) {
    if (autoResumeAt > 0 && now - autoResumeAt < AUTO_RESUME_GUARD_MS) return "none";
    return "after-pause";
  }

  // Only treat an unprompted statechange as a call when playback has been
  // running steadily for more than 2 s since its last `playing` event and
  // outside the short post-auto-resume settle window.
  if (autoResumeAt > 0 && now - autoResumeAt < AUTO_RESUME_SOUNDING_GUARD_MS) return "none";
  if (
    !userPaused &&
    elementSounding &&
    elementCurrentTime > 0.5 &&
    elementPlayingSince > 0 &&
    now - elementPlayingSince > STEADY_SOUND_MS
  ) {
    return "while-sounding";
  }

  return "none";
}
