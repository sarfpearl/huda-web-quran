import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import LearnClient from "./LearnClient";

const title = "Learn HuDa — short guides, one step at a time";
const description = "Short guides for HuDa on the web and the mobile app: find a Surah, change the reciter, hear the meaning after each ayah, reading mode, bookmarks and more.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/learn" },
  ...shareMetadata({ title, description, url: absoluteUrl("/learn") }),
};

export default function Page() {
  return <LearnClient />;
}
