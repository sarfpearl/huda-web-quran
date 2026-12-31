/**
 * Decides playbackRate, position, and grace timer for Media Session
 * setPositionState() so short clip hand-overs do not flash 0.01x or tick back.
 */

export const LOCK_GRACE_MS = 700;
export const LOCK_BACKWARD_CLAMP_S = 1.5;

export interface LockRateInput {
  now: number;
  trackId: string | null;
  position: number;
  total: number;
  rate: number;
  held: boolean;
  opening: boolean;
  forceHeld: boolean;
  userPaused: boolean;
  inCall: boolean;
  lastRunningRate: number | null;
  heldSince: number | null;
  lastSent: { trackId: string | null; position: number } | null;
}

export interface LockRateDecision {
  rate: number;
  position: number;
  heldSince: number | null;
  lastRunningRate: number | null;
  /** Delay in ms before re-pushing with forceHeld=true, or null. */
  scheduleMs: number | null;
  inGrace: boolean;
}

export function decideLockPosition(input: LockRateInput): LockRateDecision {
  const {
    now,
    trackId,
    total,
    held,
    opening,
    forceHeld,
    userPaused,
    inCall,
    lastRunningRate,
    heldSince,
    lastSent,
  } = input;

  const rawPos = Math.min(total, Math.max(0, Number.isFinite(input.position) ? input.position : 0));

  if (!held) {
    const runRate = Number.isFinite(input.rate) && input.rate > 0 ? input.rate : 1;
    return {
      rate: runRate,
      position: rawPos,
      heldSince: null,
      lastRunningRate: runRate,
      scheduleMs: null,
      inGrace: false,
    };
  }

  // Listener pause, call, opening clip, or forced settle: send 0.01 at once.
  if (forceHeld || opening || userPaused || inCall || lastRunningRate === null) {
    return {
      rate: 0.01,
      position: rawPos,
      heldSince,
      lastRunningRate,
      scheduleMs: null,
      inGrace: false,
    };
  }

  // Grace starts when playback turns from running to held, not at the last
  // running push (which can be many seconds earlier).
  const since = heldSince ?? now;
  const elapsed = now - since;

  if (elapsed < LOCK_GRACE_MS) {
    let position = rawPos;
    if (
      lastSent &&
      lastSent.trackId === trackId &&
      rawPos < lastSent.position &&
      lastSent.position - rawPos < LOCK_BACKWARD_CLAMP_S
    ) {
      position = lastSent.position;
    }
    return {
      rate: lastRunningRate,
      position,
      heldSince: since,
      lastRunningRate,
      scheduleMs: Math.max(0, LOCK_GRACE_MS - elapsed),
      inGrace: true,
    };
  }

  return {
    rate: 0.01,
    position: rawPos,
    heldSince: since,
    lastRunningRate,
    scheduleMs: null,
    inGrace: false,
  };
}
