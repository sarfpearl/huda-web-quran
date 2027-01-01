"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { TAMIL_LANG_NAMES, type MeaningLang } from "./reading";

/* /languages (Languages.dc.html): the meaning-audio roadmap and every meaning language by region. */

const COPY = {
  en: {
    eyebrow: "Languages",
    h1: "The meaning in",
    h1Accent: (n: number) => `${n} languages`,
    lead: "Arabic always shows; the meaning beside it is in the language you choose. Each translation is a well-known, named work.",
    audioEyebrow: "Meaning audio",
    audioTitle: "Spoken meaning, one language at a time",
    audioNote: (n: number) => `The written meaning is ready in all ${n} languages today. The spoken meaning (a voice reading it aloud) comes one language at a time, in shā’ Allāh.`,
    textReady: "Text ✓",
    voice: "Voice",
    search: "Search languages",
    searchPh: "Search a language — Tamil, Urdu, Français, 中文…",
    none: (q: string) => `No language matches “${q}”. Try its name in English or in the language itself.`,
    foot1: "Translators and sources are listed in full on",
    credits: "Credits",
    foot2: ". Spotted a mistake?",
    tellUs: "Tell us",
    langs: " languages",
    regions: ["South Asia", "Southeast & East Asia", "Middle East & Central Asia", "Africa", "Europe & the Americas"],
    live: "Voice ✓",
    wip: "Voice coming soon",
    states: { live: "Live", wip: "In progress", next: "Next", plan: "Planned" },
  },
  ta: {
    eyebrow: "மொழிகள்",
    h1: "பொருள்",
    h1Accent: (n: number) => `${n} மொழிகளில்`,
    lead: "அரபி எப்போதும் தெரியும்; அதன் அருகில் வரும் பொருள் நீங்கள் தேர்ந்தெடுக்கும் மொழியில். ஒவ்வொரு மொழிபெயர்ப்பும் பெயர் தெரிந்த, பரவலாக அறியப்பட்ட நூல்.",
    audioEyebrow: "பொருள் ஒலி",
    audioTitle: "பொருள் ஒலி, ஒவ்வொரு மொழியாக",
    audioNote: (n: number) => `எழுத்து வடிவில் பொருள் இப்போதே ${n} மொழிகளிலும் தயார். பொருளைக் குரலில் வாசிப்பது (ஒலி) ஒவ்வொரு மொழியாக வருகிறது, இன் ஷா அல்லாஹ்.`,
    textReady: "உரை ✓",
    voice: "குரல்",
    search: "மொழிகளைத் தேடு",
    searchPh: "மொழியைத் தேடுங்கள் — தமிழ், Urdu, Français, 中文…",
    none: (q: string) => `“${q}” என்ற மொழி இல்லை. அதன் English பெயரையோ அந்த மொழியிலேயே உள்ள பெயரையோ தேடுங்கள்.`,
    foot1: "மொழிபெயர்ப்பாளர்களும் மூலங்களும் முழுமையாக",
    credits: "நன்றிகள்",
    foot2: " பக்கத்தில் உள்ளன. பிழை கண்டீர்களா?",
    tellUs: "எங்களிடம் சொல்லுங்கள்",
    langs: " மொழிகள்",
    regions: ["தெற்காசியா", "தென்கிழக்கு & கிழக்கு ஆசியா", "மத்திய கிழக்கு & மத்திய ஆசியா", "ஆப்பிரிக்கா", "ஐரோப்பா & அமெரிக்கா"],
    live: "குரல் ✓",
    wip: "குரல் விரைவில்",
    states: { live: "கிடைக்கிறது", wip: "தயாராகிறது", next: "அடுத்தது", plan: "திட்டத்தில்" },
  },
};

type State = "live" | "wip" | "next" | "plan";
/** Meaning-audio roadmap (owner's plan, as in the approved design). */
const ROADMAP: [string, State][] = [
  ["ta", "live"],
  ["en", "live"],
  ["hi", "live"],
  ["ur", "live"],
  ["bn", "live"],
  ["id", "live"],
];
const REGIONS: string[][] = [
  ["ta", "hi", "ur", "ml", "bn", "kn", "te", "gu", "mr", "as", "ne", "sd", "si", "dv"],
  ["id", "ms", "th", "vi", "tl", "zh", "ja", "ko"],
  ["fa", "ps", "ku", "tr", "az", "uz", "kk", "tg", "tt", "ug"],
  ["sw", "ha", "so", "yo", "am"],
  ["en", "fr", "es", "pt", "de", "it", "nl", "ru", "bs", "sq"],
];

function Native({ l, className = "" }: { l: MeaningLang; className?: string }) {
  const ta = l.id === "ta";
  return (
    <span lang={l.id} dir={l.dir} className={`${ta ? "font-site-tamil" : ""} ${className}`} style={l.font && !ta ? { fontFamily: l.font } : undefined}>
      {l.label}
    </span>
  );
}

export function LanguagesView({ langs, withPages, heroImage }: { langs: MeaningLang[]; withPages: string[]; heroImage: string }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const byId = new Map(langs.map((l) => [l.id, l]));
  const placed = new Set(REGIONS.flat());
  const [q, setQ] = useState("");
  // A Tamil word typed to its end (ஜப்பான்) still finds the longer name (ஜப்பானியம்): drop a final pulli.
  const fq = q.trim().toLowerCase().replace(/\u0BCD$/, "");
  const matches = (l: MeaningLang) =>
    !fq || [l.id, l.label, l.name, TAMIL_LANG_NAMES[l.id] ?? "", l.translator ?? ""].some((f) => f.toLowerCase().includes(fq));
  const regions = REGIONS.map((ids, i) => (i === REGIONS.length - 1 ? [...ids, ...langs.map((l) => l.id).filter((id) => !placed.has(id))] : ids))
    .map((ids) => ids.map((id) => byId.get(id)).filter((l): l is MeaningLang => !!l && matches(l)));
  const found = regions.reduce((n, r) => n + r.length, 0);
  const audio = Object.fromEntries(ROADMAP) as Record<string, State>;
  /** Name in the site language; empty when it would just repeat the native label (தமிழ் in Tamil). */
  const nameOf = (l: MeaningLang) => {
    const n = ta ? TAMIL_LANG_NAMES[l.id] ?? l.name : l.name;
    return n === l.label ? "" : n;
  };
  const href = (id: string) => (withPages.includes(id) ? `/surah/36/read/${id}` : "/quran");

  return (
    <>
      <SiteNav active="quran" tone="light" />

      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={heroImage} alt="" aria-hidden="true" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-[.35]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,60px)] pt-[clamp(40px,6vw,64px)] text-center">
          <p className={`m-0 text-[12px] font-semibold uppercase text-gold-300 ${ta ? "font-site-tamil" : "tracking-[3px]"}`}>{t.eyebrow}</p>
          <h1 className={`m-0 mt-2.5 text-[clamp(32px,5vw,52px)] font-semibold leading-[1.12] tracking-[-.5px] ${ta ? "font-site-tamil" : ""}`}>
            {t.h1} <Accent className="font-medium text-gold-300">{t.h1Accent(langs.length)}</Accent>
          </h1>
          <p className={`mx-auto mt-3 max-w-[620px] text-[clamp(14px,1.5vw,16px)] leading-[1.7] text-sand-300 ${ta ? "font-site-tamil" : ""}`}>{t.lead}</p>
          {/* Find a language by its English, Tamil or own name (owner 2026-11-23). */}
          <div role="search" className="relative mx-auto mt-[26px] max-w-[560px] text-left">
            <label htmlFor="lang-search" className="sr-only">
              {t.search}
            </label>
            <span className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 text-[#5a625e]">
              <SiteIcon name="search" size={20} />
            </span>
            <input
              id="lang-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.searchPh}
              className={`min-h-[54px] w-full rounded-full border-0 bg-sand-50 py-4 pl-[50px] pr-5 font-[inherit] text-[15px] text-[#141716] shadow-[0_14px_34px_rgba(0,0,0,.3)] outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${ta ? "font-site-tamil" : ""}`}
            />
          </div>
        </Wrap>
      </section>

      {/* Meaning audio roadmap (out of the way while searching: the results come right under the search box) */}
      {!fq && (
      <Wrap className="pt-[clamp(40px,5vw,64px)]">
        <div className="rounded-[26px] border border-sand-200 bg-white p-[clamp(22px,3vw,34px)]">
          <div className="flex flex-wrap items-end justify-between gap-3.5">
            <div>
              <p className={`m-0 text-[12px] font-semibold uppercase text-gold-600 ${ta ? "font-site-tamil" : "tracking-[3px]"}`}>{t.audioEyebrow}</p>
              <h2 className={`m-0 mt-2 text-[clamp(22px,2.8vw,30px)] font-semibold leading-[1.2] text-primary-900 ${ta ? "font-site-tamil" : ""}`}>{t.audioTitle}</h2>
            </div>
          </div>
          <p className={`m-0 mt-2.5 max-w-[720px] text-[14px] leading-[1.65] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.audioNote(langs.length)}</p>
          <ol className="m-0 mt-[22px] grid list-none grid-cols-2 gap-3 p-0 min-[1025px]:grid-cols-6 sm:grid-cols-3">
            {ROADMAP.map(([id, st]) => {
              const l = byId.get(id);
              if (!l) return null;
              const live = st === "live";
              const wip = st === "wip";
              return (
                <li
                  key={id}
                  className={`flex min-h-[150px] flex-col gap-[3px] rounded-[18px] p-4 ${live ? "border border-[#aed7c1] bg-[#eef6f1]" : wip ? "border border-gold-300 bg-[#fbf6ea]" : "border border-dashed border-sand-300 bg-sand-50"}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 rounded-full ${live ? "bg-primary-700" : wip ? "bg-gold-400" : "border-[1.5px] border-gold-500"}`}
                  />
                  <Native l={l} className="self-start text-lg font-semibold leading-[1.6] text-primary-900" />
                  {nameOf(l) && <span className={`text-xs text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{nameOf(l)}</span>}
                  {/* Status at the foot of every card, in one line (owner 2026-11-23): the text is
                      always there; only the voice is on its way. */}
                  <span className={`mt-auto flex flex-wrap items-center gap-1.5 pt-3 ${ta ? "font-site-tamil -mx-2.5" : ""}`}>
                    <span className={`rounded-full bg-[#eef6f1] ${ta ? "px-1.5" : "px-[9px]"} py-[3px] text-[11px] font-semibold text-primary-700`}>{t.textReady}</span>
                    <span
                      className={`rounded-full ${ta ? "px-1.5" : "px-[9px]"} py-[3px] text-[11px] font-semibold ${live ? "bg-primary-700 text-white" : wip ? "bg-gold-400 text-primary-900" : "bg-sand-100 text-gold-600"}`}
                    >
                      {t.voice}: {t.states[st]}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </Wrap>
      )}

      {/* All languages by region */}
      <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[clamp(40px,5vw,64px)]">
        {fq && found === 0 && (
          <p className={`m-0 mb-8 rounded-[20px] border border-sand-200 bg-white px-5 py-8 text-center text-[15px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.none(q.trim())}</p>
        )}
        {regions.map((list, gi) =>
          list.length ? (
            <div key={gi} className="mb-[clamp(28px,4vw,40px)]">
              <div className="mb-3.5 flex flex-wrap items-baseline gap-2.5">
                <h2 className={`m-0 text-[clamp(19px,2.2vw,24px)] font-semibold text-primary-900 ${ta ? "font-site-tamil" : ""}`}>{t.regions[gi]}</h2>
                <span className={`text-[13px] font-semibold text-gold-600 ${ta ? "font-site-tamil" : ""}`}>
                  {list.length}
                  {t.langs}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 min-[901px]:grid-cols-3 min-[1025px]:grid-cols-4">
                {list.map((l) => {
                  const a = audio[l.id];
                  return (
                    <Link prefetch={false}
                      key={l.id}
                      href={href(l.id)}
                      className="flex min-h-11 min-w-0 flex-col gap-1 rounded-[18px] border border-sand-200 bg-white p-3 text-inherit no-underline transition hover:-translate-y-0.5 hover:border-[#aed7c1] hover:shadow-[0_12px_28px_rgba(15,46,37,.10)] active:scale-[.98] sm:p-4"
                    >
                      <Native l={l} className="min-w-0 self-start text-[17px] font-semibold leading-[1.45] text-primary-900 sm:text-[19px]" />
                      {nameOf(l) && (
                        <span className={`min-w-0 text-[13px] font-semibold leading-[1.45] text-[#2c322f] [overflow-wrap:anywhere] ${ta ? "font-site-tamil" : ""}`}>{nameOf(l)}</span>
                      )}
                      <span className="text-xs leading-[1.45] text-[#5a625e]">{l.id === "ta" ? "Jan Trust Foundation" : l.translator}</span>
                      {/* Every language: the meaning text is here now; the spoken meaning (voice) only in some (owner 2026-11-23). */}
                      <span className={`mt-auto flex flex-wrap items-center gap-1.5 pt-2.5 ${ta ? "font-site-tamil" : ""}`}>
                        <span className="rounded-full bg-[#eef6f1] px-2 py-[3px] text-[11px] font-semibold text-primary-700">{t.textReady}</span>
                        {a === "live" ? (
                          <span className="rounded-full bg-primary-700 px-2 py-[3px] text-[11px] font-semibold text-white">{t.live}</span>
                        ) : (
                          <span className="rounded-full border border-gold-500/70 px-[7px] py-0.5 text-[11px] font-semibold text-gold-600">{t.wip}</span>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : null,
        )}
        <p className={`m-0 mt-1.5 text-[13px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>
          {t.foot1}{" "}
          <Link prefetch={false} href="/credits" className="text-primary-700">
            {t.credits}
          </Link>
          {t.foot2}{" "}
          <Link prefetch={false} href="/contact" className="text-primary-700">
            {t.tellUs}
          </Link>
          .
        </p>
      </Wrap>
    </>
  );
}
