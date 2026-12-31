import { haptic } from "@/lib/haptics";

/** What counts as a button: anything pressed for an action, not plain text. */
const PRESSABLE =
  'button, a[href], summary, [role="button"], [role="switch"], [role="tab"], [role="radio"], [role="option"], [role^="menuitem"], input[type="checkbox"], input[type="radio"]';

/**
 * A light tick on every button (owner, 2026-12-31), from one listener, so a
 * new button has it without asking for it. A button that already calls
 * haptic() itself doesn't tick twice (haptic() joins calls close together).
 */
export function installTapHaptics(doc: Document): () => void {
  const onClick = (ev: MouseEvent) => {
    const el = ev.target instanceof Element ? ev.target.closest(PRESSABLE) : null;
    // (haptics.ts clicks its own hidden switch: that is the tick itself.)
    if (!el || el.closest("[data-haptic-switch]") || el.getAttribute("aria-disabled") === "true") return;
    haptic();
  };
  doc.addEventListener("click", onClick, true);
  return () => doc.removeEventListener("click", onClick, true);
}
