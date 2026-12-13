/**
 * The text a meaning clip reads, for the translation languages (hi, id, ur, bn)
 * — build-meaning-audio.mjs, and the word timings built from those clips.
 *
 *   cleanText(lang, text)          footnote marks / broken characters out.
 *                                  The shown text is fixed at the source
 *                                  (scripts/generation/translation-text-fixes.json),
 *                                  so this is a safety net: on today's files it
 *                                  changes nothing (--clean-report).
 *   spokenText(lang, text, key)    cleanText + honorifics read out in full:
 *                                  "محمدﷺ" → "محمد صلی اللہ علیہ وسلم",
 *                                  "মূসা (আঃ)" → "মূসা (আলাইহিস সালাম)". The
 *                                  screen keeps the short form.
 *
 * Word timings: English and Tamil read their shown text word for word, so a
 * clip's words are the shown words (the aligner splits on spaces; Tamil's 4
 * "(ஸல்)" are read as written). Here the clip can have MORE words than the
 * screen. spokenText returns `words`: for each spoken word, the index of the
 * shown word (text.split(/\s+/)) it comes from. Align the clip against
 * `spoken.text`, then foldTimings() gives one [word, begin, end] per SHOWN
 * word — the same shape and count as en/ta's timing files, so the highlight
 * code doesn't change ("صلی اللہ علیہ وسلم" all lights "محمدﷺ").
 */

/** Footnote markers and encoding junk TTS would read aloud (scan of 2026-12-11). */
export function cleanText(lang, text) {
  let t = String(text ?? "")
    // hi 2:210 "लौटाए[129[", 16:57 "वह[2!]", 26:61 "जाने[12)", 52:2 "पुस्तक{2]"
    .replace(/[[{]\d+[!\])[}]{0,2}/g, "")
    .replace(/\u00a0/g, " "); // ur 9:52, 27:7
  if (lang === "hi") {
    t = t
      .replace(/(?<=[ऀ-ॿ])l(?=\s|$)/g, "।") // 6:162 "हैl" — a Latin l for the danda
      .replace(/\|/g, "।") // 24:62
      .replace(/َ/g, ""); // 37:178, 56:18 — a stray Arabic fatha
  }
  if (lang === "id") {
    t = t
      .replace(/(?<=[a-z])\](?=[a-z])/g, "l") // "ma]aikat", "berha]a", "ja]an"
      .replace(/(?<=[a-z])0(?=[a-z])/g, "-") // 5:73 "orang0orang"
      .replace(/(\([^()]*)\}/g, "$1)") // 10:64, 12:58 "(ke Mesir}"
      .replace(/[\]}]/g, ""); // 3:130 "ganda]" … — no "[" opens them
  }
  if (lang === "bn") {
    // Broken HTML entities: "কতৃꦣ2453;", "চিহিߦ#2468;", "সামর্থ?476;ান" — the
    // number is the Bengali letter (its leading "2" sometimes lost).
    t = t
      .replace(/[^\sঀ-৿]{0,2}#?(\d{3,4});/g, (_, d) => {
        const n = d.length === 3 ? 2000 + Number(d) : Number(d);
        return (n >= 0x980 && n <= 0x9ff) || n === 0x964 || n === 0x965 ? String.fromCodePoint(n) : "";
      })
      // whatever else isn't Bengali, punctuation or a joiner (U+0360, U+07E0 …)
      .replace(/[^\sঀ-৿।॥‌‍!-~‘’“”]/gu, "");
  }
  return t.replace(/\s+/g, " ").trim();
}

// Honorifics as read aloud. Each rule works inside one shown word.
const SAW = {
  ur: "صلی اللہ علیہ وسلم",
  bn: "সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম",
  hi: "सल्लल्लाहु अलैहि व सल्लम",
  id: "shallallahu 'alaihi wa sallam",
};
// Ayahs where Bengali "(আঃ)" follows a list of prophets: "upon them be peace".
const BN_PLURAL = new Set(["2:140", "11:89"]);

/** [pattern, replacement(key)] per language, in order. */
export const HONORIFICS = {
  ur: [
    [/\s*ﷺ/g, () => ` ${SAW.ur}`], // ﷺ "محمدﷺ"
    [/(مریم)\s*ؑ/g, () => "$1 علیہا السلام"], // ؑ after Maryam (she)
    [/\s*ؑ/g, () => " علیہ السلام"], // ؑ "نوحؑ", "ابراہیم ؑ"
    [/\s*ؓ/g, () => " رضی اللہ عنہ"], // ؓ 9:40 "ابوبکرؓ"
    [/\s*ؒ/g, () => " رحمۃ اللہ علیہ"], // ؒ (none today)
  ],
  bn: [
    [/\((?:সাঃ|সঃ)\)/g, () => `(${SAW.bn})`],
    [/\(আঃ\)/g, (key) => (BN_PLURAL.has(key) ? "(আলাইহিমুস সালাম)" : "(আলাইহিস সালাম)")],
    [/\s*ﷺ/g, () => ` ${SAW.bn}`],
  ],
  // Hindi writes them out ("अलैहिस्सलाम"); Indonesian has none. The symbol, just in case.
  hi: [[/\s*ﷺ/g, () => ` ${SAW.hi}`]],
  id: [[/\s*ﷺ/g, () => ` ${SAW.id}`]],
};

/** One shown word as read aloud (may be several words, or none). */
function speakWord(lang, word, key) {
  let w = String(word);
  for (const [re, to] of HONORIFICS[lang] ?? []) w = w.replace(re, to(key));
  return cleanText(lang, w).replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+/g, " ").trim();
}

/**
 * The words a clip reads for a shown meaning: `text` for TTS / the aligner and
 * `words[k]` = index of the shown word spoken word k belongs to.
 * `key` is "surah:ayah" (a few rules depend on the ayah).
 */
export function spokenText(lang, text, key = "") {
  const shown = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const out = [];
  const words = [];
  shown.forEach((w, i) => {
    for (const piece of speakWord(lang, w, key).split(" ").filter(Boolean)) {
      out.push(piece);
      words.push(i);
    }
  });
  return { text: out.join(" "), words, shownCount: shown.length };
}

/**
 * Spoken-word timings ([word, begin, end] per word of spoken.text) → one per
 * shown word: begin of its first spoken word, end of its last. A shown word
 * with nothing spoken (all junk) gets a zero-length slot where it stands.
 */
export function foldTimings(shownText, spoken, timings) {
  const shown = String(shownText ?? "").trim().split(/\s+/).filter(Boolean);
  if (timings.length !== spoken.words.length) throw new Error(`${timings.length} timings for ${spoken.words.length} spoken words`);
  const out = shown.map((w) => [w, null, null]);
  timings.forEach(([, b, e], k) => {
    const slot = out[spoken.words[k]];
    if (slot[1] === null) slot[1] = b;
    slot[2] = e;
  });
  let last = 0;
  for (const slot of out) {
    if (slot[1] === null) slot[1] = slot[2] = last;
    last = slot[2];
  }
  return out;
}
