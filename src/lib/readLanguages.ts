import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { readDataJson } from "@/lib/dataFile";
import localNames from "@/lib/data/surahNamesLocal.json";
import meaningManifest from "@/lib/data/meaningAudioManifest.json";
import { QURAN_SURAHS } from "@/lib/data/quran";
import { SURAH_NAMES } from "@/lib/data/surahNames";

/*
 * The per-language Surah reading pages (/surah/<n>/read/<lang>), built at
 * deploy time. Server-only: reads the repo's files.
 *
 * The languages are the app's meaning languages in src/lib/data/translations.ts.
 * That module is "use client", so a server component can't read its exports —
 * its TRANSLATIONS list is read from the source here instead. A language added
 * there gets pages as soon as its text exists (en/ta in quran-verses, the rest
 * in public/data/quran-translations/<lang>/); words below in READ_COPY make
 * its titles native, else they're English.
 */

export interface ReadLanguage {
  id: string;
  /** The language in its own script. */
  label: string;
  /** "Language · translator" (translations.ts `hint`). */
  hint: string;
  dir: "ltr" | "rtl";
  /** CSS font stack for the meaning text, if the script needs one. */
  font?: string;
}

const ROOT = process.cwd();

function parseTranslations(): ReadLanguage[] {
  const src = readFileSync(path.join(ROOT, "src/lib/data/translations.ts"), "utf8");
  const body = src.match(/export const TRANSLATIONS[^=]*=\s*\[([\s\S]*?)\n\];/)?.[1] ?? "";
  const list: ReadLanguage[] = [];
  for (const obj of body.match(/\{[^{}]*\}/g) ?? []) {
    const f: Record<string, string> = {};
    for (const m of obj.matchAll(/(\w+):\s*"((?:[^"\\]|\\.)*)"/g)) f[m[1]] = m[2];
    if (!f.id || !f.label) continue;
    list.push({ id: f.id, label: f.label, hint: f.hint ?? "", dir: f.dir === "rtl" ? "rtl" : "ltr", font: f.font });
  }
  // A broken parse must fail the build, not quietly drop pages.
  if (!list.some((l) => l.id === "en") || !list.some((l) => l.id === "ta") || list.length < 3) {
    throw new Error("readLanguages: could not read TRANSLATIONS from src/lib/data/translations.ts");
  }
  return list;
}

const BUILT_IN = new Set(["en", "ta"]);
const extraDir = (lang: string) => path.join(ROOT, "public", "data", "quran-translations", lang);

// Deployments carry no public/data (it is on R2): pages built on first visit
// trust translations.ts; the build, which has the files, still checks them.
const LOCAL_DATA = existsSync(path.join(ROOT, "public", "data", "quran-translations"));

/** Languages with a reading page: in translations.ts and with their text in the repo. */
export const READ_LANGUAGES: ReadLanguage[] = parseTranslations().filter(
  (l) => BUILT_IN.has(l.id) || !LOCAL_DATA || existsSync(path.join(extraDir(l.id), "1.json")),
);

export const readLanguage = (id: string) => READ_LANGUAGES.find((l) => l.id === id);

/** Translator credit: the part of `hint` after "Language · " (English's hint is the translator alone). */
export const translatorOf = (l: ReadLanguage) => l.hint.split(" · ").slice(-1)[0];

/*
 * Meaning audio, from the same manifest the app's hasMeaningAudio() reads
 * (meaningAudio.ts is "use client" too): a Surah has audio in a language once
 * its clips are uploaded in a voice that plays — so Hindi lights up when its
 * clips land. Only Cruz plays since REQ-005 (Lora stays listed, unplayed).
 */
type Manifest = { surahs: Record<string, Record<string, number[]>> };
const PLAYED_VOICES = ["cruz"];
export function hasMeaningAudioAnyVoice(lang: string, surah: number): boolean {
  const { surahs } = meaningManifest as Manifest;
  return PLAYED_VOICES.some((v) => surahs[v]?.[lang]?.includes(surah));
}

export interface ReadAyah {
  ayah: number;
  arabic: string;
  meaning: string;
}

/** A Surah's Arabic text with one language's meaning. */
export async function readSurahInLanguage(surah: number, lang: string): Promise<ReadAyah[]> {
  const rows = await readDataJson<{ ayahNumber: number; textArabic: string; textEnglish: string; textTamil: string }[]>(
    `quran-verses/${surah}.json`,
  );
  if (BUILT_IN.has(lang)) {
    return rows.map((r) => ({ ayah: r.ayahNumber, arabic: r.textArabic, meaning: lang === "ta" ? r.textTamil : r.textEnglish }));
  }
  const meanings = await readDataJson<string[]>(`quran-translations/${lang}/${surah}.json`);
  if (meanings.length !== rows.length) throw new Error(`${lang}/${surah}.json: ${meanings.length} of ${rows.length} ayahs`);
  return rows.map((r, i) => ({ ayah: r.ayahNumber, arabic: r.textArabic, meaning: meanings[i] }));
}

// ── Words in each language ────────────────────────────────────────────────

interface ReadCopy {
  /** "Surah Ya-Sin" in the language (word order differs: Turkish "Yâsîn Suresi"). */
  surah: (name: string) => string;
  arabic: string;
  /** "Malayalam translation". */
  translation: string;
  /** "Malayalam audio". */
  audio: string;
  verses: string;
  listen: string;
  listenInApp: string;
  meccan: string;
  medinan: string;
  /** Description: Surah phrase, Arabic name, number, verse count, translator, audio?. */
  description: (p: { surah: string; arabicName: string; n: number; verses: number; translator: string; audio: boolean }) => string;
  translationBy: string;
}

type CopyRow = [surah: string, arabic: string, translation: string, audio: string, verses: string, listen: string, listenInApp: string, meccan: string, medinan: string, translationBy: string, description: ReadCopy["description"]];

/** Rows → ReadCopy; "{x}" in the first column is where the Surah's name goes. */
function more(rows: Record<string, CopyRow>): Record<string, ReadCopy> {
  return Object.fromEntries(
    Object.entries(rows).map(([id, [surah, arabic, translation, audio, verses, listen, listenInApp, meccan, medinan, translationBy, description]]) => [
      id,
      { surah: (x: string) => surah.replace("{x}", x), arabic, translation, audio, verses, listen, listenInApp, meccan, medinan, translationBy, description },
    ]),
  );
}

const READ_COPY: Record<string, ReadCopy> = {
  en: {
    surah: (x) => `Surah ${x}`,
    arabic: "Arabic",
    translation: "English Translation",
    audio: "English Audio",
    verses: "verses",
    listen: "Listen",
    listenInApp: "Listen in HuDa",
    meccan: "Meccan",
    medinan: "Medinan",
    translationBy: "Translation",
    description: (p) =>
      `Read ${p.surah} (${p.arabicName}), Surah ${p.n}, ${p.verses} verses, in Arabic with the English translation by ${p.translator}${p.audio ? " — and listen to the recitation with English meaning audio" : ""} on HuDa Guidance.`,
  },
  ta: {
    surah: (x) => `சூரா ${x}`,
    arabic: "அரபு",
    translation: "தமிழ் மொழிபெயர்ப்பு",
    audio: "தமிழ் ஒலி",
    verses: "வசனங்கள்",
    listen: "கேளுங்கள்",
    listenInApp: "HuDa-வில் கேளுங்கள்",
    meccan: "மக்கீ",
    medinan: "மதனீ",
    translationBy: "மொழிபெயர்ப்பு",
    description: (p) =>
      `${p.surah} (${p.arabicName}) — அத்தியாயம் ${p.n}, ${p.verses} வசனங்கள். அரபு மூலத்துடன் தமிழ் மொழிபெயர்ப்பு (${p.translator}) படியுங்கள்${p.audio ? "; ஒவ்வொரு வசனத்தின் தமிழ் பொருளையும் ஒலியாகக் கேளுங்கள்" : ""} — HuDa Guidance.`,
  },
  ur: {
    surah: (x) => `سورہ ${x}`,
    arabic: "عربی",
    translation: "اردو ترجمہ",
    audio: "اردو آڈیو",
    verses: "آیات",
    listen: "سنیں",
    listenInApp: "HuDa میں سنیں",
    meccan: "مکی",
    medinan: "مدنی",
    translationBy: "ترجمہ",
    description: (p) =>
      `${p.surah} (${p.arabicName}) — سورت نمبر ${p.n}، ${p.verses} آیات۔ عربی متن کے ساتھ اردو ترجمہ (${p.translator}) پڑھیں${p.audio ? " اور اردو ترجمہ سنیں" : ""} — HuDa Guidance۔`,
  },
  ml: {
    surah: (x) => `സൂറ ${x}`,
    arabic: "അറബി",
    translation: "മലയാളം പരിഭാഷ",
    audio: "മലയാളം ഓഡിയോ",
    verses: "ആയത്തുകൾ",
    listen: "കേൾക്കുക",
    listenInApp: "HuDa-യിൽ കേൾക്കുക",
    meccan: "മക്കി",
    medinan: "മദനി",
    translationBy: "പരിഭാഷ",
    description: (p) =>
      `${p.surah} (${p.arabicName}) — അദ്ധ്യായം ${p.n}, ${p.verses} ആയത്തുകൾ. അറബി മൂലവും മലയാളം പരിഭാഷയും (${p.translator}) വായിക്കുക${p.audio ? ", മലയാളം അർത്ഥം കേൾക്കുക" : ""} — HuDa Guidance.`,
  },
  hi: {
    surah: (x) => `सूरह ${x}`,
    arabic: "अरबी",
    translation: "हिंदी अनुवाद",
    audio: "हिंदी ऑडियो",
    verses: "आयतें",
    listen: "सुनें",
    listenInApp: "HuDa में सुनें",
    meccan: "मक्की",
    medinan: "मदनी",
    translationBy: "अनुवाद",
    description: (p) =>
      `${p.surah} (${p.arabicName}) — सूरह ${p.n}, ${p.verses} आयतें। अरबी मूल पाठ के साथ हिंदी अनुवाद (${p.translator}) पढ़ें${p.audio ? " और हर आयत का हिंदी अर्थ सुनें" : ""} — HuDa Guidance।`,
  },
  id: {
    surah: (x) => `Surah ${x}`,
    arabic: "Arab",
    translation: "Terjemahan Bahasa Indonesia",
    audio: "Audio Bahasa Indonesia",
    verses: "ayat",
    listen: "Dengarkan",
    listenInApp: "Dengarkan di HuDa",
    meccan: "Makkiyah",
    medinan: "Madaniyah",
    translationBy: "Terjemahan",
    description: (p) =>
      `Baca ${p.surah} (${p.arabicName}), surah ke-${p.n}, ${p.verses} ayat, dalam bahasa Arab dengan terjemahan Bahasa Indonesia (${p.translator})${p.audio ? " dan dengarkan audio terjemahannya" : ""} di HuDa Guidance.`,
  },
  bn: {
    surah: (x) => `সূরা ${x}`,
    arabic: "আরবি",
    translation: "বাংলা অনুবাদ",
    audio: "বাংলা অডিও",
    verses: "আয়াত",
    listen: "শুনুন",
    listenInApp: "HuDa-তে শুনুন",
    meccan: "মাক্কী",
    medinan: "মাদানী",
    translationBy: "অনুবাদ",
    description: (p) =>
      `${p.surah} (${p.arabicName}) — সূরা নং ${p.n}, ${p.verses} আয়াত। আরবি মূল পাঠসহ বাংলা অনুবাদ (${p.translator}) পড়ুন${p.audio ? " এবং বাংলা অর্থ শুনুন" : ""} — HuDa Guidance।`,
  },
  tr: {
    surah: (x) => `${x} Suresi`,
    arabic: "Arapça",
    translation: "Türkçe Meali",
    audio: "Türkçe Sesli Meal",
    verses: "ayet",
    listen: "Dinle",
    listenInApp: "HuDa'da dinle",
    meccan: "Mekkî",
    medinan: "Medenî",
    translationBy: "Meal",
    description: (p) =>
      `${p.surah} (${p.arabicName}) — ${p.n}. sure, ${p.verses} ayet. Arapça metni ve Türkçe meali (${p.translator}) okuyun${p.audio ? ", Türkçe sesli meali dinleyin" : ""} — HuDa Guidance.`,
  },
  fr: {
    surah: (x) => `Sourate ${x}`,
    arabic: "arabe",
    translation: "traduction française",
    audio: "audio en français",
    verses: "versets",
    listen: "Écouter",
    listenInApp: "Écouter dans HuDa",
    meccan: "mecquoise",
    medinan: "médinoise",
    translationBy: "Traduction",
    description: (p) =>
      `Lisez la ${p.surah} (${p.arabicName}), sourate ${p.n}, ${p.verses} versets, en arabe avec la traduction française de ${p.translator}${p.audio ? " et écoutez sa traduction audio" : ""} sur HuDa Guidance.`,
  },
  ms: {
    surah: (x) => `Surah ${x}`,
    arabic: "Arab",
    translation: "Terjemahan Bahasa Melayu",
    audio: "Audio Bahasa Melayu",
    verses: "ayat",
    listen: "Dengar",
    listenInApp: "Dengar di HuDa",
    meccan: "Makkiyyah",
    medinan: "Madaniyyah",
    translationBy: "Terjemahan",
    description: (p) =>
      `Baca ${p.surah} (${p.arabicName}), surah ke-${p.n}, ${p.verses} ayat, dalam bahasa Arab dengan terjemahan Bahasa Melayu (${p.translator})${p.audio ? " dan dengar audio terjemahannya" : ""} di HuDa Guidance.`,
  },
  // The other meaning languages (owner 2026-11-28: every language page titled in its own language).
  ...more({
    am: ["ሱራ {x}", "ዓረብኛ", "የአማርኛ ትርጉም", "የአማርኛ ድምፅ", "አንቀጾች", "ያዳምጡ", "በHuDa ያዳምጡ", "መካ", "መዲና", "ትርጉም",
      (p) => `${p.surah} (${p.arabicName}) — ሱራ ${p.n}፣ ${p.verses} አንቀጾች። የዓረብኛውን ጽሑፍ ከአማርኛ ትርጉም (${p.translator}) ጋር ያንብቡ — HuDa Guidance።`],
    as: ["ছুৰা {x}", "আৰবী", "অসমীয়া অনুবাদ", "অসমীয়া অডিঅ'", "আয়াত", "শুনক", "HuDa-ত শুনক", "মক্কী", "মাদানী", "অনুবাদ",
      (p) => `${p.surah} (${p.arabicName}) — ছুৰা ${p.n}, ${p.verses}টা আয়াত। আৰবী মূল পাঠৰ সৈতে অসমীয়া অনুবাদ (${p.translator}) পঢ়ক — HuDa Guidance।`],
    az: ["{x} surəsi", "Ərəbcə", "Azərbaycan dilində tərcümə", "Azərbaycan dilində audio", "ayə", "Dinləyin", "HuDa-da dinləyin", "Məkki", "Mədəni", "Tərcümə",
      (p) => `${p.surah} (${p.arabicName}) — surə № ${p.n}, ${p.verses} ayə. Ərəb mətni ilə birlikdə Azərbaycan dilində tərcüməni (${p.translator}) oxuyun — HuDa Guidance.`],
    bs: ["Sura {x}", "Arapski", "Prijevod na bosanski", "Audio na bosanskom", "ajeta", "Slušajte", "Slušajte u HuDa", "mekanska", "medinska", "Prijevod",
      (p) => `Čitajte ${p.surah} (${p.arabicName}), sura ${p.n}, ${p.verses} ajeta, na arapskom s prijevodom na bosanski (${p.translator}) — HuDa Guidance.`],
    de: ["Sure {x}", "Arabisch", "Deutsche Übersetzung", "Deutsches Audio", "Verse", "Anhören", "In HuDa anhören", "mekkanisch", "medinensisch", "Übersetzung",
      (p) => `Lies ${p.surah} (${p.arabicName}), Sure ${p.n} mit ${p.verses} Versen, auf Arabisch mit der deutschen Übersetzung von ${p.translator} — auf HuDa Guidance.`],
    dv: ["ސޫރަތު {x}", "ޢަރަބި", "ދިވެހި ތަރުޖަމާ", "ދިވެހި އޯޑިއޯ", "އާޔަތް", "އަޑުއަހާ", "HuDa ގައި އަޑުއަހާ", "މައްކީ", "މަދަނީ", "ތަރުޖަމާ",
      (p) => `${p.surah} (${p.arabicName}) — ސޫރަތު ${p.n}، ${p.verses} އާޔަތް. ޢަރަބި ނައްސާއެކު ދިވެހި ތަރުޖަމާ (${p.translator}) ކިޔާލައްވާ — HuDa Guidance.`],
    es: ["Sura {x}", "Árabe", "Traducción al español", "Audio en español", "versículos", "Escuchar", "Escuchar en HuDa", "mecana", "medinense", "Traducción",
      (p) => `Lee la ${p.surah} (${p.arabicName}), sura ${p.n}, ${p.verses} versículos, en árabe con la traducción al español de ${p.translator} en HuDa Guidance.`],
    fa: ["سوره {x}", "عربی", "ترجمه فارسی", "صوت فارسی", "آیه", "گوش دهید", "در HuDa گوش دهید", "مکی", "مدنی", "ترجمه",
      (p) => `${p.surah} (${p.arabicName}) — سوره ${p.n}، ${p.verses} آیه. متن عربی را همراه با ترجمه فارسی (${p.translator}) بخوانید — HuDa Guidance.`],
    gu: ["સૂરહ {x}", "અરબી", "ગુજરાતી અનુવાદ", "ગુજરાતી ઑડિયો", "આયતો", "સાંભળો", "HuDa માં સાંભળો", "મક્કી", "મદની", "અનુવાદ",
      (p) => `${p.surah} (${p.arabicName}) — સૂરહ ${p.n}, ${p.verses} આયતો. અરબી મૂળ લખાણ સાથે ગુજરાતી અનુવાદ (${p.translator}) વાંચો — HuDa Guidance.`],
    ha: ["Suratu {x}", "Larabci", "Fassarar Hausa", "Sautin Hausa", "ayoyi", "Saurara", "Saurara a HuDa", "Makkiya", "Madaniya", "Fassara",
      (p) => `Karanta ${p.surah} (${p.arabicName}), sura ta ${p.n}, ayoyi ${p.verses}, da Larabci tare da fassarar Hausa ta ${p.translator} a HuDa Guidance.`],
    it: ["Sura {x}", "Arabo", "Traduzione italiana", "Audio in italiano", "versetti", "Ascolta", "Ascolta su HuDa", "meccana", "medinese", "Traduzione",
      (p) => `Leggi la ${p.surah} (${p.arabicName}), sura ${p.n}, ${p.verses} versetti, in arabo con la traduzione italiana di ${p.translator} su HuDa Guidance.`],
    ja: ["スーラ {x}", "アラビア語", "日本語訳", "日本語音声", "節", "聴く", "HuDaで聴く", "マッカ啓示", "マディーナ啓示", "翻訳",
      (p) => `${p.surah}（${p.arabicName}）— 第${p.n}章、全${p.verses}節。アラビア語原文と日本語訳（${p.translator}）を HuDa Guidance で読む。`],
    kk: ["{x} сүресі", "Араб тілі", "Қазақша аударма", "Қазақша аудио", "аят", "Тыңдау", "HuDa-да тыңдау", "Меккелік", "Мәдинелік", "Аударма",
      (p) => `${p.surah} (${p.arabicName}) — ${p.n}-сүре, ${p.verses} аят. Араб мәтінін қазақша аудармасымен (${p.translator}) оқыңыз — HuDa Guidance.`],
    kn: ["ಸೂರಃ {x}", "ಅರಬಿ", "ಕನ್ನಡ ಅನುವಾದ", "ಕನ್ನಡ ಆಡಿಯೋ", "ಆಯತ್‌ಗಳು", "ಕೇಳಿ", "HuDa ದಲ್ಲಿ ಕೇಳಿ", "ಮಕ್ಕೀ", "ಮದನೀ", "ಅನುವಾದ",
      (p) => `${p.surah} (${p.arabicName}) — ಸೂರಃ ${p.n}, ${p.verses} ಆಯತ್‌ಗಳು. ಅರಬಿ ಮೂಲಪಾಠದೊಂದಿಗೆ ಕನ್ನಡ ಅನುವಾದ (${p.translator}) ಓದಿ — HuDa Guidance.`],
    ko: ["수라 {x}", "아랍어", "한국어 번역", "한국어 오디오", "절", "듣기", "HuDa에서 듣기", "메카", "메디나", "번역",
      (p) => `${p.surah} (${p.arabicName}) — 제${p.n}장, ${p.verses}절. 아랍어 원문과 한국어 번역(${p.translator})을 HuDa Guidance에서 읽어 보세요.`],
    ku: ["سوورەتی {x}", "عەرەبی", "وەرگێڕانی کوردی", "دەنگی کوردی", "ئایەت", "گوێ بگرە", "لە HuDa گوێ بگرە", "مەککی", "مەدەنی", "وەرگێڕان",
      (p) => `${p.surah} (${p.arabicName}) — سوورەتی ${p.n}، ${p.verses} ئایەت. دەقی عەرەبی لەگەڵ وەرگێڕانی کوردی (${p.translator}) بخوێنەوە — HuDa Guidance.`],
    mr: ["सूरह {x}", "अरबी", "मराठी अनुवाद", "मराठी ऑडिओ", "आयती", "ऐका", "HuDa मध्ये ऐका", "मक्की", "मदनी", "अनुवाद",
      (p) => `${p.surah} (${p.arabicName}) — सूरह ${p.n}, ${p.verses} आयती. अरबी मूळ मजकुरासह मराठी अनुवाद (${p.translator}) वाचा — HuDa Guidance.`],
    ne: ["सूरह {x}", "अरबी", "नेपाली अनुवाद", "नेपाली अडियो", "आयतहरू", "सुन्नुहोस्", "HuDa मा सुन्नुहोस्", "मक्की", "मदनी", "अनुवाद",
      (p) => `${p.surah} (${p.arabicName}) — सूरह ${p.n}, ${p.verses} आयतहरू। अरबी मूल पाठसँगै नेपाली अनुवाद (${p.translator}) पढ्नुहोस् — HuDa Guidance।`],
    nl: ["Soera {x}", "Arabisch", "Nederlandse vertaling", "Nederlandse audio", "verzen", "Luisteren", "Luisteren in HuDa", "Mekkaans", "Medinaans", "Vertaling",
      (p) => `Lees ${p.surah} (${p.arabicName}), soera ${p.n}, ${p.verses} verzen, in het Arabisch met de Nederlandse vertaling van ${p.translator} op HuDa Guidance.`],
    ps: ["سورت {x}", "عربي", "پښتو ژباړه", "پښتو غږ", "آيتونه", "واورئ", "په HuDa کې واورئ", "مکي", "مدني", "ژباړه",
      (p) => `${p.surah} (${p.arabicName}) — سورت ${p.n}، ${p.verses} آيتونه. عربي متن د پښتو ژباړې (${p.translator}) سره ولولئ — HuDa Guidance.`],
    pt: ["Surata {x}", "Árabe", "Tradução em português", "Áudio em português", "versículos", "Ouvir", "Ouvir no HuDa", "mecana", "medinense", "Tradução",
      (p) => `Leia a ${p.surah} (${p.arabicName}), surata ${p.n}, ${p.verses} versículos, em árabe com a tradução em português de ${p.translator} no HuDa Guidance.`],
    ru: ["Сура {x}", "Арабский", "Перевод на русский", "Аудио на русском", "аятов", "Слушать", "Слушать в HuDa", "мекканская", "мединская", "Перевод",
      (p) => `Читайте ${p.surah} (${p.arabicName}), сура ${p.n}, аятов: ${p.verses}, на арабском с переводом на русский (${p.translator}) — HuDa Guidance.`],
    sd: ["سورة {x}", "عربي", "سنڌي ترجمو", "سنڌي آڊيو", "آيتون", "ٻڌو", "HuDa ۾ ٻڌو", "مڪي", "مدني", "ترجمو",
      (p) => `${p.surah} (${p.arabicName}) — سورت ${p.n}، ${p.verses} آيتون. عربي متن سان گڏ سنڌي ترجمو (${p.translator}) پڙهو — HuDa Guidance.`],
    si: ["සූරා {x}", "අරාබි", "සිංහල පරිවර්තනය", "සිංහල ශ්‍රව්‍ය", "ආයත්", "අසන්න", "HuDa හි අසන්න", "මක්කී", "මදනී", "පරිවර්තනය",
      (p) => `${p.surah} (${p.arabicName}) — සූරා ${p.n}, ආයත් ${p.verses}. අරාබි මුල් පාඨය සමඟ සිංහල පරිවර්තනය (${p.translator}) කියවන්න — HuDa Guidance.`],
    so: ["Suuradda {x}", "Carabi", "Tarjumaadda Soomaaliga", "Codka Soomaaliga", "aayadood", "Dhageyso", "Ka dhageyso HuDa", "Makki", "Madani", "Tarjumaad",
      (p) => `Akhri ${p.surah} (${p.arabicName}), suuradda ${p.n}, ${p.verses} aayadood, oo Carabi ah iyo tarjumaadda Soomaaliga (${p.translator}) — HuDa Guidance.`],
    sq: ["Surja {x}", "Arabisht", "Përkthimi shqip", "Audio në shqip", "ajete", "Dëgjo", "Dëgjo në HuDa", "mekase", "medinase", "Përkthimi",
      (p) => `Lexo ${p.surah} (${p.arabicName}), surja ${p.n}, ${p.verses} ajete, në arabisht me përkthimin shqip të ${p.translator} në HuDa Guidance.`],
    sw: ["Sura {x}", "Kiarabu", "Tafsiri ya Kiswahili", "Sauti ya Kiswahili", "aya", "Sikiliza", "Sikiliza kwenye HuDa", "Makka", "Madina", "Tafsiri",
      (p) => `Soma ${p.surah} (${p.arabicName}), sura ya ${p.n}, aya ${p.verses}, kwa Kiarabu pamoja na tafsiri ya Kiswahili ya ${p.translator} kwenye HuDa Guidance.`],
    te: ["సూరహ్ {x}", "అరబీ", "తెలుగు అనువాదం", "తెలుగు ఆడియో", "ఆయతులు", "వినండి", "HuDa లో వినండి", "మక్కీ", "మదనీ", "అనువాదం",
      (p) => `${p.surah} (${p.arabicName}) — సూరహ్ ${p.n}, ${p.verses} ఆయతులు. అరబీ మూలంతో పాటు తెలుగు అనువాదం (${p.translator}) చదవండి — HuDa Guidance.`],
    tg: ["Сураи {x}", "Арабӣ", "Тарҷумаи тоҷикӣ", "Аудиои тоҷикӣ", "оят", "Гӯш кунед", "Дар HuDa гӯш кунед", "Маккӣ", "Маданӣ", "Тарҷума",
      (p) => `${p.surah} (${p.arabicName}) — сураи ${p.n}, ${p.verses} оят. Матни арабиро бо тарҷумаи тоҷикӣ (${p.translator}) хонед — HuDa Guidance.`],
    th: ["ซูเราะฮ์ {x}", "อาหรับ", "คำแปลภาษาไทย", "เสียงภาษาไทย", "อายะฮ์", "ฟัง", "ฟังใน HuDa", "มักกียะฮ์", "มะดะนียะฮ์", "คำแปล",
      (p) => `${p.surah} (${p.arabicName}) — ซูเราะฮ์ที่ ${p.n} จำนวน ${p.verses} อายะฮ์ อ่านภาษาอาหรับพร้อมคำแปลภาษาไทย (${p.translator}) ที่ HuDa Guidance`],
    tl: ["Surah {x}", "Arabe", "Salin sa Tagalog", "Audio sa Tagalog", "talata", "Makinig", "Makinig sa HuDa", "Makkah", "Madinah", "Salin",
      (p) => `Basahin ang ${p.surah} (${p.arabicName}), surah ${p.n}, ${p.verses} talata, sa Arabe kasama ang salin sa Tagalog ni ${p.translator} sa HuDa Guidance.`],
    tt: ["{x} сүрәсе", "Гарәп", "Татарча тәрҗемә", "Татарча аудио", "аять", "Тыңлагыз", "HuDa-да тыңлагыз", "Мәккә", "Мәдинә", "Тәрҗемә",
      (p) => `${p.surah} (${p.arabicName}) — ${p.n} нче сүрә, ${p.verses} аять. Гарәп текстын татарча тәрҗемә (${p.translator}) белән укыгыз — HuDa Guidance.`],
    ug: ["{x} سۈرىسى", "ئەرەبچە", "ئۇيغۇرچە تەرجىمە", "ئۇيغۇرچە ئاۋاز", "ئايەت", "ئاڭلاڭ", "HuDa دا ئاڭلاڭ", "مەككى", "مەدەنى", "تەرجىمە",
      (p) => `${p.surah} (${p.arabicName}) — ${p.n}-سۈرە، ${p.verses} ئايەت. ئەرەبچە تېكىستنى ئۇيغۇرچە تەرجىمىسى (${p.translator}) بىلەن ئوقۇڭ — HuDa Guidance.`],
    uz: ["{x} surasi", "Arabcha", "O‘zbekcha tarjima", "O‘zbekcha audio", "oyat", "Tinglang", "HuDa’da tinglang", "Makkiy", "Madaniy", "Tarjima",
      (p) => `${p.surah} (${p.arabicName}) — ${p.n}-sura, ${p.verses} oyat. Arabcha matnni o‘zbekcha tarjimasi (${p.translator}) bilan o‘qing — HuDa Guidance.`],
    vi: ["Surah {x}", "Tiếng Ả Rập", "Bản dịch tiếng Việt", "Âm thanh tiếng Việt", "câu", "Nghe", "Nghe trên HuDa", "Makkah", "Madinah", "Bản dịch",
      (p) => `Đọc ${p.surah} (${p.arabicName}), chương ${p.n}, ${p.verses} câu, bằng tiếng Ả Rập với bản dịch tiếng Việt của ${p.translator} trên HuDa Guidance.`],
    yo: ["Sūrah {x}", "Lárúbáwá", "Ìtumọ̀ Yorùbá", "Ohùn Yorùbá", "āyah", "Gbọ́", "Gbọ́ lórí HuDa", "Mẹ́kà", "Mẹdinah", "Ìtumọ̀",
      (p) => `Ka ${p.surah} (${p.arabicName}), sūrah ${p.n}, āyah ${p.verses}, ní Lárúbáwá pẹ̀lú ìtumọ̀ Yorùbá (${p.translator}) lórí HuDa Guidance.`],
    zh: ["苏拉 {x}", "阿拉伯语", "中文译文", "中文音频", "节", "收听", "在 HuDa 收听", "麦加章", "麦地那章", "译文",
      (p) => `${p.surah}（${p.arabicName}）— 第${p.n}章，共${p.verses}节。在 HuDa Guidance 阅读阿拉伯语原文及中文译文（${p.translator}）。`],
  }),
};

/** A language without its own words above: English words, its own label for the language. */
function fallbackCopy(l: ReadLanguage): ReadCopy {
  const en = READ_COPY.en;
  const lang = l.hint.split(" · ")[0] || l.label;
  return {
    ...en,
    translation: `${lang} Translation`,
    audio: `${lang} Audio`,
    description: (p) =>
      `Read ${p.surah} (${p.arabicName}), Surah ${p.n}, ${p.verses} verses, in Arabic with the ${lang} translation by ${p.translator}${p.audio ? ` and ${lang} meaning audio` : ""} on HuDa Guidance.`,
  };
}

export const readCopy = (l: ReadLanguage): ReadCopy => READ_COPY[l.id] ?? fallbackCopy(l);

type LocalNames = Record<string, { name?: string[]; meaning?: string[] }>;

/** The Surah's name and the meaning of the name in a language (meaning omitted when it just repeats the name). */
export function surahNameIn(lang: string, n: number): { name: string; meaning?: string } {
  const s = QURAN_SURAHS[n - 1];
  const [, meaningEn, tamil] = SURAH_NAMES[n - 1];
  if (lang === "en") return { name: s.name, meaning: meaningEn };
  if (lang === "ta") return { name: tamil };
  const local = (localNames as LocalNames)[lang];
  const name = local?.name?.[n - 1] ?? s.name;
  const meaning = local?.meaning?.[n - 1];
  const bare = (t: string) => t.replace(/[ً-ٰٟۖ-ۭ\s\-'’]/g, "").toLowerCase();
  return { name, meaning: meaning && bare(meaning) !== bare(name) && bare(meaning) !== bare(s.name) ? meaning : undefined };
}

/** Open Graph locale per language. */
export const OG_LOCALE: Record<string, string> = {
  en: "en_US", ta: "ta_IN", ur: "ur_PK", ml: "ml_IN", hi: "hi_IN", id: "id_ID", bn: "bn_BD", tr: "tr_TR", fr: "fr_FR", ms: "ms_MY",
  am: "am_ET", as: "as_IN", az: "az_AZ", bs: "bs_BA", de: "de_DE", dv: "dv_MV", es: "es_ES", fa: "fa_IR", gu: "gu_IN", ha: "ha_NG",
  it: "it_IT", ja: "ja_JP", kk: "kk_KZ", kn: "kn_IN", ko: "ko_KR", ku: "ku_IQ", mr: "mr_IN", ne: "ne_NP", nl: "nl_NL", ps: "ps_AF",
  pt: "pt_BR", ru: "ru_RU", sd: "sd_PK", si: "si_LK", so: "so_SO", sq: "sq_AL", sw: "sw_KE", te: "te_IN", tg: "tg_TJ", th: "th_TH",
  tl: "tl_PH", tt: "tt_RU", ug: "ug_CN", uz: "uz_UZ", vi: "vi_VN", yo: "yo_NG", zh: "zh_CN",
};

/** hreflang: every language version of a Surah's reading page, x-default = the Arabic/Tamil/English page. */
export function readAlternateLanguages(n: number, absolute: (p: string) => string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const l of READ_LANGUAGES) out[l.id] = absolute(`/surah/${n}/read/${l.id}`);
  out["x-default"] = absolute(`/surah/${n}/read`);
  return out;
}
