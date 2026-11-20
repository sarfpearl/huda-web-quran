"use client";

import { SiteFooter } from "./SiteFooter";
import { SiteLangProvider, useSiteLang } from "@/lib/site/lang";

/**
 * Wraps every website page (/home, /features, /quran, /surah/<n>/read …):
 * the language provider, the page root (sand background, Poppins + Noto Sans
 * Tamil) and the footer. Each page renders its own <SiteNav> inside its hero.
 * `data-site-page` hides the app's splash screen (globals.css).
 */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <SiteLangProvider>
      <SiteRoot>{children}</SiteRoot>
    </SiteLangProvider>
  );
}

function SiteRoot({ children }: { children: React.ReactNode }) {
  const { lang } = useSiteLang();
  return (
    <div data-site-page lang={lang} className="site-root min-h-screen w-full overflow-x-hidden bg-sand-50 text-[#141716]">
      {children}
      <SiteFooter />
    </div>
  );
}
