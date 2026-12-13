import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import MeaningAudioClient from "./MeaningAudioClient";

const title = "Meaning audio — hear the meaning after every ayah";
const description = "After each ayah, a calm voice reads its meaning in Tamil, English, Hindi, Urdu, Bengali and Indonesian.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/features/meaning-audio" },
  ...shareMetadata({ title, description, url: absoluteUrl("/features/meaning-audio") }),
};

export default function Page() {
  return <MeaningAudioClient />;
}
