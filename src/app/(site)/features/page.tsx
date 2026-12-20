import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import FeaturesClient from "./FeaturesClient";

const title = "Features — everything HuDa does, in one place";
const description = "Word-by-word recitation, spoken meaning, 51 reciters, 47 languages, reading mode, Tajweed colours, prayer times, reminders and more.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/features" },
  ...shareMetadata({ title, description, url: absoluteUrl("/features") }),
};

export default function Page() {
  return <FeaturesClient />;
}
