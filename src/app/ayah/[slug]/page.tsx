import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { SiteShell } from "@/components/site/SiteShell";
import { FamousAyahView } from "@/components/site/quran/FamousAyahView";
import { FAMOUS_ARABIC, juzSpan } from "@/lib/site/quranIndex";
import { BAND_RECITER_PHOTO, MEANING_LANGS, qpcArabic, meaningMap, sceneOf, surahHead } from "@/lib/site/readerData";
import { QURAN_SURAHS } from "@/lib/data/quran";
import { SURAH_NAMES } from "@/lib/data/surahNames";
import { FAMOUS_AYAT, famousAyahBySlug, famousAyahRef, type FamousAyah } from "@/lib/data/famousAyat";
import { readSurahText } from "@/lib/surahText";
import { absoluteUrl, notFoundMetadata, shareMetadata, siteConfig } from "@/lib/site";

/*
 * A reading page per well-known ayah or short passage (Ayat al-Kursi, the
 * last two ayat of Al-Baqarah, the Quls…), for people who search it by name.
 * Website design (Read-Ayat-al-Kursi.dc.html): the Arabic on the scene panel
 * with its meaning in one chosen language (Tamil and English in the page),
 * built at deploy time, with links into the app to listen.
 */

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return FAMOUS_AYAT.map((a) => ({ slug: a.slug }));
}

function passageInfo(a: FamousAyah) {
  const s = QURAN_SURAHS[a.surah - 1];
  const [, meaning, surahTamil] = SURAH_NAMES[a.surah - 1];
  const wholeSurah = a.from === 1 && a.to === s.verses;
  const verses = a.from === a.to ? `verse ${a.from}` : `verses ${a.from}–${a.to}`;
  const tamilVerses = a.from === a.to ? `வசனம் ${a.from}` : `வசனங்கள் ${a.from}–${a.to}`;
  return { s, meaning, surahTamil, wholeSurah, verses, tamilVerses };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = famousAyahBySlug((await params).slug);
  if (!a) return notFoundMetadata;
  const { s, surahTamil, wholeSurah, verses } = passageInfo(a);
  const ref = famousAyahRef(a);
  const title = `${a.name} (${ref}) · Arabic, Tamil & English, Audio`;
  const where = wholeSurah ? `Surah ${a.surah} of the Quran, ${s.verses} verses` : `Surah ${s.name} (${surahTamil}) ${verses}`;
  const description = `${a.name} (${a.tamil}) — ${where}. Arabic text with Tamil (Jan Trust) and English (Saheeh International) translation; listen on HuDa Guidance. Also known as ${a.aka.join(", ")}.`;
  const url = absoluteUrl(`/ayah/${a.slug}`);
  return {
    title,
    description,
    keywords: [a.name, a.tamil, ...a.aka, `Quran ${ref}`],
    alternates: { canonical: url },
    ...shareMetadata({ title: `${a.name} (${ref})`, description, url }),
  };
}

export default async function FamousAyahPage({ params }: Props) {
  const a = famousAyahBySlug((await params).slug);
  if (!a) notFound();
  const { s, wholeSurah } = passageInfo(a);
  // The Juz of the passage itself (not the whole Surah's range: 2:255 is Juz 3, not 1–3).
  const head = { ...surahHead(a.surah), juz: juzSpan(a.surah, a.from, a.to) };
  const ayat = (await readSurahText(a.surah)).filter((x) => x.ayah >= a.from && x.ayah <= a.to);
  const qpc = await qpcArabic(a.surah);
  const readUrl = `/surah/${a.surah}/read`;
  const i = FAMOUS_AYAT.findIndex((o) => o.slug === a.slug);
  const more = Array.from({ length: 6 }, (_, k) => FAMOUS_AYAT[(i + 1 + k) % FAMOUS_AYAT.length]).map((o) => {
    const whole = o.from === 1 && o.to === QURAN_SURAHS[o.surah - 1].verses;
    return { slug: o.slug, name: o.name, tamil: o.tamil, ref: whole ? `Surah ${o.surah}` : famousAyahRef(o), refTa: whole ? `சூரா ${o.surah}` : famousAyahRef(o) };
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: siteConfig.fullName, item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: `Surah ${s.name}`, item: absoluteUrl(readUrl) },
      { "@type": "ListItem", position: 3, name: a.name, item: absoluteUrl(`/ayah/${a.slug}`) },
    ],
  };

  return (
    <SiteShell>
      <JsonLd data={jsonLd} />
      <FamousAyahView
        slug={a.slug}
        name={a.name}
        tamil={a.tamil}
        arabicLabel={FAMOUS_ARABIC[a.slug] ?? s.arabicName}
        surah={a.surah}
        from={a.from}
        to={a.to}
        wholeSurah={wholeSurah}
        head={head}
        ayat={ayat.map((x) => ({ ayah: x.ayah, arabic: qpc[x.ayah] ?? x.arabic }))}
        langs={MEANING_LANGS}
        initial={await meaningMap(a.surah, ["en", "ta"], a.from, a.to)}
        scene={sceneOf(a.surah)}
        reciterPhoto={BAND_RECITER_PHOTO}
        more={more}
      />
    </SiteShell>
  );
}
