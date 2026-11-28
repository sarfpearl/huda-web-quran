"use client";

import { useEffect, useState } from "react";
import { fetchIstiadhahWords, fetchSurahGlyphs, fetchSurahWords, glyphStyle, isWebKit, loadPageFont, unloadPageFont, type GlyphVerse } from "@/lib/data/quranGlyphs";
import { useQuranScript, arNum } from "@/components/site/quran/MushafReader";

/**
 * One ayah drawn exactly like the app's player: the King Fahd QPC v4 Tajweed
 * page fonts (word by word, Tajweed colours in the glyphs), the recited word
 * gold, upcoming words dimmed, the white ayah ornament. Meant for DARK panels
 * (scene image + the app's black overlay).
 *
 * Until the page font is ready — or on iPhone/iPad Safari once a page already
 * holds a couple of page fonts (WebKit's GPU memory, see quranGlyphs.ts) — the
 * plain Uthmani text is shown instead, so nothing is ever blank.
 */

const webkitPages = new Set<number>();
/** A page font loaded elsewhere on the page (e.g. the home hero's 1:2) still
 *  counts toward the WebKit limit. */
export function noteWebkitPage(page: number) {
  if (isWebKit()) webkitPages.add(page);
}
/** iPhone/iPad crashed with more page fonts; desktop Safari copes with a few
 *  more (the home page needs three: hero 1:2, Web preview 55:13, FAQ 13:28). */
const webkitMaxPages = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 2 : 4;

/** Marks the Hafs font cannot draw (dotted circles), mapped to what it can. */
function safeWords(text: string): string[] {
  return text.replace(/\u06DF/g, "\u0652").replace(/\u06ED/g, "\u0645").split(" ");
}

/** Surah 1, "ayah 0": the Isti'adhah, drawn in the Mushaf's own words (no ornament). */
const findVerse = (surah: number, ayah: number, script: "uthmani" | "indopak") => {
  const get = (n: number) => (script === "indopak" ? fetchSurahWords(n, "indopak") : fetchSurahGlyphs(n));
  if (surah === 1 && ayah === 0) return fetchIstiadhahWords(get);
  return get(surah).then((all) => all?.find((x) => x.a === ayah) ?? null);
};

export function GlyphAyah({
  surah,
  ayah,
  text,
  active = -1,
  from = 0,
  to,
  live,
  className = "",
  style,
}: {
  surah: number;
  ayah: number;
  /** Plain Uthmani text (fallback + accessible label). */
  text: string;
  /** Index of the word being recited (gold); later words are dimmed. -1: none. */
  active?: number;
  /** Show only the words from this index on (e.g. the end of a long ayah). `active` counts from here. */
  from?: number;
  /** Stop before this word index (e.g. the opening words of a long ayah). */
  to?: number;
  /** WebKit only: false keeps the page font unloaded (plain Uthmani instead),
   *  so many cards can share the small WebKit page-font budget — only the card
   *  being recited loads its Tajweed font, and drops it again afterwards. */
  live?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [verse, setVerse] = useState<GlyphVerse | null>(null);
  /** The ayah's KFGQPC (text_qpc_hafs) words for the plain fallback: the
   *  Tanzil/quran.com text carries U+06DF / U+06ED, which the Hafs font draws
   *  as dotted circles (owner: never show those anywhere). */
  const [qpcWords, setQpcWords] = useState<string[] | null>(null);
  // The visitor's script choice (Uthmani / IndoPak) applies everywhere on the site.
  const [script] = useQuranScript();
  const indo = script === "indopak";
  const [indoWords, setIndoWords] = useState<string[] | null>(null);
  useEffect(() => {
    if (!indo) return;
    let live = true;
    findVerse(surah, ayah, "indopak").then((v) => {
      if (v && live) setIndoWords(v.w.map((w) => w[2]));
    });
    return () => {
      live = false;
    };
  }, [indo, surah, ayah]);

  // `live` given (a card): on WebKit its page font is loaded only while live,
  // as a temporary page, and released when it goes quiet.
  const lazy = live !== undefined;
  const want = !lazy || live || (typeof window !== "undefined" && !isWebKit());
  useEffect(() => {
    if (!want) {
      setVerse(null);
      findVerse(surah, ayah, "uthmani").then((v) => {
        if (v) setQpcWords(v.w.map((w) => w[2]));
      });
      return;
    }
    let alive = true;
    let temp: number[] = [];
    findVerse(surah, ayah, "uthmani").then(async (v) => {
      if (!v || !alive) return;
      setQpcWords(v.w.map((w) => w[2]));
      const pages = Array.from(new Set([...v.w.map((w) => w[1]), ...(v.e ? [v.e[1]] : [])]));
      const wk = isWebKit();
      if (wk) {
        const fresh = pages.filter((p) => !webkitPages.has(p));
        if (webkitPages.size + fresh.length > webkitMaxPages()) return;
        fresh.forEach((p) => webkitPages.add(p));
        if (lazy) temp = fresh;
      }
      const ok = (await Promise.all(pages.map((p) => loadPageFont(p, wk && lazy && temp.includes(p))))).every(Boolean);
      if (ok && alive) setVerse(v);
    });
    return () => {
      alive = false;
      // Hand the WebKit budget back (only the pages this ayah brought in).
      temp.forEach((p) => {
        webkitPages.delete(p);
        unloadPageFont(p);
      });
    };
  }, [surah, ayah, want, lazy]);

  if (indo) {
    const words = indoWords ?? safeWords(text);
    const list = indoWords ? words.slice(from, to) : words;
    return (
      <p lang="ar" dir="rtl" aria-label={text} className={`font-arabic quran-indopak text-white ${className}`} style={style}>
        {list.map((w, i) => {
          const on = i === active;
          const next = active >= 0 && i > active;
          const word = (
            <span
              key={i}
              aria-hidden="true"
              data-on={on ? "1" : undefined}
              className="inline-block whitespace-nowrap"
              style={{
                  marginInlineEnd: "0.3em",
                color: on ? "#fcd34d" : undefined,
                opacity: next ? 0.6 : 1,
                textShadow: on ? "0 0 18px rgba(251,191,36,.6), 0 1px 3px rgba(0,0,0,.9)" : "0 1px 3px rgba(0,0,0,.9), 0 0 6px rgba(0,0,0,.55)",
              }}
            >
              {w}
            </span>
          );
          return i === list.length - 1 && to === undefined && ayah > 0 ? (
            <span key={i} className="inline-block whitespace-nowrap">
              {word}
              <span aria-hidden="true" className="inline-block align-middle text-[0.8em] text-gold-300">{arNum(ayah)}</span>
            </span>
          ) : (
            word
          );
        })}
      </p>
    );
  }

  if (!verse) {
    return (
      <p lang="ar" dir="rtl" aria-label={text} className={`font-arabic text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)] ${className}`} style={style}>
        {(qpcWords ? qpcWords.slice(from, to) : safeWords(text)).map((w, i) => (
          <span
            key={i}
            aria-hidden="true"
            data-on={i === active ? "1" : undefined}
            className="inline-block whitespace-nowrap"
            style={{
              marginInlineEnd: "0.3em",
              color: i === active ? "#fcd34d" : undefined,
              opacity: active >= 0 && i > active ? 0.6 : 1,
            }}
          >
            {w}
          </span>
        ))}
      </p>
    );
  }

  const shown = verse.w.slice(from, to);
  const endMark = verse.e && to === undefined && (
    <span aria-hidden="true" className="inline-block" style={{ ...glyphStyle(verse.e[1], true, false), textShadow: "0 1px 3px rgba(0,0,0,.9)" }}>
      {verse.e[0]}
    </span>
  );
  return (
    <p lang="ar" dir="rtl" aria-label={text} className={className} style={style}>
      {shown.map(([code, page], i) => {
        const on = i === active;
        const next = active >= 0 && i > active;
        const word = (
          <span
            key={i}
            aria-hidden="true"
            data-on={i === active ? "1" : undefined}
            className="inline-block whitespace-nowrap"
            style={{
              ...glyphStyle(page, true, on),
              marginInlineEnd: "0.3em",
              opacity: next ? 0.6 : 1,
              textShadow: on ? "0 0 18px rgba(251,191,36,.6), 0 1px 3px rgba(0,0,0,.9)" : "0 1px 3px rgba(0,0,0,.9), 0 0 6px rgba(0,0,0,.55)",
            }}
          >
            {code}
          </span>
        );
        // The ayah number never sits alone on a line: it travels with the last word (owner 2026-11-23).
        return i === shown.length - 1 && endMark ? (
          <span key={i} className="inline-block whitespace-nowrap">
            {word}
            {endMark}
          </span>
        ) : (
          word
        );
      })}
    </p>
  );
}
