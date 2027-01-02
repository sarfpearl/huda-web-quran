"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { UI_LANGS, UI_LANG_KEY, isUiLang, type UiLang } from "@/lib/uiLang";

/**
 * The website's language (hudaguidance.com/ and the other info pages).
 * It is the SAME setting as the app's own language (`huda-ui-lang`), so a
 * visitor who reads the app in Tamil sees the site in Tamil and vice versa.
 *
 * Only English and Tamil have website copy today; the other app languages are
 * listed in the switcher as "soon" and render English until their copy lands.
 */
export const SITE_READY_LANGS = ["en", "ta"] as const;
export type SiteLang = (typeof SITE_READY_LANGS)[number];
export const isSiteReady = (l: string): l is SiteLang => (SITE_READY_LANGS as readonly string[]).includes(l);
export { UI_LANGS as SITE_LANG_OPTIONS };

interface Ctx {
  lang: SiteLang;
  setLang: (l: UiLang) => void;
}
const SiteLangContext = createContext<Ctx>({ lang: "en", setLang: () => {} });

export function SiteLangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<SiteLang>("en");

  useEffect(() => {
    // Keep <html lang> following the user's chosen UI language (even ones
    // without website copy yet, such as Urdu); SiteShell's own lang attribute
    // reflects the rendered website copy language (en / ta).
    let docLang: UiLang = "en";
    try {
      const saved = localStorage.getItem(UI_LANG_KEY);
      if (saved && isUiLang(saved)) docLang = saved;
      if (saved && isSiteReady(saved)) setLangState(saved);
    } catch {
      /* storage unavailable: English */
    }
    document.documentElement.lang = docLang;
  }, []);

  const setLang = useCallback((l: UiLang) => {
    if (!isUiLang(l) || !isSiteReady(l)) return;
    setLangState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem(UI_LANG_KEY, l);
    } catch {
      /* storage unavailable */
    }
  }, []);

  return <SiteLangContext.Provider value={{ lang, setLang }}>{children}</SiteLangContext.Provider>;
}

export const useSiteLang = () => useContext(SiteLangContext);

/** Pick this language's copy from an { en, ta } dictionary (English fallback). */
export function useCopy<T>(dict: { en: T; ta: T }): T {
  const { lang } = useSiteLang();
  return dict[lang] ?? dict.en;
}
