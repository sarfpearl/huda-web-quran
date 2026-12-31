/**
 * Pure helpers for the verse display's fit loop and scroll-edge fades.
 */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Numeric compare for CSS px strings within `tol` ("" counts as 0).
 * Owner, 2026-12-29: avoids re-gliding when the browser rounds "-58.739999999999995px" to "-58.74px".
 */
export function samePx(a: string, b: string, tol = 0.1): boolean {
  const na = a ? parseFloat(a) : 0;
  const nb = b ? parseFloat(b) : 0;
  if (Number.isNaN(na) || Number.isNaN(nb)) return a === b;
  return Math.abs(na - nb) <= tol;
}

/**
 * Top/bottom fade sizes (whole px) for a scrollable pane: no fade at an edge
 * already reached, growing smoothly up to `size` as it scrolls away.
 * Owner, 2026-12-29: keeps the first line clear at scrollTop 0.
 */
export function edgeFade(
  scrollTop: number,
  maxScroll: number,
  size = 16
): { top: number; bottom: number } {
  return {
    top: Math.round(clamp(scrollTop, 0, size)),
    bottom: Math.round(clamp(maxScroll - scrollTop, 0, size)),
  };
}
