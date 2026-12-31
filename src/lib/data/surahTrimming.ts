/**
 * HuDa Web Quran — Canonical Surah Prelude & Reciter Trimming Configuration
 * 
 * Rules:
 * 1. Surah 1 (Al-Fatihah) plays our own dedicated audio reciting:
 *    "أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيْطَٰنِ ٱلرَّجِيمِ" (Isti'adhah) -> "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" (Bismillah)
 * 2. All other Surahs (2 to 114, except Surah 9) play our own dedicated audio reciting:
 *    "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" (Bismillah only)
 * 3. Surah 9 (At-Tawbah) has NO Bismillah per Islamic tradition; begins directly at Ayah 1.
 * 4. Reciter streams are trimmed to start directly at Ayah 1, preventing repetition of Bismillah/Isti'adhah.
 * 5. While the prelude audio is playing, the audio counter remains at 00:00. Count starts only when Ayat 1 begins.
 * 6. Audio Only reciters (no word-level timing) skip the prelude entirely and play the raw source stream as-is.
 */

import { reciterHasWordTiming, reciterEmbedsOwnBismillah, type QuranReciter } from "./quranReciters";
import { mediaUrl } from "@/lib/media";
import type { TranslationLang } from "./translations";

export const PRELUDE_AUDIO = {
  fatihah: {
    // Isti'adhah ONLY. The reciter's own audio recites the Bismillah, so the
    // prelude must not also contain one (that caused a doubled Bismillah).
    url: mediaUrl("/audio/prelude/istiadhah-only-prelude.mp3"),
    duration: 6.57,
    istiadhahEndTime: 6.50,
  },
  bismillah: {
    url: mediaUrl("/audio/prelude/bismillah-prelude.mp3"),
    duration: 6.00,
  },
} as const;

export interface SurahPreludeConfig {
  hasPrelude: boolean;
  type: "fatihah" | "bismillah" | "none";
  url: string | null;
  duration: number;
}

const NO_PRELUDE: SurahPreludeConfig = {
  hasPrelude: false,
  type: "none",
  url: null,
  duration: 0,
};

export function getSurahPreludeConfig(
  surahNumber: number,
  reciter?: QuranReciter | null
): SurahPreludeConfig {
  // Audio Only reciters (no word-level timing) play the raw source stream exactly
  // as it comes from the source — no Isti'adhah/Bismillah prelude is prepended and
  // nothing is trimmed. The reciter's own recitation is shown as-is.
  if (reciter && !reciterHasWordTiming(reciter)) {
    return NO_PRELUDE;
  }
  if (surahNumber === 1) {
    return {
      hasPrelude: true,
      type: "fatihah",
      url: PRELUDE_AUDIO.fatihah.url,
      duration: PRELUDE_AUDIO.fatihah.duration,
    };
  }
  // Surah 9 (At-Tawbah) does NOT have Bismillah
  if (surahNumber === 9) {
    return {
      hasPrelude: false,
      type: "none",
      url: null,
      duration: 0,
    };
  }
  // Surahs 2 to 114 (Word Sync reciters):
  // These reciters' QDC murattal masters begin directly at Ayah 1 with no
  // Bismillah, so we prepend our own dedicated Bismillah prelude clip. During it
  // the audio counter stays at 00:00; Ayah 1 counting begins after handoff.
  // The one exception is a reciter whose own stream already recites the Bismillah
  // (Dosari, surahs 2-78) — there we let their own voice recite it (surfaced as a
  // Bismillah segment in the recitation timeline) so it is never doubled.
  if (reciterEmbedsOwnBismillah(reciter, surahNumber)) {
    return NO_PRELUDE;
  }
  return {
    hasPrelude: true,
    type: "bismillah",
    url: PRELUDE_AUDIO.bismillah.url,
    duration: PRELUDE_AUDIO.bismillah.duration,
  };
}

/**
 * The languages whose name-and-meaning announcements are uploaded (R2
 * audio/prelude/names/<lang>/). Any other language hears the Arabic name only.
 */
export const SURAH_NAME_MEANING_LANGS: readonly TranslationLang[] = ["en", "ta", "ur", "ml", "hi", "id", "bn", "tr", "fr", "ms"];

// The ayah-meaning language picked in the app (ImmersiveHomeClient sets it),
// read when a Surah's preludes are queued.
let announcementLang: TranslationLang = "en";
export function setSurahNameLang(lang: TranslationLang) {
  announcementLang = lang;
}

/**
 * A short clip announcing the Surah, played as the first prelude stage
 * (before the Isti'adhah / Bismillah), so the listener hears which Surah is
 * beginning: the Arabic "سُورَةُ <name>", then — in the listener's meaning
 * language — what the name means ("… — The Opening"). Generated once by
 * scripts/generation/build-surah-name-audio.mjs and served from R2:
 *   /audio/prelude/names/<lang>/<SSS>.mp3   (name + meaning)
 *   /audio/prelude/names/<SSS>.mp3          (Arabic only: other languages)
 * Both start with the same Arabic clip, so SURAH_PRELUDE_TIMINGS fits either.
 * Word Sync reciters only — Audio Only reciters play their raw stream with no
 * prelude at all, so they get no announcement either. Returns null when it
 * should not play.
 */
export function getSurahNameClip(surahNumber: number, reciter?: QuranReciter | null): string | null {
  if (surahNumber < 1 || surahNumber > 114) return null;
  if (reciter && !reciterHasWordTiming(reciter)) return null;
  const id = String(surahNumber).padStart(3, "0");
  // 75 was re-recorded ("Suratul Qiyamah"). The clips are cached for a year,
  // so a new take needs a new file name.
  const file = surahNumber === 75 ? `${id}-v2.mp3` : `${id}.mp3`;
  const lang = SURAH_NAME_MEANING_LANGS.includes(announcementLang) ? `${announcementLang}/` : "";
  return mediaUrl(`/audio/prelude/names/${lang}${file}`);
}

/**
 * Returns the timestamp (in seconds) where Ayah 1 starts in the reciter's raw audio file.
 * NOTE: Voice trimming is removed for ALL Surahs (1 to 114). Returns 0 unconditionally
 * so every reciter stream plays naturally from 0.00s without any voice cutting or trimming.
 */
export function getReciterAyah1TrimOffset(_surahNumber: number, _reciterId?: string | null): number {
  return 0;
}

