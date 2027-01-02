"use client";

import { ListenLink } from "./ListenLink";
import { useEffect, useMemo, useRef, useState } from "react";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { ListenBand } from "./reading";
import { useStuckNavHeight } from "./stickyTop";
import { juzTitle } from "@/lib/site/juzNamesTa";
import { surahMatches } from "@/lib/data/surahSearch";
import { loadSearchIndex, parseVerseRef, searchVerses, type VerseHit } from "@/lib/data/verseSearch";

/*
 * /quran (Quran.dc.html): search, Surahs / Juz / Famous ayat tabs, the
 * Meccan/Madinan filter, and one card size for all three lists.
 */

export interface LibSurah {
  n: number;
  ar: string;
  name: string;
  meaning: string;
  tamil: string;
  verses: number;
  rev: "Meccan" | "Medinan";
  theme: string;
  thumb: string;
}
export interface LibJuz {
  n: number;
  ar: string;
  title: string;
  surah: number;
  ayah: number;
  thumb: string;
}
export interface LibFamous {
  slug: string;
  ar: string;
  name: string;
  tamil: string;
  surah: number;
  from: number;
  to: number;
  thumb: string;
  whole: boolean;
}

type Tab = "surah" | "juz" | "famous";

/*
 * Back from a reading page lands on the same tab at the same card: the tab
 * lives in the URL (?tab=juz|famous) and the scroll position is kept for the
 * tab when a card is opened, then restored on the browser's Back.
 */
const POS_KEY = "huda-quran-pos";
let lastPop = 0;
if (typeof window !== "undefined") window.addEventListener("popstate", () => (lastPop = Date.now()));
type Filter = "all" | "Meccan" | "Medinan";

const COPY = {
  en: {
    h1: "The Holy Quran",
    h1Accent: "to read",
    lead: "114 Surahs, 30 Juz and the best-known ayat. Tap one to open it in HuDa — the recitation with its meaning, word by word.",
    searchLabel: "Search Surahs",
    read: "Read",
    listen: "Listen",
    openSearch: "Search",
    closeSearch: "Close search",
    searchPh: "Surah, ayah or a word — Kahf, 36, 2:255, mercy…",
    goTo: "Go to ayah",
    surahHits: "Surahs",
    ayahHits: "Ayat with these words",
    searching: "Searching the ayat…",
    browseBy: "Browse by",
    filterBy: "Filter by revelation",
    tabs: ["Surahs", "Juz", "Famous ayat"],
    filters: ["All 114", "Meccan", "Madinan"],
    ayat: "ayat",
    juz: "Juz",
    starts: "Starts",
    all: "114 Surahs",
    of: " of 114 Surahs",
    juzCount: "30 Juz",
    famousCount: " well-known ayat and short Surahs",
    listenTitle: "Prefer to listen?",
    listenBody: `Open any Surah in HuDa — ${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlighting, and the meaning spoken in six languages.`,
    listenCta: "Open HuDa ▸",
    surah: "Surah ",
    place: (p: string): string => (p === "Meccan" ? "Meccan" : "Madinan"),
    noMatch: (q: string) => `Nothing matches “${q}”. Try a Surah name or number (Kahf, 36), an ayah like 2:255, or a word from the meaning.`,
  },
  ta: {
    h1: "திருக்குர்ஆன்",
    h1Accent: "படிக்க",
    lead: "114 சூராக்கள், 30 ஜுஸ்உக்கள், பிரபல ஆயத்கள். ஒன்றைத் தொட்டால் HuDa-வில் திறக்கும் — ஓதுதலும் அதன் பொருளும், வார்த்தைக்கு வார்த்தை.",
    searchLabel: "சூராவைத் தேடுக",
    read: "படிக்க",
    listen: "கேள்",
    openSearch: "தேடுக",
    closeSearch: "தேடலை மூடு",
    searchPh: "சூரா, ஆயத் அல்லது ஒரு வார்த்தை — கஹ்ஃப், 36, 2:255, கருணை…",
    goTo: "இந்த ஆயத்துக்குச் செல்",
    surahHits: "சூராக்கள்",
    ayahHits: "இந்த வார்த்தைகள் உள்ள ஆயத்கள்",
    searching: "ஆயத்களில் தேடுகிறது…",
    browseBy: "இதன்படி பார்க்க",
    filterBy: "அருளப்பட்ட இடத்தின்படி",
    tabs: ["சூராக்கள்", "ஜுஸ்உ", "பிரபல ஆயத்கள்"],
    filters: ["அனைத்தும் 114", "மக்கீ", "மதனீ"],
    ayat: "ஆயத்கள்",
    juz: "ஜுஸ்உ",
    starts: "தொடக்கம்:",
    all: "114 சூராக்கள்",
    of: " / 114 சூராக்கள்",
    juzCount: "30 ஜுஸ்உ",
    famousCount: " பிரபல ஆயத்களும் சிறிய சூராக்களும்",
    listenTitle: "கேட்க விரும்புகிறீர்களா?",
    listenBody: `எந்த சூராவையும் HuDa-வில் திறங்கள் — ${RECITER_COUNT} காரிகள் (${WORD_SYNC_RECITER_COUNT} பேருக்கு வார்த்தைக்கு வார்த்தை ஒளிர்வு), ஆறு மொழிகளில் பொருள் ஒலி.`,
    listenCta: "HuDa-வைத் திற ▸",
    surah: "சூரா ",
    place: (p: string): string => (p === "Meccan" ? "மக்கீ" : "மதனீ"),
    noMatch: (q: string) => `“${q}” எதனுடனும் பொருந்தவில்லை. சூராவின் பெயர் அல்லது எண் (கஹ்ஃப், 36), 2:255 போன்ற ஆயத், அல்லது பொருளில் உள்ள ஒரு வார்த்தையை முயற்சிக்கவும்.`,
  },
};


/** One card — the same size and layout for Surahs, Juz and famous ayat. The
 *  card opens the HuDa app there (owner, 2026-11-25: the site doesn't repeat
 *  the app); a quiet "Read" link in its footer opens the reading page. */
function Card({ href, readHref, readLabel, listenLabel, n, ar, name, sub, meta, tamilName, thumb }: { href: string; readHref: string; readLabel: string; listenLabel: string; n: number; ar: string; name: string; sub: string; meta: string; tamilName: boolean; thumb?: string }) {
  return (
    <div className="relative flex flex-col gap-2 rounded-[18px] border border-sand-200 bg-white p-3 transition focus-within:z-20 hover:z-20 hover:-translate-y-0.5 hover:border-[#aed7c1] hover:shadow-[0_12px_28px_rgba(15,46,37,.10)] has-[>a:active]:scale-[.98] has-[>a:active]:border-primary-600 sm:gap-2.5 sm:px-[18px] sm:py-4">
      {/* The whole card is the app link; the Read link sits above it. */}
      <a href={href} aria-label={name} className="absolute inset-0 z-0 rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400" />
      <span className="pointer-events-none flex items-center justify-between gap-2.5">
        {/* The number on the Surah's (or Juz') artwork, darkened like the app's scenes. */}
        <span className="relative grid h-[34px] w-[34px] flex-none place-items-center overflow-hidden rounded-[10px] bg-primary-900 text-xs font-semibold text-white sm:h-11 sm:w-11 sm:rounded-[13px] sm:text-sm">
          {thumb && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" aria-hidden="true" width={44} height={44} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          )}
          <span aria-hidden="true" className="absolute inset-0 bg-black/[.22]" />
          <span className="relative [text-shadow:0_1px_3px_rgba(0,0,0,.8)]">{n}</span>
        </span>
        <span lang="ar" dir="rtl" className="min-w-0 truncate text-right font-arabic text-[21px] leading-[1.4] text-gold-600 sm:text-[28px]">
          {ar}
        </span>
      </span>
      <span className="pointer-events-none flex min-w-0 flex-col gap-0.5">
        <span className={`font-semibold text-primary-900 ${tamilName ? "font-site-tamil text-[15px]" : "text-base"}`}>{name}</span>
        {sub && <span className="text-[13px] text-[#5a625e]">{sub}</span>}
        {/* Ayat · Meccan / Madinan, the Juz' start, the famous ayah's place: above the line (owner, 2026-11-26). */}
        <span className={`mt-1 text-xs leading-snug text-gold-600 ${tamilName ? "font-site-tamil" : ""}`}>{meta}</span>
      </span>
      <span className={`mt-auto -mb-1.5 flex items-center justify-end gap-1.5 border-t border-sand-100 pt-1.5 text-xs leading-snug sm:-mb-2.5 sm:pt-1.5 ${tamilName ? "font-site-tamil" : ""}`}>
        {/* Listen (the card's own app link, made visible) and Read. Listen is a soft pill so it reads as a button at the left end, under the ayat count; Read on the right, the book icon alone on phones (owner, 2026-11-27). */}
        <span className="relative z-10 -mr-1.5 flex flex-1 items-center">
        <ListenLink href={`${href}?play=1`} aria-label={`${listenLabel} · ${name}`} data-tip={listenLabel} data-tip-pos="above" className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-full bg-[#eef6f1] px-3 text-[13px] font-semibold mr-auto leading-none text-primary-700 no-underline hover:underline">
          <SiteIcon name="play" size={14} />
          <span>{listenLabel}</span>
        </ListenLink>
        <a href={readHref} aria-label={`${readLabel} · ${name}`} data-tip={readLabel} data-tip-pos="above" className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-full px-1.5 text-[12px] font-medium leading-none text-primary-700 no-underline hover:underline">
          <SiteIcon name="book" size={14} />
          <span className="max-sm:sr-only">{readLabel}</span>
        </a>
        </span>
      </span>
    </div>
  );
}

export function QuranLibrary({ surahs, juz, famous, heroImage, bandPhoto }: { surahs: LibSurah[]; juz: LibJuz[]; famous: LibFamous[]; heroImage: string; bandPhoto: string }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const [tab, setTabState] = useState<Tab>("surah");
  const setTab = (k: Tab) => {
    setTabState(k);
    try {
      const url = k === "surah" ? window.location.pathname : `${window.location.pathname}?tab=${k}`;
      window.history.replaceState(window.history.state, "", url);
    } catch {}
  };
  const navH = useStuckNavHeight();
  const heroSearch = useRef<HTMLDivElement>(null);
  const lists = useRef<HTMLDivElement>(null);
  /** The hero's search is off screen: the sticky bar shows its own. */
  const [barSearch, setBarSearch] = useState(false);
  /** Phones: the bar's search open in place of the tabs. */
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const el = heroSearch.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => setBarSearch(!es[0].isIntersecting), { rootMargin: "-120px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!barSearch) setSearchOpen(false);
  }, [barSearch]);
  const barInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchOpen) barInput.current?.focus();
  }, [searchOpen]);
  const remember = () => {
    try {
      sessionStorage.setItem(POS_KEY, JSON.stringify({ tab, y: window.scrollY }));
    } catch {}
  };
  const typed = (v: string) => {
    setQ(v);
    setTabState("surah");
    try {
      window.history.replaceState(window.history.state, "", window.location.pathname);
    } catch {}
    // Typed in the sticky bar while far down: bring the results up under it.
    const top = lists.current ? lists.current.getBoundingClientRect().top + window.scrollY - navH - 80 : 0;
    if (lists.current && window.scrollY > top) window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
  };
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  // /quran?tab=juz|famous (links from the reading pages' breadcrumbs).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("tab");
    const k: Tab = p === "juz" || p === "famous" ? p : "surah";
    setTabState(k);
    let saved: { tab?: string; y?: number } | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(POS_KEY) || "null");
      sessionStorage.removeItem(POS_KEY);
    } catch {}
    let back = Date.now() - lastPop < 4000;
    try {
      back ||= (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward";
    } catch {}
    if (!saved || saved.tab !== k || typeof saved.y !== "number" || !back) return;
    const y = saved.y;
    // After the tab's cards render (and once more, past any router scroll).
    const go = () => window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    requestAnimationFrame(() => requestAnimationFrame(go));
    const id = window.setTimeout(go, 250);
    return () => window.clearTimeout(id);
  }, []);

  const query = q.trim();
  // The app's own search (src/lib/data/surahSearch.ts): Latin / Arabic / Tamil
  // names, numbers, themes — spelling and diacritics don't matter.
  const ref = useMemo(() => (query ? parseVerseRef(query) : null), [query]);
  const list = useMemo(() => {
    const hits = surahs.filter(
      (s) =>
        (filter === "all" || s.rev === filter) &&
        (!query || ref || surahMatches({ number: s.n, name: s.name, arabicName: s.ar, theme: s.theme }, query)),
    );
    if (ref) return hits.filter((s) => s.n === ref.surah);
    if (/^\d+$/.test(query)) return [...hits.filter((s) => s.n === +query), ...hits.filter((s) => s.n !== +query)];
    return hits;
  }, [surahs, filter, query, ref]);

  // Words inside the ayat (Arabic, English, and the site language's meaning):
  // the app's offline verse index, fetched once on the first word typed.
  const [verseHits, setVerseHits] = useState<VerseHit[]>([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const wordy = query.length >= 2 && !ref && !/^\d+$/.test(query);
    if (!wordy) {
      setVerseHits([]);
      setSearching(false);
      return;
    }
    let live = true;
    setSearching(true);
    const id = window.setTimeout(() => {
      loadSearchIndex(lang)
        .then((idx) => live && setVerseHits(searchVerses(idx, query, { limit: 40 })))
        .catch(() => live && setVerseHits([]))
        .finally(() => live && setSearching(false));
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(id);
    };
  }, [query, ref, lang]);

  const tabBtn = (on: boolean) =>
    `min-h-11 flex-none cursor-pointer whitespace-nowrap rounded-full border-0 px-3 font-[inherit] text-[13px] sm:px-[18px] sm:text-sm ${ta ? "font-site-tamil" : ""} ${on ? "bg-primary-700 font-semibold text-white" : "bg-transparent font-medium text-primary-700 hover:bg-[#eef6f1]"}`;
  const filterBtn = (on: boolean) =>
    `min-h-11 cursor-pointer rounded-full px-4 font-[inherit] text-[13px] ${on ? "border border-primary-700 bg-[#eef6f1] font-semibold text-primary-900" : "border border-sand-300 bg-white font-medium text-[#2c322f]"}`;

  const count = tab === "surah" ? (list.length === 114 ? t.all : query ? `${t.surahHits}: ${list.length}` : list.length + t.of) : tab === "juz" ? t.juzCount : famous.length + t.famousCount;
  const grid = "grid grid-cols-2 gap-2.5 sm:gap-3.5 min-[901px]:grid-cols-3 min-[1025px]:grid-cols-4";
  const surahName = (n: number) => (ta ? surahs[n - 1].tamil : surahs[n - 1].name);

  return (
    <>
      <SiteNav active="quran" tone="light" />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroImage} alt="" aria-hidden="true" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-[.38]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,60px)] pt-[clamp(40px,6vw,64px)] text-center">
          {/* "ٱلْقُرْءَانُ" as the Mushaf draws it (2:185, word 6): Tajweed colours in
              Uthmani, the IndoPak font when IndoPak is chosen — not a plain gold line (owner 2026-11-28). */}
          <GlyphAyah surah={2} ayah={185} from={5} to={6} text="ٱلْقُرْءَانُ" className="m-0 text-center text-[clamp(34px,5vw,48px)] leading-[1.5]" />
          <h1 className={`m-0 mt-1.5 text-[clamp(32px,5.4vw,56px)] font-semibold leading-[1.1] tracking-[-.5px] ${ta ? "font-site-tamil" : ""}`}>
            {t.h1} <Accent className="font-medium text-gold-300">{t.h1Accent}</Accent>
          </h1>
          <p className={`mx-auto mt-3 max-w-[620px] text-[clamp(14px,1.5vw,16px)] leading-[1.7] text-sand-300 ${ta ? "font-site-tamil" : ""}`}>{t.lead}</p>
          <div ref={heroSearch} className="relative mx-auto mt-[26px] max-w-[620px]">
            <label htmlFor="quran-search" className="sr-only">
              {t.searchLabel}
            </label>
            <span className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 text-[#5a625e]">
              <SiteIcon name="search" size={20} />
            </span>
            <input
              id="quran-search"
              type="search"
              value={q}
              onChange={(e) => typed(e.target.value)}
              placeholder={t.searchPh}
              className="min-h-[54px] w-full rounded-full border-0 bg-sand-50 py-4 pl-[50px] pr-5 font-[inherit] text-[15px] text-[#141716] shadow-[0_14px_34px_rgba(0,0,0,.3)] outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
            />
          </div>
        </Wrap>
      </section>

      {/* ── Tools: the tabs stick under the nav; past the hero, the search joins them on the right ── */}
      <div style={{ top: navH }} className="sticky z-30 mt-5 border-b border-sand-200/70 bg-sand-50">
        <Wrap className="flex min-h-[64px] items-center gap-3 py-2.5">
          {!(searchOpen && barSearch) && (
            <div role="tablist" aria-label={t.browseBy} className="flex min-w-0 max-w-full gap-1 overflow-x-auto rounded-full border border-sand-200 bg-white p-1 [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden">
              {(["surah", "juz", "famous"] as Tab[]).map((k, i) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={tabBtn(tab === k)}>
                  {t.tabs[i]}
                </button>
              ))}
            </div>
          )}
          {barSearch && (
            <div className={`ml-auto flex items-center gap-2 ${searchOpen ? "min-w-0 flex-1" : ""} sm:w-[min(340px,40vw)] sm:flex-none`}>
              <div className={`relative min-w-0 flex-1 ${searchOpen ? "" : "max-sm:hidden"}`}>
                <label htmlFor="quran-search-bar" className="sr-only">
                  {t.searchLabel}
                </label>
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5a625e]">
                  <SiteIcon name="search" size={18} />
                </span>
                <input
                  id="quran-search-bar"
                  type="search"
                  value={q}
                  ref={barInput}
                  onChange={(e) => typed(e.target.value)}
                  placeholder={t.searchPh}
                  className="min-h-11 w-full rounded-full border border-sand-300 bg-white py-2 pl-10 pr-4 font-[inherit] text-[14px] text-[#141716] outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
                />
              </div>
              {searchOpen ? (
                <button type="button" onClick={() => setSearchOpen(false)} aria-label={t.closeSearch} data-tip={t.closeSearch} className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-full border border-sand-300 bg-white text-primary-700 sm:hidden">
                  <SiteIcon name="close" size={18} />
                </button>
              ) : (
                <button type="button" onClick={() => setSearchOpen(true)} aria-label={t.openSearch} data-tip={t.openSearch} className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-full border border-sand-300 bg-white text-primary-700 sm:hidden">
                  <SiteIcon name="search" size={18} />
                </button>
              )}
            </div>
          )}
        </Wrap>
      </div>
      <Wrap className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[13px] text-[#5a625e]" aria-live="polite">
            {count}
          </p>
          {tab === "surah" && (
            <div role="group" aria-label={t.filterBy} className="flex flex-wrap gap-2">
              {(["all", "Meccan", "Medinan"] as Filter[]).map((k, i) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={filterBtn(filter === k)}>
                  {t.filters[i]}
                </button>
              ))}
            </div>
          )}
        </div>
      </Wrap>

      {/* ── Lists ── */}
      <div ref={lists} onClickCapture={(e) => (e.target as HTMLElement).closest("a") && remember()}>
      <Wrap className="pt-3.5">
        {tab === "surah" && (
          <section aria-label="Surahs">
            {ref && (
              /* An ayah typed as 9:92: Listen plays it in the app, Read opens the reading page right at it (owner, 2026-11-26). */
              <div className="mb-3.5 flex min-h-[64px] flex-wrap items-center justify-between gap-3 rounded-[18px] border border-primary-700 bg-[#eef6f1] px-5 py-3 text-primary-900">
                <span className={`flex flex-col ${ta ? "font-site-tamil" : ""}`}>
                  <span className="text-[13px] text-primary-700">{t.goTo}</span>
                  <span className="text-[17px] font-semibold">
                    {surahName(ref.surah)} {ref.surah}:{ref.ayah}
                  </span>
                </span>
                <span className={`flex items-center gap-2 ${ta ? "font-site-tamil" : ""}`}>
                  <ListenLink href={`${ref.ayah > 1 ? `/surah/${ref.surah}/${ref.ayah}` : `/surah/${ref.surah}`}?play=1`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary-700 px-4 text-sm font-semibold text-white no-underline hover:bg-primary-800">
                    <SiteIcon name="play" size={16} />
                    {t.listen}
                  </ListenLink>
                  <a href={`/surah/${ref.surah}/read#ayah-${ref.ayah}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-700 bg-white px-4 text-sm font-semibold text-primary-700 no-underline hover:bg-[#f6fbf8]">
                    <SiteIcon name="book" size={16} />
                    {t.read}
                  </a>
                </span>
              </div>
            )}
            <div className={grid}>
              {list.map((s) => (
                <Card
                  key={s.n}
                  href={`/surah/${s.n}`}
                  readHref={`/surah/${s.n}/read`}
                  readLabel={t.read}
                  listenLabel={t.listen}
                  n={s.n}
                  ar={s.ar}
                  name={ta ? s.tamil : s.name}
                  sub={ta ? "" : s.meaning}
                  meta={`${s.verses} ${t.ayat} · ${t.place(s.rev)}`}
                  tamilName={ta}
                  thumb={s.thumb}
                />
              ))}
            </div>
            {(searching || verseHits.length > 0) && (
              <div className="mt-8">
                <h2 className={`m-0 text-[17px] font-semibold text-primary-900 ${ta ? "font-site-tamil" : ""}`}>
                  {t.ayahHits} {verseHits.length > 0 && <span className="font-normal text-[#5a625e]">· {verseHits.length}{verseHits.length === 40 ? "+" : ""}</span>}
                </h2>
                {searching && verseHits.length === 0 && <p className={`m-0 mt-3 text-[14px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.searching}</p>}
                <ul className="m-0 mt-3 grid list-none gap-2.5 p-0 min-[901px]:grid-cols-2">
                  {verseHits.map((h) => (
                    <li key={h.key}>
                      <div className="relative flex h-full flex-col gap-2 rounded-[16px] border border-sand-200 bg-white px-4 py-3 hover:border-[#aed7c1] hover:shadow-[0_10px_24px_rgba(15,46,37,.08)]">
                        <a href={h.ayah > 1 ? `/surah/${h.surah}/${h.ayah}` : `/surah/${h.surah}`} aria-label={`${surahName(h.surah)} ${h.key}`} className="absolute inset-0 rounded-[16px]" />
                        <span className={`text-[13px] font-semibold text-gold-600 ${ta ? "font-site-tamil" : ""}`}>
                          {surahName(h.surah)} · {h.key}
                        </span>
                        {/* Index text is Tanzil-encoded: Amiri draws its marks (the Hafs font shows dotted circles). */}
                        <span lang="ar" dir="rtl" className="font-arabic quran-tanzil line-clamp-2 text-right text-[22px] leading-[1.9] text-primary-900">
                          {h.arabic}
                        </span>
                      <span className={`relative z-10 -mb-1 flex items-center justify-end gap-1.5 border-t border-sand-100 pt-1.5 ${ta ? "font-site-tamil" : ""}`}>
                          <ListenLink href={`${h.ayah > 1 ? `/surah/${h.surah}/${h.ayah}` : `/surah/${h.surah}`}?play=1`} aria-label={`${t.listen} · ${h.key}`} data-tip={t.listen} data-tip-pos="above" className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-full bg-[#eef6f1] px-3 text-[13px] font-semibold mr-auto text-primary-700 no-underline hover:underline">
                            <SiteIcon name="play" size={14} />
                            <span>{t.listen}</span>
                          </ListenLink>
                          <a href={`/surah/${h.surah}/read#ayah-${h.ayah}`} aria-label={`${t.read} · ${h.key}`} data-tip={t.read} data-tip-pos="above" className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-full px-1.5 text-[12px] font-medium text-primary-700 no-underline hover:underline">
                            <SiteIcon name="book" size={14} />
                            <span className="max-sm:sr-only">{t.read}</span>
                          </a>
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {list.length === 0 && !ref && !searching && verseHits.length === 0 && (
              <div className={`rounded-[18px] border border-dashed border-sand-300 bg-white px-4 py-10 text-center text-[15px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.noMatch(q)}</div>
            )}
          </section>
        )}
        {tab === "juz" && (
          <section aria-label="Juz">
            <div className={grid}>
              {juz.map((j) => (
                <Card
                  key={j.n}
                  href={`/juz/${j.n}`}
                  readHref={`/juz/${j.n}/read`}
                  readLabel={t.read}
                  listenLabel={t.listen}
                  n={j.n}
                  ar={j.ar}
                  name={juzTitle(j.n, j.title, ta)}
                  sub={`${t.juz} ${j.n}`}
                  meta={`${t.starts} ${surahName(j.surah)} ${j.surah}:${j.ayah}`}
                  tamilName={ta}
                  thumb={j.thumb}
                />
              ))}
            </div>
          </section>
        )}
        {tab === "famous" && (
          <section aria-label="Famous ayat">
            <div className={grid}>
              {famous.map((f, i) => (
                <Card
                  key={f.slug}
                  href={f.whole || f.from === 1 ? `/surah/${f.surah}` : `/surah/${f.surah}/${f.from}`}
                  readHref={`/ayah/${f.slug}`}
                  readLabel={t.read}
                  listenLabel={t.listen}
                  n={i + 1}
                  ar={f.ar}
                  name={ta ? f.tamil : f.name}
                  sub=""
                  meta={f.whole ? `${t.surah}${f.surah}` : `${f.surah}:${f.from}${f.to !== f.from ? `–${f.to}` : ""}`}
                  tamilName={ta}
                  thumb={f.thumb}
                />
              ))}
            </div>
          </section>
        )}
      </Wrap>
      </div>

      {/* ── Listen band ── */}
      <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[clamp(48px,6vw,72px)]">
        <ListenBand photo={bandPhoto} title={t.listenTitle} body={t.listenBody} cta={t.listenCta} href="/web-quran" />
      </Wrap>
    </>
  );
}
