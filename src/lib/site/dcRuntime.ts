"use client";

import { useEffect } from "react";
import type { CSSProperties } from "react";
import { loadPageFont } from "@/lib/data/quranGlyphs";
import { mediaUrl } from "@/lib/media";

/**
 * Helpers for the website pages ported from the approved design canvas
 * (`*.dc.html`): the design writes styles as CSS strings and Tajweed words as
 * QPC v4 glyph spans (`font-family:'qpc-v4-pN'; font-palette:--huda-tj-pN`),
 * the same font families and palettes the app registers in quranGlyphs.ts.
 */

const cache = new Map<string, CSSProperties>();

/** "a:b;c-d:e" → { a: "b", cD: "e" } (custom properties kept as-is). */
export function css(s: string | null | undefined): CSSProperties {
  if (!s) return {};
  const hit = cache.get(s);
  if (hit) return hit;
  const out: Record<string, string> = {};
  // Split on ; outside parentheses/quotes (url(…), rgba(…), font stacks).
  let depth = 0;
  let quote = "";
  let cur = "";
  const parts: string[] = [];
  for (const ch of s) {
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === "'" || ch === '"') quote = ch;
    else if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === ";" && depth === 0) {
      parts.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  parts.push(cur);
  for (const p of parts) {
    const i = p.indexOf(":");
    if (i < 0) continue;
    const k = p.slice(0, i).trim();
    const v = p.slice(i + 1).trim();
    if (!k) continue;
    const key = k.startsWith("--") ? k : k.replace(/^-ms-/, "ms-").replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    out[key] = v;
  }
  const res = out as CSSProperties;
  cache.set(s, res);
  return res;
}

/** Load the QPC v4 page fonts (and their Tajweed palettes) a page uses. */
export function usePageFonts(pages: number[]) {
  const key = pages.join(",");
  useEffect(() => {
    if (typeof FontFace === "undefined") return;
    key
      .split(",")
      .filter(Boolean)
      .forEach((p) => void loadPageFont(Number(p)));
  }, [key]);
}

/** App media (R2) by path — the Surah artwork, reciter photos. */
export const M = (path: string) => mediaUrl(path);
