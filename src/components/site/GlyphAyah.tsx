"use client";

import { useEffect, useState } from "react";
import { fetchSurahGlyphs, glyphStyle, isWebKit, loadPageFont, type GlyphVerse } from "@/lib/data/quranGlyphs";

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
const WEBKIT_MAX_PAGES = 2;

export function GlyphAyah({
  surah,
  ayah,
  text,
  active = -1,
  className = "",
  style,
}: {
  surah: number;
  ayah: number;
  /** Plain Uthmani text (fallback + accessible label). */
  text: string;
  /** Index of the word being recited (gold); later words are dimmed. -1: none. */
  active?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [verse, setVerse] = useState<GlyphVerse | null>(null);

  useEffect(() => {
    let live = true;
    fetchSurahGlyphs(surah).then(async (all) => {
      const v = all?.find((x) => x.a === ayah);
      if (!v || !live) return;
      const pages = Array.from(new Set([...v.w.map((w) => w[1]), ...(v.e ? [v.e[1]] : [])]));
      if (isWebKit()) {
        const fresh = pages.filter((p) => !webkitPages.has(p));
        if (webkitPages.size + fresh.length > WEBKIT_MAX_PAGES) return;
        fresh.forEach((p) => webkitPages.add(p));
      }
      const ok = (await Promise.all(pages.map((p) => loadPageFont(p)))).every(Boolean);
      if (ok && live) setVerse(v);
    });
    return () => {
      live = false;
    };
  }, [surah, ayah]);

  if (!verse) {
    return (
      <p lang="ar" dir="rtl" className={`font-arabic text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)] ${className}`} style={style}>
        {text}
      </p>
    );
  }

  return (
    <p lang="ar" dir="rtl" aria-label={text} className={className} style={style}>
      {verse.w.map(([code, page], i) => {
        const on = i === active;
        const next = active >= 0 && i > active;
        return (
          <span
            key={i}
            aria-hidden="true"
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
      })}
      {verse.e && (
        <span aria-hidden="true" className="inline-block" style={{ ...glyphStyle(verse.e[1], true, false), textShadow: "0 1px 3px rgba(0,0,0,.9)" }}>
          {verse.e[0]}
        </span>
      )}
    </p>
  );
}
