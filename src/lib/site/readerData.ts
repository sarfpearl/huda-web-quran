import { readFile } from "node:fs/promises";
import path from "node:path";
import type { MeaningLang, MeaningMap } from "@/components/site/quran/reading";
import type { SurahNeighbour } from "@/components/site/quran/SurahReader";
import { famousAyatStartingAt } from "@/lib/data/famousAyat";
import { QURAN_SURAHS, quranImageUrl } from "@/lib/data/quran";
import { SURAH_NAMES } from "@/lib/data/surahNames";
import { mediaUrl } from "@/lib/media";
import { READ_LANGUAGES, translatorOf } from "@/lib/readLanguages";
import { juzSpan } from "@/lib/site/quranIndex";
import { readSurahText } from "@/lib/surahText";

/*
 * Server-side data for the website's reading pages (/surah/<n>/read[/<lang>],
 * /ayah/<slug>): small, serialisable props for the client components.
 */

/** Every meaning language with a reading page, for the chips. */
export const MEANING_LANGS: MeaningLang[] = READ_LANGUAGES.map((l) => ({
  id: l.id,
  label: l.label,
  name: l.id === "en" ? "English" : l.hint.split(" · ")[0] || l.label,
  translator: translatorOf(l),
  dir: l.dir,
  ...(l.font ? { font: l.font } : {}),
}));

/** The band photo: Mishari Al-Afasy (as in the design). */
export const BAND_RECITER_PHOTO = mediaUrl("/assets/images/reciters/alafasy.jpg");

export function surahHead(n: number) {
  const s = QURAN_SURAHS[n - 1];
  const [arabicTitle, meaningEn, tamil] = SURAH_NAMES[n - 1];
  return {
    name: s.name,
    tamil,
    meaningEn,
    arabicName: s.arabicName,
    arabicTitle,
    verses: s.verses,
    revelation: (s.revelation === "Medinan" ? "Medinan" : "Meccan") as "Meccan" | "Medinan",
    juz: juzSpan(n, 1, s.verses),
  };
}

export function neighbour(n: number): SurahNeighbour | undefined {
  if (n < 1 || n > 114) return undefined;
  const h = surahHead(n);
  return { n, name: h.name, tamil: h.tamil, arabic: h.arabicName };
}

export const sceneOf = (n: number) => quranImageUrl("surah", n);

/** One language's meanings of a Surah (ayah → text). */
async function meaningsOf(surah: number, lang: string): Promise<Record<number, string>> {
  if (lang === "en" || lang === "ta") {
    const rows = await readSurahText(surah);
    return Object.fromEntries(rows.map((r) => [r.ayah, lang === "ta" ? r.tamil : r.english]));
  }
  const list = JSON.parse(
    await readFile(path.join(process.cwd(), "public", "data", "quran-translations", lang, `${surah}.json`), "utf8"),
  ) as string[];
  return Object.fromEntries(list.map((t, i) => [i + 1, t]));
}

/** Meanings of a Surah (optionally only ayat from..to) in the given languages. */
export async function meaningMap(surah: number, langs: string[], from = 1, to = Infinity): Promise<MeaningMap> {
  const out: MeaningMap = {};
  for (const l of langs) {
    const all = await meaningsOf(surah, l);
    out[l] = Object.fromEntries(Object.entries(all).filter(([a]) => +a >= from && +a <= to));
  }
  return out;
}

/** Famous passages that start at each ayah of a Surah. */
export function famousBySurah(n: number, verses: number) {
  const out: Record<number, { slug: string; name: string; tamil: string }[]> = {};
  for (let a = 1; a <= verses; a++) {
    const f = famousAyatStartingAt(n, a);
    if (f.length) out[a] = f.map((x) => ({ slug: x.slug, name: x.name, tamil: x.tamil }));
  }
  return out;
}

/**
 * The ayat's KFGQPC-encoded text (text_qpc_hafs, in public/data/quran-glyphs),
 * for the plain Uthmani fallback drawn in the Hafs font: the Tanzil text in
 * quran-verses has U+06DF / U+06ED, which that font draws as dotted circles.
 */
export async function qpcArabic(surah: number): Promise<Record<number, string>> {
  try {
    const verses = JSON.parse(
      await readFile(path.join(process.cwd(), "public", "data", "quran-glyphs", `${surah}.json`), "utf8"),
    ) as { a: number; w: [string, number, string][] }[];
    return Object.fromEntries(verses.map((v) => [v.a, v.w.map((w) => w[2]).join(" ")]));
  } catch {
    return {};
  }
}
