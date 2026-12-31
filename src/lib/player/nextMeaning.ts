/**
 * Pure helper choosing which meaning clip to prime next on the standby
 * <audio> element while Meaning only is playing.
 */

export interface NextMeaningCue {
  key: string;
  url: string;
  recite?: boolean;
}

export interface NextMeaningClip {
  key: string;
  url: string;
}

export interface NextMeaningInput {
  /** Key of the meaning clip currently playing (e.g. "2:5"). */
  key: string;
  /** What follows when the current meaning ends. */
  then: "resume" | "advance" | "prelude";
  /** Whole-Surah meaning cue list. */
  cues: readonly NextMeaningCue[];
  /** Surah number string (e.g. "2") when playing a Surah track. */
  surahNumber: string | null;
  /** The Surah's final ayah meaning clip (from ayahMeaning(null)), if any. */
  lastMeaning: NextMeaningClip | null;
  /** Set when playing a per-ayah Juz sequence (outside any prelude clip). */
  juz: {
    index: number;
    total: number;
    nextHasPreludes: boolean;
    nextMeaning: NextMeaningClip | null;
  } | null;
}

export function nextMeaningUrl(input: NextMeaningInput): string | null {
  const { key, then, cues, surahNumber, lastMeaning, juz } = input;

  if (juz) {
    if (then !== "advance" || juz.nextHasPreludes || juz.index + 1 >= juz.total) {
      return null;
    }
    return juz.nextMeaning?.url ?? null;
  }

  // Only "resume" cues have another Surah meaning after them; "advance" is
  // already the final ayah and "prelude" hands off to the Surah opening.
  if (then !== "resume") return null;

  const idx = cues.findIndex((c) => c.key === key);
  if (idx < 0) return null;

  if (idx + 1 < cues.length) {
    const next = cues[idx + 1];
    // A `recite` cue plays the recitation first, not the meaning straight away.
    if (next.recite) return null;
    return next.url;
  }

  // After the last cue: prime the Surah's last ayah only when its key belongs
  // to this Surah (stale React closures can hand back the previous Surah's clip).
  if (!lastMeaning || lastMeaning.key === key) return null;
  if (surahNumber && !lastMeaning.key.startsWith(`${surahNumber}:`)) return null;
  return lastMeaning.url;
}
