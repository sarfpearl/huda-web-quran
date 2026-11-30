"use client";

import { useEffect, useRef, useState } from "react";
import { SiteIcon } from "@/components/site/icons";
import { TranslateIcon } from "@/components/ui/Icon";
import { MEANING_LANG_OPTIONS, isSpokenMeaning, useMeaningLang } from "@/lib/site/meaningLang";

/*
 * A compact "Meaning in: …" pill beside a group of recited ayahs (owner
 * 2026-11-25: show visitors the meaning comes in many languages, right where
 * they read it). It is the same setting as the header's "Arabic translation"
 * list, so changing one changes both.
 */

const COPY = {
  en: { label: "Meaning in", tip: "Change the meaning language", spoken: "read aloud" },
  ta: { label: "பொருள்", tip: "பொருளின் மொழியை மாற்று", spoken: "குரலில்" },
};

export function MeaningLangPill({ lang }: { lang: "en" | "ta" }) {
  const t = COPY[lang];
  const [mlang, setMlang] = useMeaningLang();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cur = MEANING_LANG_OPTIONS.find((l) => l.id === mlang);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    // Bring the current language into view when the list opens.
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.scrollIntoView({ block: "nearest" });
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        data-tip={t.tip}
        onClick={() => setOpen((o) => !o)}
        className="box-border inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-sand-200 bg-white px-4 text-[14px] text-primary-900 hover:border-primary-300 hover:bg-[#eef6f1]"
      >
        {/* Same icon as the header language menu. */}
        <TranslateIcon width={18} height={18} className="flex-none text-primary-700" />
        <span className={`text-[#5a625e] ${lang === "ta" ? "font-site-tamil" : ""}`}>{t.label}:</span>
        <span dir={cur?.dir} className="whitespace-nowrap font-semibold" style={cur?.font ? { fontFamily: cur.font } : undefined}>
          {cur?.label ?? "English"}
        </span>
        <SiteIcon name="chevronDown" size={14} className={`flex-none text-primary-700 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t.label}
          className="absolute left-0 top-[calc(100%+6px)] z-40 flex max-h-[min(60vh,440px)] w-[min(320px,calc(100vw-32px))] flex-col gap-0.5 overflow-auto rounded-2xl border border-sand-200 bg-white p-2 text-primary-900 shadow-[0_18px_40px_rgba(8,27,22,.24)] sm:left-auto sm:right-0"
        >
          {MEANING_LANG_OPTIONS.map((l) => {
            const on = l.id === mlang;
            return (
              <button
                key={l.id}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                onClick={() => {
                  setMlang(l.id);
                  setOpen(false);
                }}
                className={`flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-left ${on ? "bg-primary-50 text-primary-700" : "hover:bg-sand-100"}`}
              >
                <span className="flex min-w-0 flex-col">
                  <span dir={l.dir} className="text-[15px]" style={l.font ? { fontFamily: l.font } : undefined}>{l.label}</span>
                  <span className="truncate text-[11px] font-normal text-[#8a918d]">{l.hint}</span>
                </span>
                {on ? (
                  <SiteIcon name="check" size={18} />
                ) : (
                  isSpokenMeaning(l.id) && <span className={`flex-none rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold text-[#a97c33] ${lang === "ta" ? "font-site-tamil" : ""}`}>{t.spoken}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
