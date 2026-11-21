/**
 * Small Quran index data for the website pages (/quran, /surah/<n>/read,
 * /ayah/<slug>). Plain data — safe on the server and in the browser.
 *
 * JUZ_START mirrors JUZ_START_AYAH in src/lib/data/quran.ts (not exported
 * there); the Arabic labels are the opening words of each Juz / passage, as
 * in the approved Quran.dc.html design.
 */

/** [surah, ayah] where each Juz (1–30) starts. */
export const JUZ_START: readonly [number, number][] = [
  [1, 1], [2, 142], [2, 253], [3, 92], [4, 24], [4, 148], [5, 83], [6, 111], [7, 88], [8, 41],
  [9, 94], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 60],
  [29, 45], [33, 31], [36, 22], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

/** Opening words of each Juz (Uthmani). */
export const JUZ_ARABIC: readonly string[] = [
  "الٓمٓ", "سَيَقُولُ", "تِلۡكَ ٱلرُّسُلُ", "لَن تَنَالُواْ", "وَٱلۡمُحۡصَنَٰتُ", "لَّا يُحِبُّ", "وَإِذَا سَمِعُواْ", "وَلَوۡ أَنَّنَا", "قَالَ ٱلۡمَلَأُ", "وَٱعۡلَمُوٓاْ", "يَعۡتَذِرُونَ", "وَمَا مِن دَآبَّةٖ", "وَمَآ أُبَرِّئُ", "رُّبَمَا", "سُبۡحَٰنَ", "قَالَ أَلَمۡ", "ٱقۡتَرَبَ", "قَدۡ أَفۡلَحَ", "وَقَالَ ٱلَّذِينَ", "أَمَّنۡ خَلَقَ", "ٱتۡلُ مَآ أُوحِيَ", "وَمَن يَقۡنُتۡ", "وَمَا لِيَ", "فَمَنۡ أَظۡلَمُ", "إِلَيۡهِ يُرَدُّ", "حمٓ", "قَالَ فَمَا خَطۡبُكُمۡ", "قَدۡ سَمِعَ ٱللَّهُ", "تَبَٰرَكَ", "عَمَّ يَتَسَآءَلُونَ",
];

/** Arabic label of each famous passage (src/lib/data/famousAyat.ts), by slug. */
export const FAMOUS_ARABIC: Record<string, string> = {
  "surah-al-fatiha": "الفاتحة",
  "ayat-al-kursi": "آيَةُ ٱلْكُرْسِيِّ",
  "la-ikraha-fid-din": "لَآ إِكْرَاهَ فِى",
  "last-two-ayat-of-al-baqarah": "ءَامَنَ ٱلرَّسُولُ بِمَآ",
  "inna-lillahi-wa-inna-ilayhi-rajiun": "إِنَّا لِلَّهِ وَإِنَّآ",
  "ayah-of-fasting": "كُتِبَ عَلَيْكُمُ ٱلصِّيَامُ",
  "rabbana-taqabbal-minna": "رَبَّنَا تَقَبَّلْ مِنَّآ",
  "rabbana-atina-fid-dunya-hasanah": "رَبَّنَآ ءَاتِنَا فِى",
  "rabbana-la-tuzigh-qulubana": "رَبَّنَا لَا تُزِغْ",
  "hasbunallahu-wa-nimal-wakil": "حَسْبُنَا ٱللَّهُ وَنِعْمَ",
  "dua-of-adam": "رَبَّنَا ظَلَمْنَآ أَنفُسَنَا",
  "last-two-ayat-of-at-tawbah": "لَقَدۡ جَآءَكُمۡ رَسُولٞ",
  "ala-bi-dhikrillahi-tatmainnul-qulub": "أَلَا بِذِكْرِ ٱللَّهِ",
  "rabbij-alni-muqimas-salah": "رَبِّ ٱجْعَلْنِى مُقِيمَ",
  "rabbir-hamhuma": "رَّبِّ ٱرْحَمْهُمَا كَمَا",
  "dua-of-musa": "رَبِّ ٱشْرَحْ لِى",
  "rabbi-zidni-ilma": "فَتَعَٰلَى ٱللَّهُ ٱلۡمَلِكُ",
  "dua-of-yunus": "لَّآ إِلَٰهَ إِلَّآ",
  "ayat-an-nur": "ٱللَّهُ نُورُ ٱلسَّمَٰوَٰتِ",
  "rabbana-hab-lana": "رَبَّنَا هَبْ لَنَا",
  "last-three-ayat-of-al-hashr": "هُوَ ٱللَّهُ ٱلَّذِى",
  "wa-man-yattaqillah": "وَمَن يَتَّقِ ٱللَّهَ",
  "inna-maal-usri-yusra": "فَإِنَّ مَعَ ٱلْعُسْرِ",
  "surah-al-qadr": "القدر",
  "surah-al-asr": "العصر",
  "surah-al-kawthar": "الكوثر",
  "surah-al-kafirun": "الكافرون",
  "surah-al-ikhlas": "الإخلاص",
  "surah-al-falaq": "الفلق",
  "surah-an-nas": "الناس",
};

/** The Juz (1–30) an ayah is in. */
export function juzOf(surah: number, ayah: number): number {
  let j = 1;
  for (let i = 0; i < JUZ_START.length; i++) {
    const [s, a] = JUZ_START[i];
    if (s < surah || (s === surah && a <= ayah)) j = i + 1;
    else break;
  }
  return j;
}

/** "22–23" / "30": the Juz a Surah (or a passage of it) spans. */
export function juzSpan(surah: number, from: number, to: number): string {
  const a = juzOf(surah, from);
  const b = juzOf(surah, to);
  return a === b ? String(a) : `${a}–${b}`;
}

/** The Surah ranges a Juz (1–30) covers, in order. `verses(n)` = ayat in Surah n. */
export function juzRanges(juz: number, verses: (surah: number) => number): { surah: number; from: number; to: number }[] {
  const [s0, a0] = JUZ_START[juz - 1];
  const next = JUZ_START[juz]; // undefined for Juz 30
  const out: { surah: number; from: number; to: number }[] = [];
  for (let s = s0; s <= 114; s++) {
    const from = s === s0 ? a0 : 1;
    if (next && (s > next[0] || (s === next[0] && next[1] === 1))) break;
    const to = next && s === next[0] ? next[1] - 1 : verses(s);
    out.push({ surah: s, from, to });
    if (next && s === next[0]) break;
  }
  return out;
}
