import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { LegalPage } from "./LegalPage";

const title = "Privacy & Terms";
const description = "Plain words on what HuDa keeps, what it doesn't, and the terms for using it.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/legal") },
  ...shareMetadata({ title, description, url: absoluteUrl("/legal") }),
};

export default function Page() {
  return <LegalPage />;
}
