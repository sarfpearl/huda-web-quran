import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { WhatsNewPage } from "./WhatsNewPage";

const title = "What's new in HuDa";
const description = "Every improvement to HuDa as it ships — new features, things that got better and what we fixed.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/whats-new") },
  ...shareMetadata({ title, description, url: absoluteUrl("/whats-new") }),
};

export default function Page() {
  return <WhatsNewPage />;
}
