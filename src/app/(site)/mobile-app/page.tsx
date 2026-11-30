import type { Metadata } from "next";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import AppClient from "./AppClient";

const title = "HuDa – Right Guidance mobile app (coming soon)";
const description = "Everything in HuDa Web plus prayer times, Qada, tracking, Tasbih, memorisation and a Noorani Qaida course. Android and iOS, coming soon.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/mobile-app" },
  ...shareMetadata({ title, description, url: absoluteUrl("/mobile-app") }),
};

export default function Page() {
  return <AppClient />;
}
