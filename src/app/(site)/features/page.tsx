import type { Metadata } from "next";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import FeaturesClient from "./FeaturesClient";

const title = "Features — everything HuDa does, in one place";
const description = `${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlighting, spoken meaning, 47 languages, reading mode, Tajweed colours, prayer times, reminders and more.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/features" },
  ...shareMetadata({ title, description, url: absoluteUrl("/features") }),
};

export default function Page() {
  return <FeaturesClient />;
}
