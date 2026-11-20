import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { readSurahText } from "@/lib/surahText";
import AboutClient from "./AboutClient";

const title = "About HuDa — guidance for every moment";
const description = "Why HuDa exists, what it cares about, what it is not, and who makes it. A free Quran app for reading, listening and understanding.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/about" },
  ...shareMetadata({ title, description, url: absoluteUrl("/about") }),
};

export default async function Page() {
  const baqarah = await readSurahText(2);
  const ayah = baqarah.find((a) => a.ayah === 2);
  return <AboutClient ayahText={ayah?.arabic ?? ""} />;
}
