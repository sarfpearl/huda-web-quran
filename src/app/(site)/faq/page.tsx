import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import FaqClient from "./FaqClient";

const title = "HuDa FAQ — questions people ask us";
const description = "Short answers about HuDa, listening, the meaning in 47 languages, the mobile app, privacy and support.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/faq" },
  ...shareMetadata({ title, description, url: absoluteUrl("/faq") }),
};

export default function Page() {
  return <FaqClient />;
}
