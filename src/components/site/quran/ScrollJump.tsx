"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SiteIcon } from "@/components/site/icons";
import { useSiteLang } from "@/lib/site/lang";
import { navBottom } from "./stickyTop";

/*
 * Moving through a long reading page (owner, 2026-11-27): a whole Surah or Juz
 * in reading mode is a long way back up by hand. A slim strip on the left edge:
 * ⤒ to the top, ⌃ / ⌄ one screen, ⤓ to the bottom.
 */

const COPY = {
  en: { top: "Go to top", bottom: "Go to bottom", up: "One screen up", down: "One screen down", label: "Move through the page" },
  ta: { top: "முதலுக்குச் செல்", bottom: "கடைசிக்குச் செல்", up: "ஒரு திரை மேலே", down: "ஒரு திரை கீழே", label: "பக்கத்தில் நகர" },
};

/** Arrow to a line: all the way to the top (⤒) or the bottom (⤓). Hugeicons' stroke style. */
function ToEdge({ down = false }: { down?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={down ? "rotate-180" : undefined}>
      <path d="M5 4h14" />
      <path d="M12 20V9" />
      <path d="M7.5 13 12 8.5l4.5 4.5" />
    </svg>
  );
}

/** The `area` element's top / bottom as page scroll positions (its scroll-margin-top keeps it clear of the sticky bars). */
function areaSpan(el: Element) {
  const r = el.getBoundingClientRect();
  const m = parseFloat(getComputedStyle(el).scrollMarginTop) || navBottom() + 12;
  const top = Math.max(0, Math.round(r.top + window.scrollY - m));
  const end = Math.max(top, Math.round(r.bottom + window.scrollY - window.innerHeight + 16));
  return { top, end };
}

/**
 * `area` (a CSS selector): only inside that part of the page (owner 2026-11-27,
 * famous-ayah pages: from the first ayah to the end of the last one with its
 * meaning). The tab shows only while it is on screen, and the buttons move
 * within it. Without `area`: the whole page.
 */
/**
 * The sidebar slot, if this is a desktop (a mouse) and the stuck sidebar leaves
 * room under its cards for the row of buttons; else null (the left-edge strip).
 */
const desktop = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/**
 * A phone turned on its side with its top (camera) to the left: iOS window.orientation 90,
 * else the Screen Orientation angle 90.
 */
function cameraLeft(): boolean {
  const w = window as Window & { orientation?: number };
  const a = typeof w.orientation === "number" ? w.orientation : screen.orientation?.angle;
  return a === 90;
}

function sidebarSlot(): HTMLElement | null {
  const slot = document.querySelector<HTMLElement>("[data-scroll-slot]");
  const aside = slot?.parentElement;
  if (!slot || !aside || !slot.offsetParent || !desktop()) return null;
  if (getComputedStyle(aside).position !== "sticky") return null;
  // Where the slot sits once the sidebar is stuck: its sticky top + its place in the sidebar.
  const stuckTop = (parseFloat(aside.style.top) || 0) + slot.getBoundingClientRect().top - aside.getBoundingClientRect().top;
  return stuckTop + 56 <= window.innerHeight - 24 ? slot : null;
}

export function ScrollJump({ area }: { area?: string } = {}) {
  const { lang } = useSiteLang();
  const c = COPY[lang === "ta" ? "ta" : "en"];
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  /** Desktop: the reading sidebar's slot, when the buttons fit under its cards (owner 2026-11-27). */
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  /** Desktop without a sidebar (Juz): a standing column just right of the ayat, at this x. */
  const [floatX, setFloatX] = useState<number | null>(null);
  /** Phones on their side: the strip goes to the charging-port side, away from the camera / Dynamic Island. */
  const [side, setSide] = useState<"left" | "right">("left");
  useEffect(() => {
    setMounted(true);
    let raf = 0;
    const read = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const el = area ? document.querySelector(area) : null;
        if (el) {
          const { top, end } = areaSpan(el);
          // Taller than a screen, and the reader is inside it.
          setShown(end - top > 40 && y > top - 120 && y < end + 120);
          setAtTop(y <= top + 8);
          setAtEnd(y >= end - 8);
        } else {
          const max = document.documentElement.scrollHeight - window.innerHeight;
          setShown(y > 200 && max > window.innerHeight * 2);
          setAtTop(y < 8);
          setAtEnd(max - y < 8);
        }
        const sl = sidebarSlot();
        setSlot(sl);
        const col = document.querySelector("[data-read-col]");
        const hasAside = !!document.querySelector<HTMLElement>("[data-scroll-slot]")?.offsetParent;
        const right = col ? col.getBoundingClientRect().right : 0;
        setFloatX(!sl && !hasAside && col && desktop() && window.innerWidth - right >= 64 ? Math.round(right + 16) : null);
        setSide(cameraLeft() ? "right" : "left");
      });
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    window.addEventListener("orientationchange", read);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      window.removeEventListener("orientationchange", read);
    };
  }, [area]);
  if (!mounted || !shown) return null;
  // To an edge straight away (a glide over a whole Surah takes long), and to the
  // bottom again while the lazy Arabic on the way grows the page.
  const areaEl = () => (area ? document.querySelector(area) : null);
  const edge = (end: boolean) => {
    const el = areaEl();
    // Within an area the edges are measured again on each try, as the Arabic above them loads.
    const to = el
      ? () => {
          const s = areaSpan(el);
          window.scrollTo({ top: end ? s.end : s.top, behavior: "instant" as ScrollBehavior });
        }
      : () => window.scrollTo({ top: end ? document.documentElement.scrollHeight : 0, behavior: "instant" as ScrollBehavior });
    to();
    if (end || el) [150, 400, 800, 1400].forEach((ms) => window.setTimeout(to, ms));
  };
  // One screen, less the sticky bars and a line of overlap.
  const page = (dir: 1 | -1) => {
    const step = dir * Math.max(200, window.innerHeight - navBottom() - 80);
    const el = areaEl();
    if (!el) return window.scrollBy({ top: step, behavior: "smooth" });
    const { top, end } = areaSpan(el);
    window.scrollTo({ top: Math.min(end, Math.max(top, window.scrollY + step)), behavior: "smooth" });
  };
  const btn = "grid h-10 w-8 [&::after]:!left-[calc(100%+10px)] [&::after]:!top-1/2 [&::after]:![transform:translateY(-50%)] cursor-pointer place-items-center border-0 bg-transparent text-primary-700 hover:bg-[#eef6f1] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";
  // On the right edge the tip opens to the left of the strip.
  const btnR = btn.replace("[&::after]:!left-[calc(100%+10px)]", "[&::after]:!left-auto [&::after]:!right-[calc(100%+10px)]");
  const items: [string, () => void, boolean, React.ReactNode][] = [
    [c.top, () => edge(false), atTop, <ToEdge key="t" />],
    [c.up, () => page(-1), atTop, <SiteIcon key="u" name="chevronDown" size={18} className="rotate-180" />],
    [c.down, () => page(1), atEnd, <SiteIcon key="d" name="chevronDown" size={18} />],
    [c.bottom, () => edge(true), atEnd, <ToEdge key="b" down />],
  ];
  if (slot)
    return createPortal(
      // Desktop: a row under the sidebar's cards, moving with it.
      <div role="toolbar" aria-label={c.label} className="flex items-center justify-between gap-1 rounded-[22px] border border-sand-200 bg-white p-1.5">
        {items.map(([label, onClick, off, icon]) => (
          <button key={label} type="button" onClick={onClick} disabled={off} aria-label={label} data-tip={label} data-tip-pos="above" className="grid h-11 flex-1 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-primary-700 hover:bg-[#eef6f1] disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent">
            {icon}
          </button>
        ))}
      </div>,
      slot,
    );
  const rightSide = side === "right";
  return createPortal(
    // Phones and tablets: a slim strip stuck to the screen's edge, clear of the right-aligned Arabic
    // (owner 2026-11-27): the left edge, or the right one when the camera is on the left. It reaches
    // into the safe area, its buttons stay inside it. Desktop without a sidebar: a column beside the ayat.
    <div
      role="toolbar"
      aria-orientation="vertical"
      aria-label={c.label}
      style={
        floatX !== null
          ? { left: floatX }
          : rightSide
            ? { right: 0, paddingRight: "env(safe-area-inset-right)" }
            : { left: 0, paddingLeft: "env(safe-area-inset-left)" }
      }
      className={`fixed bottom-[max(24px,calc(env(safe-area-inset-bottom)+16px))] z-[65] flex flex-col border border-sand-200 bg-white/90 py-1 shadow-[0_6px_16px_rgba(15,46,37,.16)] backdrop-blur-sm ${
        floatX !== null ? "rounded-2xl" : rightSide ? "rounded-l-2xl border-r-0" : "rounded-r-2xl border-l-0"
      }`}
    >
      {items.map(([label, onClick, off, icon]) => (
        <button key={label} type="button" onClick={onClick} disabled={off} aria-label={label} data-tip={label} data-tip-align={rightSide && floatX === null ? "end" : undefined} className={rightSide && floatX === null ? btnR : btn}>
          {icon}
        </button>
      ))}
    </div>,
    document.body,
  );
}

/**
 * True once the reading area (the ayat, with their meanings) has scrolled up
 * past the sticky nav + toolbar: the reader pages then slide their toolbar away.
 */
export function usePastArea(area: React.RefObject<HTMLElement | null>, bar: React.RefObject<HTMLElement | null>, navH: number): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    let raf = 0;
    const read = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = area.current;
        if (el) setPast(el.getBoundingClientRect().bottom < navH + (bar.current?.offsetHeight ?? 0) + 80);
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
  }, [area, bar, navH]);
  return past;
}
