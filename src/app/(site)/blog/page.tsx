import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import BlogClient from "./BlogClient";

const title = "HuDa Blog — notes, guides and news";
const description = "How to get the most from HuDa, the Quran with its meaning, and what's new.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/blog" },
  // Every post is still a draft — keep the blog out of search until the owner publishes.
  robots: { index: false, follow: true },
  ...shareMetadata({ title, description, url: absoluteUrl("/blog") }),
};

export default function Page() {
  return <BlogClient />;
}
