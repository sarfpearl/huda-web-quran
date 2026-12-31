import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { ReadLanguageNav } from "@/components/seo/ReadLanguageNav";
import { SiteShell } from "@/components/site/SiteShell";
import { SurahReader } from "@/components/site/quran/SurahReader";
import { BAND_RECITER_PHOTO, MEANING_LANGS, qpcArabic, famousBySurah, meaningMap, neighbour, sceneOf, surahHead } from "@/lib/site/readerData";
import { QURAN_SURAHS } from "@/lib/data/quran";
import { parseSurahLink } from "@/lib/deepLink";
import {
  OG_LOCALE,
  READ_LANGUAGES,
  hasMeaningAudioAnyVoice,
  readAlternateLanguages,
  readCopy,
  readLanguage,
  readSurahInLanguage,
  surahNameIn,
  translatorOf,
} from "@/lib/readLanguages";
import { absoluteUrl, notFoundMetadata, shareMetadata, siteConfig } from "@/lib/site";

/*
 * A Surah's reading page in one meaning language: the Arabic text with that
 * language's translation, its title and headings in the language's own script,
 * built at deploy time — what search engines index for "Surah Ya-Sin in
 * Malayalam" and the like. Every ayah links back into the app to listen.
 * The languages come from translations.ts (see src/lib/readLanguages.ts).
 */

type Props = { params: Promise<{ surah: string; lang: string }> };

/*
 * Built on first visit, then cached (ISR, never re-rendered): prerendering
 * all 114 × 47 pages put ~2.2 GB into every deployment (Vercel Hobby storage).
 * Unknown Surahs / languages still 404 (resolve() → notFound()). The text is
 * read from R2 at that point (src/lib/dataFile.ts).
 */
export const dynamicParams = true;
export const revalidate = false;

export function generateStaticParams() {
  return [];
}

function pageInfo(n: number, langId: string) {
  const l = readLanguage(langId);
  if (!l) return null;
  const s = QURAN_SURAHS[n - 1];
  const copy = readCopy(l);
  const { name, meaning } = surahNameIn(l.id, n);
  const audio = hasMeaningAudioAnyVoice(l.id, n);
  const surahPhrase = copy.surah(name);
  const title = `${surahPhrase} (${s.arabicName}) — ${copy.translation}${audio ? ` · ${copy.audio}` : ""}`;
  const description = copy.description({
    surah: surahPhrase,
    arabicName: s.arabicName,
    n,
    verses: s.verses,
    translator: translatorOf(l),
    audio,
  });
  return { l, s, copy, name, meaning, audio, surahPhrase, title, description };
}

// Reject leading zeros (e.g. /surah/01/read/ta) and unknown languages before
// any data fetch so non-canonical paths never build duplicate ISR entries.
const SUPPORTED_READ_LANGS = new Set(READ_LANGUAGES.map((l) => l.id));
const isCanonicalSurahParam = (raw: string) => /^[1-9]\d*$/.test(raw);

const resolveByParams = cache((surah: string, lang: string) => {
  if (!isCanonicalSurahParam(surah) || !SUPPORTED_READ_LANGS.has(lang)) return null;
  const link = parseSurahLink(surah);
  if (!link || link.kind !== "surah") return null;
  const info = pageInfo(link.surah, lang);
  return info ? { n: link.surah, ...info } : null;
});

async function resolve(params: Props["params"]) {
  const p = await params;
  return resolveByParams(p.surah, p.lang);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return notFoundMetadata;
  const url = absoluteUrl(`/surah/${r.n}/read/${r.l.id}`);
  const share = shareMetadata({ title: r.title, description: r.description, url });
  return {
    // The language's own title, without the English site suffix.
    title: { absolute: `${r.title} · ${siteConfig.name}` },
    description: r.description,
    alternates: { canonical: url, languages: readAlternateLanguages(r.n, absoluteUrl) },
    ...share,
    openGraph: { ...share.openGraph, locale: OG_LOCALE[r.l.id] ?? share.openGraph.locale },
  };
}

export default async function SurahReadLanguagePage({ params }: Props) {
  const r = await resolve(params);
  if (!r) notFound();
  const { n, l, s, copy, surahPhrase } = r;
  const ayat = await readSurahInLanguage(n, l.id);
  const qpc = await qpcArabic(n);
  const head = surahHead(n);
  const appUrl = `/surah/${n}`;
  const pageUrl = `/surah/${n}/read/${l.id}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: siteConfig.fullName, item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: `Surah ${s.name}`, item: absoluteUrl(appUrl) },
      { "@type": "ListItem", position: 3, name: surahPhrase, item: absoluteUrl(pageUrl) },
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
        initial={{ [l.id]: Object.fromEntries(ayat.map((a) => [a.ayah, a.meaning])) }}
        bismillah={await meaningMap(1, [l.id], 1, 1)}
        fixedLang={l.id}
        native={{ h1: surahPhrase, sub: copy.translation, dir: l.dir, font: l.font, lang: l.id }}
        prev={neighbour(n - 1)}
        next={neighbour(n + 1)}
      >
        <ReadLanguageNav surah={n} current={l.id} />
      </SurahReader>
    </SiteShell>
  );
}
