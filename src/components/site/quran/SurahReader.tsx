"use client";

import { ListenLink } from "./ListenLink";
import Link from "next/link";
import { quranImageUrl } from "@/lib/data/quran";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { IndoPakAyah, MushafReader, SCRIPT_COPY, SurahHead, useIndoPakAyat, useQuranScript } from "./MushafReader";
import { surahMeaning } from "@/lib/data/surahMeaningsTa";
import { SURAH_NAMES } from "@/lib/data/surahNames";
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
  creditLine,
  useMeaningLang,
  useMeanings,
  type MeaningLang,
  type MeaningMap,
} from "./reading";
import { GoToAyah, useHashLanding, useJumpToAyah } from "./GoToAyah";
import { LangPicker, useMeaningOn } from "./LangPicker";
import { useHeight, useStuckNavHeight } from "./stickyTop";
import { AsideToggle, ReaderAside, asideForSurah } from "./ReaderAside";
import { NOT_PHONE, PHONE_ONLY, ReaderSettings } from "./ReaderSettings";
import { AutoReadBar, AutoReadButton, useAutoRead } from "./AutoRead";
import { ScrollJump, usePastArea } from "./ScrollJump";
import { TextSizeButton, scaleStyle, useTextScale } from "./textScale";



/*
 * A Surah's reading page (Surah-Ya-Sin.dc.html): hero, meaning-language chips
 * + "go to ayah", the Bismillah, every ayah on the dark scene panel with its
 * meaning in ONE chosen language, prev/next Surah, credits, listen band.
 * Used by /surah/<n>/read (meaning = site language) and
 * /surah/<n>/read/<lang> (meaning = that language).
 */

export interface SurahNeighbour {
  n: number;
  name: string;
  tamil: string;
  arabic: string;
}

export interface SurahReaderProps {
  n: number;
  surah: { name: string; tamil: string; arabicTitle: string; verses: number; revelation: "Meccan" | "Medinan"; juz: string };
  scene: string;
  reciterPhoto: string;
  ayat: { ayah: number; arabic: string }[];
  famous: Record<number, { slug: string; name: string; tamil: string }[]>;
  langs: MeaningLang[];
  initial: MeaningMap;
  /** Meaning of the Bismillah (1:1) in the initial languages. */
  bismillah: MeaningMap;
  /** Language page: its meaning language. */
  fixedLang?: string;
  /** Language page: heading in that language's own words. */
  native?: { h1: string; sub: string; dir: "ltr" | "rtl"; font?: string; lang: string };
  prev?: SurahNeighbour;
  next?: SurahNeighbour;
  /** Server-rendered links to the other language pages. */
  children?: React.ReactNode;
}

const BISMILLAH = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";
const READ_MODE_KEY = "huda-site-read-mode";


const COPY = {
  en: {
    crumbQuran: "Quran",
    crumbSurahs: "Surahs",
    h1: (p: { name: string; tamil: string }) => `Surah ${p.name}`,
    sub: "Arabic with its meaning, ayah by ayah",
    listenCta: (p: { name: string; tamil: string }) => `Listen to ${p.name} in HuDa`,
    share: "Share",
    meaningLang: "Meaning language",
    more: "More languages",
    modeLabel: "How to read",
    modes: ["Ayah", "Reading"],
    modeTips: ["Ayah mode", "Reading mode"],
    visualLabel: "Scene behind the Arabic",
    visuals: ["Video", "Image"],
    modeHint: ["Arabic with its meaning", "Only the Arabic, like a Mushaf"],
    otherSurahs: "Other Surahs",
    prev: "Previous",
    next: "Next",
    arabicCredit: "Arabic: Uthmani script",
    allCredits: "All credits",
    bandTitle: (p: { name: string; tamil: string }) => `Hear ${p.name} recited, word by word`,
    bandBody: `${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlighting · the meaning spoken after each ayah, in six languages`,
    bandCta: "Open in HuDa ▸",
    listenAyah: (r: string) => `Listen to ${r} in HuDa`,
    otherLangs: "Read this Surah in another language",
    facts: (p: { n: number; verses: number; place: string; juz: string }) => [`Surah ${p.n}`, `${p.verses} ayat`, p.place === "Meccan" ? "Meccan" : "Madinan", `Juz ${p.juz}`],
    nameOf: (s: { name: string; tamil: string }) => s.name,
  },
  ta: {
    crumbQuran: "குர்ஆன்",
    crumbSurahs: "சூராக்கள்",
    h1: (p: { name: string; tamil: string }) => `சூரா ${p.tamil}`,
    sub: "அரபியும் அதன் பொருளும், ஆயத் ஆயத்தாக",
    listenCta: () => "HuDa-வில் கேளுங்கள்",
    share: "பகிர்",
    meaningLang: "பொருள் மொழி",
    more: "மேலும் மொழிகள்",
    modeLabel: "படிக்கும் முறை",
    modes: ["ஆயத்", "வாசிப்பு"],
    modeTips: ["ஆயத் முறை", "வாசிப்பு முறை"],
    visualLabel: "அரபிக்குப் பின்னால் காட்சி",
    visuals: ["வீடியோ", "படம்"],
    modeHint: ["அரபியும் அதன் பொருளும்", "அரபி மட்டும், முஸ்ஹஃப் போல"],
    otherSurahs: "மற்ற சூராக்கள்",
    prev: "முந்தையது",
    next: "அடுத்தது",
    arabicCredit: "அரபி: உஸ்மானி எழுத்து",
    allCredits: "அனைத்து நன்றிகளும்",
    bandTitle: () => "வார்த்தைக்கு வார்த்தை ஓதுவதைக் கேளுங்கள்",
    bandBody: `${RECITER_COUNT} காரிகள், அவர்களில் ${WORD_SYNC_RECITER_COUNT} பேருடன் வார்த்தைக்கு வார்த்தை ஒளிரும் · ஒவ்வொரு ஆயத்துக்குப் பின்னும் ஆறு மொழிகளில் பொருள் ஒலி`,
    bandCta: "HuDa-வில் திற ▸",
    listenAyah: (r: string) => `${r} — HuDa-வில் கேளுங்கள்`,
    otherLangs: "இந்த சூராவை வேறு மொழியில் படிக்க",
    facts: (p: { n: number; verses: number; place: string; juz: string }) => [`சூரா ${p.n}`, `${p.verses} ஆயத்கள்`, p.place === "Meccan" ? "மக்கீ" : "மதனீ", `ஜுஸ்உ ${p.juz}`],
    nameOf: (s: { name: string; tamil: string }) => s.tamil,
  },
};

export function SurahReader(p: SurahReaderProps) {
  const { n, surah } = p;
  const t = useCopy(COPY);
  const { site, current, lang, pick } = useMeaningLang(p.langs, p.fixedLang);
  const { meanings, load } = useMeanings(n, p.initial);
  const bism = useMeanings(1, p.bismillah);
  const showBismillah = n !== 1 && n !== 9;
  const { load: loadBism } = bism;

  useEffect(() => {
    load(current);
    if (showBismillah) loadBism(current);
  }, [current, load, loadBism, showBismillah]);

  const [script, pickScript] = useQuranScript();
  const sc = SCRIPT_COPY[site === "ta" ? "ta" : "en"];
  const [visual, pickVisual] = useVisualMode();
  // Ayah mode (Arabic + meaning, the default and what search engines read) or
  // Reading mode (only the Arabic, flowing like a Mushaf). Remembered per viewer.
  const [mode, setMode] = useState<"ayah" | "read">("ayah");
  useEffect(() => {
    try {
      if (localStorage.getItem(READ_MODE_KEY) === "read") setMode("read");
    } catch {}
  }, []);
  const pickMode = (m: "ayah" | "read") => {
    setMode(m);
    try {
      localStorage.setItem(READ_MODE_KEY, m);
    } catch {}
  };
  const [meaningOn] = useMeaningOn();
  const navH = useStuckNavHeight();
  const bar = useRef<HTMLDivElement>(null);
  const barH = useHeight(bar);
  const area = useRef<HTMLDivElement>(null);
  const pastAyat = usePastArea(area, bar, navH);
  const aside = useMemo(() => asideForSurah(n), [n]);
  const autoItems = useMemo(() => p.ayat.map((a) => ({ id: `ayah-${a.ayah}`, surah: n, ayah: a.ayah })), [p.ayat, n]);
  const barTop = useCallback(() => bar.current?.offsetHeight ?? 0, []);
  const auto = useAutoRead(autoItems, barTop, mode === "read");
  const [textScale] = useTextScale();
  useEffect(() => {
    auto.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  const jump = useJumpToAyah((_s, a) => `ayah-${a}`, bar);
  useHashLanding(bar);
  const indo = useIndoPakAyat([n], script === "indopak");
  const nameP = { name: surah.name, tamil: surah.tamil };
  const appUrl = `/surah/${n}`;
  const readHref = (k: number) => (p.fixedLang ? `/surah/${k}/read/${p.fixedLang}` : `/surah/${k}/read`);
  const nat = p.native;
  const h1 = nat ? nat.h1 : site === "ta" ? COPY.ta.h1(nameP) : COPY.en.h1(nameP);
  const sub = nat ? nat.sub : t.sub;



  return (
    <>
      <SiteNav
        active="quran"
        tone="light"
        tool={
          <>
          <AutoReadButton auto={auto} compact className={PHONE_ONLY} />
          <ReaderSettings
            mode={mode}
            onMode={pickMode}
            visual={visual}
            onVisual={pickVisual}
            langs={p.langs}
            lang={current}
            onLang={pick}
            segments={[{ surah: n, from: 1, to: surah.verses, name: surah.name, tamil: surah.tamil, ayat: p.ayat }]}
            onGo={jump}
          />
          </>
        }
      />
      <AutoReadBar auto={auto} />
      <ScrollJump area="#ayah-area" />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* The same artwork as this Surah's card in the library, carried into the banner. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={quranImageUrl("surah", n)} alt="" aria-hidden="true" width={1280} height={720} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover opacity-[.5]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,27,22,.45)_0%,rgba(15,46,37,.7)_55%,rgba(8,27,22,.96)_100%)]" />
        <Wrap className="relative pb-[clamp(40px,6vw,58px)] pt-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[14px] leading-none text-sand-300">
            <Link prefetch={false} href="/quran" className="inline-flex min-h-7 items-center text-sand-200 no-underline hover:text-white">
              {t.crumbQuran}
            </Link>
            <SiteIcon name="chevronRight" size={15} className="flex-none opacity-70" />
            <Link prefetch={false} href="/quran" className="inline-flex min-h-7 items-center text-sand-200 no-underline hover:text-white">
              {t.crumbSurahs}
            </Link>
            <SiteIcon name="chevronRight" size={15} className="flex-none opacity-70" />
            <span className="inline-flex min-h-7 items-center font-medium text-white">{t.nameOf(nameP)}</span>
          </nav>
          <div className="mt-[clamp(26px,4vw,40px)] text-center">
            <p
              lang="ar"
              dir="rtl"
              className={`m-0 font-arabic ${script === "indopak" ? "quran-indopak" : ""} text-[clamp(38px,5.6vw,56px)] leading-[1.5] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)]`}
            >
              {surah.arabicTitle}
            </p>
            <h1
              className="m-0 mt-1 text-[clamp(32px,5vw,52px)] font-semibold leading-[1.1] tracking-[-.5px]"
              lang={nat?.lang}
              dir={nat?.dir}
              style={nat?.font ? { fontFamily: nat.font } : undefined}
            >
              {h1} <span className="font-site-accent font-medium italic text-gold-300">({n})</span>
            </h1>
            <p className="m-0 mt-2 text-[clamp(15px,1.6vw,18px)] text-sand-200" lang={nat?.lang} dir={nat?.dir} style={nat?.font ? { fontFamily: nat.font } : undefined}>
              {sub}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {t.facts({ n, verses: surah.verses, place: surah.revelation, juz: surah.juz }).map((f) => (
                <span key={f} className="rounded-full border border-white/[.18] bg-white/[.08] px-3 py-1.5 text-[13px] text-sand-200">
                  {f}
                </span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <ListenLink href={`${appUrl}?play=1`} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gold-400 px-[22px] font-semibold text-primary-900 no-underline">
                <SiteIcon name="play" size={18} />
                {t.listenCta(nameP)}
              </ListenLink>
              <ShareButton label={t.share} title={`Surah ${surah.name}`} />
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── Toolbar: sticks under the nav. Phones: [script] … [go to] / [mode][video|image] … [language]. ── */}
      <div
        ref={bar}
        style={{ top: navH }}
        aria-hidden={pastAyat || undefined}
        className={`sticky z-40 ${NOT_PHONE} border-b border-sand-200 bg-white transition duration-200 ${pastAyat ? "pointer-events-none -translate-y-full opacity-0" : ""}`}
      >
        <Wrap className="relative flex flex-wrap items-center gap-x-2 gap-y-2 py-2 sm:gap-y-3 sm:py-3">
          <Segmented className="order-1" label={sc.label} value={script} onPick={pickScript} options={[{ id: "uthmani", text: sc.uthmani }, { id: "indopak", text: sc.indopak }]} />
          <span aria-hidden="true" className="order-3 h-0 basis-full sm:hidden" />
          <Segmented className="order-4 sm:order-2" textFrom="lg" label={t.modeLabel} value={mode} onPick={pickMode} options={[{ id: "ayah", text: t.modes[0], icon: "list", tip: t.modeTips[0] }, { id: "read", text: t.modes[1], icon: "book", tip: t.modeTips[1] }]} />
          {mode === "ayah" && <Segmented className="order-5 sm:order-3" textFrom="never" label={t.visualLabel} value={visual} onPick={pickVisual} options={[{ id: "video", text: t.visuals[0], icon: "video" }, { id: "image", text: t.visuals[1], icon: "image" }]} />}
          <TextSizeButton className="ml-auto sm:order-4" />
          <AutoReadButton auto={auto} className="sm:order-4" />
          {mode === "ayah" && <LangPicker className="sm:order-4" langs={p.langs} value={current} onPick={pick} label={t.meaningLang} />}
          <GoToAyah className="order-2 sm:order-5" segments={[{ surah: n, from: 1, to: surah.verses, name: surah.name, tamil: surah.tamil, ayat: p.ayat }]} onGo={jump} />
          {/* The sidebar's hide / show, at the toolbar's right end, next to the sidebar it moves. */}
          <AsideToggle className="order-6" />
        </Wrap>
      </div>

      {/* ── Reader ── */}
      <main className="select-text" style={scaleStyle(textScale)}>
        <Wrap className="pt-[clamp(28px,4vw,44px)]">
          {/* The ayat, and from 901px the sidebar beside them (like the famous ayah pages). */}
          <div className="flex flex-col items-stretch gap-[clamp(24px,3vw,40px)] min-[901px]:flex-row min-[901px]:items-start">
          <div data-read-col className="min-w-0 flex-1">
            {mode === "ayah" && <SurahHead surah={n} scene={p.scene} name={site === "ta" ? surah.tamil : surah.name} meaning={surahMeaning(n, site === "ta" ? "ta" : "en", SURAH_NAMES[n - 1]?.[1] ?? "")} />}
            {/* The reading area: the toolbar and the scroll tab stay within it. */}
            <div id="ayah-area" ref={area} style={{ scrollMarginTop: navH + barH + 12 }}>
            {mode === "ayah" && showBismillah && (
              <div className="border-b border-sand-200 pb-[22px] text-center">
                <ScenePanel scene={p.scene} video={sceneVideo(n, 1)}>
                  <p lang="ar" dir="rtl" className="m-0 text-center font-arabic text-[length:calc(clamp(28px,4vw,40px)*var(--rs,1))] leading-[1.9] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)]">
                    {BISMILLAH}
                  </p>
                  {meaningOn && bism.meanings[current]?.[1] && (
                    <p
                      lang={lang.id}
                      dir={lang.dir}
                      className={`m-0 mt-3 text-center text-[length:calc(14px*var(--rs,1))] text-sand-100 [text-shadow:0_1px_3px_rgba(0,0,0,.85)] ${lang.id === "ta" ? "font-site-tamil" : ""}`}
                      style={lang.font && lang.id !== "ta" ? { fontFamily: lang.font } : undefined}
                    >
                      {bism.meanings[current][1]}
                    </p>
                  )}
                </ScenePanel>
              </div>
            )}

            {mode === "read" ? (
              <MushafReader
                ranges={[{ surah: n, from: 1, to: surah.verses }]}
                scene={p.scene}
                idOf={(_s, a) => `ayah-${a}`}
                active={auto.active}
                names={{ [n]: { name: site === "ta" ? surah.tamil : surah.name, meaning: surahMeaning(n, site === "ta" ? "ta" : "en", SURAH_NAMES[n - 1]?.[1] ?? "") } }}
              />
            ) : (
            <ol className="m-0 list-none p-0">
              {p.ayat.map((a) => {
                const ref = `${n}:${a.ayah}`;
                return (
                  <li
                    key={a.ayah}
                    id={`ayah-${a.ayah}`}
                    className="grid scroll-mt-[124px] grid-cols-1 gap-3 border-b border-sand-200 py-[22px] sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-5 sm:py-7"
                  >
                    <div className="flex flex-row items-center justify-between gap-2.5 sm:flex-col sm:justify-start">
                      <span className="inline-flex h-10 min-w-[52px] items-center justify-center whitespace-nowrap rounded-xl bg-[#eef6f1] px-2 text-[13px] font-semibold text-primary-700">
                        {ref}
                      </span>
                      <ListenLink
                        href={`${a.ayah > 1 ? `/surah/${n}/${a.ayah}` : appUrl}?play=1`}
                        aria-label={t.listenAyah(ref)}
                        className="inline-grid h-11 w-11 place-items-center rounded-full border border-[#aed7c1] text-primary-700 no-underline hover:bg-[#eef6f1]"
                      >
                        <SiteIcon name="play" size={18} />
                      </ListenLink>
                    </div>
                    <div className="min-w-0">
                      {p.famous[a.ayah]?.map((f) => (
                        <Link prefetch={false}
                          key={f.slug}
                          href={`/ayah/${f.slug}`}
                          className={`mb-3 mr-2 inline-flex min-h-9 items-center rounded-full bg-gold-400/20 px-3 text-[13px] font-semibold text-gold-600 no-underline hover:underline ${site === "ta" ? "font-site-tamil" : ""}`}
                        >
                          {site === "ta" ? f.tamil : f.name} ›
                        </Link>
                      ))}
                      {/* The Arabic, then its meaning under it on the same scene. */}
                      <ScenePanel scene={p.scene} video={sceneVideo(n, a.ayah)}>
                        {/* Auto scroll lights the words through GlyphAyah (it draws IndoPak too). */}
                        {indo && !auto.on ? (
                          <IndoPakAyah text={indo.get(`${n}:${a.ayah}`) ?? a.arabic} ayah={a.ayah} className="m-0 text-right text-[length:calc(clamp(26px,3.2vw,40px)*var(--rs,1))] leading-[2.1]" />
                        ) : (
                          <LazyGlyphAyah surah={n} ayah={a.ayah} text={a.arabic} active={auto.activeFor(`ayah-${a.ayah}`)} className="m-0 text-right text-[length:calc(clamp(28px,3.4vw,44px)*var(--rs,1))] leading-[2]" />
                        )}
                        {meaningOn && (
                          <div className="mt-4 border-t border-white/15 pt-4">
                            <MeaningText l={lang} text={meanings[current]?.[a.ayah]} onDark className="m-0 min-w-0" />
                          </div>
                        )}
                      </ScenePanel>
                    </div>
                  </li>
                );
              })}
            </ol>
            )}
            </div>

            {/* Prev / next */}
            <nav aria-label={t.otherSurahs} className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {p.prev ? (
                <Link prefetch={false}
                  href={readHref(p.prev.n)}
                  className="flex min-h-11 items-center gap-3 rounded-[18px] border border-sand-200 bg-white px-[18px] py-4 text-primary-900 no-underline transition hover:border-[#aed7c1] active:scale-[.98]"
                >
                  <span aria-hidden="true" className="text-xl text-gold-600">
                    ‹
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-[#5a625e]">
                      {t.prev} · {p.prev.n}
                    </span>
                    <span className="font-semibold">{t.nameOf(p.prev)}</span>
                  </span>
                  <span lang="ar" dir="rtl" className="font-arabic text-2xl text-gold-600">
                    {p.prev.arabic}
                  </span>
                </Link>
              ) : (
                <span className="hidden sm:block" />
              )}
              {p.next && (
                <Link prefetch={false}
                  href={readHref(p.next.n)}
                  className="flex min-h-11 items-center gap-3 rounded-[18px] border border-sand-200 bg-white px-[18px] py-4 text-primary-900 no-underline transition hover:border-[#aed7c1] active:scale-[.98]"
                >
                  <span lang="ar" dir="rtl" className="font-arabic text-2xl text-gold-600">
                    {p.next.arabic}
                  </span>
                  <span className="min-w-0 flex-1 text-right">
                    <span className="block text-xs text-[#5a625e]">
                      {t.next} · {p.next.n}
                    </span>
                    <span className="font-semibold">{t.nameOf(p.next)}</span>
                  </span>
                  <span aria-hidden="true" className="text-xl text-gold-600">
                    ›
                  </span>
                </Link>
              )}
            </nav>

            <p className="m-0 mt-[22px] text-center text-xs leading-[1.7] text-[#5a625e]">
              {t.arabicCredit} · <span dir="auto">{creditLine(lang, site)}</span> ·{" "}
              <Link prefetch={false} href="/credits" className="text-primary-700">
                {t.allCredits}
              </Link>
            </p>

            {p.children && (
              <div className="mt-8 border-t border-sand-200 pt-6 text-center">
                <p className="m-0 text-[13px] font-semibold text-primary-900">{t.otherLangs}</p>
                <div className="text-[#5a625e] [&_a:hover]:text-primary-700 [&_a]:inline-flex [&_a]:min-h-8 [&_a]:items-center [&_a]:text-[#5a625e] [&_nav]:mt-3">
                  {p.children}
                </div>
              </div>
            )}
          </div>
          <ReaderAside items={aside} top={navH + (pastAyat ? 0 : barH) + 16} title="famous" />
          </div>
        </Wrap>
      </main>

      {/* ── Listen band ── */}
      <section>
        <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[clamp(40px,5vw,60px)]">
          <ListenBand
            photo={p.reciterPhoto}
            title={t.bandTitle(nameP)}
            body={t.bandBody}
            cta={t.bandCta}
            href={`${appUrl}?play=1`}
            className="mx-auto max-w-[860px]"
          />
        </Wrap>
      </section>
    </>
  );
}
