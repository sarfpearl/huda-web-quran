import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { CreditsPage } from "./CreditsPage";

const title = "Credits — the work HuDa stands on";
const description = "The translators, reciters, typefaces and tools that make HuDa possible. May Allah reward them all.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/credits") },
  ...shareMetadata({ title, description, url: absoluteUrl("/credits") }),
};

export default function Page() {
  return <CreditsPage />;
}
