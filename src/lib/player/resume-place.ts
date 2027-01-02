/**
 * Last listening place across an iOS app reload (paused on restore, never auto-played).
 * Stored in localStorage under RESUME_PLACE_KEY and valid for RESUME_WINDOW_MS.
 * A one-shot close mark (RESUME_CLOSE_KEY) tells a fast card-tap reload apart
 * from a manual kill-and-reopen.
 */

export const RESUME_PLACE_KEY = "huda-player:place";
export const RESUME_WINDOW_MS = 30 * 60_000;
export const RESUME_CLOSE_KEY = "huda-player:closed";
export const RESUME_RELOAD_MS = 8_000;
export const CLOSE_CALL_MS = 3_000;
const MAX_FUTURE_MS = 60_000;

export type ResumePlace =
  | { kind: "surah"; surah: number; reciter: string; position: number; at: number }
  | { kind: "juz"; juz: number; index: number; reciter: string; at: number };

export type ResumeClose = { at: number; live: boolean };

export function parseResumePlace(
  raw: string | null,
  now: number,
  maxAgeMs = RESUME_WINDOW_MS,
): ResumePlace | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;

  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  if ((maxAgeMs !== Infinity && now - obj.at > maxAgeMs) || obj.at - now > MAX_FUTURE_MS) return null;
  if (typeof obj.reciter !== "string" || obj.reciter.trim().length === 0) return null;

  if (obj.kind === "surah") {
    if (typeof obj.surah !== "number" || !Number.isInteger(obj.surah) || obj.surah < 1 || obj.surah > 114) {
      return null;
    }
    if (typeof obj.position !== "number" || !Number.isFinite(obj.position) || obj.position < 0) {
      return null;
    }
    return { kind: "surah", surah: obj.surah, reciter: obj.reciter, position: obj.position, at: obj.at };
  }

  if (obj.kind === "juz") {
    if (typeof obj.juz !== "number" || !Number.isInteger(obj.juz) || obj.juz < 1 || obj.juz > 30) {
      return null;
    }
    if (typeof obj.index !== "number" || !Number.isInteger(obj.index) || obj.index < 0) {
      return null;
    }
    return { kind: "juz", juz: obj.juz, index: obj.index, reciter: obj.reciter, at: obj.at };
  }

  return null;
}

export function readResumePlace(now = Date.now(), maxAgeMs = RESUME_WINDOW_MS): ResumePlace | null {
  if (typeof window === "undefined") return null;
  try {
    return parseResumePlace(localStorage.getItem(RESUME_PLACE_KEY), now, maxAgeMs);
  } catch {
    return null;
  }
}

export function writeResumePlace(place: ResumePlace | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!place) localStorage.removeItem(RESUME_PLACE_KEY);
    else localStorage.setItem(RESUME_PLACE_KEY, JSON.stringify(place));
  } catch {
    /* ignore */
  }
}

export function parseResumeClose(raw: string | null): ResumeClose | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const obj = data as Record<string, unknown>;
  if (typeof obj.at !== "number" || !Number.isFinite(obj.at)) return null;
  if (typeof obj.live !== "boolean") return null;
  return { at: obj.at, live: obj.live };
}

export function writeResumeClose(close: ResumeClose | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!close) localStorage.removeItem(RESUME_CLOSE_KEY);
    else localStorage.setItem(RESUME_CLOSE_KEY, JSON.stringify(close));
  } catch {
    /* ignore */
  }
}

export function takeResumeClose(): ResumeClose | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(RESUME_CLOSE_KEY);
    localStorage.removeItem(RESUME_CLOSE_KEY);
    return parseResumeClose(raw);
  } catch {
    return null;
  }
}

export function wasLiveAtClose({
  now,
  playing,
  callAt,
}: {
  now: number;
  playing: boolean;
  callAt: number;
}): boolean {
  return playing || (callAt > 0 && now - callAt >= 0 && now - callAt <= CLOSE_CALL_MS);
}

export function shouldRestorePlace(close: ResumeClose | null, now: number): boolean {
  if (!close || !close.live) return false;
  const gap = now - close.at;
  return gap >= 0 && gap <= RESUME_RELOAD_MS;
}
