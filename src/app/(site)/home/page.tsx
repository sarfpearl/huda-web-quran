import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import HomeClient from "./HomeClient";

const title = "HuDa — Hear every word of the Quran, and its meaning";
const description = "Free Quran app: word-by-word recitation by 51 reciters, the meaning in 47 languages, and the meaning spoken aloud in Tamil and English. Web today; Android and iOS soon.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/home" },
  ...shareMetadata({ title, description, url: absoluteUrl("/home") }),
};

export default function Page() {
  return <HomeClient />;
}
