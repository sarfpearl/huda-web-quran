/**
 * Detects phone-call audio interruptions on iOS 27 where
 * navigator.audioSession.state is undefined, using an unconnected AudioContext.
 * WebKit moves it to "interrupted" during a call, then "running" if playback
 * may resume or "suspended" if not (another app's audio).
 */

export interface AudioContextLike {
  state: string;
  currentTime?: number;
  resume: () => Promise<void>;
  suspend: () => Promise<void>;
  close: () => Promise<void>;
  onstatechange: (() => void) | null;
}

export interface CallSensorOptions {
  create: () => AudioContextLike | null;
  onInterrupted: () => void;
  onOver: (mayResume: boolean) => void;
  mayTakeBack?: () => boolean;
  onLost?: () => void;
  log?: (msg: string) => void;
}

export interface CallSensor {
  start: () => void;
  stop: () => void;
  state: () => string | undefined;
  clock: () => number | undefined;
  close: () => void;
}

export function createCallSensor(opts: CallSensorOptions): CallSensor {
  const { create, onInterrupted, onOver, mayTakeBack, onLost, log } = opts;
  const canTakeBack = () => mayTakeBack?.() ?? true;
  let ctx: AudioContextLike | null = null;
  let prevState: string | undefined;
  let ignoreState: "running" | "suspended" | null = null;
  let wantRunning = false;
  let closed = false;

  const resumeContext = () => {
    if (!ctx || closed || ctx.state !== "suspended") return;
    ignoreState = "running";
    try {
      ctx.resume().catch(() => {
        if (ignoreState === "running") ignoreState = null;
      });
    } catch {
      if (ignoreState === "running") ignoreState = null;
    }
  };

  const handleStateChange = () => {
    if (!ctx) return;
    const next = ctx.state;
    const prev = prevState;
    prevState = next;
    log?.(`call-sensor: ${prev} -> ${next}`);

    // Ignore state changes caused by our own suspend/resume (never ignore
    // leaving "interrupted", which always comes from the OS).
    if (ignoreState !== null && next === ignoreState && prev !== "interrupted") {
      ignoreState = null;
      // If start() ran while an earlier suspend() was still in flight, bring
      // the sensor back up as soon as that suspend lands.
      if (next === "suspended" && wantRunning && canTakeBack()) resumeContext();
      return;
    }

    if (next === "interrupted" && prev !== "interrupted") {
      ignoreState = null;
      onInterrupted();
      return;
    }

    if (prev === "interrupted" && next !== "interrupted") {
      ignoreState = null;
      onOver(next === "running");
      // Keep the sensor armed if start() was called while interrupted.
      if (next === "suspended" && wantRunning && canTakeBack()) resumeContext();
      return;
    }

    if (next === "suspended") {
      if (prev === "running") onLost?.();
      if (wantRunning && canTakeBack()) resumeContext();
    }
  };

  return {
    start() {
      if (closed) return;
      wantRunning = true;
      if (!ctx) {
        try {
          ctx = create();
        } catch {
          ctx = null;
        }
        if (!ctx) return;
        prevState = ctx.state;
        ctx.onstatechange = handleStateChange;
      }
      resumeContext();
    },
    stop() {
      wantRunning = false;
      if (!ctx || closed) return;
      // Never suspend during an interruption or we would mask the OS resume signal.
      if (ctx.state === "interrupted" || ctx.state === "suspended") return;
      ignoreState = "suspended";
      try {
        ctx.suspend().catch(() => {
          if (ignoreState === "suspended") ignoreState = null;
        });
      } catch {
        if (ignoreState === "suspended") ignoreState = null;
      }
    },
    state() {
      return ctx?.state;
    },
    clock() {
      return ctx?.currentTime;
    },
    close() {
      closed = true;
      wantRunning = false;
      if (!ctx) return;
      const old = ctx;
      ctx = null;
      prevState = undefined;
      ignoreState = null;
      try {
        old.onstatechange = null;
        old.close().catch(() => {});
      } catch {
        /* ignore */
      }
    },
  };
}
