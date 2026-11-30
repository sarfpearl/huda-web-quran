"use client";

import type { CSSProperties } from "react";
import type { MeaningWordTuple } from "@/lib/data/meaningTimings";

/**
 * The meaning under a recited ayah, word by word: while the meaning voice
 * speaks, the word being said turns gold and the ones still to come are dimmed
 * (the same look as the Arabic). Uses the meaning audio's own words so the
 * highlight always matches what is heard; `fallback` shows until they load.
 */
export function MeaningLine({
  words,
  active,
  fallback,
  className,
  style: baseStyle,
  lang,
  dir,
  font,
}: {
  words: MeaningWordTuple[] | null;
  active: number;
  fallback: string;
  className?: string;
  style?: CSSProperties;
  /** The meaning language (useAyahMeaning): sets lang, direction and font. */
  lang?: string;
  dir?: "ltr" | "rtl";
  font?: string;
}) {
  const style: CSSProperties | undefined = font ? { ...baseStyle, fontFamily: font } : baseStyle;
  if (!words || !words.length) {
    return (
      <p data-recite="meaning" className={className} style={style} lang={lang} dir={dir}>
        {fallback}
      </p>
    );
  }
  return (
    <p data-recite="meaning" className={className} style={style} lang={lang} dir={dir} aria-label={words.map((w) => w[0]).join(" ")}>
      {words.map((w, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{
            color: i === active ? "#fcd34d" : undefined,
            opacity: active >= 0 && i > active ? 0.6 : 1,
            textShadow: i === active ? "0 0 14px rgba(251,191,36,.55), 0 1px 3px rgba(0,0,0,.8)" : undefined,
            transition: "color .15s, opacity .15s",
          }}
        >
          {w[0]}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
