"use client";

import { mediaUrl } from "@/lib/media";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";

/* /reciters (Reciters.dc.html): every reciter in the app, filterable by country. */

export interface SiteReciter {
  id: string;
  name: string;
  ar: string;
  style: string;
  country: string;
  photo: string;
}

const COPY = {
  en: {
    eyebrow: "Reciters",
    h1: (n: number) => `${n} voices,`,
    h1Accent: "one Quran",
    lead: "Pick any reciter in HuDa and switch any time — your choice is remembered. Some voices also highlight each word as it is recited.",
    filterBy: "Filter by country",
    listen: "Listen in HuDa ›",
    groups: (n: number) => [`All ${n}`, "Saudi Arabia", "Egypt", "Kuwait", "Other countries"],
    one: " reciter",
    many: " reciters",
    search: "Search reciters",
    searchPh: "Search a reciter — Sudais, Minshawi, عفاسي, Egypt…",
    none: (q: string) => `No reciter matches “${q}”. Try part of the name (Sudais, Basit) or a country.`,
  },
  ta: {
    eyebrow: "காரிகள்",
    h1: (n: number) => `${n} குரல்கள்,`,
    h1Accent: "ஒரே குர்ஆன்",
    lead: "HuDa-வில் எந்தக் காரியையும் தேர்ந்தெடுத்து, எப்போது வேண்டுமானாலும் மாற்றலாம் — உங்கள் தேர்வு நினைவில் வைக்கப்படும். சில குரல்களில் ஓதப்படும் ஒவ்வொரு வார்த்தையும் ஒளிரும்.",
    filterBy: "நாட்டின்படி வடிகட்டு",
    listen: "HuDa-வில் கேளுங்கள் ›",
    groups: (n: number) => [`அனைவரும் ${n}`, "சவூதி அரேபியா", "எகிப்து", "குவைத்", "பிற நாடுகள்"],
    one: " காரி",
    many: " காரிகள்",
    search: "காரிகளைத் தேடு",
    searchPh: "காரியைத் தேடுங்கள் — Sudais, Minshawi, எகிப்து…",
    none: (q: string) => `“${q}” என்ற பெயரில் காரி இல்லை. பெயரின் ஒரு பகுதியை (Sudais, Basit) அல்லது நாட்டைத் தேடுங்கள்.`,
  },
};

const COUNTRY_TA: Record<string, string> = {
  Algeria: "அல்ஜீரியா", Egypt: "எகிப்து", Iraq: "ஈராக்", Kuwait: "குவைத்", Oman: "ஓமன்", "Saudi Arabia": "சவூதி அரேபியா", Senegal: "செனகல்",
  Somalia: "சோமாலியா", Sudan: "சூடான்", Syria: "சிரியா", UAE: "ஐக்கிய அரபு அமீரகம்", Yemen: "ஏமன்",
};
const MAIN = ["Saudi Arabia", "Egypt", "Kuwait"];
const GROUPS = ["all", "Saudi Arabia", "Egypt", "Kuwait", "other"];
const TINTS: [string, string][] = [
  ["#d6ebe0", "#1a5140"],
  ["#f5f1e8", "#a97c33"],
  ["#e8d19a", "#0f2e25"],
  ["#aed7c1", "#0f2e25"],
  ["#e9e2d3", "#1f664c"],
];

/** Loose spelling for search: Mishary = Mishari, Al-Sudais = Sudais, harakat ignored. */
function fold(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0300-\u036f]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\b(al|el|as|ash|ad|az|ar|an|at)[-\s]/g, "")
    .replace(/[-'’`.\s]/g, "")
    .replace(/ee|y/g, "i")
    .replace(/ou|oo/g, "u")
    .replace(/(.)\1/g, "$1");
}

function initials(name: string) {
  const words = name
    .replace(/^(Al-|Az-|Abu )/, "")
    .split(/[\s-]+/)
    .filter((w) => w && w !== "Al" && w !== "Az");
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

function Avatar({ r, i }: { r: SiteReciter; i: number }) {
  const [broken, setBroken] = useState(!r.photo);
  const img = useRef<HTMLImageElement>(null);
  // A photo that failed before hydration never fires onError: check once mounted.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setBroken(true);
  }, []);
  const cls = "h-14 w-14 flex-none rounded-full sm:h-[84px] sm:w-[84px]";
  if (broken) {
    const [bg, fg] = TINTS[i % TINTS.length];
    return (
      <span aria-hidden="true" className={`${cls} grid place-items-center text-[17px] font-semibold tracking-[.5px] sm:text-2xl`} style={{ background: bg, color: fg }}>
        {initials(r.name)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={img}
      src={r.photo}
      alt=""
      width={84}
      height={84}
      loading="lazy"
      onError={() => setBroken(true)}
      className={`${cls} object-cover shadow-[0_8px_20px_rgba(15,46,37,.14)]`}
    />
  );
}

export function RecitersView({ reciters }: { reciters: SiteReciter[] }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const [c, setC] = useState("all");
  const [q, setQ] = useState("");
  const fq = fold(q.trim());
  const list = reciters
    .filter((r) => (c === "all" ? true : c === "other" ? !MAIN.includes(r.country) : r.country === c))
    .filter((r) => !fq || [r.name, r.ar, r.id, r.country, COUNTRY_TA[r.country] ?? "", r.style].some((f) => fold(f).includes(fq)));
  const faces = ["alafasy", "sudais", "ghamdi", "abdulbaset"].map((id) => reciters.find((r) => r.id === id)).filter((r): r is SiteReciter => !!r);
  const groups = t.groups(reciters.length);

  return (
    <>
      <SiteNav active="quran" tone="light" />

      <section className="relative overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,#1f664c_0%,#0f2e25_55%,#081b16_100%)] text-sand-50">
        {/* A scene behind the heading, as on the other pages (owner 2026-11-30): Al-Muzzammil, « recite the Quran ». */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/073-al-muzzammil.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-[.4]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,60px)] pt-[clamp(40px,6vw,64px)] text-center">
          <div className="flex justify-center pl-3.5">
            {faces.map((r) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={r.id}
                src={r.photo}
                alt=""
                width={72}
                height={72}
                className="-ml-3.5 h-[clamp(56px,7vw,72px)] w-[clamp(56px,7vw,72px)] rounded-full border-[3px] border-primary-900 object-cover"
              />
            ))}
          </div>
          <p className={`m-0 mt-[22px] text-[12px] font-semibold uppercase text-gold-300 ${ta ? "font-site-tamil" : "tracking-[3px]"}`}>{t.eyebrow}</p>
          <h1 className={`m-0 mt-2 text-[clamp(32px,5vw,52px)] font-semibold leading-[1.12] tracking-[-.5px] ${ta ? "font-site-tamil" : ""}`}>
            {t.h1(reciters.length)} <Accent className="font-medium text-gold-300">{t.h1Accent}</Accent>
          </h1>
          <p className={`mx-auto mt-3 max-w-[600px] text-[clamp(14px,1.5vw,16px)] leading-[1.7] text-sand-300 ${ta ? "font-site-tamil" : ""}`}>{t.lead}</p>
          {/* Find a reciter by name (English or Arabic) or country (owner 2026-11-23). */}
          <div role="search" className="relative mx-auto mt-[26px] max-w-[560px] text-left">
            <label htmlFor="reciter-search" className="sr-only">
              {t.search}
            </label>
            <span className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 text-[#5a625e]">
              <SiteIcon name="search" size={20} />
            </span>
            <input
              id="reciter-search"
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setC("all");
              }}
              placeholder={t.searchPh}
              className={`min-h-[54px] w-full rounded-full border-0 bg-sand-50 py-4 pl-[50px] pr-5 font-[inherit] text-[15px] text-[#141716] shadow-[0_14px_34px_rgba(0,0,0,.3)] outline-none focus-visible:ring-2 focus-visible:ring-gold-400 ${ta ? "font-site-tamil" : ""}`}
            />
          </div>
        </Wrap>
      </section>

      <Wrap className="pt-[26px]">
        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div
            role="group"
            aria-label={t.filterBy}
            className="flex min-w-0 max-w-full flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
          >
            {GROUPS.map((g, i) => {
              const on = c === g;
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setC(g)}
                  className={`min-h-11 flex-none cursor-pointer whitespace-nowrap rounded-full px-4 font-[inherit] text-[13px] ${on ? "border border-primary-700 bg-[#eef6f1] font-semibold text-primary-900" : "border border-sand-300 bg-white font-medium text-[#2c322f]"} ${ta ? "font-site-tamil" : ""}`}
                >
                  {groups[i]}
                </button>
              );
            })}
          </div>
          <span className={`text-[13px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`} aria-live="polite">
            {list.length}
            {list.length === 1 ? t.one : t.many}
          </span>
        </div>
      </Wrap>

      <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[18px]">
        {list.length === 0 && (
          <p className={`m-0 rounded-[20px] border border-sand-200 bg-white px-5 py-8 text-center text-[15px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.none(q.trim())}</p>
        )}
        <section aria-label={t.eyebrow} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5 min-[901px]:grid-cols-3 min-[1025px]:grid-cols-4">
          {list.map((r, i) => (
            <Link prefetch={false}
              key={r.id}
              href={`/web-quran?reciter=${encodeURIComponent(r.id)}`}
              className="flex flex-row items-center gap-3.5 rounded-[20px] border border-sand-200 bg-white p-3.5 text-left text-inherit no-underline transition hover:-translate-y-0.5 hover:border-[#aed7c1] hover:shadow-[0_12px_28px_rgba(15,46,37,.10)] active:scale-[.98] sm:flex-col sm:gap-3 sm:px-[18px] sm:py-[22px] sm:text-center"
            >
              <Avatar r={r} i={i} />
              <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px] sm:items-center">
                <span className="text-[15px] font-semibold text-primary-900">{r.name}</span>
                <span lang="ar" dir="rtl" className="font-arabic text-[19px] leading-[1.6] text-gold-600">
                  {r.ar}
                </span>
                <span className={`text-xs text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>
                  {(ta ? COUNTRY_TA[r.country] ?? r.country : r.country) + " · " + r.style}
                </span>
                <span className={`mt-1.5 text-[13px] font-semibold text-primary-700 ${ta ? "font-site-tamil" : ""}`}>{t.listen}</span>
              </span>
            </Link>
          ))}
        </section>
      </Wrap>
    </>
  );
}
