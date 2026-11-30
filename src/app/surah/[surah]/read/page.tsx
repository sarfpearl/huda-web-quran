import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ReadLanguageNav } from "@/components/seo/ReadLanguageNav";
import { SiteShell } from "@/components/site/SiteShell";
import { SurahReader } from "@/components/site/quran/SurahReader";
import { QURAN_SURAHS } from "@/lib/data/quran";
import { SURAH_NAMES } from "@/lib/data/surahNames";
import { parseSurahLink } from "@/lib/deepLink";
import { readAlternateLanguages } from "@/lib/readLanguages";
import { readSurahText } from "@/lib/surahText";
import { BAND_RECITER_PHOTO, MEANING_LANGS, qpcArabic, famousBySurah, meaningMap, neighbour, sceneOf, surahHead } from "@/lib/site/readerData";
import { absoluteUrl, notFoundMetadata, shareMetadata, siteConfig } from "@/lib/site";

/*
 * A scrollable reading page per Surah (website design, Surah-Ya-Sin.dc.html):
 * the Arabic on the scene panel with its meaning in one chosen language
 * (default = the site language; Tamil and English are in the page), built at
 * deploy time. It is what search engines index
 * for the Surah's text (the app at /surah/36 loads the ayat in the browser);
 * every ayah links back into the app to listen from there.
 */

type Props = { params: Promise<{ surah: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: 114 }, (_, i) => ({ surah: String(i + 1) }));
}

function surahInfo(n: number) {
  const s = QURAN_SURAHS[n - 1];
  const [, meaning, tamil] = SURAH_NAMES[n - 1];
  return { s, meaning, tamil };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const link = parseSurahLink((await params).surah);
  if (!link || link.kind !== "surah") return notFoundMetadata;
  const { s, meaning, tamil } = surahInfo(link.surah);
  const title = `Surah ${s.name} (${s.arabicName}) Text · Arabic, Tamil & English Translation`;
  const description = `Read the full text of Surah ${s.name} (${s.arabicName}, ${tamil}) — "${meaning}", Surah ${link.surah}, ${s.verses} verses — in Arabic with Tamil (Jan Trust) and English (Saheeh International) translation. Listen to every ayah on HuDa Guidance.`;
  const url = absoluteUrl(`/surah/${link.surah}/read`);
  return {
    title,
    description,
    alternates: { canonical: url, languages: readAlternateLanguages(link.surah, absoluteUrl) },
    ...shareMetadata({ title: `Surah ${s.name} (${s.arabicName}) · Read`, description, url }),
  };
}

export default async function SurahReadPage({ params }: Props) {
  const link = parseSurahLink((await params).surah);
  if (!link || link.kind !== "surah") notFound();
  const n = link.surah;
  const { s } = surahInfo(n);
  const head = surahHead(n);
  const ayat = await readSurahText(n);
  const qpc = await qpcArabic(n);
  const appUrl = `/surah/${n}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: siteConfig.fullName, item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: `Surah ${s.name}`, item: absoluteUrl(appUrl) },
      { "@type": "ListItem", position: 3, name: "Read", item: absoluteUrl(`/surah/${n}/read`) },
    ],
  };

  return (
    <SiteShell>
      <JsonLd data={jsonLd} />
      <SurahReader
        n={n}
        surah={head}
        scene={sceneOf(n)}
        reciterPhoto={BAND_RECITER_PHOTO}
        ayat={ayat.map((a) => ({ ayah: a.ayah, arabic: qpc[a.ayah] ?? a.arabic }))}
        famous={famousBySurah(n, head.verses)}
        langs={MEANING_LANGS}
        initial={{
          en: Object.fromEntries(ayat.map((a) => [a.ayah, a.english])),
          ta: Object.fromEntries(ayat.map((a) => [a.ayah, a.tamil])),
        }}
        bismillah={await meaningMap(1, ["en", "ta"], 1, 1)}
        prev={neighbour(n - 1)}
        next={neighbour(n + 1)}
      >
        <ReadLanguageNav surah={n} />
      </SurahReader>
    </SiteShell>
  );
}
