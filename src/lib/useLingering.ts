import { useEffect, useState } from "react";

/**
 * Keeps a popover mounted for `ms` after it closes, so it can play its closing
 * animation (.huda-corner-out). `shown`: render it; `closing`: it is on its way out.
 */
export function useLingering(open: boolean, ms = 260) {
  const [lingering, setLingering] = useState(false);
  useEffect(() => {
    if (open) {
      setLingering(true);
      return;
    }
    const t = setTimeout(() => setLingering(false), ms);
    return () => clearTimeout(t);
  }, [open, ms]);
  return { shown: open || lingering, closing: !open && lingering };
}

/**
 * Lines a .huda-corner-in/out popover's start shape up with its button: the
 * clip starts as a strip as wide as the button, straight under it, and grows
 * down-left from there (and folds back into it on close).
 */
export function setCornerOrigin(panel: HTMLElement | null, selector: string) {
  if (!panel) return;
  const btn = [...document.querySelectorAll<HTMLElement>(selector)].find((b) => b.offsetParent !== null);
  if (!btn) return;
  const p = panel.getBoundingClientRect();
  const b = btn.getBoundingClientRect();
  const clamp = (v: number) => Math.max(0, Math.min(p.width - 24, v));
  panel.style.setProperty("--co-l", `${clamp(b.left - p.left)}px`);
  panel.style.setProperty("--co-r", `${clamp(p.right - b.right)}px`);
}
