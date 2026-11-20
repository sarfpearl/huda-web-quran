import type { Metadata } from "next";
import { notFoundMetadata } from "@/lib/site";
import { NotFoundView } from "@/components/site/NotFoundView";

export const metadata: Metadata = notFoundMetadata;

// The website's 404 (design: Not-Found). Also shown under /surah/… and /juz/…
// (a bad number) inside the home's full-screen wrapper — NotFoundView is its
// own fixed, scrollable layer, so it works there too.
export default function NotFound() {
  return <NotFoundView />;
}
