"use client";

import { useEffect, useRef } from "react";
import { isTourActive } from "@/lib/tour/session";

/** In the tour: an opened panel left alone closes after this long. */
export const TOUR_IDLE_CLOSE_MS = 4000;

/**
 * An open popup closes itself after a spell of no interaction (owner,
 * 2026-11-01: a sheet left open and untouched should get out of the way). The
 * timer starts when it opens and is reset by any pointer, key, wheel, touch or
 * scroll activity; when it runs out with no activity, `onClose` fires.
 *
 * Listeners sit on the window in the capture phase, so activity anywhere —
 * inside the popup or on the scene behind it — counts as "still being used".
 * While a text field has focus (e.g. the search box tapped) it never closes:
 * the visitor is about to type (owner, 2026-11-13; the wait went 7 s → 16 s).
 */
const isEditing = () => {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)
    && !(el instanceof HTMLInputElement && ["range", "checkbox", "radio", "button"].includes(el.type));
};

export function useAutoCloseIdle(open: boolean, onClose: () => void, delayMs = 16000) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      // In the tap-to-try tour a panel the visitor opened closes sooner (owner,
      // 2026-12-13: 16 s felt too slow there); the step then starts over.
      timer = setTimeout(() => (isEditing() ? arm() : closeRef.current()), isTourActive() ? TOUR_IDLE_CLOSE_MS : delayMs);
    };
    arm();

    const events = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"] as const;
    const opts = { capture: true, passive: true } as const;
    events.forEach((e) => window.addEventListener(e, arm, opts));

    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, arm, opts));
    };
  }, [open, delayMs]);
}
