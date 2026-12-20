"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * The app's rule (owner, 2026-11-25): whichever language is being read aloud
 * is the larger one. While a demo's meaning is spoken the Arabic steps down
 * (READ_DOWN) and the meaning steps up (READ_UP); when the recitation is back,
 * every size returns to the demo's own default. Same ratios as the app's
 * CenterVerseDisplay fit.
 */
export const READ_DOWN = 0.78;
export const READ_UP = 1.25;

/**
 * Scales the font size of its one child (GlyphAyah / MeaningLine) by `k`,
 * eased. The child keeps its own size classes; this only writes an inline
 * font-size while k ≠ 1. display:contents keeps grid / flex layout as it was.
 */
export function ReadEmphasis({ k, children }: { k: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const kRef = useRef(k);
  kRef.current = k;

  const apply = (animate: boolean) => {
    const el = ref.current?.firstElementChild as HTMLElement | null;
    if (!el) return;
    if (!el.style.transition) el.dataset.readEmph = "1";
    if (el.dataset.readEmph) el.style.transition = animate ? "font-size .4s ease" : "none";
    // The child's own inline size (some demos set font-size in style, not a
    // class): kept once, read as the default and put back afterwards.
    if (el.dataset.readOwn === undefined) el.dataset.readOwn = el.style.fontSize;
    const own = el.dataset.readOwn;
    if (kRef.current === 1) {
      el.style.fontSize = own;
      return;
    }
    // Read the default size (the child's classes / own style) without the scale.
    const prev = el.style.fontSize;
    el.style.fontSize = own;
    const base = parseFloat(getComputedStyle(el).fontSize);
    if (animate && prev) el.style.fontSize = prev;
    // Force the start value to commit so the change eases.
    void el.offsetWidth;
    el.style.fontSize = `${(base * kRef.current).toFixed(2)}px`;
  };

  useLayoutEffect(() => apply(true), [k]);
  useEffect(() => {
    // Sizes in vw / cqi change with the screen: re-read the default.
    const onResize = () => kRef.current !== 1 && apply(false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div ref={ref} style={{ display: "contents" }}>
      {children}
    </div>
  );
}
