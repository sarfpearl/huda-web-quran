/**
 * Pure guard deciding whether a lock-screen / headset Media Session action
 * should be ignored after a phone-call interruption.
 *
 * After a call interrupts recitation, nothing from the lock screen may restart
 * playback (`play`, `seekbackward`, `seekforward`, `seekto`, `previoustrack`,
 * `nexttrack`); only opening the app and pressing Play resumes. Normal
 * lock-screen pause/play/seek keep working when there was no call.
 */

import { isSystemBounce } from "./system-bounce";

export type GuardedMediaAction =
  | "play"
  | "seekbackward"
  | "seekforward"
  | "seekto"
  | "previoustrack"
  | "nexttrack";

export type LockScreenBlockReason =
  | "after-call"
  | "in-call"
  | "interrupted"
  | "sys-bounce"
  | "call-bounce";

export interface LockScreenActionInput {
  action: GuardedMediaAction;
  now: number;
  callLocked: boolean;
  inCall: boolean;
  interrupted: boolean;
  sysPauseAt: number;
  callStopAt: number;
}

export function lockScreenBlockReason(
  input: LockScreenActionInput,
): LockScreenBlockReason | null {
  const { action, now, callLocked, inCall, interrupted, sysPauseAt, callStopAt } = input;

  if (callLocked) return "after-call";
  if (inCall) return "in-call";
  if (interrupted) return "interrupted";

  const isPlayOrSeek =
    action === "play" ||
    action === "seekbackward" ||
    action === "seekforward" ||
    action === "seekto";

  if (isPlayOrSeek) {
    if (isSystemBounce(sysPauseAt, now)) return "sys-bounce";
    if (isSystemBounce(callStopAt, now)) return "call-bounce";
  }

  return null;
}

export function formatLockScreenBlock(
  reason: LockScreenBlockReason,
  now: number,
  sysPauseAt: number,
  callStopAt: number,
): string {
  switch (reason) {
    case "after-call":
      return "after a call, waits for in-app Play";
    case "in-call":
      return "during a call";
    case "interrupted":
      return "audio interrupted";
    case "sys-bounce":
      return `${now - sysPauseAt}ms after system pause`;
    case "call-bounce":
      return `${now - callStopAt}ms after call stop`;
  }
}
