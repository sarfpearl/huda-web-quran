import type { Metadata } from "next";
import { QuranLibrary, type LibFamous, type LibJuz, type LibSurah } from "@/components/site/quran/QuranLibrary";
import { FAMOUS_AYAT } from "@/lib/data/famousAyat";
import { QURAN_JUZ, QURAN_SURAHS, quranImageUrl, quranThumbUrl } from "@/lib/data/quran";
import { SURAH_NAMES } from "@/lib/data/surahNames";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { FAMOUS_ARABIC, JUZ_ARABIC, JUZ_START } from "@/lib/site/quranIndex";
import { BAND_RECITER_PHOTO } from "@/lib/site/readerData";

const title = "Read the Holy Quran — all 114 Surahs with Tamil & English meaning";
const description =
  "Read every Surah of the Quran in Arabic with its meaning in Tamil, English and 45 more languages. Browse by Surah, by Juz or by famous ayat — and listen in HuDa.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/quran" },
  ...shareMetadata({ title, description, url: absoluteUrl("/quran") }),
};

export default function Page() {
  const surahs: LibSurah[] = QURAN_SURAHS.map((s, i) => ({
    n: i + 1,
    ar: s.arabicName,
    name: s.name,
    meaning: SURAH_NAMES[i][1],
    tamil: SURAH_NAMES[i][2],
    verses: s.verses,
    rev: s.revelation === "Medinan" ? "Medinan" : "Meccan",
    theme: s.theme ?? "",
    thumb: quranThumbUrl("surah", i + 1),
  }));
  const juz: LibJuz[] = QURAN_JUZ.map((j, i) => ({ n: j.id, ar: JUZ_ARABIC[i], title: j.title, surah: JUZ_START[i][0], ayah: JUZ_START[i][1], thumb: quranThumbUrl("juz", j.id) }));
  const famous: LibFamous[] = FAMOUS_AYAT.map((f) => ({
    slug: f.slug,
    ar: FAMOUS_ARABIC[f.slug] ?? QURAN_SURAHS[f.surah - 1].arabicName,
    name: f.name,
    tamil: f.tamil,
    surah: f.surah,
    from: f.from,
    to: f.to,
    thumb: quranThumbUrl("surah", f.surah),
    whole: f.from === 1 && f.to === QURAN_SURAHS[f.surah - 1].verses,
  }));
  return <QuranLibrary surahs={surahs} juz={juz} famous={famous} heroImage={quranImageUrl("juz", 1)} bandPhoto={BAND_RECITER_PHOTO} />;
}
