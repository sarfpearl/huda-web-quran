/*
 * The Juz names (their opening words) in Tamil letters, for the Tamil site
 * (owner 2026-11-26: a Tamil page's Juz title is in Tamil, like the Surahs').
 * Same order as QURAN_JUZ (lib/data/quran).
 */
export const JUZ_TITLES_TA: string[] = [
  "அலிஃப் லாம் மீம்",
  "ஸயகூலு",
  "தில்கர் ருஸுலு",
  "லன் தனாலூ",
  "வல் முஹ்ஸனாத்",
  "லா யுஹிப்புல்லாஹ்",
  "வ இதா ஸமிஊ",
  "வ லவ் அன்னனா",
  "காலல் மலஉ",
  "வஃலமூ",
  "யஃததிரூன்",
  "வமா மின் தாப்பா",
  "வமா உபர்ரிஉ",
  "ருபமா",
  "ஸுப்ஹானல்லதீ",
  "கால அலம்",
  "இக்தரப",
  "கத் அஃப்லஹ",
  "வ காலல்லதீன",
  "அம்மன் கலக",
  "உத்லு மா ஊஹிய",
  "வமன் யக்னுத்",
  "வமா லிய",
  "ஃபமன் அழ்லமு",
  "இலைஹி யுரத்து",
  "ஹா மீம்",
  "கால ஃபமா கத்புகும்",
  "கத் ஸமிஅல்லாஹ்",
  "தபாரகல்லதீ",
  "அம்ம யதஸாஅலூன்",
];

export const juzTitle = (n: number, en: string, ta: boolean) => (ta ? JUZ_TITLES_TA[n - 1] ?? en : en);
