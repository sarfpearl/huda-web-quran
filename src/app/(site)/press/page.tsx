import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { PressPage } from "./PressPage";

const title = "Press kit";
const description = "Writing about HuDa? Logos, brand colours, typography, screenshots and a short description you can use.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: absoluteUrl("/press") },
  ...shareMetadata({ title, description, url: absoluteUrl("/press") }),
};

export default function Page() {
  return <PressPage />;
}
