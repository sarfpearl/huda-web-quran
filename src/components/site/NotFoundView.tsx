"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteNav } from "./SiteNav";
import { SiteShell } from "./SiteShell";
import { SiteIcon } from "./icons";
import { Accent, Wrap } from "./ui";
import { useCopy } from "@/lib/site/lang";
import { quranImageUrl } from "@/lib/data/quran";

/**
 * The website's 404 and error pages (src/app/not-found.tsx, error.tsx).
 * They can also show under /surah/… or /juz/… URLs, inside the app's fixed,
 * overflow-hidden home wrapper — so the page is its own fixed, scrollable
 * layer. `data-not-found` keeps the opening splash off (globals.css).
 */

const COPY = {
  en: {
    eyebrow: "Error 404", h1a: "This path ", h1b: "leads nowhere",
    lead: "The page you were looking for has moved or never existed. Let's get you back on the way.",
    sLabel: "Search a Surah", sPh: "Search a Surah, e.g. Ya-Sin or 36", sBtn: "Search", sNone: "No Surah found — showing all Surahs.",
    l1t: "Read the Quran", l1b: "All 114 Surahs with their meaning",
    l2t: "Go home", l2b: "Start again from the front page",
    l3t: "Learn HuDa", l3b: "Guides for every feature",
    eEyebrow: "Something went wrong", eH1a: "We couldn't ", eH1b: "load this page",
    eLead: "Something broke on our side. Please try again — if it keeps happening, tell us and we'll fix it.",
    retry: "Try again", report: "Report it",
  },
  ta: {
    eyebrow: "பிழை 404", h1a: "இந்த வழி ", h1b: "எங்கும் செல்லவில்லை",
    lead: "நீங்கள் தேடிய பக்கம் இடம் மாறியிருக்கலாம் அல்லது இல்லாமல் இருக்கலாம். வாருங்கள், சரியான வழிக்குத் திரும்புவோம்.",
    sLabel: "சூராவைத் தேடுக", sPh: "சூராவைத் தேடுக, எ.கா. யாஸீன் அல்லது 36", sBtn: "தேடு", sNone: "சூரா கிடைக்கவில்லை — எல்லா சூராக்களும் காட்டப்படுகின்றன.",
    l1t: "குர்ஆனைப் படியுங்கள்", l1b: "114 சூராக்களும் பொருளுடன்",
    l2t: "முகப்புக்குச் செல்", l2b: "முதல் பக்கத்திலிருந்து மீண்டும் தொடங்குங்கள்",
    l3t: "HuDa-வைக் கற்றுக்கொள்ளுங்கள்", l3b: "ஒவ்வொரு வசதிக்கும் வழிகாட்டிகள்",
    eEyebrow: "ஏதோ தவறு நடந்தது", eH1a: "இந்தப் பக்கத்தை ", eH1b: "ஏற்ற முடியவில்லை",
    eLead: "எங்கள் பக்கத்தில் ஏதோ உடைந்துவிட்டது. மீண்டும் முயலுங்கள் — தொடர்ந்தால் எங்களிடம் சொல்லுங்கள், சரிசெய்வோம்.",
    retry: "மீண்டும் முயல்க", report: "தெரிவிக்க",
  },
};

type Copy = (typeof COPY)["en"];

export function NotFoundView() {
  return (
    <Layer>
      <NotFoundBody />
    </Layer>
  );
}

export function ErrorView({ reset }: { reset: () => void }) {
  return (
    <Layer>
      <ErrorBody reset={reset} />
    </Layer>
  );
}

function Layer({ children }: { children: React.ReactNode }) {
  return (
    <div data-not-found className="fixed inset-0 z-[60] overflow-y-auto overflow-x-hidden bg-sand-50 select-text">
      <SiteShell>{children}</SiteShell>
    </div>
  );
}

function Hero({ eyebrow, h1a, h1b, lead, children }: { eyebrow: string; h1a: string; h1b: string; lead: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-[#081b16] text-sand-50">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={quranImageUrl("surah", 18)} alt="" aria-hidden width={1600} height={900} className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="absolute inset-0 bg-black/[.54]" />
      <div className="relative">
        <SiteNav active="none" tone="dark" />
      </div>
      <Wrap className="relative pb-[clamp(64px,10vw,120px)] pt-[clamp(56px,9vw,110px)] text-center">
        <p className="m-0 text-[12px] font-semibold uppercase tracking-[3px] text-[#e8d19a]">{eyebrow}</p>
        <h1 className="mx-auto mb-0 mt-3.5 max-w-[760px] text-[clamp(34px,5.6vw,58px)] font-semibold leading-[1.12]">
          {h1a}
          <Accent className="text-[#e8d19a]">{h1b}</Accent>
        </h1>
        <p className="mx-auto mb-0 mt-4 max-w-[540px] text-[clamp(15px,1.6vw,18px)] leading-[1.65] text-sand-200">{lead}</p>
        {children}
      </Wrap>
    </section>
  );
}

function Links({ t }: { t: Copy }) {
  const links: [string, string, string, "book" | "home" | "help"][] = [
    [t.l1t, t.l1b, "/quran", "book"],
    [t.l2t, t.l2b, "/", "home"],
    [t.l3t, t.l3b, "/learn", "help"],
  ];
  return (
    <Wrap className="pb-[clamp(56px,8vw,90px)] pt-[clamp(40px,6vw,64px)]">
      <div className="grid grid-cols-1 gap-3.5 min-[901px]:grid-cols-3">
        {links.map(([title, body, href, icon]) => (
          <Link prefetch={false}
            key={href}
            href={href}
            className="flex min-h-11 items-center gap-4 rounded-[22px] border border-sand-200 bg-white p-6 text-inherit no-underline hover:border-sand-300 hover:shadow-sm"
          >
            <span className="grid h-12 w-12 flex-none place-items-center rounded-[14px] bg-[#eef6f1] text-primary-700">
              <SiteIcon name={icon} className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-[17px] font-semibold text-primary-900">{title}</span>
              <span className="mt-0.5 block text-[13px] text-[#5a625e]">{body}</span>
            </span>
          </Link>
        ))}
      </div>
    </Wrap>
  );
}

function NotFoundBody() {
  const t = useCopy(COPY);
  const router = useRouter();
  const [q, setQ] = useState("");

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    if (!query) return;
    const [{ SURAH_METADATA_LIST }, { SURAH_NAMES }, { searchSurahs }] = await Promise.all([
      import("@/lib/data/surahList"),
      import("@/lib/data/surahNames"),
      import("@/lib/data/surahSearch"),
    ]);
    const list = SURAH_METADATA_LIST.map((s) => ({ number: s.num, name: s.name, arabicName: SURAH_NAMES[s.num - 1]?.[0] ?? "", theme: s.theme }));
    const hit = searchSurahs(list, query)[0];
    router.push(hit ? `/surah/${hit.number}/read` : "/quran");
  };

  return (
    <>
      <Hero eyebrow={t.eyebrow} h1a={t.h1a} h1b={t.h1b} lead={t.lead}>
        <form role="search" onSubmit={search} className="mx-auto mt-[30px] flex max-w-[520px] gap-2 rounded-full border border-white/25 bg-white/10 p-1.5">
          <label htmlFor="nf-search" className="sr-only">
            {t.sLabel}
          </label>
          <input
            id="nf-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.sPh}
            className="min-w-0 flex-auto rounded-full border-0 bg-transparent px-4 py-2.5 text-[15px] text-white placeholder:text-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-300"
          />
          <button type="submit" className="min-h-11 flex-none cursor-pointer rounded-full border-0 bg-gold-400 px-5 py-2.5 text-[14px] font-semibold text-primary-900 hover:bg-gold-300">
            {t.sBtn}
          </button>
        </form>
      </Hero>
      <Links t={t} />
    </>
  );
}

function ErrorBody({ reset }: { reset: () => void }) {
  const t = useCopy(COPY);
  return (
    <>
      <Hero eyebrow={t.eEyebrow} h1a={t.eH1a} h1b={t.eH1b} lead={t.eLead}>
        <div className="mt-[30px] flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-0 bg-gold-400 px-6 text-[15px] font-semibold text-primary-900 hover:bg-gold-300">
            <SiteIcon name="refresh" className="h-[18px] w-[18px]" />
            {t.retry}
          </button>
          <Link prefetch={false} href="/contact" className="inline-flex min-h-12 items-center rounded-full border border-white/30 bg-white/10 px-6 text-[15px] font-semibold text-sand-50 no-underline hover:bg-white/20">
            {t.report}
          </Link>
        </div>
      </Hero>
      <Links t={t} />
    </>
  );
}
