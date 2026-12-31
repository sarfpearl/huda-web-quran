/**
 * Pure placement helper for a meaning clip on a Surah's combined timeline.
 * When a key is missing from `cues`, only the Surah's final-ayah clip belongs
 * at the end; any other key sits right after the cues for lower ayah numbers.
 */

export interface TimelineCueLike {
  key: string;
  at: number;
}

function ayahNumberOf(key: string): number | null {
  const parts = key.split(":");
  if (parts.length !== 2) return null;
  const n = Number(parts[1]);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function placeMeaningOnTimeline<T extends TimelineCueLike>(
  key: string,
  cues: readonly T[],
  lastClipKey: string | null,
  recDur: number,
): { at: number; before: T[] } {
  const idx = cues.findIndex((c) => c.key === key);
  if (idx >= 0) {
    return { at: cues[idx].at, before: cues.slice(0, idx) };
  }

  if (lastClipKey !== null && lastClipKey === key) {
    return { at: recDur, before: [...cues] };
  }

  const ayah = ayahNumberOf(key);
  if (ayah === null) {
    return { at: 0, before: [] };
  }

  const before = cues.filter((c) => {
    const ca = ayahNumberOf(c.key);
    return ca !== null && ca < ayah;
  });
  const at = before.length > 0 ? before[before.length - 1].at : 0;
  return { at, before };
}
