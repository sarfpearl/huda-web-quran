import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import ContactClient from "./ContactClient";

const title = "Contact HuDa — we read every message";
const description = "Send feedback, an idea, or a mistake you spotted in a translation. Write in Tamil or English.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/contact" },
  ...shareMetadata({ title, description, url: absoluteUrl("/contact") }),
};

export default function Page() {
  return <ContactClient />;
}
