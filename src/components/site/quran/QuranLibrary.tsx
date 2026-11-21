"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { ListenBand } from "./reading";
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
type Filter = "all" | "Meccan" | "Medinan";

const COPY = {
  en: {
    h1: "The Holy Quran",
    h1Accent: "to read",
    lead: "114 Surahs and 30 Juz with the Arabic and its meaning. Read here — tap “Listen” on any ayah to hear it in HuDa.",
    searchLabel: "Search Surahs",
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
    listenBody: "Open any Surah in HuDa — 51 reciters, word-by-word highlighting, and the meaning spoken in Tamil or English.",
    listenCta: "Open HuDa ▸",
    surah: "Surah ",
    place: (p: string): string => (p === "Meccan" ? "Meccan" : "Madinan"),
    noMatch: (q: string) => `Nothing matches “${q}”. Try a Surah name or number (Kahf, 36), an ayah like 2:255, or a word from the meaning.`,
  },
  ta: {
    h1: "திருக்குர்ஆன்",
    h1Accent: "படிக்க",
    lead: "114 சூராக்களும் 30 ஜுஸ்உக்களும் — அரபியும் அதன் பொருளும். இங்கே படியுங்கள்; எந்த ஆயத்திலும் “கேளுங்கள்” என்பதைத் தொட்டால் HuDa-வில் கேட்கலாம்.",
    searchLabel: "சூராவைத் தேடுக",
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
    listenBody: "எந்த சூராவையும் HuDa-வில் திறங்கள் — 51 காரிகள், வார்த்தைக்கு வார்த்தை ஒளிர்வு, தமிழ் அல்லது ஆங்கிலத்தில் பொருள் ஒலி.",
    listenCta: "HuDa-வைத் திற ▸",
    surah: "சூரா ",
    place: (p: string): string => (p === "Meccan" ? "மக்கீ" : "மதனீ"),
    noMatch: (q: string) => `“${q}” எதனுடனும் பொருந்தவில்லை. சூராவின் பெயர் அல்லது எண் (கஹ்ஃப், 36), 2:255 போன்ற ஆயத், அல்லது பொருளில் உள்ள ஒரு வார்த்தையை முயற்சிக்கவும்.`,
  },
};


/** One card — the same size and layout for Surahs, Juz and famous ayat. */
function Card({ href, n, ar, name, sub, meta, tamilName, thumb }: { href: string; n: number; ar: string; name: string; sub: string; meta: string; tamilName: boolean; thumb?: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-2 rounded-[18px] border border-sand-200 bg-white p-3 text-inherit no-underline transition hover:-translate-y-0.5 hover:border-[#aed7c1] hover:shadow-[0_12px_28px_rgba(15,46,37,.10)] active:scale-[.98] active:border-primary-600 sm:gap-2.5 sm:px-[18px] sm:py-4"
    >
      <span className="flex items-center justify-between gap-2.5">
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
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className={`font-semibold text-primary-900 ${tamilName ? "font-site-tamil text-[15px]" : "text-base"}`}>{name}</span>
        {sub && <span className="text-[13px] text-[#5a625e]">{sub}</span>}
      </span>
      <span className={`mt-auto border-t border-sand-100 pt-2 text-xs text-gold-600 ${tamilName ? "font-site-tamil" : ""}`}>{meta}</span>
    </Link>
  );
}

export function QuranLibrary({ surahs, juz, famous, heroImage, bandPhoto }: { surahs: LibSurah[]; juz: LibJuz[]; famous: LibFamous[]; heroImage: string; bandPhoto: string }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const [tab, setTab] = useState<Tab>("surah");
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  // /quran?tab=juz|famous (links from the reading pages' breadcrumbs).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("tab");
    if (p === "juz" || p === "famous") setTab(p);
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
          <p lang="ar" dir="rtl" className="m-0 font-arabic text-[clamp(34px,5vw,48px)] leading-[1.5] text-[#fcd34d] [text-shadow:0_0_18px_rgba(251,191,36,.6),0_1px_3px_rgba(0,0,0,.9)]">
            ٱلْقُرْءَان
          </p>
          <h1 className={`m-0 mt-1.5 text-[clamp(32px,5.4vw,56px)] font-semibold leading-[1.1] tracking-[-.5px] ${ta ? "font-site-tamil" : ""}`}>
            {t.h1} <Accent className="font-medium text-gold-300">{t.h1Accent}</Accent>
          </h1>
          <p className={`mx-auto mt-3 max-w-[620px] text-[clamp(14px,1.5vw,16px)] leading-[1.7] text-sand-300 ${ta ? "font-site-tamil" : ""}`}>{t.lead}</p>
          <div className="relative mx-auto mt-[26px] max-w-[620px]">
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
              onChange={(e) => {
                setQ(e.target.value);
                setTab("surah");
              }}
              placeholder={t.searchPh}
              className="min-h-[54px] w-full rounded-full border-0 bg-sand-50 py-4 pl-[50px] pr-5 font-[inherit] text-[15px] text-[#141716] shadow-[0_14px_34px_rgba(0,0,0,.3)] outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
            />
          </div>
        </Wrap>
      </section>

      {/* ── Tools ── */}
      <Wrap className="pt-7">
        <div className="flex flex-col items-stretch gap-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div role="tablist" aria-label={t.browseBy} className="flex max-w-full gap-1 self-start overflow-x-auto rounded-full border border-sand-200 bg-white p-1 [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden">
            {(["surah", "juz", "famous"] as Tab[]).map((k, i) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={tabBtn(tab === k)}>
                {t.tabs[i]}
              </button>
            ))}
          </div>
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
        <p className="m-0 mt-4 text-[13px] text-[#5a625e]" aria-live="polite">
          {count}
        </p>
      </Wrap>

      {/* ── Lists ── */}
      <Wrap className="pt-3.5">
        {tab === "surah" && (
          <section aria-label="Surahs">
            {ref && (
              <Link
                href={`/surah/${ref.surah}/read#ayah-${ref.ayah}`}
                className="mb-3.5 flex min-h-[64px] items-center justify-between gap-3 rounded-[18px] border border-primary-700 bg-[#eef6f1] px-5 py-3 text-primary-900 no-underline hover:bg-[#e2f0e8]"
              >
                <span className={`flex flex-col ${ta ? "font-site-tamil" : ""}`}>
                  <span className="text-[13px] text-primary-700">{t.goTo}</span>
                  <span className="text-[17px] font-semibold">
                    {surahName(ref.surah)} {ref.surah}:{ref.ayah}
                  </span>
                </span>
                <SiteIcon name="arrowRight" size={22} />
              </Link>
            )}
            <div className={grid}>
              {list.map((s) => (
                <Card
                  key={s.n}
                  href={`/surah/${s.n}/read`}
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
                      <Link
                        href={`/surah/${h.surah}/read#ayah-${h.ayah}`}
                        className="flex h-full flex-col gap-2 rounded-[16px] border border-sand-200 bg-white px-4 py-3 text-inherit no-underline hover:border-[#aed7c1] hover:shadow-[0_10px_24px_rgba(15,46,37,.08)]"
                      >
                        <span className={`text-[13px] font-semibold text-gold-600 ${ta ? "font-site-tamil" : ""}`}>
                          {surahName(h.surah)} · {h.key}
                        </span>
                        {/* Index text is Tanzil-encoded: Amiri draws its marks (the Hafs font shows dotted circles). */}
                        <span lang="ar" dir="rtl" className="font-arabic quran-tanzil line-clamp-2 text-right text-[22px] leading-[1.9] text-primary-900">
                          {h.arabic}
                        </span>
                      </Link>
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
                  href={`/surah/${j.surah}/read#ayah-${j.ayah}`}
                  n={j.n}
                  ar={j.ar}
                  name={j.title}
                  sub={`${t.juz} ${j.n}`}
                  meta={`${t.starts} ${surahName(j.surah)} ${j.surah}:${j.ayah}`}
                  tamilName={false}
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
                  href={`/ayah/${f.slug}`}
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

      {/* ── Listen band ── */}
      <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[clamp(48px,6vw,72px)]">
        <ListenBand photo={bandPhoto} title={t.listenTitle} body={t.listenBody} cta={t.listenCta} href="/" />
      </Wrap>
    </>
  );
}
