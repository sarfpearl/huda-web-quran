import { SiteShell } from "@/components/site/SiteShell";

/** The website pages (/home, /features, /quran …): full width, own nav + footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
