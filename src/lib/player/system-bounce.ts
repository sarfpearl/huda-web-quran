/**
 * Pure guard rejecting rapid system bounce-backs (on iOS 27 a phone call can
 * send a system `play` media action and flip the AudioContext call sensor back
 * to "running" within tens to hundreds of ms while the call is still active).
 */

export const SYSTEM_BOUNCE_MS = 1000;

export function isSystemBounce(since: number, now: number): boolean {
  return since > 0 && now - since >= 0 && now - since < SYSTEM_BOUNCE_MS;
}
