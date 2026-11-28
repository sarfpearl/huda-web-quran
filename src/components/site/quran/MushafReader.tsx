"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import SurahBanner from "@/components/home/SurahBanner";
import { fetchSurahWords, glyphStyle, isWebKit, loadPageFont, pageFontReady, unloadPageFont, type GlyphVerse, type QuranScript } from "@/lib/data/quranGlyphs";
import { useSiteLang } from "@/lib/site/lang";

/*
 * Reading mode of the website (/surah/<n>/read, /juz/<n>/read), drawn as the
 * app's reading view: the scene behind a dark overlay, the Arabic flowing page
 * by page in the King Fahd QPC v4 Tajweed page fonts (Uthmani) or the IndoPak
 * text, Surah banners where a Surah starts and the Mushaf page number at the
 * foot of each page. Page fonts load as their page comes near (and are let go
 * again on iPhone/iPad Safari, whose GPU memory holds only a few).
 */

export interface MushafRange {
  surah: number;
  from: number;
  to: number;
}

type Part = { surah: number; ayah: number; words: GlyphVerse["w"]; end: GlyphVerse["e"] | null; first: boolean; from: number };
/** The word being recited: its Surah, ayah and word index (0-based) in the ayah. */
export type MushafActive = { surah: number; ayah: number; word: number } | null;
type Item = { kind: "head"; surah: number } | { kind: "part"; part: Part };

const SCRIPT_KEY = "huda-site-script";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const arNum = (n: number) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);
const hasBismillah = (s: number) => s !== 1 && s !== 9;

const COPY = {
  en: { script: "Script", uthmani: "Uthmani", indopak: "IndoPak", page: "Page", listen: (r: string) => `Listen to ${r} in HuDa`, loading: "Loading the Mushaf…" },
  ta: { script: "எழுத்து", uthmani: "உஸ்மானி", indopak: "இந்தோபாக்", page: "பக்கம்", listen: (r: string) => `${r} — HuDa-வில் கேளுங்கள்`, loading: "முஸ்ஹஃப் ஏற்றப்படுகிறது…" },
};

/** Uthmani or IndoPak — one choice for the Ayah and Reading modes, saved, kept in step across the page. */
const SCRIPT_EVENT = "huda-site-script";
export function useQuranScript(): [QuranScript, (s: QuranScript) => void] {
  const [script, setScript] = useState<QuranScript>("uthmani");
  useEffect(() => {
    const read = () => {
      try {
        setScript(localStorage.getItem(SCRIPT_KEY) === "indopak" ? "indopak" : "uthmani");
      } catch {}
    };
    read();
    window.addEventListener(SCRIPT_EVENT, read);
    return () => window.removeEventListener(SCRIPT_EVENT, read);
  }, []);
  const pick = (s: QuranScript) => {
    setScript(s);
    try {
      localStorage.setItem(SCRIPT_KEY, s);
    } catch {}
    window.dispatchEvent(new Event(SCRIPT_EVENT));
  };
  return [script, pick];
}

/** "Script" switch labels for the toolbars. */
export const SCRIPT_COPY = { en: { label: "Font style", uthmani: "Uthmani", indopak: "IndoPak" }, ta: { label: "எழுத்து வடிவம்", uthmani: "உஸ்மானி", indopak: "இந்தோபாக்" } };

/** IndoPak text of each ayah ("surah:ayah" → text) for the Ayah mode, loaded only while IndoPak is on. */
export function useIndoPakAyat(surahs: number[], on: boolean): Map<string, string> | null {
  const key = surahs.join(",");
  const [map, setMap] = useState<{ key: string; m: Map<string, string> } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    Promise.all(surahs.map((s) => fetchSurahWords(s, "indopak").then((v) => [s, v ?? []] as const))).then((all) => {
      if (!live) return;
      const m = new Map<string, string>();
      for (const [s, vs] of all) for (const v of vs) m.set(`${s}:${v.a}`, v.w.map((w) => w[2]).join(" "));
      setMap({ key, m });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, on]);
  return on && map?.key === key ? map.m : null;
}

/** One ayah in IndoPak on a scene panel, with its number. */
export function IndoPakAyah({ text, ayah, className = "" }: { text: string; ayah: number; className?: string }) {
  return (
    <p lang="ar" dir="rtl" className={`font-arabic quran-indopak text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)] ${className}`}>
      {text}
      <span className="ms-[0.35em] align-middle text-[0.8em] text-gold-300 [letter-spacing:0]">{arNum(ayah)}</span>
    </p>
  );
}

export function MushafReader({
  ranges,
  scene,
  idOf,
  names,
  bare = false,
  active = null,
}: {
  /** Following a recitation: the word being recited turns gold, as in the app. */
  active?: MushafActive;
  /** Inside a card that draws its own scene (the reading-mode demo): no scene, no frame. */
  bare?: boolean;
  ranges: MushafRange[];
  scene: string;
  /** Element id of an ayah (for "Go to ayah" and #links). */
  idOf: (surah: number, ayah: number) => string;
  /** Surah names under each banner: [latin, meaning] by Surah number. */
  names: Record<number, { name: string; meaning: string }>;
}) {
  const { lang } = useSiteLang();
  const t = COPY[lang === "ta" ? "ta" : "en"];
  const [script] = useQuranScript();

  const key = ranges.map((r) => `${r.surah}:${r.from}-${r.to}`).join(",");
  const [data, setData] = useState<{ key: string; bism: GlyphVerse | null; verses: Map<number, GlyphVerse[]> } | null>(null);
  useEffect(() => {
    let live = true;
    const surahs = [...new Set([1, ...ranges.map((r) => r.surah)])];
    Promise.all(surahs.map((s) => fetchSurahWords(s, script).then((v) => [s, v ?? []] as const))).then((all) => {
      if (!live) return;
      const verses = new Map(all);
      setData({ key: `${script}|${key}`, bism: verses.get(1)?.find((v) => v.a === 1) ?? null, verses });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, script]);

  // Mushaf pages: Surah heads and ayah parts (an ayah crossing a page is split).
  const pages = useMemo(() => {
    if (!data) return null;
    const out: { page: number; items: Item[] }[] = [];
    const at = (page: number) => {
      let last = out[out.length - 1];
      if (!last || last.page !== page) {
        last = { page, items: [] };
        out.push(last);
      }
      return last.items;
    };
    for (const r of ranges) {
      for (const v of data.verses.get(r.surah) ?? []) {
        if (v.a < r.from || v.a > r.to || !v.w.length) continue;
        if (v.a === 1) at(v.w[0][1]).push({ kind: "head", surah: r.surah });
        let start = 0;
        for (let i = 1; i <= v.w.length; i++) {
          if (i === v.w.length || v.w[i][1] !== v.w[start][1]) {
            const end = i === v.w.length;
            at(v.w[start][1]).push({ kind: "part", part: { surah: r.surah, ayah: v.a, words: v.w.slice(start, i), end: end ? (v.e ?? null) : null, first: start === 0, from: start } });
            start = i;
          }
        }
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const indoPak = script === "indopak";

  return (
    <div className={bare ? "relative text-white" : "relative overflow-clip rounded-[22px] bg-[#0b1512] text-white"}>
      {/* The scene, held behind the text while it scrolls (the app's flat black overlay). */}
      {!bare && <div aria-hidden="true" className="pointer-events-none sticky top-0 -mb-[100vh] h-[100vh] w-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={scene} alt="" width={1280} height={720} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-black/[.64]" />
      </div>}

      <div className={bare ? "relative px-[clamp(12px,3vw,32px)] pb-4 pt-0" : "relative px-[clamp(14px,4vw,48px)] pb-10 pt-6"}>
        {!pages ? (
          <p className="py-20 text-center text-sm text-sand-200/80" aria-busy="true">
            {t.loading}
          </p>
        ) : (
          pages.map((pg) => (
            <MushafPage key={`${script}-${pg.page}`} page={pg.page} items={pg.items} indoPak={indoPak} bism={data!.bism} idOf={idOf} names={names} pageLabel={t.page} listen={t.listen} active={active} />
          ))
        )}
      </div>
    </div>
  );
}

function MushafPage({
  page,
  items,
  indoPak,
  bism,
  idOf,
  names,
  pageLabel,
  listen,
  active = null,
}: {
  active?: MushafActive;
  page: number;
  items: Item[];
  indoPak: boolean;
  bism: GlyphVerse | null;
  idOf: (s: number, a: number) => string;
  names: Record<number, { name: string; meaning: string }>;
  pageLabel: string;
  listen: (r: string) => string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [ready, setReady] = useState(false);
  const pagesHere = useMemo(() => {
    const s = new Set<number>([page]);
    for (const it of items) if (it.kind === "part" && it.part.end) s.add(it.part.end[1]);
    return [...s];
  }, [page, items]);

  // Load this page's font(s) as the page comes near; on WebKit let them go again when far.
  useEffect(() => {
    if (indoPak) return;
    const el = ref.current;
    if (!el) return;
    const webkit = isWebKit();
    let live = true;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          Promise.all(pagesHere.map((p) => loadPageFont(p, webkit))).then((ok) => live && setReady(ok.every(Boolean)));
        } else if (webkit) {
          setReady(false);
          pagesHere.forEach((p) => unloadPageFont(p));
        }
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(el);
    return () => {
      live = false;
      io.disconnect();
    };
  }, [indoPak, pagesHere]);

  const glyphs = ready && !indoPak && pagesHere.every((p) => pageFontReady(p));
  const text = `font-arabic ${indoPak ? "quran-indopak" : ""} text-center text-[length:calc(clamp(24px,3.3vw,36px)*var(--rs,1))] leading-[2.35] text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)]`;

  const out: React.ReactNode[] = [];
  let run: Part[] = [];
  const flush = () => {
    if (!run.length) return;
    const parts = run;
    run = [];
    out.push(
      <p key={`t${out.length}`} lang="ar" dir="rtl" className={`m-0 ${text}`}>
        {parts.map((p, i) => (
          <Fragment key={`${p.surah}:${p.ayah}:${i}`}>
            <span id={p.first ? idOf(p.surah, p.ayah) : undefined} className="scroll-mt-[124px]">
              {p.words.map(([code, pg, txt], j) => {
                const on = !!active && active.surah === p.surah && active.ayah === p.ayah && active.word === p.from + j;
                const glow = on ? { textShadow: "0 0 18px rgba(251,191,36,.6), 0 1px 3px rgba(0,0,0,.9)" } : undefined;
                return (
                  <Fragment key={j}>
                    {j > 0 && " "}
                    {glyphs ? (
                      <span data-on={on ? "1" : undefined} className="inline-block" style={{ ...glyphStyle(pg, true, on), ...glow }}>
                        {code}
                      </span>
                    ) : (
                      <span data-on={on ? "1" : undefined} style={on ? { color: "#fcd34d", ...glow } : undefined}>{txt}</span>
                    )}
                  </Fragment>
                );
              })}
              {p.end && (
                <a
                  href={p.ayah > 1 ? `/surah/${p.surah}/${p.ayah}` : `/surah/${p.surah}`}
                  aria-label={listen(`${p.surah}:${p.ayah}`)}
                  className="mx-1.5 no-underline"
                  style={glyphs ? glyphStyle(p.end[1], true) : undefined}
                >
                  {glyphs ? p.end[0] : <span className="font-arabic ms-[0.35em] me-[0.2em] align-middle text-[1.1em] text-gold-300 [letter-spacing:0]">{arNum(p.ayah)}</span>}
                </a>
              )}
            </span>{" "}
          </Fragment>
        ))}
      </p>,
    );
  };
  for (const it of items) {
    if (it.kind === "part") run.push(it.part);
    else {
      flush();
      const n = names[it.surah];
      out.push(
        <div key={`h${it.surah}`} className="px-2 pb-4 pt-8 text-center">
          <SurahBanner surah={it.surah} />
          {n && (
            <p className="m-0 mt-2 text-[14px] text-sand-200">
              <span className="font-semibold text-sand-50">{n.name}</span> · {n.meaning}
            </p>
          )}
          {hasBismillah(it.surah) && (
            <p lang="ar" dir="rtl" className={`m-0 mt-4 ${text} text-[length:calc(clamp(22px,2.8vw,30px)*var(--rs,1))]`}>
              {bism ? bism.w.map(([, , txt]) => txt).join(" ") : "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ"}
            </p>
          )}
        </div>,
      );
    }
  }
  flush();

  return (
    <section ref={ref} data-page={page} aria-label={`${pageLabel} ${page}`} className="mx-auto max-w-[900px]">
      {out}
      <div className="my-5 flex select-none items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/45" />
        <span className="rounded-full border border-white/25 bg-black/35 px-3 py-0.5 text-[12px] font-semibold tabular-nums text-sand-100 backdrop-blur-sm">
          {pageLabel} {page}
        </span>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/45" />
      </div>
    </section>
  );
}

/** Where a Surah starts (ayah mode): its banner, name and meaning on a dark card. */
export function SurahHead({ surah, scene, name, meaning }: { surah: number; scene: string; name: string; meaning: string }) {
  return (
    <div className="relative mb-6 overflow-hidden rounded-[22px] bg-[#0b1512] px-4 py-6 text-center text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={scene} alt="" aria-hidden="true" width={1280} height={720} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-black/[.64]" />
      <div className="relative">
        <SurahBanner surah={surah} />
        <p className="m-0 mt-2 text-[15px] text-sand-200">
          <span className="font-semibold text-sand-50">{name}</span> · {meaning}
        </p>
      </div>
    </div>
  );
}
