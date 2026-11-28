"use client";

import { useEffect, useState } from "react";
import { TRANSLATIONS, isTranslationLang, translationInfo, useExtraMeaning, type TranslationLang } from "@/lib/data/translations";
import meaningManifest from "@/lib/data/meaningAudioManifest.json";
import { useSiteLang } from "@/lib/site/lang";

/*
 * The language of the meaning under every recited ayah on the site, picked in
 * the header beside the site language (owner 2026-11-23: two separate
 * dropdowns; the site language changes the page copy, this one only the
 * meanings, in any of the app's meaning languages).
 *
 * It is the same setting as the app's own meaning language
 * (`huda-translation-lang`), so the site and the app agree. Until a visitor
 * picks one it follows the site language.
 *
 * Where the app has a spoken meaning for that language (meaningAudioManifest,
 * today English and Tamil) it is read aloud with each word lit; otherwise the
 * meaning is shown as text only.
 */

export const MEANING_LANG_KEY = "huda-translation-lang";
const EVENT = "huda-site-meaning-lang";

export const MEANING_LANG_OPTIONS = TRANSLATIONS;

/** Languages with a spoken meaning (the app's meaning-audio manifest). */
const SPOKEN = new Set(Object.keys((meaningManifest as { surahs: Record<string, Record<string, unknown>> }).surahs.cruz ?? {}));
export const isSpokenMeaning = (l: string): l is "en" | "ta" => SPOKEN.has(l);

function readSaved(): TranslationLang | null {
  try {
    const v = localStorage.getItem(MEANING_LANG_KEY);
    return isTranslationLang(v) ? v : null;
  } catch {
    return null;
  }
}

export function useMeaningLang(): [TranslationLang, (l: TranslationLang) => void] {
  const { lang: siteLang } = useSiteLang();
  const [saved, setSaved] = useState<TranslationLang | null>(null);
  useEffect(() => {
    const read = () => setSaved(readSaved());
    read();
    window.addEventListener(EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  const pick = (l: TranslationLang) => {
    setSaved(l);
    try {
      localStorage.setItem(MEANING_LANG_KEY, l);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return [saved ?? siteLang, pick];
}

/**
 * The meaning of one ayah in the visitor's meaning language.
 * - `spoken`: "en" / "ta" when it can be read aloud (pass it to useRecitation), else null.
 * - `text`: the text to show while the spoken words load, or the whole meaning
 *   when there is no spoken one. `siteText` is the page's own copy (in the
 *   site language), used when the languages match.
 * - `dir` / `font`: how to set that language.
 */
export function useAyahMeaning(surah: number, ayah: number, siteText: string) {
  const { lang: siteLang } = useSiteLang();
  const [lang] = useMeaningLang();
  const extra = useExtraMeaning(lang, { kind: "ayah", surah, ayah });
  const info = translationInfo(lang);
  const spoken = isSpokenMeaning(lang) ? lang : null;
  const text = lang === siteLang ? siteText : spoken ? "" : extra ?? "";
  return { lang, spoken, text, dir: info.dir, font: info.font };
}
