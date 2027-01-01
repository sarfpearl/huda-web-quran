"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Accent, Eyebrow, Wrap } from "@/components/site/ui";
import { useSiteLang } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { RECITER_COUNT } from "@/lib/data/reciterCounts";

type Tag = "New" | "Improved" | "Fixed";
type Item = [Tag, string, string, string, string]; // tag, en title, en body, ta title, ta body

/** Built from the real merged pull requests (sarfpearl/huda-web-quran), newest first. */
const DAYS: { date: string; items: Item[] }[] = [
  { date: "1 Jan", items: [
    ["New", "HuDa is here", `Read and listen to the Quran free: ${RECITER_COUNT} reciters, the meaning in 47 languages and read aloud in six, prayer times and reading reminders.`, "HuDa வெளியானது", `குர்ஆனை இலவசமாக ஓதலாம், கேட்கலாம்: ${RECITER_COUNT} ஓதுபவர்கள், 47 மொழிகளில் பொருள், ஆறு மொழிகளில் பொருளை ஒலியாகக் கேட்கும் வசதி, தொழுகை நேரங்கள், ஓதல் நினைவூட்டல்கள்.`],
  ] },
];

/** Filter tabs only for the tags that have entries; one tag needs no tabs. */
const TAGS = (["New", "Improved", "Fixed"] as const).filter((tag) => DAYS.some((d) => d.items.some((x) => x[0] === tag)));

const COPY = {
  en: {
    eyebrow: "What's new", h1a: "Every improvement, ", h1b: "as it ships",
    lead: "HuDa changes a little almost every day. Here is what is new, what got better and what we fixed.",
    filterLbl: "Filter changes",
    months: { Jan: "January 2027" } as Record<string, string>,
    older: "Have an idea? ", tell: "Tell us →",
    filters: { all: "All", New: "New", Improved: "Improved", Fixed: "Fixed" },
    tags: { New: "New", Improved: "Improved", Fixed: "Fixed" },
    count: (n: number) => `${n} ${n === 1 ? "change" : "changes"}`,
    date: (d: string) => d,
  },
  ta: {
    eyebrow: "புதியவை", h1a: "ஒவ்வொரு மேம்பாடும், ", h1b: "வெளியானவுடன்",
    lead: "HuDa கிட்டத்தட்ட ஒவ்வொரு நாளும் சிறிது மாறுகிறது. புதியவை, மேம்பட்டவை, சரிசெய்தவை இங்கே.",
    filterLbl: "மாற்றங்களை வடிகட்டு",
    months: { Jan: "ஜனவரி 2027" } as Record<string, string>,
    older: "ஏதாவது யோசனை உள்ளதா? ", tell: "சொல்லுங்கள் →",
    filters: { all: "அனைத்தும்", New: "புதியவை", Improved: "மேம்பாடுகள்", Fixed: "சரிசெய்தவை" },
    tags: { New: "புதியது", Improved: "மேம்பாடு", Fixed: "சரிசெய்தது" },
    count: (n: number) => `${n} ${n === 1 ? "மாற்றம்" : "மாற்றங்கள்"}`,
    date: (d: string) => d.replace("Jan", "ஜன."),
  },
};

const TAG_CLS: Record<Tag, string> = {
  New: "bg-primary-700 text-white",
  Improved: "bg-gold-300 text-primary-900",
  Fixed: "border border-sand-300 bg-sand-100 text-gold-600",
};

export function WhatsNewPage() {
  const { lang } = useSiteLang();
  const t = COPY[lang];
  const ta = lang === "ta";
  const [filter, setFilter] = useState<"all" | Tag>("all");

  const days = DAYS.map((d) => ({ date: d.date, items: d.items.filter((x) => filter === "all" || x[0] === filter) })).filter((d) => d.items.length > 0);
  // One heading per month: a day's date ends with its month ("31 Dec", "23–24 Nov").
  const months = [...new Set(days.map((d) => d.date.slice(-3)))].map((m) => ({ m, days: days.filter((d) => d.date.endsWith(m)) }));

  return (
    <>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="none" tone="light" />
      </div>

      <section className="relative overflow-hidden bg-primary-900 text-sand-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/103-al-asr.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <Wrap className="relative pb-[clamp(36px,5vw,52px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="mt-2.5 max-w-[780px] text-[clamp(34px,5vw,52px)] font-semibold leading-[1.12]">
            {t.h1a}
            <Accent className="text-gold-300">{t.h1b}</Accent>
          </h1>
          <p className="mt-3.5 max-w-[620px] text-base leading-[1.7] text-sand-300">{t.lead}</p>
          {TAGS.length > 1 && (
            <div role="tablist" aria-label={t.filterLbl} className="mt-6 flex flex-wrap gap-2">
              {(["all", ...TAGS] as const).map((f) => {
                const sel = filter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    role="tab"
                    aria-selected={sel}
                    onClick={() => setFilter(f)}
                    className={`min-h-11 rounded-full px-[18px] text-sm ${sel ? "bg-gold-300 font-semibold text-primary-900" : "border border-white/25 bg-white/10 font-medium text-sand-100 backdrop-blur-sm"}`}
                  >
                    {t.filters[f]}
                  </button>
                );
              })}
            </div>
          )}
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(40px,6vw,64px)]">
        {months.map((group) => (
          <section key={group.m} className="mt-12 first:mt-0">
            <h2 className="mb-6 mt-0 text-[clamp(22px,2.6vw,28px)] font-semibold text-primary-900">{t.months[group.m] ?? group.m}</h2>
            <div className="flex flex-col gap-7">
              {group.days.map((d) => (
                <div key={d.date} className="grid grid-cols-1 gap-2.5 min-[641px]:grid-cols-[150px_minmax(0,1fr)] min-[641px]:gap-7">
                  <div className="self-start min-[641px]:sticky min-[641px]:top-[calc(var(--site-nav-h,105px)+20px)]">
                    <div className="text-[15px] font-semibold text-primary-900">{t.date(d.date)}</div>
                    <div className="text-[12px] text-[#5a625e]">{t.count(d.items.length)}</div>
                  </div>
                  <ul className="relative m-0 flex list-none flex-col gap-2.5 border-l-2 border-primary-100 p-0 pl-5">
                    <li aria-hidden="true" className="absolute -left-[8px] -top-[6px] h-3.5 w-3.5 rounded-full border-[3px] border-sand-50 bg-primary-600 shadow-[0_0_0_1px_theme(colors.primary.100)]" />
                    {d.items.map((x) => (
                      <li key={x[1]} className="flex flex-wrap items-start gap-3.5 rounded-2xl border border-sand-200 bg-white px-[18px] py-4">
                        <span className={`flex-none rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[.4px] ${TAG_CLS[x[0]]}`}>{t.tags[x[0]]}</span>
                        <span className="min-w-0 flex-[1_1_240px]">
                          <span className="block text-[15px] font-semibold text-primary-900">{ta ? x[3] : x[1]}</span>
                          <span className="mt-[3px] block text-sm leading-[1.6] text-[#5a625e]">{ta ? x[4] : x[2]}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="mb-0 mt-9 text-sm text-[#5a625e]">
          {t.older}
          <Link prefetch={false} href="/contact" className="font-semibold text-primary-700">
            {t.tell}
          </Link>
        </p>
      </Wrap>
    </>
  );
}
