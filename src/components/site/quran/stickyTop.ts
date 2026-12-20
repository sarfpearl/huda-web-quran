"use client";

import { useEffect, useState } from "react";

/*
 * The height of SiteNav once it is stuck (fixed at the top after the visitor
 * scrolls past it): a toolbar that sticks under it uses this as its `top`.
 * Measured, because the nav's height changes with the width and language.
 */
const FALLBACK = 105;

function stuckNav(): HTMLElement | null {
  return document.querySelector<HTMLElement>("div.fixed.inset-x-0.top-0.z-50");
}

export function navBottom(): number {
  const el = stuckNav();
  return el ? Math.round(el.getBoundingClientRect().bottom) : FALLBACK;
}

export function useStuckNavHeight(): number {
  const [h, setH] = useState(FALLBACK);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = stuckNav();
        // The open phone menu makes the bar full height: keep the last value.
        if (el && el.offsetHeight < 200) setH(Math.floor(el.getBoundingClientRect().height) - 1);
      });
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);
  return h;
}

/** Jump straight to an element (no smooth scroll), clear of the stuck nav and `extra` px of sticky toolbar. */
export function jumpTo(el: Element, extra = 0) {
  const nav = stuckNav() ? navBottom() : FALLBACK;
  const y = el.getBoundingClientRect().top + window.scrollY - nav - extra - 12;
  window.scrollTo({ top: Math.max(0, y), behavior: "instant" as ScrollBehavior });
}

/** An element's height, kept current (a sticky toolbar's, to stack a sticky sidebar under it). */
export function useHeight(ref: React.RefObject<HTMLElement | null>): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setH(el.offsetHeight);
    read();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [ref]);
  return h;
}

/** Glide to an element (auto scroll), clear of the stuck nav and `extra` px of sticky toolbar. */
export function scrollToSmooth(el: Element, extra = 0) {
  const nav = stuckNav() ? navBottom() : FALLBACK;
  const y = el.getBoundingClientRect().top + window.scrollY - nav - extra - 16;
  window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
}
