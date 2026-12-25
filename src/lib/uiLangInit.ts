/**
 * Shared UI-language storage key and pre-paint <html lang> script.
 *
 * Kept free of "use client" so layout.tsx (a Server Component) can inline
 * `uiLangInitScript` directly in <head>, matching ThemeProvider's pattern.
 * Uses BCP-47 primary language subtags matching UI_LANGS ids so existing
 * checks like `document.documentElement.lang === "ta"` (lib/site/notify.ts)
 * keep working. Does NOT set dir="rtl" on <html>: app layouts rely on
 * physical left/right classes and fixed players; RTL UI containers opt in
 * with dir="rtl" individually.
 */
export const UI_LANG_KEY = "huda-ui-lang";

/** Mirrors UI_LANGS ids in src/lib/uiLang.tsx (BCP-47 language subtags). */
export const UI_LANG_IDS = ["en", "ta", "ur", "ml", "hi", "id", "bn", "tr", "fr", "ms"] as const;

/** Runs before paint (injected in <head>) to prevent a wrong <html lang> flash. */
export const uiLangInitScript = `
(function(){try{
  var s=localStorage.getItem('${UI_LANG_KEY}');
  var ok=${JSON.stringify(UI_LANG_IDS)};
  if(s&&ok.indexOf(s)!==-1)document.documentElement.lang=s;
}catch(e){}})();
`;
