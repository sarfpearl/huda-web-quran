"use client";

import { ListenLink } from "./ListenLink";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { fetchSurahGlyphs } from "@/lib/data/quranGlyphs";
import { SiteIcon } from "@/components/site/icons";
import { Wrap } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import {
  LazyGlyphAyah,
  ListenBand,
  MeaningText,
  ScenePanel,
  Segmented,
  useVisualMode,
  sceneVideo,
  ShareButton,
  TAMIL_LANG_NAMES,
  creditLine,
  useMeaningLang,
  useMeanings,
  type MeaningLang,
  type MeaningMap,
} from "./reading";
import { LangPicker, useMeaningOn } from "./LangPicker";
import { NOT_PHONE, PHONE_ONLY, ReaderSettings } from "./ReaderSettings";
import { AutoReadBar, AutoReadButton, useAutoRead } from "./AutoRead";
import { ScrollJump, usePastArea } from "./ScrollJump";
import { TextSizeButton, scaleStyle, useTextScale } from "./textScale";


import { GoToAyah, useJumpToAyah } from "./GoToAyah";
import { SCRIPT_COPY, useQuranScript } from "./MushafReader";
import { useHeight, useStuckNavHeight } from "./stickyTop";
import { AsideToggle, ReaderAside } from "./ReaderAside";

/*
 * A famous ayah / short passage (Read-Ayat-al-Kursi.dc.html): hero over the
 * Surah artwork, meaning-language chips, the ayah card (scene panel + the
 * chosen meaning + its translator), listen band, where it sits in the Quran,
 * and an aside with more famous ayat.
 */

export interface FamousAyahViewProps {
  slug: string;
  name: string;
  tamil: string;
  arabicLabel: string;
  surah: number;
  from: number;
  to: number;
  wholeSurah: boolean;
  head: { name: string; tamil: string; verses: number; revelation: "Meccan" | "Medinan"; juz: string };
  ayat: { ayah: number; arabic: string }[];
  langs: MeaningLang[];
  initial: MeaningMap;
  scene: string;
  reciterPhoto: string;
  more: { slug: string; name: string; tamil: string; ref: string; refTa: string }[];
}

const BISMILLAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

/** Arabic folded for matching: no marks, one alef (dropped), ى→ي, ة→ه. */
const fold = (w: string) =>
  w
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[ٱأإآا]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");

/**
 * The hero's Arabic in Tajweed colours (owner 2026-11-27, was a plain gold line):
 * the label's own words found in the passage's first ayah and drawn as Mushaf
 * glyphs. A Surah name not in its text (Al-Fatiha, Al-Ikhlas) shows the opening ayah.
 */
function HeroArabic({ surah, ayah, label, className }: { surah: number; ayah: number; label: string; className: string }) {
  const [spec, setSpec] = useState<{ ayah: number; from: number; to?: number; text: string } | null>(null);
  useEffect(() => {
    let live = true;
    fetchSurahGlyphs(surah).then((all) => {
      if (!all || !live) return;
      const want = label.split(" ").map(fold);
      const find = (a: number) => {
        const v = all.find((x) => x.a === a);
        if (!v) return null;
        const words = v.w.map((w) => fold(w[2]));
        for (let i = 0; i + want.length <= words.length; i++) {
          const hit = want.every((lw, k) => (want.length === 1 ? words[i + k].endsWith(lw) : words[i + k] === lw));
          if (hit) return { ayah: a, from: i, to: i + want.length, text: v.w.slice(i, i + want.length).map((w) => w[2]).join(" ") };
        }
        return null;
      };
      const opening = surah === 1 ? 2 : ayah;
      const v = all.find((x) => x.a === opening);
      // A long opening ayah: its first five words (Ayat al-Kursi: up to "هُوَ").
      const to = v && v.w.length > 6 ? 5 : undefined;
      setSpec(find(ayah) ?? (v ? { ayah: opening, from: 0, to, text: v.w.slice(0, to).map((w) => w[2]).join(" ") } : null));
    });
    return () => {
      live = false;
    };
  }, [surah, ayah, label]);
  if (!spec)
    return (
      <p lang="ar" dir="rtl" className={`font-arabic text-white ${className}`}>
        {label}
      </p>
    );
  return <GlyphAyah surah={surah} ayah={spec.ayah} from={spec.from} to={spec.to} text={spec.text} className={className} />;
}

const ordinalEn = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${s}`;
};

type P = FamousAyahViewProps;

const COPY = {
  en: {
    crumbQuran: "Quran",
    crumbFamous: "Famous ayat",
    title: (p: P) => p.name,
    sub: "Arabic with its meaning",
    meta: (p: P) =>
      p.wholeSurah
        ? `Surah ${p.surah} · ${p.head.verses} ayat · ${p.head.revelation === "Meccan" ? "Meccan" : "Madinan"}`
        : `Surah ${p.head.name} · ${p.from === p.to ? `Ayah ${p.from}` : `Ayat ${p.from}–${p.to}`} · ${p.head.revelation === "Meccan" ? "Meccan" : "Madinan"}`,
    listenHero: "Listen in HuDa",
    share: "Share",
    listen: "Listen ▸",
    meaningLang: "Meaning language",
    visualLabel: "Scene behind the Arabic",
    visuals: ["Video", "Image"],
    more: "More languages",
    langLabel: (l: MeaningLang) => l.name,
    bandTitle: "Hear it recited, word by word",
    bandBody: `${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlighting · the meaning spoken after the ayah`,
    bandCta: "Open in HuDa ▸",
    whereTitle: "Where it is in the Quran",
    whereBody: (p: P) => {
      if (p.wholeSurah)
        return `Surah ${p.head.name} is the ${ordinalEn(p.surah)} Surah of the Quran, with ${p.head.verses} ayat. It is in Juz ${p.head.juz}.`;
      const one = p.from === p.to;
      const what = one ? `Ayah ${p.from}` : `Ayat ${p.from}–${p.to}`;
      const after = p.from > 1 ? `after ayah ${p.from - 1}` : "";
      const before = p.to < p.head.verses ? `before ayah ${p.to + 1}` : "";
      const pos = [after, before].filter(Boolean).join(" and ");
      return `${what} of Surah ${p.head.name}, the ${ordinalEn(p.surah)} Surah. ${one ? "It comes" : "They come"} in Juz ${p.head.juz}${pos ? `, ${pos}` : ""}.`;
    },
    ownerNote: "",
    readAll: (p: P) => `Read all of ${p.head.name} →`,
    moreFamous: "More famous ayat",
    phoneTitle: "HuDa on your phone",
    phoneBody: "Android and iOS apps are coming soon, in shā’ Allāh.",
    notify: "Get notified →",
    listenAyah: (r: string) => `Listen to ${r} in HuDa`,
  },
  ta: {
    crumbQuran: "குர்ஆன்",
    crumbFamous: "பிரபல ஆயத்கள்",
    title: (p: P) => p.tamil,
    sub: "அரபியும் அதன் பொருளும்",
    meta: (p: P) =>
      p.wholeSurah
        ? `சூரா ${p.surah} · ${p.head.verses} ஆயத்கள் · ${p.head.revelation === "Meccan" ? "மக்கீ" : "மதனீ"}`
        : `சூரா ${p.head.tamil} · ${p.from === p.to ? `ஆயத் ${p.from}` : `ஆயத்கள் ${p.from}–${p.to}`} · ${p.head.revelation === "Meccan" ? "மக்கீ" : "மதனீ"}`,
    listenHero: "HuDa-வில் கேளுங்கள்",
    share: "பகிர்",
    listen: "கேளுங்கள் ▸",
    meaningLang: "பொருள் மொழி",
    visualLabel: "அரபிக்குப் பின்னால் காட்சி",
    visuals: ["வீடியோ", "படம்"],
    more: "மேலும் மொழிகள்",
    langLabel: (l: MeaningLang) => TAMIL_LANG_NAMES[l.id] ?? l.name,
    bandTitle: "வார்த்தைக்கு வார்த்தை ஓதுவதைக் கேளுங்கள்",
    bandBody: `${RECITER_COUNT} காரிகள், அவர்களில் ${WORD_SYNC_RECITER_COUNT} பேருடன் வார்த்தைக்கு வார்த்தை ஒளிரும் · ஆயத்துக்குப் பின் அதன் பொருள் ஒலி`,
    bandCta: "HuDa-வில் திற ▸",
    whereTitle: "குர்ஆனில் இது எங்கே உள்ளது",
    whereBody: (p: P) => {
      if (p.wholeSurah) return `சூரா ${p.head.tamil} குர்ஆனின் ${p.surah}-வது சூரா; ${p.head.verses} ஆயத்கள் கொண்டது. இது ${p.head.juz}-வது ஜுஸ்உவில் உள்ளது.`;
      const one = p.from === p.to;
      const what = one ? `${p.from}-வது ஆயத்` : `${p.from}–${p.to} ஆயத்கள்`;
      const both = p.from > 1 && p.to < p.head.verses;
      const after = p.from > 1 ? `${p.from - 1}-வது ஆயத்துக்குப் ${both ? "பின்னும்" : "பின்"}` : "";
      const before = p.to < p.head.verses ? `${p.to + 1}-வது ஆயத்துக்கு ${both ? "முன்னும்" : "முன்"}` : "";
      const pos = [after, before].filter(Boolean).join(" ");
      return `${what}, சூரா ${p.head.tamil} (${p.surah}-வது சூரா). ${one ? "இது" : "இவை"} ${p.head.juz}-வது ஜுஸ்உவில்${pos ? `, ${pos}` : ""} வருகி${one ? "றது" : "ன்றன"}.`;
    },
    ownerNote: "",
    readAll: (p: P) => `சூரா ${p.head.tamil} முழுவதையும் படியுங்கள் →`,
    moreFamous: "மேலும் பிரபல ஆயத்கள்",
    phoneTitle: "உங்கள் தொலைபேசியில் HuDa",
    phoneBody: "Android, iOS செயலிகள் விரைவில் வருகின்றன, இன் ஷா அல்லாஹ்.",
    notify: "அறிவிப்பு பெறுங்கள் →",
    listenAyah: (r: string) => `${r} — HuDa-வில் கேளுங்கள்`,
  },
};

export function FamousAyahView(p: FamousAyahViewProps) {
  const t = useCopy(COPY);
  const { site, current, lang, pick } = useMeaningLang(p.langs);
  const [meaningOn] = useMeaningOn();
  const { meanings, load } = useMeanings(p.surah, p.initial);
  useEffect(() => load(current), [current, load]);
  const [visual, pickVisual] = useVisualMode();
  const bar = useRef<HTMLDivElement>(null);
  const navH = useStuckNavHeight();
  const barH = useHeight(bar);
  const jump = useJumpToAyah((_s, a) => `ayah-${a}`, bar);
  const [script, pickScript] = useQuranScript();
  const autoItems = useMemo(() => p.ayat.map((a) => ({ id: `ayah-${a.ayah}`, surah: p.surah, ayah: a.ayah })), [p.ayat, p.surah]);
  const barTop = useCallback(() => bar.current?.offsetHeight ?? 0, []);
  const auto = useAutoRead(autoItems, barTop);
  const [textScale] = useTextScale();
  const area = useRef<HTMLElement>(null);
  const pastAyat = usePastArea(area, bar, navH);
  // Phones: the options in the nav's settings sheet; "Go to" only for a longer passage.
  const goSegments = p.ayat.length > 3 ? [{ surah: p.surah, from: p.from, to: p.to, name: p.head.name, tamil: p.head.tamil, ayat: p.ayat }] : undefined;

  const ta = site === "ta";
  const listenUrl = (a: number) => `${a > 1 ? `/surah/${p.surah}/${a}` : `/surah/${p.surah}`}?play=1`;
  const readUrl = `/surah/${p.surah}/read`;
  const refText = p.from === p.to ? `${p.surah}:${p.from}` : `${p.surah}:${p.from}–${p.to}`;
  const pill = "inline-flex min-h-11 items-center rounded-full border border-sand-300 bg-white px-4 text-sm text-primary-900 no-underline hover:border-primary-700";

  return (
    <>
      <SiteNav
        active="quran"
        tone="light"
        tool={
          <>
            <AutoReadButton auto={auto} compact className={PHONE_ONLY} />
            <ReaderSettings visual={visual} onVisual={pickVisual} langs={p.langs} lang={current} onLang={pick} segments={goSegments} onGo={goSegments ? jump : undefined} />
          </>
        }
      />
      <AutoReadBar auto={auto} />
      {/* Moves only within the ayat (first ayah to the last one's meaning), not the whole page (owner 2026-11-27). */}
      <ScrollJump area="#ayah-area" />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.scene} alt="" aria-hidden="true" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.4),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,56px)] pt-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[14px] leading-none text-sand-300">
            <Link prefetch={false} href="/quran" className="inline-flex min-h-7 items-center text-sand-200 no-underline hover:text-white">
              {t.crumbQuran}
            </Link>
            <SiteIcon name="chevronRight" size={15} className="flex-none opacity-70" />
            <Link prefetch={false} href="/quran?tab=famous" className="inline-flex min-h-7 items-center text-sand-200 no-underline hover:text-white">
              {t.crumbFamous}
            </Link>
            <SiteIcon name="chevronRight" size={15} className="flex-none opacity-70" />
            <span className="inline-flex min-h-7 items-center font-medium text-white">{t.title(p)}</span>
          </nav>
          <div className="mt-[clamp(26px,4vw,40px)] text-center">
            <HeroArabic surah={p.surah} ayah={p.from} label={p.arabicLabel} className="m-0 text-center text-[clamp(36px,5vw,50px)] leading-[1.6] [text-shadow:0_1px_3px_rgba(0,0,0,.6)]" />
            <h1 className={`m-0 mt-1.5 text-[clamp(32px,5vw,48px)] font-semibold leading-[1.1] tracking-[-.5px] ${ta ? "font-site-tamil" : ""}`}>
              {t.title(p)} <span className="font-site-accent font-medium italic text-gold-300">({p.wholeSurah ? p.surah : refText})</span>
            </h1>
            <p className="m-0 mt-2 text-[clamp(15px,1.6vw,18px)] text-sand-200">{t.sub}</p>
            <p className="m-0 mt-3 text-sm text-sand-300">{t.meta(p)}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <ListenLink href={listenUrl(p.from)} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gold-400 px-[22px] font-semibold text-primary-900 no-underline">
                <SiteIcon name="play" size={18} />
                {t.listenHero}
              </ListenLink>
              <ShareButton label={t.share} title={p.name} />
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── Toolbar (wider screens; phones use the nav's settings sheet): sticks under the nav, like the Surah and Juz pages. ── */}
      {/* It stays only while the ayat are on screen; past the last ayah it slides away (owner 2026-11-27). */}
      <div
        ref={bar}
        style={{ top: navH }}
        aria-hidden={pastAyat || undefined}
        className={`sticky z-40 ${NOT_PHONE} border-b border-sand-200 bg-white transition duration-200 ${pastAyat ? "pointer-events-none -translate-y-full opacity-0" : ""}`}
      >
        <Wrap className="relative flex flex-wrap items-center gap-2 py-3">
          <Segmented label={SCRIPT_COPY[ta ? "ta" : "en"].label} value={script} onPick={pickScript} options={[{ id: "uthmani", text: SCRIPT_COPY[ta ? "ta" : "en"].uthmani }, { id: "indopak", text: SCRIPT_COPY[ta ? "ta" : "en"].indopak }]} />
          <Segmented textFrom="never" label={t.visualLabel} value={visual} onPick={pickVisual} options={[{ id: "video", text: t.visuals[0], icon: "video" }, { id: "image", text: t.visuals[1], icon: "image" }]} />
          <TextSizeButton className="ml-auto" />
          <AutoReadButton auto={auto} />
          <LangPicker langs={p.langs} value={current} onPick={pick} label={t.meaningLang} />
          {goSegments && <GoToAyah segments={goSegments} onGo={jump} />}
          {/* The sidebar's hide / show, at the toolbar's right end, next to the sidebar it moves. */}
          <AsideToggle />
        </Wrap>
      </div>

      {/* ── Body ── */}
      <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[clamp(28px,4vw,48px)]">
        <div className="flex flex-col items-stretch gap-[clamp(24px,3vw,40px)] min-[901px]:flex-row min-[901px]:items-start">
          <main data-read-col className="min-w-0 flex-1 select-text" style={scaleStyle(textScale)}>
            <article id="ayah-area" ref={area} style={{ scrollMarginTop: navH + barH + 12 }} className="rounded-[20px] border border-sand-200 bg-white px-[18px] py-[22px] shadow-[0_16px_40px_rgba(15,46,37,.06)] sm:rounded-[26px] sm:p-[clamp(22px,3vw,36px)]">
              {p.wholeSurah && p.surah !== 1 && p.surah !== 9 && (
                <ScenePanel scene={p.scene} video={sceneVideo(p.surah, 1)} className="mb-6">
                  {/* 1:1's own Tajweed glyphs (first four words, no ayah ornament), like every other ayah here. */}
                  <GlyphAyah surah={1} ayah={1} to={4} text={BISMILLAH} className="m-0 text-center text-[length:calc(clamp(26px,3.6vw,36px)*var(--rs,1))] leading-[1.9]" />
                </ScenePanel>
              )}
              {p.ayat.map((a, i) => {
                const ref = `${p.surah}:${a.ayah}`;
                return (
                  <div key={a.ayah} id={`ayah-${a.ayah}`} className={i > 0 ? "mt-8 border-t border-sand-100 pt-8" : ""}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-grid h-10 min-w-[52px] place-items-center rounded-xl bg-[#eef6f1] px-2.5 text-sm font-semibold text-primary-700">{ref}</span>
                      <ListenLink
                        href={listenUrl(a.ayah)}
                        aria-label={t.listenAyah(ref)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#aed7c1] px-4 text-sm font-semibold text-primary-700 no-underline hover:bg-[#eef6f1]"
                      >
                        <SiteIcon name="play" size={16} />
                        {t.listen}
                      </ListenLink>
                    </div>
                    {/* The Arabic, then its meaning under it on the same scene (like the Surah and Juz pages). */}
                    <ScenePanel scene={p.scene} video={sceneVideo(p.surah, a.ayah)} className="mt-[22px] scroll-mt-[124px]">
                      <LazyGlyphAyah surah={p.surah} ayah={a.ayah} text={a.arabic} active={auto.activeFor(`ayah-${a.ayah}`)} className="m-0 text-right text-[length:calc(clamp(30px,4.4vw,46px)*var(--rs,1))] leading-[2]" />
                      {meaningOn && (
                        <div className="mt-4 border-t border-white/15 pt-4">
                          <MeaningText l={lang} text={meanings[current]?.[a.ayah]} onDark className="m-0 min-w-0" />
                        </div>
                      )}
                    </ScenePanel>
                  </div>
                );
              })}
              <p className="m-0 mt-[22px] text-xs text-[#5a625e]" dir="auto">
                {creditLine(lang, site)}
              </p>
            </article>

            <ListenBand photo={p.reciterPhoto} title={t.bandTitle} body={t.bandBody} cta={t.bandCta} href={listenUrl(p.from)} className="mt-[18px]" compact />

            <section className="mt-[34px]">
              <h2 className="m-0 text-[clamp(19px,2vw,22px)] font-semibold text-primary-900">{t.whereTitle}</h2>
              <p className="m-0 mt-2.5 text-[15px] leading-[1.7] text-[#5a625e]">{t.whereBody(p)}</p>
              {t.ownerNote && <p className="m-0 mt-2.5 text-[13px] text-gold-600">{t.ownerNote}</p>}
              <div className="mt-4 flex flex-wrap gap-2.5">
                {p.from > 1 && (
                  <Link prefetch={false} href={`${readUrl}#ayah-${p.from - 1}`} className={pill}>
                    ‹ {p.surah}:{p.from - 1}
                  </Link>
                )}
                {p.to < p.head.verses && (
                  <Link prefetch={false} href={`${readUrl}#ayah-${p.to + 1}`} className={pill}>
                    {p.surah}:{p.to + 1} ›
                  </Link>
                )}
                <Link prefetch={false} href={`${readUrl}#ayah-${p.from}`} className="inline-flex min-h-11 items-center rounded-full bg-primary-700 px-[18px] text-sm font-semibold text-white no-underline">
                  {t.readAll(p)}
                </Link>
              </div>
            </section>
          </main>

          <ReaderAside items={p.more} top={navH + (pastAyat ? 0 : barH) + 16} />
        </div>
      </Wrap>
    </>
  );
}
