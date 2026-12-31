/**
 * Pure controller that leaves one active `<audio>` element unpaused when iOS
 * interrupts playback on a locked iPhone (without `audioSession.state`), so
 * WebKit does not mark the element as paused-by-us and can restart it after
 * the interruption ends.
 */

export const LEAVE_TO_IOS_WAIT_MS = 400;
export const LEAVE_TO_IOS_MEDIA_PAUSE_GRACE_MS = 1500;

export interface LeaveableAudio {
  readonly paused: boolean;
  pause: () => void;
}

export type LeaveToIosForcePauseSource = "button" | "media-pause" | "pagehide" | "unmount";

export interface LeaveToIosDeps<El extends LeaveableAudio = LeaveableAudio, TimerId = unknown> {
  now: () => number;
  setTimer: (fn: () => void, ms: number) => TimerId;
  clearTimer: (id: TimerId) => void;
  log: (msg: string) => void;
  describe?: (el: El) => string;
}

export interface LeaveToIosController<El extends LeaveableAudio = LeaveableAudio> {
  leave: (el: El) => void;
  isWaiting: (el: El | null | undefined) => boolean;
  isLeft: (el: El | null | undefined) => boolean;
  forcePause: (source: LeaveToIosForcePauseSource) => boolean;
  forget: () => void;
}

export function createLeaveToIosController<
  El extends LeaveableAudio = LeaveableAudio,
  TimerId = unknown,
>(deps: LeaveToIosDeps<El, TimerId>): LeaveToIosController<El> {
  const { now, setTimer, clearTimer, log, describe } = deps;

  let leftEl: El | null = null;
  let leftAt = 0;
  let waiting = false;
  let timer: TimerId | null = null;

  const label = (el: El) => (describe ? describe(el) : "audio");

  const clearWaitTimer = () => {
    if (timer !== null) {
      const id = timer;
      timer = null;
      clearTimer(id);
    }
    waiting = false;
  };

  const reset = () => {
    clearWaitTimer();
    leftEl = null;
    leftAt = 0;
  };

  return {
    leave(el) {
      clearWaitTimer();
      leftEl = el;
      leftAt = now();
      waiting = true;
      log(`leave-to-ios: left ${label(el)}`);
      let id!: TimerId;
      id = setTimer(() => {
        if (!waiting || leftEl !== el || timer !== id) return;
        timer = null;
        waiting = false;
        if (!el.paused) {
          leftEl = null;
          leftAt = 0;
          log("leave-to-ios: iOS did not pause it -> paused by us");
          el.pause();
        } else {
          log("leave-to-ios: iOS paused it");
        }
      }, LEAVE_TO_IOS_WAIT_MS);
      timer = id;
    },

    isWaiting(el) {
      return Boolean(el && leftEl === el && waiting);
    },

    isLeft(el) {
      return Boolean(el && leftEl === el);
    },

    forcePause(source) {
      const el = leftEl;
      if (!el) return false;
      if (source === "media-pause" && now() - leftAt <= LEAVE_TO_IOS_MEDIA_PAUSE_GRACE_MS) {
        return false;
      }
      reset();
      log(`leave-to-ios: force pause (${source}) -> ${label(el)}`);
      el.pause();
      return true;
    },

    forget() {
      if (!leftEl && timer === null) return;
      reset();
    },
  };
}
