import type { Metadata } from "next";
import { LanguagesView } from "@/components/site/quran/LanguagesView";
import { quranImageUrl } from "@/lib/data/quran";
import { READ_LANGUAGES } from "@/lib/readLanguages";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { MEANING_LANGS } from "@/lib/site/readerData";

const title = `Quran translations — the meaning in ${MEANING_LANGS.length} languages`;
const description =
  "Read the Quran's meaning in Tamil, English, Urdu, Malayalam, Hindi, Bengali, Indonesian and 40 more languages — each a well-known, named translation — with spoken meaning in Tamil, English, Hindi, Urdu, Bengali and Indonesian.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/languages" },
  ...shareMetadata({ title, description, url: absoluteUrl("/languages") }),
};

export default function Page() {
  // Languages come from src/lib/data/translations.ts (read on the server by readLanguages.ts).
  return <LanguagesView langs={MEANING_LANGS} withPages={READ_LANGUAGES.map((l) => l.id)} heroImage={quranImageUrl("surah", 30) /* Ar-Rum 30:22: the diversity of your languages */} />;
}
