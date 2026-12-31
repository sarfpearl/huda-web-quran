import type { Metadata } from "next";
import { WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import WordByWordClient from "./WordByWordClient";

const title = "Word by word — each word lights up as it is recited";
const description = `HuDa highlights every Quran word in gold as the reciter says it, with ${WORD_SYNC_RECITER_COUNT} reciters, in the King Fahd Tajweed script.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/features/word-by-word" },
  ...shareMetadata({ title, description, url: absoluteUrl("/features/word-by-word") }),
};

export default function Page() {
  return <WordByWordClient />;
}
