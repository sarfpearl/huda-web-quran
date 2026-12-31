/**
 * Light haptic tick for player controls.
 *
 * - Android / Chrome: navigator.vibrate.
 * - iOS Safari (18+): no vibrate API, but toggling a native `<input switch>`
 *   via its label plays the system haptic — we keep one hidden and click it.
 * - Desktop: no-op.
 *
 * Call from inside a user-gesture handler (click / input) so iOS honours it.
 */
let iosSwitchLabel: HTMLLabelElement | null = null;

function getIosSwitch(): HTMLLabelElement | null {
  if (typeof document === "undefined") return null;
  if (iosSwitchLabel?.isConnected) return iosSwitchLabel;
  const label = document.createElement("label");
  label.setAttribute("aria-hidden", "true");
  label.setAttribute("data-haptic-switch", "");
  label.style.cssText = "position:fixed;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none;left:-9999px;";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  label.appendChild(input);
  document.body.appendChild(label);
  iosSwitchLabel = label;
  return label;
}

/** Whether the client is running on an iPhone, iPad, or iPod (including iPadOS desktop UA). */
export function isIOSDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iP(hone|ad|od)/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Calls this close together are one tap (tapHaptics.ts + the button's own). */
const SAME_TAP_MS = 40;
let lastTickAt = -Infinity;

export function haptic(durationMs = 10) {
  if (typeof navigator === "undefined") return;
  const now = performance.now();
  if (now - lastTickAt < SAME_TAP_MS) return;
  lastTickAt = now;
  try {
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(durationMs);
      return;
    }
  } catch {
    /* fall through */
  }
  if (isIOSDevice()) getIosSwitch()?.click();
}
