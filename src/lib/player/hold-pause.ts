/**
 * Pure watcher deciding whether a hold `<audio>` pause is a lone iOS lock
 * pause (main clip plays on) or a real system interruption (call / other app).
 */

export const HOLD_PAUSE_CHECKS_MS = [250, 1000, 3000] as const;
export const HOLD_PAUSE_FINAL_MS = 3000;
export const HOLD_PAUSE_STATECHANGE_WINDOW_MS = 300;
export const HOLD_PAUSE_HIDDEN_WINDOW_MS = 1000;
export const HOLD_PAUSE_PROGRESS_S = 0.05;

export interface HoldPauseActive {
  paused: boolean;
  ended: boolean;
  readyState: number;
  currentTime: number;
}

export interface HoldPauseSnapshot {
  interrupted: boolean;
  ownPlayRecently: boolean;
  stateChangedAt: number;
  hiddenAt: number;
  active: HoldPauseActive | null;
}

export interface HoldPauseDeps<TimerId = unknown> {
  now: () => number;
  setTimer: (fn: () => void, ms: number) => TimerId;
  clearTimer: (id: TimerId) => void;
  read: () => HoldPauseSnapshot;
  stop: (pausedAt: number) => void;
  keep: () => void;
  log: (msg: string) => void;
}

export interface HoldPauseWatch {
  onHoldPause: () => void;
  onStateChange: () => void;
  cancel: () => void;
  pending: () => boolean;
}

function isSounding(active: HoldPauseActive | null): active is HoldPauseActive {
  return Boolean(active && !active.paused && !active.ended);
}

export function createHoldPauseWatch<TimerId = unknown>(deps: HoldPauseDeps<TimerId>): HoldPauseWatch {
  const { now, setTimer, clearTimer, read, stop, keep, log } = deps;

  let watching = false;
  let pausedAt = 0;
  let prevTime: number | null = null;
  let pausedChecks = 0;
  let timers: TimerId[] = [];

  const finish = () => {
    const activeTimers = timers;
    timers = [];
    watching = false;
    prevTime = null;
    pausedChecks = 0;
    for (const id of activeTimers) clearTimer(id);
  };

  const stopNow = (at: number, reason: string) => {
    finish();
    log(`hold-pause: stop (${reason})`);
    stop(at);
  };

  const keepNow = (reason: string) => {
    finish();
    log(`hold-pause: keep (${reason})`);
    keep();
  };

  const check = (timerId?: TimerId) => {
    if (!watching) return;
    if (timerId !== undefined) {
      timers = timers.filter((id) => id !== timerId);
    }

    const snap = read();
    if (snap.interrupted) {
      stopNow(pausedAt, "interrupted during watch");
      return;
    }

    const elapsed = now() - pausedAt;
    const isFinal = elapsed >= HOLD_PAUSE_FINAL_MS || timers.length === 0;

    const active = snap.active;
    if (active && active.paused && !active.ended && active.readyState >= 3) {
      pausedChecks += 1;
      prevTime = null;
      if (pausedChecks >= 2 || isFinal) {
        stopNow(
          pausedAt,
          pausedChecks >= 2 ? "active clip paused by system" : "active clip paused at final check",
        );
      }
      return;
    }

    pausedChecks = 0;

    if (isSounding(active)) {
      if (prevTime === null || active.currentTime < prevTime) {
        // First reading or a different clip (time went backwards).
        prevTime = active.currentTime;
      } else if (active.currentTime > prevTime + HOLD_PAUSE_PROGRESS_S) {
        keepNow("active clip progressed");
        return;
      }
    } else {
      // Clip ended or missing (e.g. gap): restart comparison for the next clip.
      prevTime = null;
    }

    if (isFinal) {
      if (active && !active.paused && !active.ended && active.readyState < 3) {
        keepNow("buffering at final check");
      } else {
        stopNow(pausedAt, "no progress at final check");
      }
    }
  };

  return {
    onHoldPause() {
      const snap = read();
      if (watching) {
        if (snap.interrupted) stopNow(pausedAt, "interrupted on repeated hold pause");
        return;
      }

      const at = now();
      if (snap.interrupted) {
        log("hold-pause: stop (interrupted)");
        stop(at);
        return;
      }

      if (
        snap.stateChangedAt > 0 &&
        at - snap.stateChangedAt < HOLD_PAUSE_STATECHANGE_WINDOW_MS &&
        !snap.ownPlayRecently
      ) {
        log("hold-pause: stop (statechange just before)");
        stop(at);
        return;
      }

      const recentlyHidden =
        snap.hiddenAt > 0 && at - snap.hiddenAt <= HOLD_PAUSE_HIDDEN_WINDOW_MS;
      if (!isSounding(snap.active) && !recentlyHidden) {
        log("hold-pause: stop (nothing sounding while visible)");
        stop(at);
        return;
      }

      watching = true;
      pausedAt = at;
      prevTime = isSounding(snap.active) ? snap.active.currentTime : null;
      pausedChecks = 0;
      log("hold-pause: watching");
      timers = HOLD_PAUSE_CHECKS_MS.map((ms) => {
        let id!: TimerId;
        id = setTimer(() => check(id), ms);
        return id;
      });
    },

    onStateChange() {
      if (!watching) return;
      const snap = read();
      if (snap.ownPlayRecently) return;
      stopNow(pausedAt, "statechange during watch");
    },

    cancel() {
      if (!watching && timers.length === 0) return;
      finish();
    },

    pending() {
      return watching;
    },
  };
}
