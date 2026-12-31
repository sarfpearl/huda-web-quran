/**
 * Pure decision function for which <audio> elements should be muted so iOS
 * WebKit's lock screen only ever follows the active element (or the hold),
 * never a paused/preloaded standby clip.
 * When the page hides (lock), WebKit's MediaElementSession::visibilityChanged
 * interrupts any element that is not playing audible audio (paused, muted, or
 * volume 0). So the hold must never be muted while playing — its +1/0 samples
 * are inaudible, and the media session supplies the lock screen clock.
 */

export interface LockElementState {
  id: string;
  /** True for the five real elements (meaning A/B, prelude, main A/B); false for the hold. */
  isRealClip: boolean;
  /** True when the element is really sounding (!paused && !ended && readyState >= 3, past `playing`, not in `waiting`). */
  sounding: boolean;
  /** True for the single active element (meaning if active, else prelude if active, else main). */
  isActive: boolean;
  /** True while playing SILENT_WAV to unlock inside a user gesture. */
  isUnlocking: boolean;
}

/**
 * Returns desired `muted` per element id. Elements still unlocking are omitted
 * so their mute flag stays untouched until the unlock play finishes.
 */
export function computeLockMuted(
  elements: readonly LockElementState[],
  userMuted: boolean,
): Record<string, boolean> {
  const result: Record<string, boolean> = {};

  for (const el of elements) {
    if (el.isUnlocking) continue;

    if (!el.isRealClip) {
      // Never mute the hold: iOS interrupts a muted playing element on lock,
      // which our hold onPause treats as a call and stops playback.
      result[el.id] = false;
      continue;
    }

    result[el.id] = el.isActive ? userMuted : true;
  }

  return result;
}
