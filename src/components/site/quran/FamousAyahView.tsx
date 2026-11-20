"use client";

import Link from "next/link";
import { useEffect } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Wrap } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import {
  LazyGlyphAyah,
  ListenBand,
  MeaningChips,
  MeaningText,
  ScenePanel,
  sceneVideo,
  ShareButton,
  TAMIL_LANG_NAMES,
  creditLine,
  useMeaningLang,
  useMeanings,
  type MeaningLang,
  type MeaningMap,
} from "./reading";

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
    more: "More languages",
    langLabel: (l: MeaningLang) => l.name,
    bandTitle: "Hear it recited, word by word",
    bandBody: "51 reciters · the meaning spoken after the ayah",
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
    ownerNote: "[Any further note on this ayah — owner to write & verify.]",
    readAll: (p: P) => `Read all of ${p.head.name} →`,
    moreFamous: "More famous ayat",
    phoneTitle: "HuDa on your phone",
    phoneBody: "Android and iOS apps are coming soon.",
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
    more: "மேலும் மொழிகள்",
    langLabel: (l: MeaningLang) => TAMIL_LANG_NAMES[l.id] ?? l.name,
    bandTitle: "வார்த்தைக்கு வார்த்தை ஓதுவதைக் கேளுங்கள்",
    bandBody: "51 காரிகள் · ஆயத்துக்குப் பின் அதன் பொருள் ஒலி",
    bandCta: "HuDa-வில் திற ▸",
    whereTitle: "குர்ஆனில் இது எங்கே உள்ளது",
    whereBody: (p: P) => {
      if (p.wholeSurah) return `சூரா ${p.head.tamil} குர்ஆனின் ${p.surah}-வது சூரா; ${p.head.verses} ஆயத்கள் கொண்டது. இது ${p.head.juz}-வது ஜுஸ்உவில் உள்ளது.`;
      const one = p.from === p.to;
      const what = one ? `${p.from}-வது ஆயத்` : `${p.from}–${p.to} ஆயத்கள்`;
      const after = p.from > 1 ? `${p.from - 1}-வது ஆயத்துக்குப் பின்னும்` : "";
      const before = p.to < p.head.verses ? `${p.to + 1}-வது ஆயத்துக்கு முன்னும்` : "";
      const pos = [after, before].filter(Boolean).join(" ");
      return `${what}, சூரா ${p.head.tamil} (${p.surah}-வது சூரா). ${one ? "இது" : "இவை"} ${p.head.juz}-வது ஜுஸ்உவில்${pos ? `, ${pos}` : ""} வருகி${one ? "றது" : "ன்றன"}.`;
    },
    ownerNote: "[இந்த ஆயத் பற்றிய கூடுதல் குறிப்பு — உரிமையாளர் எழுதி உறுதிசெய்ய வேண்டும்.]",
    readAll: (p: P) => `சூரா ${p.head.tamil} முழுவதையும் படியுங்கள் →`,
    moreFamous: "மேலும் பிரபல ஆயத்கள்",
    phoneTitle: "உங்கள் தொலைபேசியில் HuDa",
    phoneBody: "Android, iOS செயலிகள் விரைவில் வருகின்றன.",
    notify: "அறிவிப்பு பெறுங்கள் →",
    listenAyah: (r: string) => `${r} — HuDa-வில் கேளுங்கள்`,
  },
};

export function FamousAyahView(p: FamousAyahViewProps) {
  const t = useCopy(COPY);
  const { site, current, lang, pick } = useMeaningLang(p.langs);
  const { meanings, load } = useMeanings(p.surah, p.initial);
  useEffect(() => load(current), [current, load]);

  const ta = site === "ta";
  const listenUrl = (a: number) => (a > 1 ? `/surah/${p.surah}/${a}` : `/surah/${p.surah}`);
  const readUrl = `/surah/${p.surah}/read`;
  const refText = p.from === p.to ? `${p.surah}:${p.from}` : `${p.surah}:${p.from}–${p.to}`;
  const pill = "inline-flex min-h-11 items-center rounded-full border border-sand-300 bg-white px-4 text-sm text-primary-900 no-underline hover:border-primary-700";

  return (
    <>
      <SiteNav active="quran" tone="light" />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.scene} alt="" aria-hidden="true" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.4),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(40px,6vw,56px)] pt-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap gap-1.5 text-[13px] text-sand-300">
            <Link href="/quran" className="text-sand-300">
              {t.crumbQuran}
            </Link>
            <span aria-hidden="true">›</span>
            <Link href="/quran?tab=famous" className="text-sand-300">
              {t.crumbFamous}
            </Link>
            <span aria-hidden="true">›</span>
            <span className="text-white">{t.title(p)}</span>
          </nav>
          <div className="mt-[clamp(26px,4vw,40px)] text-center">
            <p
              lang="ar"
              dir="rtl"
              className="m-0 font-arabic text-[clamp(36px,5vw,50px)] leading-[1.5] text-[#fcd34d] [text-shadow:0_0_18px_rgba(251,191,36,.6),0_1px_3px_rgba(0,0,0,.9)]"
            >
              {p.arabicLabel}
            </p>
            <h1 className={`m-0 mt-1.5 text-[clamp(32px,5vw,48px)] font-semibold leading-[1.1] tracking-[-.5px] ${ta ? "font-site-tamil" : ""}`}>
              {t.title(p)} <span className="font-site-accent font-medium italic text-gold-300">({p.wholeSurah ? p.surah : refText})</span>
            </h1>
            <p className="m-0 mt-2 text-[clamp(15px,1.6vw,18px)] text-sand-200">{t.sub}</p>
            <p className="m-0 mt-3 text-sm text-sand-300">{t.meta(p)}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <a href={listenUrl(p.from)} className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-gold-400 px-[22px] font-semibold text-primary-900 no-underline">
                <SiteIcon name="play" size={18} />
                {t.listenHero}
              </a>
              <ShareButton label={t.share} title={p.name} />
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── Body ── */}
      <Wrap className="pb-[clamp(56px,7vw,90px)] pt-[clamp(28px,4vw,48px)]">
        <div className="flex flex-col items-stretch gap-[clamp(24px,3vw,40px)] min-[901px]:flex-row min-[901px]:items-start">
          <main className="min-w-0 flex-1 select-text">
            <MeaningChips langs={p.langs} value={current} onPick={pick} label={t.meaningLang} moreLabel={t.more} wrap />

            <article className="mt-[22px] rounded-[20px] border border-sand-200 bg-white px-[18px] py-[22px] shadow-[0_16px_40px_rgba(15,46,37,.06)] sm:rounded-[26px] sm:p-[clamp(22px,3vw,36px)]">
              {p.wholeSurah && p.surah !== 1 && p.surah !== 9 && (
                <ScenePanel scene={p.scene} video={sceneVideo(p.surah, 1)} className="mb-6">
                  <p lang="ar" dir="rtl" className="m-0 text-center font-arabic text-[clamp(26px,3.6vw,36px)] leading-[1.9] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)]">
                    {BISMILLAH}
                  </p>
                </ScenePanel>
              )}
              {p.ayat.map((a, i) => {
                const ref = `${p.surah}:${a.ayah}`;
                return (
                  <div key={a.ayah} id={`ayah-${a.ayah}`} className={i > 0 ? "mt-8 border-t border-sand-100 pt-8" : ""}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-grid h-10 min-w-[52px] place-items-center rounded-xl bg-[#eef6f1] px-2.5 text-sm font-semibold text-primary-700">{ref}</span>
                      <a
                        href={listenUrl(a.ayah)}
                        aria-label={t.listenAyah(ref)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#aed7c1] px-4 text-sm font-semibold text-primary-700 no-underline hover:bg-[#eef6f1]"
                      >
                        <SiteIcon name="play" size={16} />
                        {t.listen}
                      </a>
                    </div>
                    <ScenePanel scene={p.scene} video={sceneVideo(p.surah, a.ayah)} className="mt-[22px]">
                      <LazyGlyphAyah surah={p.surah} ayah={a.ayah} text={a.arabic} className="m-0 text-right text-[clamp(30px,4.4vw,46px)] leading-[2]" />
                    </ScenePanel>
                    <p className={`m-0 mt-7 text-[12px] font-semibold uppercase text-gold-600 ${ta ? "font-site-tamil" : "tracking-[2px]"}`}>{t.langLabel(lang)}</p>
                    <MeaningText l={lang} text={meanings[current]?.[a.ayah]} className="m-0 mt-2" />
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
              <p className="m-0 mt-2.5 text-[13px] text-gold-600">{t.ownerNote}</p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {p.from > 1 && (
                  <Link href={`${readUrl}#ayah-${p.from - 1}`} className={pill}>
                    ‹ {p.surah}:{p.from - 1}
                  </Link>
                )}
                {p.to < p.head.verses && (
                  <Link href={`${readUrl}#ayah-${p.to + 1}`} className={pill}>
                    {p.surah}:{p.to + 1} ›
                  </Link>
                )}
                <Link href={`${readUrl}#ayah-${p.from}`} className="inline-flex min-h-11 items-center rounded-full bg-primary-700 px-[18px] text-sm font-semibold text-white no-underline">
                  {t.readAll(p)}
                </Link>
              </div>
            </section>
          </main>

          <aside className="flex w-full flex-col gap-4 min-[901px]:sticky min-[901px]:top-6 min-[901px]:w-[280px] min-[901px]:flex-none lg:w-[320px]">
            <div className="rounded-[22px] border border-sand-200 bg-white p-[22px]">
              <h2 className="m-0 mb-2.5 text-base font-semibold text-primary-900">{t.moreFamous}</h2>
              <ul className="m-0 flex list-none flex-col p-0">
                {p.more.map((f) => (
                  <li key={f.slug} className="border-t border-sand-100">
                    <Link
                      href={`/ayah/${f.slug}`}
                      className="flex min-h-11 items-center justify-between gap-2.5 rounded-[10px] px-1.5 py-3 text-sm text-[#2c322f] no-underline hover:bg-sand-50"
                    >
                      <span className={ta ? "font-site-tamil" : ""}>{ta ? f.tamil : f.name}</span>
                      <span className="whitespace-nowrap text-xs text-gold-600">{ta ? f.refTa : f.ref}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-[22px] bg-sand-100 p-[22px]">
              <h2 className="m-0 text-base font-semibold text-primary-900">{t.phoneTitle}</h2>
              <p className="m-0 mb-3 mt-1.5 text-[13px] leading-[1.6] text-[#5a625e]">{t.phoneBody}</p>
              <Link href="/app" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary-700">
                {t.notify}
              </Link>
            </div>
          </aside>
        </div>
      </Wrap>
    </>
  );
}
