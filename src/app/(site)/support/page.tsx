import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { SupportPage } from "./SupportPage";

const title = "Support HuDa — help keep it free";
const description =
  "HuDa has no paywall. Give with any UPI app, share HuDa, report a mistake, or make a dua for the people who make and use it.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/support") },
  ...shareMetadata({ title, description, url: absoluteUrl("/support") }),
};

export default function Page() {
  return <SupportPage />;
}
