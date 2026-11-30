"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteIcon } from "@/components/site/icons";
import { TranslateIcon } from "@/components/ui/Icon";
import { useSiteLang } from "@/lib/site/lang";
import type { MeaningLang } from "./reading";

/*
 * The meaning language as one dropdown (owner, 2026-11-25): the button shows
 * the language in use; the list holds every language, Tamil and English
 * first, with a search box.
 */

const FIRST = ["ta", "en"];

const COPY = {
  en: { search: "Search languages", none: "No language matches", off: "Meaning off", show: "Show the meaning", showOn: "Under every ayah", showOff: "Off — only the Arabic" },
  ta: { search: "மொழியைத் தேடுக", none: "எந்த மொழியும் பொருந்தவில்லை", off: "பொருள் இல்லை", show: "பொருளைக் காட்டு", showOn: "ஒவ்வொரு ஆயத்தின் கீழும்", showOff: "இல்லை — அரபி மட்டும்" },
};

/** Meaning on or off in ayah mode — one choice for every reading page, remembered per viewer. */
const MEANING_KEY = "huda-site-meaning";
const MEANING_EVENT = "huda-site-meaning";
export function useMeaningOn(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => {
      try {
        setOn(localStorage.getItem(MEANING_KEY) !== "off");
      } catch {}
    };
    read();
    window.addEventListener(MEANING_EVENT, read);
    return () => window.removeEventListener(MEANING_EVENT, read);
  }, []);
  const set = useCallback((v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(MEANING_KEY, v ? "on" : "off");
    } catch {}
    window.dispatchEvent(new Event(MEANING_EVENT));
  }, []);
  return [on, set];
}

const PANEL_TOOLBAR = "left-4 right-4 top-[calc(100%+8px)] sm:left-auto sm:right-6 sm:w-[340px] lg:right-8";

/** `panel`: where the list opens, relative to the nearest positioned box (default: under a reader toolbar, at its right). */
/** The search field: a pill with its icon, and a clear button once something is typed. */
export function SearchBox({ value, onChange, placeholder, inputRef, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; inputRef?: React.RefObject<HTMLInputElement | null>; className?: string }) {
  const { lang: site } = useSiteLang();
  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7a817d]">
          <SiteIcon name="search" size={17} />
        </span>
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className={`h-11 w-full appearance-none rounded-full border border-sand-200 bg-sand-50 pl-10 pr-10 font-[inherit] text-[14px] text-primary-900 outline-none placeholder:text-[#8a918d] focus:border-[#aed7c1] focus:bg-white focus-visible:ring-2 focus-visible:ring-[#aed7c1]/60 [&::-webkit-search-cancel-button]:hidden ${site === "ta" ? "font-site-tamil" : ""}`}
        />
        {value && (
          <button type="button" onClick={() => onChange("")} aria-label={site === "ta" ? "அழி" : "Clear"} data-tip={site === "ta" ? "அழி" : "Clear"} data-tip-align="end" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[#5a625e] hover:bg-sand-100">
            <SiteIcon name="close" size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

/** A switch (on / off), the app's look. */
export function Switch({ on, label }: { on: boolean; label?: string }) {
  return (
    <span aria-hidden={label ? undefined : true} className={`relative inline-flex h-7 w-12 flex-none items-center rounded-full transition-colors ${on ? "bg-primary-700" : "bg-sand-300"}`}>
      <span className={`absolute h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : "translate-x-1"}`} />
    </span>
  );
}

/**
 * The meaning switch (a row of its own, not a language) and the language list
 * with its search box. In the toolbar's dropdown and the phone settings sheet.
 */
export function LangList({ langs, value, onPick, label, autoFocus = false, listClass = "", withSwitch = true }: { langs: MeaningLang[]; value: string; onPick: (id: string) => void; label: string; autoFocus?: boolean; listClass?: string; withSwitch?: boolean }) {
  const { lang: site } = useSiteLang();
  const [meaningOn, setMeaningOn] = useMeaningOn();
  const c = COPY[site === "ta" ? "ta" : "en"];
  const font = site === "ta" ? "font-site-tamil" : "";
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus && window.matchMedia("(hover: hover)").matches) input.current?.focus();
  }, [autoFocus]);
  const ordered = useMemo(() => [...FIRST.map((id) => langs.find((l) => l.id === id)).filter((l): l is MeaningLang => !!l), ...langs.filter((l) => !FIRST.includes(l.id))], [langs]);
  const query = q.trim().toLowerCase();
  const list = query ? ordered.filter((l) => l.label.toLowerCase().includes(query) || l.name.toLowerCase().includes(query) || l.id === query) : ordered;
  return (
    <div className="flex min-h-0 flex-col">
      {/* On / off: a switch, set apart from the languages below it. */}
      {withSwitch && (
      <button
        type="button"
        role="switch"
        aria-checked={meaningOn}
        onClick={() => setMeaningOn(!meaningOn)}
        className={`m-2 flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 text-left font-[inherit] ${font} ${meaningOn ? "border-[#aed7c1] bg-[#eef6f1]" : "border-sand-300 bg-sand-100"}`}
      >
        <span className="flex items-center gap-2.5">
          <TranslateIcon width={20} height={20} slashed={!meaningOn} className="flex-none text-primary-700" />
          <span className="flex flex-col">
            <span className="text-sm font-semibold text-primary-900">{c.show}</span>
            <span className="text-xs text-[#5a625e]">{meaningOn ? c.showOn : c.showOff}</span>
          </span>
        </span>
        <Switch on={meaningOn} />
      </button>
      )}
      <div className={`flex min-h-0 flex-col transition-opacity ${withSwitch ? "border-t border-sand-100" : ""} ${meaningOn || !withSwitch ? "" : "opacity-55"}`}>
        {/* A short list (a Juz page: Tamil, English) needs no search. */}
        {langs.length > 6 && <SearchBox value={q} onChange={setQ} placeholder={c.search} inputRef={input} className={withSwitch ? "p-2" : "px-4 pb-2 pt-1"} />}
        <ul role="listbox" aria-label={label} className={`m-0 list-none overflow-y-auto ${withSwitch ? "px-2 pb-2" : "px-1 pb-2"} ${listClass}`}>
          {list.map((l) => {
            const on = l.id === value;
            return (
              <li key={l.id} role="option" aria-selected={on}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(l.id);
                    setMeaningOn(true);
                  }}
                  className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-0 px-3 text-left font-[inherit] text-sm ${on ? "bg-[#eef6f1] font-semibold text-primary-700" : "bg-transparent text-primary-900 hover:bg-sand-50"}`}
                >
                  <span lang={l.id} dir={l.dir} style={l.font ? { fontFamily: l.font } : undefined}>
                    {l.label}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-[#5a625e]">
                    {l.name}
                    {on && <SiteIcon name="check" size={15} />}
                  </span>
                </button>
              </li>
            );
          })}
          {list.length === 0 && <li className={`px-3 py-4 text-center text-sm text-[#5a625e] ${font}`}>{c.none}</li>}
        </ul>
      </div>
    </div>
  );
}

/** The toolbar's meaning-language button and its dropdown. */
export function LangPicker({ langs, value, onPick, label, className = "", panel = PANEL_TOOLBAR }: { langs: MeaningLang[]; value: string; onPick: (id: string) => void; label: string; className?: string; panel?: string }) {
  const { lang: site } = useSiteLang();
  const [meaningOn] = useMeaningOn();
  const c = COPY[site === "ta" ? "ta" : "en"];
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const cur = langs.find((l) => l.id === value) ?? langs[0];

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
    <div ref={box} className={`flex-none ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${meaningOn ? cur.name : c.off}`}
        data-tip={label}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 max-w-[132px] cursor-pointer items-center gap-2 rounded-xl border border-sand-300 bg-sand-50 pl-3 pr-2.5 font-[inherit] text-sm font-medium text-primary-900 sm:max-w-[170px]"
      >
        {/* The one language icon used across the site and the app (SiteNav, the app header). */}
        <TranslateIcon width={18} height={18} slashed={!meaningOn} className="flex-none text-primary-700" />
        {meaningOn ? (
          <span lang={cur.id} className="truncate sm:max-[899px]:sr-only" style={cur.font ? { fontFamily: cur.font } : undefined}>
            {cur.label}
          </span>
        ) : (
          <span className={`truncate max-[899px]:sr-only ${site === "ta" ? "font-site-tamil" : ""}`}>{c.off}</span>
        )}
        <SiteIcon name="chevronDown" size={16} />
      </button>
      {open && (
        <div className={`absolute z-50 flex max-h-[min(70vh,560px)] flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white text-primary-900 shadow-[0_18px_40px_rgba(8,27,22,.24)] ${panel}`}>
          <LangList
            langs={langs}
            value={value}
            onPick={(id) => {
              onPick(id);
              setOpen(false);
            }}
            label={label}
            autoFocus
          />
        </div>
      )}
    </div>
  );
}
