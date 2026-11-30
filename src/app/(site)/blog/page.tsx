import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import BlogClient from "./BlogClient";

const title = "HuDa Blog — notes, guides and news";
const description = "How to get the most from HuDa, the Quran with its meaning, and what's new.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/blog" },
  ...shareMetadata({ title, description, url: absoluteUrl("/blog") }),
};

export default function Page() {
  return <BlogClient />;
}
