/**
 * Pure controller that resumes playback after an alarm / system pause on
 * iOS 27 (where navigator.audioSession.state is undefined) once either a
 * confirmed follow-up statechange (unlocked), iOS restarting the hold clip
 * (locked), or a refused-then-allowed AudioContext probe (when the OS began
 * and ended the interruption at once) signals that the interruption is over.
 */

export const SYSTEM_PAUSE_CONFIRM_MS = 600;
export const SYSTEM_PAUSE_START_IGNORE_MS = 1000;
export const SYSTEM_PAUSE_HOLD_IGNORE_MS = 500;
export const SYSTEM_PAUSE_MAX_AGE_MS = 10 * 60_000;
export const SYSTEM_PAUSE_CHECKS_MS = [300, 1300, 3300] as const;
export const SYSTEM_PAUSE_MAX_ROUNDS = 3;
export const SYSTEM_PAUSE_RESUME_WINDOW_MS = 60_000;
export const SYSTEM_PROBE_MS = 2_000;
export const SYSTEM_PROBE_UNREFUSED_MS = 90_000;
const SYSTEM_PROBE_SLEEP_GAP_MS = 5_000;
const SYSTEM_PROBE_CLOCK_STEP_S = 0.05;
const SYSTEM_PROBE_EARLY_MS = 1_000;
const SYSTEM_PROBE_LATE_MS = 500;

export interface SystemPauseDeps<TimerId = unknown> {
  now: () => number;
  setTimer: (fn: () => void, ms: number) => TimerId;
  clearTimer: (id: TimerId) => void;
  visible: () => boolean;
  sensorState: () => string | undefined;
  sensorClock?: () => number | undefined;
  startSensor: () => void;
  stopSensor?: () => void;
  playing: () => boolean;
  resume: (why: string) => void;
  log: (msg: string) => void;
}

export interface SystemPauseController {
  onSystemPause: (at: number, stateChangedAt: number, opts?: { holdOnly?: boolean }) => void;
  onStateChange: () => void;
  onHoldSelfPlay: () => void;
  onHoldPause: () => void;
  onHidden: () => void;
  onVisible: () => void;
  cancel: (why: string) => void;
  armed: () => boolean;
  armedAt: () => number;
}

type CheckSource = "statechange" | "hold";

interface ActiveChecks<TimerId> {
  source: CheckSource;
  why: string;
  timers: TimerId[];
  roundCounted: boolean;
}

interface ProbeState {
  startedAt: number;
  refused: boolean;
  allowedCount: number;
  unrefusedSince: number;
  lastClock: number | undefined;
  lastLookAt: number;
  resetAfterHidden: boolean;
  lastVerdict: "refused" | "allowed" | null;
}

interface ArmedState {
  at: number;
  confirmed: boolean;
  wasHidden: boolean;
  holdOnly: boolean;
  holdPlayed: boolean;
  probe: ProbeState | null;
}

export function createSystemPauseController<TimerId = unknown>(
  deps: SystemPauseDeps<TimerId>,
): SystemPauseController {
  const {
    now,
    setTimer,
    clearTimer,
    visible,
    sensorState,
    sensorClock,
    startSensor,
    stopSensor,
    playing,
    resume,
    log,
  } = deps;

  let armedState: ArmedState | null = null;
  let checks: ActiveChecks<TimerId> | null = null;
  let probeTimer: TimerId | null = null;
  let recentStateChanges: number[] = [];
  let resumeRoundTimes: number[] = [];

  const recordStateChange = (t: number) => {
    if (t <= 0 || recentStateChanges.includes(t)) return;
    recentStateChanges.push(t);
    if (recentStateChanges.length > 2) recentStateChanges.shift();
  };

  const hasEndedAtOnceSignature = (state: ArmedState) => {
    if (state.holdOnly) return false;
    const min = state.at - SYSTEM_PROBE_EARLY_MS;
    const max = state.at + SYSTEM_PROBE_LATE_MS;
    let count = 0;
    for (const ts of recentStateChanges) {
      if (ts >= min && ts <= max) count += 1;
    }
    return count >= 2;
  };

  const dropChecks = () => {
    const active = checks;
    checks = null;
    if (!active) return;
    for (const id of active.timers) clearTimer(id);
    active.timers = [];
  };

  const stopProbeTimer = () => {
    if (probeTimer === null) return;
    const id = probeTimer;
    probeTimer = null;
    clearTimer(id);
  };

  const disarm = () => {
    dropChecks();
    stopProbeTimer();
    armedState = null;
  };

  const pruneRounds = (t: number) => {
    resumeRoundTimes = resumeRoundTimes.filter((ts) => t - ts < SYSTEM_PAUSE_RESUME_WINDOW_MS);
  };

  const scheduleProbe = () => {
    stopProbeTimer();
    const state = armedState;
    if (!state?.probe || !visible()) return;
    if (now() - state.at > SYSTEM_PAUSE_MAX_AGE_MS) return;
    const runProbe = state.probe;
    probeTimer = setTimer(() => {
      probeTimer = null;
      lookProbe(runProbe);
    }, SYSTEM_PROBE_MS);
  };

  const lookProbe = (runProbe: ProbeState) => {
    const state = armedState;
    if (!state || state.probe !== runProbe) return;
    if (!visible()) return;

    const t = now();
    if (t - state.at > SYSTEM_PAUSE_MAX_AGE_MS) {
      log("system-pause: probe expired (10 min limit)");
      stopProbeTimer();
      state.probe = null;
      stopSensor?.();
      return;
    }

    if (playing()) {
      disarm();
      return;
    }

    if (checks?.source === "hold") {
      scheduleProbe();
      return;
    }

    if (runProbe.resetAfterHidden || t - runProbe.lastLookAt > SYSTEM_PROBE_SLEEP_GAP_MS) {
      runProbe.resetAfterHidden = false;
      runProbe.lastLookAt = t;
      runProbe.lastClock = undefined;
      runProbe.allowedCount = 0;
      startSensor();
      scheduleProbe();
      return;
    }

    runProbe.lastLookAt = t;
    const sState = sensorState();
    const clock = sensorClock?.();
    const clockAdvanced =
      clock === undefined ||
      runProbe.lastClock === undefined ||
      clock > runProbe.lastClock + SYSTEM_PROBE_CLOCK_STEP_S;
    const allowed = sState === "running" && clockAdvanced;

    if (sState === "running" && clock !== undefined) {
      runProbe.lastClock = clock;
    } else if (sState !== "running") {
      runProbe.lastClock = undefined;
    }

    if (!allowed) {
      runProbe.refused = true;
      runProbe.allowedCount = 0;
      if (runProbe.lastVerdict !== "refused") {
        runProbe.lastVerdict = "refused";
        log(`system-pause: probe refused sensor=${sState ?? "-"}`);
      }
      if (sState !== "running") startSensor();
      scheduleProbe();
      return;
    }

    runProbe.allowedCount += 1;
    if (runProbe.lastVerdict !== "allowed") {
      runProbe.lastVerdict = "allowed";
      log(`system-pause: probe allowed refusedBefore=${runProbe.refused}`);
    }

    if (runProbe.refused) {
      if (runProbe.allowedCount >= 2) {
        pruneRounds(t);
        if (resumeRoundTimes.length >= SYSTEM_PAUSE_MAX_ROUNDS) {
          log("system-pause: resume cap reached (3/60s) (call over (probe))");
        } else {
          resumeRoundTimes.push(t);
          runProbe.allowedCount = 0;
          log("system-pause: resume (call over (probe))");
          resume("call over (probe)");
        }
      }
      scheduleProbe();
      return;
    }

    if (t - runProbe.unrefusedSince >= SYSTEM_PROBE_UNREFUSED_MS) {
      log("system-pause: iOS never refused the probe → end of the call unknown, stays paused");
      stopProbeTimer();
      state.probe = null;
      stopSensor?.();
      return;
    }

    scheduleProbe();
  };

  const startProbe = (state: ArmedState) => {
    if (state.probe) return;
    const t = now();
    state.probe = {
      startedAt: t,
      refused: false,
      allowedCount: 0,
      unrefusedSince: t,
      lastClock: undefined,
      lastLookAt: t,
      resetAfterHidden: false,
      lastVerdict: null,
    };
    if (checks?.source === "statechange") dropChecks();
    log("system-pause: interruption began and ended at once → probing for the end of the call");
    startSensor();
    scheduleProbe();
  };

  const check = (run: ActiveChecks<TimerId>, id: TimerId) => {
    if (checks !== run || !armedState) return;
    run.timers = run.timers.filter((tid) => tid !== id);
    const isLast = run.timers.length === 0;

    if (playing()) {
      disarm();
      return;
    }

    const state = sensorState();
    if (state === "running") {
      if (!run.roundCounted) {
        const t = now();
        pruneRounds(t);
        if (resumeRoundTimes.length >= SYSTEM_PAUSE_MAX_ROUNDS) {
          log(`system-pause: resume cap reached (3/60s) (${run.why})`);
          dropChecks();
          return;
        }
        run.roundCounted = true;
        resumeRoundTimes.push(t);
      }
      log(`system-pause: resume (${run.why})`);
      resume(run.why);
      if (isLast) {
        checks = null;
      }
      return;
    }

    log(`system-pause: wait (${run.why}) sensor=${state ?? "-"}`);
    startSensor();
    if (isLast) {
      checks = null;
    }
  };

  const startChecks = (source: CheckSource, why: string) => {
    dropChecks();
    const t = now();
    pruneRounds(t);
    if (resumeRoundTimes.length >= SYSTEM_PAUSE_MAX_ROUNDS) {
      log(`system-pause: resume cap reached (3/60s) (${why})`);
      return;
    }
    startSensor();
    const run: ActiveChecks<TimerId> = {
      source,
      why,
      timers: [],
      roundCounted: false,
    };
    checks = run;
    log(`system-pause: checking (${why})`);
    run.timers = SYSTEM_PAUSE_CHECKS_MS.map((ms) => {
      let id!: TimerId;
      id = setTimer(() => check(run, id), ms);
      return id;
    });
  };

  return {
    onSystemPause(at, stateChangedAt, opts) {
      dropChecks();
      stopProbeTimer();
      recordStateChange(stateChangedAt);
      const holdOnly = Boolean(opts?.holdOnly);
      const confirmed =
        !holdOnly && stateChangedAt > 0 && Math.abs(at - stateChangedAt) < SYSTEM_PAUSE_CONFIRM_MS;
      armedState = {
        at,
        confirmed,
        wasHidden: !visible(),
        holdOnly,
        holdPlayed: false,
        probe: null,
      };
      log(`system-pause: armed confirmed=${confirmed} wasHidden=${armedState.wasHidden}${holdOnly ? " holdOnly=true" : ""}`);
      if (hasEndedAtOnceSignature(armedState)) {
        startProbe(armedState);
      }
    },

    onStateChange() {
      const t = now();
      recordStateChange(t);
      if (!armedState) return;
      if (armedState.probe) {
        log("system-pause: statechange while probing");
        return;
      }
      if (armedState.holdOnly) return;
      if (hasEndedAtOnceSignature(armedState)) {
        startProbe(armedState);
        return;
      }
      const age = t - armedState.at;
      if (age < SYSTEM_PAUSE_START_IGNORE_MS) {
        // Initial interruption statechange: confirms the pause instead of resuming.
        if (age < SYSTEM_PAUSE_CONFIRM_MS) armedState.confirmed = true;
        return;
      }
      if (!armedState.confirmed || !visible() || armedState.wasHidden || age > SYSTEM_PAUSE_MAX_AGE_MS) {
        return;
      }
      startChecks("statechange", "statechange");
    },

    onHoldSelfPlay() {
      if (!armedState) return;
      const age = now() - armedState.at;
      if (age > SYSTEM_PAUSE_MAX_AGE_MS) return;
      // Record even within the first 500 ms so returning to visible can resume.
      armedState.holdPlayed = true;
      if (age < SYSTEM_PAUSE_HOLD_IGNORE_MS) return;
      startChecks("hold", "hold played by iOS");
    },

    onHoldPause() {
      if (checks?.source === "hold") dropChecks();
    },

    onHidden() {
      if (armedState) armedState.wasHidden = true;
      if (checks?.source === "statechange") dropChecks();
      if (armedState?.probe) {
        stopProbeTimer();
        armedState.probe.resetAfterHidden = true;
      }
    },

    onVisible() {
      if (!armedState) return;
      const age = now() - armedState.at;
      if (age > SYSTEM_PAUSE_MAX_AGE_MS) return;
      if (armedState.holdPlayed) {
        startChecks("hold", "visible after the hold played by iOS");
      }
      if (armedState.probe) {
        armedState.probe.resetAfterHidden = true;
        scheduleProbe();
      }
    },

    cancel(why) {
      const wasArmed = armedState !== null;
      const hadProbe = Boolean(armedState?.probe);
      if (!wasArmed && !checks) return;
      disarm();
      if (
        hadProbe &&
        !playing() &&
        (why === "pause button" || why === "pagehide" || why === "unmount")
      ) {
        stopSensor?.();
      }
      if (wasArmed) log(`system-pause: cancel (${why})`);
    },

    armed() {
      return armedState !== null;
    },

    armedAt() {
      return armedState?.at ?? 0;
    },
  };
}
