import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteShell } from "@/components/site/SiteShell";
import { JuzReader, type JuzSegment } from "@/components/site/quran/JuzReader";
import { QURAN_JUZ, QURAN_SURAHS, quranImageUrl } from "@/lib/data/quran";
import { SURAH_NAMES } from "@/lib/data/surahNames";
import { readSurahText } from "@/lib/surahText";
import { MEANING_LANGS, qpcArabic, sceneOf } from "@/lib/site/readerData";
import { JUZ_ARABIC, juzRanges } from "@/lib/site/quranIndex";
import { absoluteUrl, notFoundMetadata, shareMetadata } from "@/lib/site";

/*
 * A reading page per Juz (/juz/<n>/read): every ayah of the Juz, Surah by
 * Surah — ayah mode (Arabic + Tamil/English meaning) or reading mode (the
 * Mushaf pages). The Juz cards on /quran open it; /juz/<n> stays the app.
 */

type Props = { params: Promise<{ juz: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: 30 }, (_, i) => ({ juz: String(i + 1) }));
}

const juzOf = (raw: string) => {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 30 ? n : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = juzOf((await params).juz);
  if (!n) return notFoundMetadata;
  const j = QURAN_JUZ[n - 1];
  const r = juzRanges(n, (s) => QURAN_SURAHS[s - 1].verses);
  const a = r[0];
  const z = r[r.length - 1];
  const title = `Juz ${n} (${j.title}) — Arabic with Tamil & English meaning`;
  const description = `Read Juz ${n} of the Quran, ${j.title}: from Surah ${QURAN_SURAHS[a.surah - 1].name} ${a.surah}:${a.from} to Surah ${QURAN_SURAHS[z.surah - 1].name} ${z.surah}:${z.to}, in Arabic with Tamil and English meaning. Listen on HuDa.`;
  const url = absoluteUrl(`/juz/${n}/read`);
  return { title: { absolute: `${title} · HuDa` }, description, alternates: { canonical: url }, ...shareMetadata({ title, description, url }) };
}

export default async function Page({ params }: Props) {
  const n = juzOf((await params).juz);
  if (!n) notFound();
  const ranges = juzRanges(n, (s) => QURAN_SURAHS[s - 1].verses);
  const segments: JuzSegment[] = [];
  for (const r of ranges) {
    const rows = (await readSurahText(r.surah)).filter((x) => x.ayah >= r.from && x.ayah <= r.to);
    const qpc = await qpcArabic(r.surah);
    const [, meaning, tamil] = SURAH_NAMES[r.surah - 1];
    segments.push({
      surah: r.surah,
      from: r.from,
      to: r.to,
      name: QURAN_SURAHS[r.surah - 1].name,
      tamil,
      meaning,
      scene: sceneOf(r.surah),
      ayat: rows.map((x) => ({ ayah: x.ayah, arabic: qpc[x.ayah] ?? x.arabic, en: x.english, ta: x.tamil })),
    });
  }
  return (
    <SiteShell>
      <JuzReader n={n} title={QURAN_JUZ[n - 1].title} arabic={JUZ_ARABIC[n - 1]} hero={quranImageUrl("juz", n)} segments={segments} langs={MEANING_LANGS} />
    </SiteShell>
  );
}
