import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import ReadingModeClient from "./ReadingModeClient";

const title = "Reading mode — the whole Surah as a Mushaf page";
const description = "Read the whole Surah as a Mushaf page while the recited ayah is lit.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/features/reading-mode" },
  ...shareMetadata({ title, description, url: absoluteUrl("/features/reading-mode") }),
};

export default function Page() {
  return <ReadingModeClient />;
}
