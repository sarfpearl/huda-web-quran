"use client";

import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { LazyGlyphAyah, ScenePanel, Segmented, sceneVideo, useVisualMode } from "./reading";
import { surahMeaning } from "@/lib/data/surahMeaningsTa";
import { IndoPakAyah, MushafReader, SCRIPT_COPY, SurahHead, useIndoPakAyat, useQuranScript } from "./MushafReader";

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

const READ_MODE_KEY = "huda-site-read-mode";

const COPY = {
  en: {
    crumbQuran: "Quran",
    crumbJuz: "Juz",
    h1: (n: number) => `Juz ${n}`,
    range: (a: string, b: string) => `From ${a} to ${b}`,
    ayat: (k: number) => `${k} ayat`,
    listen: (n: number) => `Listen to Juz ${n} in HuDa`,
    modeLabel: "How to read",
    modes: ["Ayah mode", "Reading mode"],
    goTo: "Go to Surah",
    goToHint: "Surah",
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
    modes: ["ஆயத் முறை", "வாசிப்பு முறை"],
    goTo: "சூராவுக்குச் செல்",
    goToHint: "சூரா",
    visualLabel: "அரபிக்குப் பின்னால் காட்சி",
    visuals: ["வீடியோ", "படம்"],
    listenAyah: (r: string) => `${r} — HuDa-வில் கேளுங்கள்`,
    prev: "முந்தைய ஜுஸ்உ",
    next: "அடுத்த ஜுஸ்உ",
    credit: "அரபி: உஸ்மானி எழுத்து · பொருள்: ஜான் டிரஸ்ட் (தமிழ்), ஸஹீஹ் இன்டர்நேஷனல் (ஆங்கிலம்)",
  },
};

const BISMILLAH = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";

export function JuzReader({ n, title, arabic, hero, segments }: { n: number; title: string; arabic: string; hero: string; segments: JuzSegment[] }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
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
  const first = segments[0];
  const last = segments[segments.length - 1];
  const label = (s: JuzSegment, a: number) => `${ta ? s.tamil : s.name} ${s.surah}:${a}`;
  const total = segments.reduce((k, s) => k + s.ayat.length, 0);
  const idOf = (s: number, a: number) => `ayah-${s}-${a}`;
  const goTo = (s: string) => {
    const seg = segments.find((x) => String(x.surah) === s);
    const el = seg && document.getElementById(idOf(seg.surah, seg.from));
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const names = Object.fromEntries(segments.map((s) => [s.surah, { name: ta ? s.tamil : s.name, meaning: surahMeaning(s.surah, ta ? "ta" : "en", s.meaning) }]));
  const [script, pickScript] = useQuranScript();
  const [visual, pickVisual] = useVisualMode();
  const sc = SCRIPT_COPY[ta ? "ta" : "en"];
  const indo = useIndoPakAyat(segments.map((s) => s.surah), script === "indopak");

  return (
    <>
      <SiteNav active="quran" tone="light" />

      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hero} alt="" aria-hidden="true" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-[.5]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,58px)] pt-6 text-center">
          <nav aria-label="Breadcrumb" className="flex flex-wrap justify-center gap-1.5 text-[13px] text-sand-300">
            <Link href="/quran" className="inline-flex min-h-6 items-center text-sand-300">
              {t.crumbQuran}
            </Link>
            <span aria-hidden="true">›</span>
            <Link href="/quran?tab=juz" className="inline-flex min-h-6 items-center text-sand-300">
              {t.crumbJuz}
            </Link>
          </nav>
          <p lang="ar" dir="rtl" className="m-0 mt-5 font-arabic text-[clamp(32px,5vw,46px)] leading-[1.6] text-[#fcd34d] [text-shadow:0_0_18px_rgba(251,191,36,.6),0_1px_3px_rgba(0,0,0,.9)]">
            {arabic}
          </p>
          <h1 className={`m-0 mt-1 text-[clamp(32px,5.4vw,52px)] font-semibold leading-[1.1] ${ta ? "font-site-tamil" : ""}`}>
            {t.h1(n)} <span className="font-site-accent font-medium italic text-gold-300">({title})</span>
          </h1>
          <p className={`m-0 mt-3 text-[clamp(14px,1.5vw,17px)] text-sand-200 ${ta ? "font-site-tamil" : ""}`}>
            {t.range(label(first, first.from), label(last, last.to))} · {t.ayat(total)}
          </p>
          <div className="mt-6 flex justify-center">
            <a href={`/juz/${n}`} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gold-400 px-[22px] font-semibold text-primary-900 no-underline">
              <SiteIcon name="play" size={18} />
              {t.listen(n)}
            </a>
          </div>
        </Wrap>
      </section>

      <div className="border-b border-sand-200 bg-white">
        <Wrap className="flex flex-wrap items-center gap-x-2 gap-y-3 py-3">
          <Segmented className="order-1 sm:order-2" textFrom="lg" label={t.modeLabel} value={mode} onPick={pickMode} options={[{ id: "ayah", text: t.modes[0], icon: "list" }, { id: "read", text: t.modes[1], icon: "book" }]} />
          <Segmented className="order-4 sm:order-1" label={sc.label} value={script} onPick={pickScript} options={[{ id: "uthmani", text: sc.uthmani }, { id: "indopak", text: sc.indopak }]} />
          {mode === "ayah" && <Segmented className="order-2 sm:order-3" textFrom="never" label={t.visualLabel} value={visual} onPick={pickVisual} options={[{ id: "video", text: t.visuals[0], icon: "video" }, { id: "image", text: t.visuals[1], icon: "image" }]} />}
          {segments.length > 1 && (
            <label className={`order-3 ml-auto flex flex-none items-center gap-2.5 text-sm leading-none text-[#5a625e] sm:order-4 ${ta ? "font-site-tamil" : ""}`}>
              <span className="max-sm:sr-only">{t.goTo}</span>
              <span className="relative inline-flex items-center">
                <select defaultValue="" title={t.goTo} onChange={(e) => goTo(e.target.value)} className="h-11 max-w-[160px] cursor-pointer appearance-none rounded-xl border border-sand-300 bg-sand-50 pl-3.5 pr-9 font-[inherit] text-sm font-medium text-primary-900">
                  <option value="" disabled>
                    {t.goToHint}
                  </option>
                  {segments.map((s) => (
                    <option key={s.surah} value={s.surah}>
                      {s.surah}. {ta ? s.tamil : s.name}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-3 text-primary-700">
                  <SiteIcon name="chevronDown" size={16} />
                </span>
              </span>
            </label>
          )}
        </Wrap>
      </div>

      <main className="select-text">
        <Wrap className="pt-[clamp(28px,4vw,44px)]">
          <div className={`mx-auto ${mode === "ayah" ? "max-w-[1160px]" : "max-w-[1000px]"}`}>
            {mode === "read" ? (
              <MushafReader ranges={segments.map((s) => ({ surah: s.surah, from: s.from, to: s.to }))} scene={first.scene} idOf={idOf} names={names} />
            ) : (
              segments.map((s) => (
                <Fragment key={s.surah}>
                  {s.from === 1 && (
                    <div className="pt-6">
                      <SurahHead surah={s.surah} scene={s.scene} name={ta ? s.tamil : s.name} meaning={surahMeaning(s.surah, ta ? "ta" : "en", s.meaning)} />
                      {s.surah !== 1 && s.surah !== 9 && (
                        <ScenePanel scene={s.scene} video={sceneVideo(s.surah, 1)}>
                          <p lang="ar" dir="rtl" className="m-0 text-center font-arabic text-[clamp(26px,3.6vw,38px)] leading-[1.9] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)]">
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
                          className="grid scroll-mt-24 grid-cols-1 gap-3 border-b border-sand-200 py-[22px] sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-5 sm:py-7"
                        >
                          <div className="flex flex-row items-center justify-between gap-2.5 sm:flex-col sm:justify-start">
                            <span className="inline-flex h-10 min-w-[52px] items-center justify-center whitespace-nowrap rounded-xl bg-[#eef6f1] px-2 text-[13px] font-semibold text-primary-700">{ref}</span>
                            <a
                              href={a.ayah > 1 ? `/surah/${s.surah}/${a.ayah}` : `/surah/${s.surah}`}
                              aria-label={t.listenAyah(ref)}
                              className="inline-grid h-11 w-11 place-items-center rounded-full border border-[#aed7c1] text-primary-700 no-underline hover:bg-[#eef6f1]"
                            >
                              <SiteIcon name="play" size={18} />
                            </a>
                          </div>
                          <div className="flex min-w-0 flex-col gap-[22px] min-[1024px]:flex-row-reverse min-[1024px]:items-center min-[1024px]:gap-8">
                            <div className="min-w-0 min-[1024px]:flex-[1.35]">
                              <ScenePanel scene={s.scene} video={sceneVideo(s.surah, a.ayah)}>
                                {indo ? (
                                  <IndoPakAyah text={indo.get(`${s.surah}:${a.ayah}`) ?? a.arabic} ayah={a.ayah} className="m-0 text-right text-[clamp(26px,3.2vw,40px)] leading-[2.1]" />
                                ) : (
                                  <LazyGlyphAyah surah={s.surah} ayah={a.ayah} text={a.arabic} className="m-0 text-right text-[clamp(28px,3.4vw,44px)] leading-[2]" />
                                )}
                              </ScenePanel>
                            </div>
                            <p
                              lang={ta ? "ta" : "en"}
                              className={`m-0 min-w-0 break-words text-[#2c322f] min-[1024px]:flex-1 ${ta ? "font-site-tamil text-[clamp(15px,1.6vw,17px)] leading-[1.85]" : "text-[clamp(14px,1.5vw,16px)] leading-[1.8]"}`}
                            >
                              {ta ? a.ta : a.en}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </Fragment>
              ))
            )}

            <nav aria-label="Juz" className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {n > 1 ? (
                <Link href={`/juz/${n - 1}/read`} className="flex min-h-14 items-center gap-3 rounded-[18px] border border-sand-200 bg-white px-[18px] py-4 text-primary-900 no-underline hover:border-[#aed7c1]">
                  <span aria-hidden="true" className="text-xl text-gold-600">‹</span>
                  <span className={`font-semibold ${ta ? "font-site-tamil" : ""}`}>
                    {t.prev} · {n - 1}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {n < 30 && (
                <Link href={`/juz/${n + 1}/read`} className="flex min-h-14 items-center justify-end gap-3 rounded-[18px] border border-sand-200 bg-white px-[18px] py-4 text-primary-900 no-underline hover:border-[#aed7c1]">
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
