import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import WebClient from "./WebClient";

const title = "HuDa Web Quran — listen and read in your browser";
const description = "Full-screen Quran recitation with word-by-word highlighting, Tajweed colours and the meaning beside the Arabic. Nothing to install.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/web" },
  ...shareMetadata({ title, description, url: absoluteUrl("/web") }),
};

export default function Page() {
  return <WebClient />;
}
