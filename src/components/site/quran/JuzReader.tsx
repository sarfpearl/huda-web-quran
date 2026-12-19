"use client";

import { ListenLink } from "./ListenLink";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { LazyGlyphAyah, MeaningText, ScenePanel, Segmented, sceneVideo, useVisualMode } from "./reading";
import { surahMeaning } from "@/lib/data/surahMeaningsTa";
import { IndoPakAyah, MushafReader, SCRIPT_COPY, SurahHead, useIndoPakAyat, useQuranScript } from "./MushafReader";
import { GoToAyah, useHashLanding, useJumpToAyah } from "./GoToAyah";
import { LangPicker, useMeaningOn } from "./LangPicker";
import type { MeaningLang } from "./reading";
import { useHeight, useStuckNavHeight } from "./stickyTop";
import { juzTitle } from "@/lib/site/juzNamesTa";
import { NOT_PHONE, PHONE_ONLY, ReaderSettings } from "./ReaderSettings";
import { AutoReadBar, AutoReadButton, useAutoRead } from "./AutoRead";
import { ScrollJump, usePastArea } from "./ScrollJump";
import { TextSizeButton, scaleStyle, useTextScale } from "./textScale";
import { dataUrl } from "@/lib/media";



/* /juz/<n>/read — every ayah of one Juz, Surah by Surah (ayah or reading mode). */

export interface JuzSegment {
  surah: number;
  from: number;
  to: number;
  name: string;
  tamil: string;
  meaning: string;
  scene: string;
  ayat: { ayah: number; arabic: string; en: string; ta: string }[];
}

const COPY = {
  en: {
    crumbQuran: "Quran",
    crumbJuz: "Juz",
    h1: (n: number) => `Juz ${n}`,
    range: (a: string, b: string) => `From ${a} to ${b}`,
    ayat: (k: number) => `${k} ayat`,
    listen: (n: number) => `Listen to Juz ${n} in HuDa`,
    modeLabel: "How to read",
    meaningLang: "Meaning language",
    modes: ["Ayah", "Reading"],
    modeTips: ["Ayah mode", "Reading mode"],
    visualLabel: "Scene behind the Arabic",
    visuals: ["Video", "Image"],
    listenAyah: (r: string) => `Listen to ${r} in HuDa`,
    prev: "Previous Juz",
    next: "Next Juz",
    credit: "Arabic: Uthmani script · Meaning: Saheeh International (English), Jan Trust Foundation (Tamil)",
  },
  ta: {
    crumbQuran: "குர்ஆன்",
    crumbJuz: "ஜுஸ்உ",
    h1: (n: number) => `ஜுஸ்உ ${n}`,
    range: (a: string, b: string) => `${a} முதல் ${b} வரை`,
    ayat: (k: number) => `${k} ஆயத்கள்`,
    listen: (n: number) => `ஜுஸ்உ ${n} — HuDa-வில் கேளுங்கள்`,
    modeLabel: "படிக்கும் முறை",
    meaningLang: "பொருள் மொழி",
    modes: ["ஆயத்", "வாசிப்பு"],
    modeTips: ["ஆயத் முறை", "வாசிப்பு முறை"],
    visualLabel: "அரபிக்குப் பின்னால் காட்சி",
    visuals: ["வீடியோ", "படம்"],
    listenAyah: (r: string) => `${r} — HuDa-வில் கேளுங்கள்`,
    prev: "முந்தைய ஜுஸ்உ",
    next: "அடுத்த ஜுஸ்உ",
    credit: "அரபி: உஸ்மானி எழுத்து · பொருள்: ஜான் டிரஸ்ட் (தமிழ்), ஸஹீஹ் இன்டர்நேஷனல் (ஆங்கிலம்)",
  },
};

const READ_MODE_KEY = "huda-site-read-mode";

/** Tamil and English are in the page; every other language loads per Surah when picked. */
const FALLBACK_LANGS: MeaningLang[] = [
  { id: "ta", label: "தமிழ்", name: "Tamil", translator: "Jan Trust Foundation", dir: "ltr" },
  { id: "en", label: "English", name: "English", translator: "Saheeh International", dir: "ltr" },
];

/** A picked language's texts for each Surah of the Juz ("surah:ayah" → text), fetched once each. */
function useJuzMeanings(surahs: number[], lang: string) {
  const [texts, setTexts] = useState<Record<string, Record<string, string>>>({});
  const busy = useRef(new Set<string>());
  useEffect(() => {
    if (lang === "en" || lang === "ta" || texts[lang] || busy.current.has(lang)) return;
    busy.current.add(lang);
    Promise.all(
      surahs.map((s) =>
        fetch(dataUrl(`/data/quran-translations/${lang}/${s}.json`))
          .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
          .catch(() => [] as string[])
          .then((rows) => rows.map((t, i) => [`${s}:${i + 1}`, t] as const)),
      ),
    )
      .then((all) => setTexts((m) => ({ ...m, [lang]: Object.fromEntries(all.flat()) })))
      .finally(() => busy.current.delete(lang));
  }, [lang, surahs, texts]);
  return texts[lang];
}

const BISMILLAH = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";

export function JuzReader({ n, title, arabic, hero, segments, langs = FALLBACK_LANGS }: { n: number; title: string; arabic: string; hero: string; segments: JuzSegment[]; langs?: MeaningLang[] }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const first = segments[0];
  const last = segments[segments.length - 1];
  const label = (s: JuzSegment, a: number) => `${ta ? s.tamil : s.name} ${s.surah}:${a}`;
  const total = segments.reduce((k, s) => k + s.ayat.length, 0);
  const idOf = (s: number, a: number) => `ayah-${s}-${a}`;
  const navH = useStuckNavHeight();
  const bar = useRef<HTMLDivElement>(null);
  const barH = useHeight(bar);
  const area = useRef<HTMLDivElement>(null);
  const pastAyat = usePastArea(area, bar, navH);
  const goTo = useJumpToAyah(idOf, bar);
  useHashLanding(bar);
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
  const [visual, pickVisual] = useVisualMode();
  const [meaningOn] = useMeaningOn();
  const autoItems = useMemo(() => segments.flatMap((s) => s.ayat.map((a) => ({ id: idOf(s.surah, a.ayah), surah: s.surah, ayah: a.ayah }))), [segments]);
  const barTop = useCallback(() => bar.current?.offsetHeight ?? 0, []);
  const auto = useAutoRead(autoItems, barTop, mode === "read");
  const [textScale] = useTextScale();
  useEffect(() => {
    auto.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  // The meaning language: the site language until the visitor picks the other one.
  const [picked, setPicked] = useState<string | null>(null);
  const mLang = picked ?? (ta ? "ta" : "en");
  const mInfo = langs.find((l) => l.id === mLang) ?? langs[0];
  const surahList = useMemo(() => segments.map((s) => s.surah), [segments]);
  const other = useJuzMeanings(surahList, mLang);
  const names = Object.fromEntries(segments.map((s) => [s.surah, { name: ta ? s.tamil : s.name, meaning: surahMeaning(s.surah, ta ? "ta" : "en", s.meaning) }]));
  const [script, pickScript] = useQuranScript();
  const sc = SCRIPT_COPY[ta ? "ta" : "en"];
  const indo = useIndoPakAyat(segments.map((s) => s.surah), script === "indopak");

  return (
    <>
      <SiteNav
        active="quran"
        tone="light"
        tool={
          <>
            <AutoReadButton auto={auto} compact className={PHONE_ONLY} />
            <ReaderSettings mode={mode} onMode={pickMode} visual={visual} onVisual={pickVisual} langs={langs} lang={mLang} onLang={setPicked} segments={segments} onGo={goTo} />
          </>
        }
      />
      <AutoReadBar auto={auto} />
      <ScrollJump area="#ayah-area" />

      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hero} alt="" aria-hidden="true" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-[.5]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,58px)] pt-6 text-center">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-[14px] leading-none text-sand-300">
            <Link prefetch={false} href="/quran" className="inline-flex min-h-7 items-center text-sand-200 no-underline hover:text-white">
              {t.crumbQuran}
            </Link>
            <SiteIcon name="chevronRight" size={15} className="flex-none opacity-70" />
            <Link prefetch={false} href="/quran?tab=juz" className="inline-flex min-h-7 items-center text-sand-200 no-underline hover:text-white">
              {t.crumbJuz}
            </Link>
          </nav>
          {/* The Juz's opening words as the Mushaf draws them: Tajweed colours in Uthmani,
              the IndoPak font when IndoPak is chosen (owner 2026-11-28, was plain gold). */}
          <GlyphAyah surah={first.surah} ayah={first.ayat[0].ayah} from={0} to={arabic.split(" ").length} text={arabic} className="m-0 mt-5 text-center text-[clamp(32px,5vw,46px)] leading-[1.6]" />
          <h1 className={`m-0 mt-1 text-[clamp(32px,5.4vw,52px)] font-semibold leading-[1.1] ${ta ? "font-site-tamil" : ""}`}>
            {t.h1(n)} <span className={`font-medium text-gold-300 ${ta ? "font-site-tamil" : "font-site-accent italic"}`}>({juzTitle(n, title, ta)})</span>
          </h1>
          <p className={`m-0 mt-3 text-[clamp(14px,1.5vw,17px)] text-sand-200 ${ta ? "font-site-tamil" : ""}`}>
            {t.range(label(first, first.from), label(last, last.to))} · {t.ayat(total)}
          </p>
          <div className="mt-6 flex justify-center">
            <ListenLink href={`/juz/${n}?play=1`} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gold-400 px-[22px] font-semibold text-primary-900 no-underline">
              <SiteIcon name="play" size={18} />
              {t.listen(n)}
            </ListenLink>
          </div>
        </Wrap>
      </section>

      {/* The toolbar sticks under the nav while the visitor reads. */}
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
          {mode === "ayah" && <LangPicker className="sm:order-4" langs={langs} value={mLang} onPick={setPicked} label={t.meaningLang} />}
          <GoToAyah className="order-2 sm:order-5" segments={segments} onGo={goTo} />
        </Wrap>
      </div>

      <main className="select-text" style={scaleStyle(textScale)}>
        <Wrap className="pt-[clamp(28px,4vw,44px)]">
          <div data-read-col className={`mx-auto ${mode === "ayah" ? "max-w-[1160px]" : "max-w-[1000px]"}`}>
            {/* The reading area: the toolbar and the scroll tab stay within it. */}
            <div id="ayah-area" ref={area} style={{ scrollMarginTop: navH + barH + 12 }}>
            {mode === "read" ? (
              <MushafReader ranges={segments.map((s) => ({ surah: s.surah, from: s.from, to: s.to }))} scene={first.scene} idOf={idOf} names={names} active={auto.active} />
            ) : (
              segments.map((s) => (
                <Fragment key={s.surah}>
                  {s.from === 1 && (
                    <div className="pt-6">
                      <SurahHead surah={s.surah} scene={s.scene} name={ta ? s.tamil : s.name} meaning={surahMeaning(s.surah, ta ? "ta" : "en", s.meaning)} />
                      {s.surah !== 1 && s.surah !== 9 && (
                        <ScenePanel scene={s.scene} video={sceneVideo(s.surah, 1)}>
                          <p lang="ar" dir="rtl" className="m-0 text-center font-arabic text-[length:calc(clamp(26px,3.6vw,38px)*var(--rs,1))] leading-[1.9] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)]">
                            {BISMILLAH}
                          </p>
                        </ScenePanel>
                      )}
                    </div>
                  )}
                  <ol className="m-0 list-none p-0">
                    {s.ayat.map((a) => {
                      const ref = `${s.surah}:${a.ayah}`;
                      return (
                        <li
                          key={a.ayah}
                          id={idOf(s.surah, a.ayah)}
                          className="grid scroll-mt-[124px] grid-cols-1 gap-3 border-b border-sand-200 py-[22px] sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-5 sm:py-7"
                        >
                          <div className="flex flex-row items-center justify-between gap-2.5 sm:flex-col sm:justify-start">
                            <span className="inline-flex h-10 min-w-[52px] items-center justify-center whitespace-nowrap rounded-xl bg-[#eef6f1] px-2 text-[13px] font-semibold text-primary-700">{ref}</span>
                            <ListenLink
                              href={`${a.ayah > 1 ? `/surah/${s.surah}/${a.ayah}` : `/surah/${s.surah}`}?play=1`}
                              aria-label={t.listenAyah(ref)}
                              className="inline-grid h-11 w-11 place-items-center rounded-full border border-[#aed7c1] text-primary-700 no-underline hover:bg-[#eef6f1]"
                            >
                              <SiteIcon name="play" size={18} />
                            </ListenLink>
                          </div>
                          <div className="min-w-0">
                            <ScenePanel scene={s.scene} video={sceneVideo(s.surah, a.ayah)}>
                              {indo && !auto.on ? (
                                <IndoPakAyah text={indo.get(`${s.surah}:${a.ayah}`) ?? a.arabic} ayah={a.ayah} className="m-0 text-right text-[length:calc(clamp(26px,3.2vw,40px)*var(--rs,1))] leading-[2.1]" />
                              ) : (
                                <LazyGlyphAyah surah={s.surah} ayah={a.ayah} text={a.arabic} active={auto.activeFor(idOf(s.surah, a.ayah))} className="m-0 text-right text-[length:calc(clamp(28px,3.4vw,44px)*var(--rs,1))] leading-[2]" />
                              )}
                              {/* The meaning on the same scene, under the Arabic. */}
                              {meaningOn && (
                                <MeaningText
                                  l={mInfo}
                                  onDark
                                  text={mLang === "ta" ? a.ta : mLang === "en" ? a.en : other?.[`${s.surah}:${a.ayah}`] ?? (other ? "" : undefined)}
                                  className="m-0 mt-4 min-w-0 border-t border-white/15 pt-4"
                                />
                              )}
                            </ScenePanel>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </Fragment>
              ))
            )}
            </div>

            <nav aria-label="Juz" className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {n > 1 ? (
                <Link prefetch={false} href={`/juz/${n - 1}/read`} className="flex min-h-14 items-center gap-3 rounded-[18px] border border-sand-200 bg-white px-[18px] py-4 text-primary-900 no-underline hover:border-[#aed7c1]">
                  <span aria-hidden="true" className="text-xl text-gold-600">‹</span>
                  <span className={`font-semibold ${ta ? "font-site-tamil" : ""}`}>
                    {t.prev} · {n - 1}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {n < 30 && (
                <Link prefetch={false} href={`/juz/${n + 1}/read`} className="flex min-h-14 items-center justify-end gap-3 rounded-[18px] border border-sand-200 bg-white px-[18px] py-4 text-primary-900 no-underline hover:border-[#aed7c1]">
                  <span className={`font-semibold ${ta ? "font-site-tamil" : ""}`}>
                    {t.next} · {n + 1}
                  </span>
                  <span aria-hidden="true" className="text-xl text-gold-600">›</span>
                </Link>
              )}
            </nav>
            <p className={`m-0 mt-6 pb-[clamp(48px,6vw,72px)] text-center text-[12px] text-[#5a625e] ${ta ? "font-site-tamil" : ""}`}>{t.credit}</p>
          </div>
        </Wrap>
      </main>
    </>
  );
}
