import { PRELUDE_AUDIO, getSurahNameClip } from "./surahTrimming";
import { getReciterById } from "./quranReciters";
import { mediaUrl } from "@/lib/media";
import type { BayanWithRelations } from "@/types/bayan";
import type { Category } from "@/types/category";
import type { Speaker } from "@/types/speaker";
import { SURAH_METADATA_LIST } from "./surahList";

/*
 * ─────────────────────────────────────────────────────────────────────────
 *  QURAN DATA LAYER — VIDEO-FIRST SURAH SYSTEM
 *  The 30 Juz & 114 Surahs of the Holy Qur'an, mapped to playable tracks
 *  that flow through the EXISTING global audio player (AudioPlayerContext).
 *
 *  Audio providers:
 *   - Juz: Shaykh Maher Al-Muaiqly, self-hosted on R2 (originally archive.org)
 *   - Surahs: MP3Quran.net (Shaykh Abdur Rahman As-Sudais)
 * ─────────────────────────────────────────────────────────────────────────
 */

// Maher's 30 full-Juz recordings on R2 (copied from archive.org's
// "quran-juz-audio-mp3" item). quranReciters.ts recognises Maher by this path.
const MAHER_JUZ_AUDIO_DIR = "/audio/juz/maher";

export const TRACK_ID_PREFIX = "quran-juz-";
export const JUZ_TRACK_ID_PREFIX = "quran-juz-";

const SURAH_SLUG_MAP: Record<number, string> = {};
for (const entry of SURAH_METADATA_LIST) {
  SURAH_SLUG_MAP[entry.num] = entry.slug;
}

// Scene images are WebP (~75% smaller than the 2560px JPEGs, which stay on R2
// beside them; scripts/tools/webp-images.mjs makes and uploads them).

/**
 * Surah scene images replaced on R2 under the same key. R2 serves them with
 * "max-age=31536000, immutable", so bump the number here whenever an upload
 * overwrites a scene (and its thumbnail) people may have seen.
 */
const SURAH_IMAGE_VERSIONS: Readonly<Record<number, number>> = {
  // 2026-12-12: star artwork → desert sunset with crescent moon (36:37-40).
  36: 2,
};
export function quranImageUrl(
  kind: "surah" | "juz",
  num: number
): string {
  if (kind === "surah") {
    const pad = String(num).padStart(3, "0");
    const slug = SURAH_SLUG_MAP[num] || `surah-${num}`;
    return mediaUrl(`/assets/images/surah/${pad}-${slug}.webp?v=${SURAH_IMAGE_VERSIONS[num] ?? 1}`);
  }
  const pad = String(num).padStart(2, "0");
  return mediaUrl(`/assets/images/quran/juz-${pad}.webp?v=1`);
}

/** 320px list thumbnail on R2, served directly (no Vercel image optimizer). */
export function quranThumbUrl(
  kind: "surah" | "juz",
  num: number
): string {
  if (kind === "surah") {
    const pad = String(num).padStart(3, "0");
    const slug = SURAH_SLUG_MAP[num] || `surah-${num}`;
    return mediaUrl(`/assets/images/surah/thumbs/${pad}-${slug}.webp?v=${SURAH_IMAGE_VERSIONS[num] ?? 1}`);
  }
  const pad = String(num).padStart(2, "0");
  return mediaUrl(`/assets/images/quran/thumbs/juz-${pad}.webp?v=1`);
}

/** Public shape consumed by the Quran picker UI. */
export interface QuranJuz {
  id: number;
  title: string;
  subtitle: string;
  label: string;
  audioUrl: string;
}

const audioForJuz = (juz: number) =>
  mediaUrl(`${MAHER_JUZ_AUDIO_DIR}/para-${String(juz).padStart(2, "0")}.mp3`);

const JUZ_TITLES: string[] = [
  "Alif Lam Meem",
  "Sayaqul",
  "Tilkal Rusul",
  "Lan Tanaloo",
  "Wal Mohsanat",
  "La Yuhibbullah",
  "Wa Iza Sami'oo",
  "Wa Lau Annana",
  "Qalal Malaou",
  "Wa A'lamoo",
  "Yatazeroon",
  "Wa Mamin Da'abat",
  "Wa Ma Ubrioo",
  "Rubama",
  "Subhanallazi",
  "Qal Alam",
  "Aqtarabo",
  "Qadd Aflaha",
  "Wa Qalallazina",
  "A'man Khalaq",
  "Utlu Ma Oohia",
  "Wa Manyaqnut",
  "Wa Mali",
  "Faman Azlam",
  "Elahe Yuruddo",
  "Ha'a Meem",
  "Qala Fama Khatbukum",
  "Qadd Sami Allah",
  "Tabarakallazi",
  "Amma Yatasa'aloon",
];

export const QURAN_JUZ: QuranJuz[] = JUZ_TITLES.map((title, i) => {
  const num = i + 1;
  return {
    id: num,
    title,
    subtitle: `Juz ${num} of 30`,
    label: `Para ${num}`,
    audioUrl: audioForJuz(num),
  };
});

// ── Synthetic relations so tracks satisfy BayanWithRelations ────────────

const QURAN_CATEGORY: Category = {
  id: "quran-recitation",
  name: "Quran",
  nameTa: "குர்ஆன்",
  slug: "quran-recitation",
  description: "Holy Qur'an recitation by Juz & Surah",
  icon: "book",
  coverImageUrl: null,
  sortOrder: 0,
  isActive: true,
  createdAt: "",
};

const QURAN_RECITER: Speaker = {
  id: "reciter-maher",
  name: "Maher Al-Muaiqly",
  slug: "maher",
  bio: "Holy Qur'an reciter",
  profileImageUrl: mediaUrl("/assets/images/reciters/maher.jpg"),
  isActive: true,
  createdAt: "",
};

export function quranJuzToTrack(juz: QuranJuz): BayanWithRelations {
  return {
    id: `${TRACK_ID_PREFIX}${juz.id}`,
    title: juz.title,
    slug: `${TRACK_ID_PREFIX}${juz.id}`,
    description: juz.subtitle,
    speakerId: QURAN_RECITER.id,
    categoryId: QURAN_CATEGORY.id,
    language: "Arabic",
    coverImageUrl: quranImageUrl("juz", juz.id),
    audioSource: "local",
    audioUrl: juz.audioUrl,
    durationSeconds: 900,
    publishedAt: null,
    isFeatured: false,
    isPublished: true,
    playCount: 0,
    createdAt: "",
    updatedAt: "",
    speaker: QURAN_RECITER,
    category: QURAN_CATEGORY,
  };
}

export const QURAN_TRACKS: BayanWithRelations[] = QURAN_JUZ.map(quranJuzToTrack);

export function isQuranTrackId(id: string | undefined | null): boolean {
  return typeof id === "string" && id.startsWith(TRACK_ID_PREFIX);
}

export function getQuranJuzByTrackId(id: string): QuranJuz | undefined {
  if (!isQuranTrackId(id)) return undefined;
  const num = Number(id.slice(TRACK_ID_PREFIX.length));
  return QURAN_JUZ.find((j) => j.id === num);
}

/*
 * ─────────────────────────────────────────────────────────────────────────
 *  SURAHS — 114 chapters with pure video-first cinematic assets.
 * ─────────────────────────────────────────────────────────────────────────
 */

import { SURAH_DURATIONS } from "./surahDurations";

export const SURAH_TRACK_ID_PREFIX = "quran-surah-";

export const surahAudioUrl = (n: number) =>
  n === 1
    ? mediaUrl("/assets/audio/surah/001.mp3")
    : `https://server11.mp3quran.net/sds/${String(n).padStart(3, "0")}.mp3`;

export type RevelationType = "Meccan" | "Medinan";

export interface QuranSurah {
  id: number;
  number: number;
  name: string;
  arabicName: string;
  nameArabic: string;
  verses: number;
  type: RevelationType;
  revelation: RevelationType;
  slug: string;
  theme: string;
  visualConcept: string;
  audioUrl: string;
  audio: string;
  image: string;
  coverImage: string;
  coverImageUrl: string;
}

const SURAH_METADATA_EXTRAS: Record<number, { arabicName: string; verses: number; type: RevelationType }> = {
  1: { arabicName: "الفاتحة", verses: 7, type: "Meccan" },
  2: { arabicName: "البقرة", verses: 286, type: "Medinan" },
  3: { arabicName: "آل عمران", verses: 200, type: "Medinan" },
  4: { arabicName: "النساء", verses: 176, type: "Medinan" },
  5: { arabicName: "المائدة", verses: 120, type: "Medinan" },
  6: { arabicName: "الأنعام", verses: 165, type: "Meccan" },
  7: { arabicName: "الأعراف", verses: 206, type: "Meccan" },
  8: { arabicName: "الأنفال", verses: 75, type: "Medinan" },
  9: { arabicName: "التوبة", verses: 129, type: "Medinan" },
  10: { arabicName: "يونس", verses: 109, type: "Meccan" },
  11: { arabicName: "هود", verses: 123, type: "Meccan" },
  12: { arabicName: "يوسف", verses: 111, type: "Meccan" },
  13: { arabicName: "الرعد", verses: 43, type: "Medinan" },
  14: { arabicName: "إبراهيم", verses: 52, type: "Meccan" },
  15: { arabicName: "الحجر", verses: 99, type: "Meccan" },
  16: { arabicName: "النحل", verses: 128, type: "Meccan" },
  17: { arabicName: "الإسراء", verses: 111, type: "Meccan" },
  18: { arabicName: "الكهف", verses: 110, type: "Meccan" },
  19: { arabicName: "مريم", verses: 98, type: "Meccan" },
  20: { arabicName: "طه", verses: 135, type: "Meccan" },
  21: { arabicName: "الأنبياء", verses: 112, type: "Meccan" },
  22: { arabicName: "الحج", verses: 78, type: "Medinan" },
  23: { arabicName: "المؤمنون", verses: 118, type: "Meccan" },
  24: { arabicName: "النور", verses: 64, type: "Medinan" },
  25: { arabicName: "الفرقان", verses: 77, type: "Meccan" },
  26: { arabicName: "الشعراء", verses: 227, type: "Meccan" },
  27: { arabicName: "النمل", verses: 93, type: "Meccan" },
  28: { arabicName: "القصص", verses: 88, type: "Meccan" },
  29: { arabicName: "العنكبوت", verses: 69, type: "Meccan" },
  30: { arabicName: "الروم", verses: 60, type: "Meccan" },
  31: { arabicName: "لقمان", verses: 34, type: "Meccan" },
  32: { arabicName: "السجدة", verses: 30, type: "Meccan" },
  33: { arabicName: "الأحزاب", verses: 73, type: "Medinan" },
  34: { arabicName: "سبأ", verses: 54, type: "Meccan" },
  35: { arabicName: "فاطر", verses: 45, type: "Meccan" },
  36: { arabicName: "يس", verses: 83, type: "Meccan" },
  37: { arabicName: "الصافات", verses: 182, type: "Meccan" },
  38: { arabicName: "ص", verses: 88, type: "Meccan" },
  39: { arabicName: "الزمر", verses: 75, type: "Meccan" },
  40: { arabicName: "غافر", verses: 85, type: "Meccan" },
  41: { arabicName: "فصلت", verses: 54, type: "Meccan" },
  42: { arabicName: "الشورى", verses: 53, type: "Meccan" },
  43: { arabicName: "الزخرف", verses: 89, type: "Meccan" },
  44: { arabicName: "الدخان", verses: 59, type: "Meccan" },
  45: { arabicName: "الجاثية", verses: 37, type: "Meccan" },
  46: { arabicName: "الأحقاف", verses: 35, type: "Meccan" },
  47: { arabicName: "محمد", verses: 38, type: "Medinan" },
  48: { arabicName: "الفتح", verses: 29, type: "Medinan" },
  49: { arabicName: "الحجرات", verses: 18, type: "Medinan" },
  50: { arabicName: "ق", verses: 45, type: "Meccan" },
  51: { arabicName: "الذاريات", verses: 60, type: "Meccan" },
  52: { arabicName: "الطور", verses: 49, type: "Meccan" },
  53: { arabicName: "النجم", verses: 62, type: "Meccan" },
  54: { arabicName: "القمر", verses: 55, type: "Meccan" },
  55: { arabicName: "الرحمن", verses: 78, type: "Medinan" },
  56: { arabicName: "الواقعة", verses: 96, type: "Meccan" },
  57: { arabicName: "الحديد", verses: 29, type: "Medinan" },
  58: { arabicName: "المجادلة", verses: 22, type: "Medinan" },
  59: { arabicName: "الحشر", verses: 24, type: "Medinan" },
  60: { arabicName: "الممتحنة", verses: 13, type: "Medinan" },
  61: { arabicName: "الصف", verses: 14, type: "Medinan" },
  62: { arabicName: "الجمعة", verses: 11, type: "Medinan" },
  63: { arabicName: "المنافقون", verses: 11, type: "Medinan" },
  64: { arabicName: "التغابن", verses: 18, type: "Medinan" },
  65: { arabicName: "الطلاق", verses: 12, type: "Medinan" },
  66: { arabicName: "التحريم", verses: 12, type: "Medinan" },
  67: { arabicName: "الملك", verses: 30, type: "Meccan" },
  68: { arabicName: "القلم", verses: 52, type: "Meccan" },
  69: { arabicName: "الحاقة", verses: 52, type: "Meccan" },
  70: { arabicName: "المعارج", verses: 44, type: "Meccan" },
  71: { arabicName: "نوح", verses: 28, type: "Meccan" },
  72: { arabicName: "الجن", verses: 28, type: "Meccan" },
  73: { arabicName: "المزمل", verses: 20, type: "Meccan" },
  74: { arabicName: "المدثر", verses: 56, type: "Meccan" },
  75: { arabicName: "القيامة", verses: 40, type: "Meccan" },
  76: { arabicName: "الإنسان", verses: 31, type: "Medinan" },
  77: { arabicName: "المرسلات", verses: 50, type: "Meccan" },
  78: { arabicName: "النبأ", verses: 40, type: "Meccan" },
  79: { arabicName: "النازعات", verses: 46, type: "Meccan" },
  80: { arabicName: "عبس", verses: 42, type: "Meccan" },
  81: { arabicName: "التكوير", verses: 29, type: "Meccan" },
  82: { arabicName: "الإنفطار", verses: 19, type: "Meccan" },
  83: { arabicName: "المطففين", verses: 36, type: "Meccan" },
  84: { arabicName: "الإنشقاق", verses: 25, type: "Meccan" },
  85: { arabicName: "البروج", verses: 22, type: "Meccan" },
  86: { arabicName: "الطارق", verses: 17, type: "Meccan" },
  87: { arabicName: "الأعلى", verses: 19, type: "Meccan" },
  88: { arabicName: "الغاشية", verses: 26, type: "Meccan" },
  89: { arabicName: "الفجر", verses: 30, type: "Meccan" },
  90: { arabicName: "البلد", verses: 20, type: "Meccan" },
  91: { arabicName: "الشمس", verses: 15, type: "Meccan" },
  92: { arabicName: "الليل", verses: 21, type: "Meccan" },
  93: { arabicName: "الضحى", verses: 11, type: "Meccan" },
  94: { arabicName: "الشرح", verses: 8, type: "Meccan" },
  95: { arabicName: "التين", verses: 8, type: "Meccan" },
  96: { arabicName: "العلق", verses: 19, type: "Meccan" },
  97: { arabicName: "القدر", verses: 5, type: "Meccan" },
  98: { arabicName: "البينة", verses: 8, type: "Medinan" },
  99: { arabicName: "الزلزلة", verses: 8, type: "Medinan" },
  100: { arabicName: "العاديات", verses: 11, type: "Meccan" },
  101: { arabicName: "القارعة", verses: 11, type: "Meccan" },
  102: { arabicName: "التكاثر", verses: 8, type: "Meccan" },
  103: { arabicName: "العصر", verses: 3, type: "Meccan" },
  104: { arabicName: "الهمزة", verses: 9, type: "Meccan" },
  105: { arabicName: "الفيل", verses: 5, type: "Meccan" },
  106: { arabicName: "قريش", verses: 4, type: "Meccan" },
  107: { arabicName: "الماعون", verses: 7, type: "Meccan" },
  108: { arabicName: "الكوثر", verses: 3, type: "Meccan" },
  109: { arabicName: "الكافرون", verses: 6, type: "Meccan" },
  110: { arabicName: "النصر", verses: 3, type: "Medinan" },
  111: { arabicName: "المسد", verses: 5, type: "Meccan" },
  112: { arabicName: "الإخلاص", verses: 4, type: "Meccan" },
  113: { arabicName: "الفلق", verses: 5, type: "Meccan" },
  114: { arabicName: "الناس", verses: 6, type: "Meccan" },
};

export const QURAN_SURAHS: QuranSurah[] = SURAH_METADATA_LIST.map((s) => {
  const extra = SURAH_METADATA_EXTRAS[s.num] ?? {
    arabicName: "",
    verses: 0,
    type: "Meccan" as RevelationType,
  };
  const img = quranImageUrl("surah", s.num);
  const audio = surahAudioUrl(s.num);

  return {
    id: s.num,
    number: s.num,
    name: s.name,
    arabicName: extra.arabicName,
    nameArabic: extra.arabicName,
    verses: extra.verses,
    type: extra.type,
    revelation: extra.type,
    slug: s.slug,
    theme: s.theme,
    visualConcept: s.prompt,
    audioUrl: audio,
    audio: audio,
    image: img,
    coverImage: img,
    coverImageUrl: img,
  };
});

import {
  type QuranReciter,
  getDefaultReciter,
  buildReciterSurahUrl,
  getEveryAyahFolder,
} from "./quranReciters";

// ── Per-ayah Juz recitation (any reciter, via everyayah.com) ────────────
// Only Maher has a dedicated full-Juz recording. To recite a Juz in another
// reciter's voice we stream that Juz's EXACT ayahs from everyayah.com and let
// the player chain them. Juz boundaries cut mid-surah, so we track ayah-level
// start points and enumerate across surahs.

const surahVerseCount = (n: number): number =>
  SURAH_METADATA_EXTRAS[n]?.verses ?? 0;

// [surah, ayah] where each Juz begins (1-indexed). The King Fahd / Madani
// Mushaf division, as Quran.com and most apps use (owner 2026-11-27: follow
// what everyone uses, don't make our own). It differs from the Indo-Pak one
// at Juz 4 (3:93), 7 (5:82), 11 (9:93), 20 (27:56), 21 (29:46), 23 (36:28);
// the Juz keep their traditional names. Every reciter plays a Juz ayah by
// ayah (Maher's full-Juz files, Indo-Pak cut, go unplayed).
const JUZ_START_AYAH: [number, number][] = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

/** Ordered [surah, ayah] pairs that make up a Juz (1–30), inclusive. */
export function getJuzAyahPairs(juzId: number): Array<[number, number]> {
  if (juzId < 1 || juzId > 30) return [];
  const [s0, a0] = JUZ_START_AYAH[juzId - 1];
  // End = the ayah just before the next Juz starts (or 114:6 for Juz 30).
  let sEnd: number, aEnd: number;
  if (juzId === 30) {
    sEnd = 114;
    aEnd = 6;
  } else {
    const [ns, na] = JUZ_START_AYAH[juzId];
    if (na > 1) {
      sEnd = ns;
      aEnd = na - 1;
    } else {
      sEnd = ns - 1;
      aEnd = surahVerseCount(sEnd);
    }
  }
  const pairs: Array<[number, number]> = [];
  for (let s = s0; s <= sEnd; s++) {
    const from = s === s0 ? a0 : 1;
    const to = s === sEnd ? aEnd : surahVerseCount(s);
    for (let a = from; a <= to; a++) pairs.push([s, a]);
  }
  return pairs;
}

const pad3 = (n: number) => String(n).padStart(3, "0");

/**
 * everyayah.com per-ayah URLs for a Juz in a given reciter's voice, or null if
 * the reciter has no per-ayah recitation (caller should fall back).
 */
export function buildJuzAyahUrls(juzId: number, reciterId: string): string[] | null {
  const folder = getEveryAyahFolder(reciterId);
  if (!folder) return null;
  const pairs = getJuzAyahPairs(juzId);
  if (pairs.length === 0) return null;
  return pairs.map(([s, a]) => `https://everyayah.com/data/${folder}/${pad3(s)}${pad3(a)}.mp3`);
}

/**
 * Prelude clips for a per-ayah Juz, keyed by ayah index in the sequence. Only
 * where a SURAH begins (ayah 1) — nothing extra at the start of a Juz:
 *  - Surah name announcement ("سُورَةُ …") for Word Sync reciters.
 *  - Al-Fatihah (1): Isti'adhah, then its own 1:1 — which IS the Bismillah.
 *  - At-Tawbah (9): name announcement only (no Bismillah by tradition).
 *  - Every other Surah: Bismillah, in the reciter's own voice (their 1:1).
 */
export function buildJuzPreludes(
  juzId: number,
  reciterId: string
): Record<number, { url: string; type: "istiadhah" | "bismillah" | "name"; surahNumber?: number }[]> {
  const folder = getEveryAyahFolder(reciterId);
  const pairs = getJuzAyahPairs(juzId);
  if (!folder || pairs.length === 0) return {};
  const bismillah = { url: `https://everyayah.com/data/${folder}/001001.mp3`, type: "bismillah" as const };
  const istiadhah = { url: PRELUDE_AUDIO.fatihah.url, type: "istiadhah" as const };
  const out: Record<number, { url: string; type: "istiadhah" | "bismillah" | "name"; surahNumber?: number }[]> = {};
  pairs.forEach(([surah, ayah], i) => {
    // Announce Surah name if a new Surah starts (ayah === 1) OR at the start of the Juz (i === 0)
    if (i !== 0 && ayah !== 1) return;
    const stages: { url: string; type: "istiadhah" | "bismillah" | "name"; surahNumber?: number }[] = [];
    const nameUrl = getSurahNameClip(surah);
    if (nameUrl) {
      stages.push({ url: nameUrl, type: "name", surahNumber: surah });
    }
    if (ayah === 1) {
      if (surah === 1) {
        stages.push({ ...istiadhah, surahNumber: 1 });
      } else if (surah !== 9) {
        stages.push({ ...bismillah, surahNumber: surah });
      }
    }
    if (stages.length > 0) {
      out[i] = stages;
    }
  });
  return out;
}

/**
 * A Juz "display" track carrying a specific reciter, so the Now Playing chrome
 * shows "Juz N • <reciter>" and the Juz artwork/background stays, while the
 * player streams the reciter's per-ayah audio underneath.
 */
export function quranJuzToTrackForReciter(
  juz: QuranJuz,
  reciter: QuranReciter,
  firstAyahUrl?: string
): BayanWithRelations {
  const speaker: Speaker = {
    id: `reciter-${reciter.id}`,
    name: reciter.displayName,
    slug: reciter.id,
    bio: `${reciter.style} · ${reciter.country}`,
    profileImageUrl: reciter.photoUrl,
    isActive: true,
    createdAt: "",
  };
  return {
    ...quranJuzToTrack(juz),
    speakerId: speaker.id,
    speaker,
    // Not used for playback (the per-ayah sequence drives audio) but kept
    // consistent so reciter resolution and UI read the chosen reciter.
    audioUrl: firstAyahUrl ?? juz.audioUrl,
  };
}

export function quranSurahToTrack(
  surah: QuranSurah,
  reciter?: QuranReciter
): BayanWithRelations {
  const activeReciter = reciter || getDefaultReciter();
  const speaker: Speaker = {
    id: `reciter-${activeReciter.id}`,
    name: activeReciter.displayName,
    slug: activeReciter.id,
    bio: `${activeReciter.style} · ${activeReciter.country}`,
    profileImageUrl: activeReciter.photoUrl,
    isActive: true,
    createdAt: "",
  };

  const audioUrl = buildReciterSurahUrl(activeReciter, surah.number);

  return {
    id: `${SURAH_TRACK_ID_PREFIX}${surah.number}`,
    title: surah.name,
    slug: `${SURAH_TRACK_ID_PREFIX}${surah.number}`,
    description: `Surah ${surah.number} • ${surah.verses} Verses`,
    speakerId: speaker.id,
    categoryId: QURAN_CATEGORY.id,
    language: "Arabic",
    coverImageUrl: surah.image || quranImageUrl("surah", surah.number),
    audioSource: "local",
    audioUrl,
    durationSeconds: SURAH_DURATIONS[surah.number] ?? (surah.number === 1 ? 36 : 300),
    publishedAt: null,
    isFeatured: false,
    isPublished: true,
    playCount: 0,
    createdAt: "",
    updatedAt: "",
    speaker,
    category: QURAN_CATEGORY,
  };
}

export function getSurahTracksForReciter(reciter: QuranReciter): BayanWithRelations[] {
  return QURAN_SURAHS.map((s) => quranSurahToTrack(s, reciter));
}

export const SURAH_TRACKS: BayanWithRelations[] =
  QURAN_SURAHS.map((s) => quranSurahToTrack(s));

export function isSurahTrackId(id: string | undefined | null): boolean {
  return typeof id === "string" && id.startsWith(SURAH_TRACK_ID_PREFIX);
}

export function getSurahByTrackId(id: string): QuranSurah | undefined {
  if (!isSurahTrackId(id)) return undefined;
  const num = Number(id.slice(SURAH_TRACK_ID_PREFIX.length));
  return QURAN_SURAHS.find((s) => s.number === num);
}

export function getSurahByNumber(num: number): QuranSurah | undefined {
  return QURAN_SURAHS.find((s) => s.number === num);
}

export function getRandomSurahTrack(excludeTrackId?: string): BayanWithRelations {
  const pool = excludeTrackId
    ? SURAH_TRACKS.filter((t) => t.id !== excludeTrackId)
    : SURAH_TRACKS;
  const safePool = pool.length > 0 ? pool : SURAH_TRACKS;
  return safePool[Math.floor(Math.random() * safePool.length)];
}

export function isQuranTrack(id: string | undefined | null): boolean {
  return isQuranTrackId(id) || isSurahTrackId(id);
}

export function quranPlayerSubtitle(id: string): string | undefined {
  const juz = getQuranJuzByTrackId(id);
  if (juz) return `${juz.label} • ${juz.subtitle}`;
  const surah = getSurahByTrackId(id);
  if (surah) return `Surah ${surah.number} • ${surah.verses} Verses`;
  return undefined;
}

export function quranContentLabel(id: string, reciterName?: string): string | undefined {
  const juz = getQuranJuzByTrackId(id);
  if (juz) return `Quran • Juz ${juz.id} · ${reciterName || "Sheikh Maher Al-Muaiqly"}`;
  const surah = getSurahByTrackId(id);
  if (surah) return `Quran • Surah ${surah.number}`;
  return undefined;
}

