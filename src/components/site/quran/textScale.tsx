"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SiteIcon } from "@/components/site/icons";
import { useSiteLang } from "@/lib/site/lang";

/*
 * Text size on the reading pages (owner, 2026-11-26: older readers too). The
 * Arabic and the meaning sizes are multiplied by `--rs` (set on the reader's
 * <main>); the default is a step up from the old size, and the visitor can
 * pick smaller or larger in the settings. One choice for every reading page.
 */

export const TEXT_SCALES = [1, 1.15, 1.3, 1.5] as const;
const DEFAULT = 1.15;
const KEY = "huda-site-text-scale";
const EVENT = "huda-site-text-scale";

export function useTextScale(): [number, (v: number) => void] {
  const [v, setV] = useState<number>(DEFAULT);
  useEffect(() => {
    const read = () => {
      try {
        const n = Number(localStorage.getItem(KEY));
        setV((TEXT_SCALES as readonly number[]).includes(n) ? n : DEFAULT);
      } catch {}
    };
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  const set = useCallback((n: number) => {
    setV(n);
    try {
      localStorage.setItem(KEY, String(n));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [v, set];
}

/** The CSS variable for a reader's <main>. */
export const scaleStyle = (v: number) => ({ "--rs": String(v) }) as React.CSSProperties;

const COPY = {
  en: { label: "Text size", names: ["Small", "Medium", "Large", "Extra large"] },
  ta: { label: "எழுத்து அளவு", names: ["சிறியது", "நடுத்தரம்", "பெரியது", "மிகப் பெரியது"] },
};
export const textSizeLabel = (ta: boolean) => COPY[ta ? "ta" : "en"].label;

/** Four "A"s, each a size bigger: the pick. */
export function TextSizeControl({ stretch = false }: { stretch?: boolean }) {
  const { lang } = useSiteLang();
  const c = COPY[lang === "ta" ? "ta" : "en"];
  const [v, set] = useTextScale();
  return (
    <div role="radiogroup" aria-label={c.label} className={`flex gap-1 rounded-full border border-sand-200 bg-sand-50 p-1 ${stretch ? "w-full" : "flex-none"}`}>
      {TEXT_SCALES.map((s, i) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={v === s}
          aria-label={c.names[i]}
          data-tip={stretch ? undefined : c.names[i]}
          onClick={() => set(s)}
          className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border-0 font-[inherit] font-semibold leading-none ${stretch ? "flex-1" : ""} ${v === s ? "bg-primary-700 text-white" : "bg-transparent text-primary-700 hover:bg-[#eef6f1]"}`}
          style={{ fontSize: `${13 + i * 3}px` }}
        >
          A
        </button>
      ))}
    </div>
  );
}

/** The toolbar's button (wider screens): "Aa", opening the four sizes. */
export function TextSizeButton({ className = "" }: { className?: string }) {
  const { lang } = useSiteLang();
  const c = COPY[lang === "ta" ? "ta" : "en"];
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className={`relative flex-none ${className}`}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={c.label}
        data-tip={c.label}
        onClick={() => setOpen((o) => !o)}
        className="inline-grid h-11 w-11 cursor-pointer place-items-center rounded-xl border border-sand-300 bg-sand-50 text-primary-900"
      >
        <SiteIcon name="textSize" size={19} />
      </button>
      {open && (
        <div role="dialog" aria-label={c.label} className="absolute right-0 top-[calc(100%+8px)] z-50 rounded-2xl border border-sand-200 bg-white p-3 shadow-[0_18px_40px_rgba(8,27,22,.24)]">
          <p className={`m-0 mb-2 px-1 text-xs font-semibold text-[#5a625e] ${lang === "ta" ? "font-site-tamil" : ""}`}>{c.label}</p>
          <TextSizeControl />
        </div>
      )}
    </div>
  );
}
