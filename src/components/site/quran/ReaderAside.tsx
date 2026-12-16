"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { FAMOUS_AYAT, famousAyahRef } from "@/lib/data/famousAyat";
import { QURAN_SURAHS } from "@/lib/data/quran";

/*
 * The reading pages' sidebar (famous ayat, the phone apps), from 901px wide.
 * It sticks under the nav and the page's sticky toolbar while the ayat scroll
 * (owner, 2026-11-26), instead of sliding up beneath them.
 */

export interface AsideItem {
  slug: string;
  name: string;
  tamil: string;
  ref: string;
  refTa: string;
}

const COPY = {
  en: { moreFamous: "More famous ayat", inSurah: "Famous ayat", phoneTitle: "HuDa on your phone", phoneBody: "Android and iOS apps are coming soon, in shā’ Allāh.", notify: "Get notified →" },
  ta: { moreFamous: "மேலும் பிரபல ஆயத்கள்", inSurah: "பிரபல ஆயத்கள்", phoneTitle: "உங்கள் தொலைபேசியில் HuDa", phoneBody: "Android, iOS செயலிகள் விரைவில் வருகின்றன, இன் ஷா அல்லாஹ்.", notify: "அறிவிப்பு பெறுங்கள் →" },
};

const item = (o: (typeof FAMOUS_AYAT)[number]): AsideItem => {
  const whole = o.from === 1 && o.to === QURAN_SURAHS[o.surah - 1].verses;
  return { slug: o.slug, name: o.name, tamil: o.tamil, ref: whole ? `Surah ${o.surah}` : famousAyahRef(o), refTa: whole ? `சூரா ${o.surah}` : famousAyahRef(o) };
};

/** A Surah page's list: that Surah's famous ayat first, then others, six in all. */
export function asideForSurah(surah: number, k = 6): AsideItem[] {
  const own = FAMOUS_AYAT.filter((o) => o.surah === surah);
  const rest = FAMOUS_AYAT.filter((o) => o.surah !== surah);
  // The others start after this Surah, so neighbouring pages don't all show the same few.
  const start = rest.findIndex((o) => o.surah > surah);
  const rotated = start > 0 ? [...rest.slice(start), ...rest.slice(0, start)] : rest;
  return [...own, ...rotated].slice(0, Math.max(k, own.length)).map(item);
}

/*
 * Hiding the sidebar (owner 2026-11-27): on Surah and famous-ayah pages it
 * narrows the Arabic on desktop. A toolbar button hides it, remembered; phones
 * and tablets below 901px keep it under the ayat as before.
 */
const HIDE_KEY = "huda-site-aside-hidden";
const HIDE_EVENT = "huda-aside-hidden";

export function useAsideHidden(): [boolean, () => void] {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const read = () => {
      try {
        setHidden(localStorage.getItem(HIDE_KEY) === "1");
      } catch {}
    };
    read();
    window.addEventListener(HIDE_EVENT, read);
    return () => window.removeEventListener(HIDE_EVENT, read);
  }, []);
  const toggle = () => {
    try {
      localStorage.setItem(HIDE_KEY, hidden ? "0" : "1");
    } catch {}
    setHidden(!hidden);
    window.dispatchEvent(new Event(HIDE_EVENT));
    // The scroll buttons move between the sidebar and the page edge.
    window.dispatchEvent(new Event("resize"));
  };
  return [hidden, toggle];
}

const TOGGLE = {
  en: { hide: "Hide side panel", show: "Show side panel" },
  ta: { hide: "பக்கப் பகுதியை மறை", show: "பக்கப் பகுதியைக் காட்டு" },
};

/** Hugeicons-style "sidebar right": a window with its right panel. */
function SidebarIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2.5 12C2.5 7.52 2.5 5.28 3.89 3.89C5.28 2.5 7.52 2.5 12 2.5C16.48 2.5 18.72 2.5 20.11 3.89C21.5 5.28 21.5 7.52 21.5 12C21.5 16.48 21.5 18.72 20.11 20.11C18.72 21.5 16.48 21.5 12 21.5C7.52 21.5 5.28 21.5 3.89 20.11C2.5 18.72 2.5 16.48 2.5 12Z" />
      <path d="M15 2.5V21.5" />
    </svg>
  );
}

/** The toolbar button that hides / shows the sidebar (from 901px, where it sits beside the ayat). */
export function AsideToggle({ className = "" }: { className?: string }) {
  const { lang } = useSiteLang();
  const c = TOGGLE[lang === "ta" ? "ta" : "en"];
  const [hidden, toggle] = useAsideHidden();
  const label = hidden ? c.show : c.hide;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={!hidden}
      aria-label={label}
      data-tip={label}
      data-tip-align="end"
      className={`hidden h-11 w-11 flex-none cursor-pointer place-items-center rounded-xl border min-[901px]:inline-grid ${hidden ? "border-sand-300 bg-sand-50 text-primary-900" : "border-primary-700 bg-[#eef6f1] text-primary-700"} ${className}`}
    >
      <SidebarIcon />
    </button>
  );
}

export function ReaderAside({ items, top, title }: { items: AsideItem[]; top: number; title?: "more" | "famous" }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const [hidden] = useAsideHidden();
  return (
    <aside style={{ top }} className={`${hidden ? "min-[901px]:hidden" : ""} flex w-full flex-col gap-4 min-[901px]:sticky min-[901px]:w-[280px] min-[901px]:flex-none lg:w-[320px]`}>
      <div className="rounded-[22px] border border-sand-200 bg-white p-[22px]">
        <h2 className={`m-0 mb-2.5 text-base font-semibold text-primary-900 ${ta ? "font-site-tamil" : ""}`}>{title === "famous" ? t.inSurah : t.moreFamous}</h2>
        <ul className="m-0 flex list-none flex-col p-0">
          {items.map((f) => (
            <li key={f.slug} className="border-t border-sand-100">
              <Link prefetch={false} href={`/ayah/${f.slug}`} className="flex min-h-11 items-center justify-between gap-2.5 rounded-[10px] px-1.5 py-3 text-sm text-[#2c322f] no-underline hover:bg-sand-50">
                <span className={ta ? "font-site-tamil" : ""}>{ta ? f.tamil : f.name}</span>
                <span className="whitespace-nowrap text-xs text-gold-600">{ta ? f.refTa : f.ref}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-[22px] bg-sand-100 p-[22px]">
        <h2 className={`m-0 text-base font-semibold text-primary-900 ${ta ? "font-site-tamil" : ""}`}>{t.phoneTitle}</h2>
        <p className={`m-0 mb-3 mt-1.5 text-[13px] leading-[1.6] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.phoneBody}</p>
        <Link prefetch={false} href="/mobile-app" className={`inline-flex min-h-11 items-center text-sm font-semibold text-primary-700 ${ta ? "font-site-tamil" : ""}`}>
          {t.notify}
        </Link>
      </div>
      {/* Desktop: the page's scroll buttons come here when there is room (ScrollJump). */}
      <div data-scroll-slot className="hidden min-[901px]:block" />
    </aside>
  );
}
