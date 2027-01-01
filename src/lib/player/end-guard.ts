/**
 * Pure guard rejecting false `ended` events reported mid-Surah by iOS WebKit.
 */

export type EndJudgement = "end" | "refuse" | "stop";

export interface SurahEndInput {
  at: number;
  duration: number;
  knownDuration: number;
  lastCueAt: number;
  meaningUp: boolean;
  refusals: number;
}

export function judgeSurahEnd({
  at,
  duration,
  knownDuration,
  lastCueAt,
  meaningUp,
  refusals,
}: SurahEndInput): EndJudgement {
  // The recitation is paused for a meaning clip, so it cannot end now.
  if (meaningUp) return "refuse";
  if (at < 1 || !(duration > 1)) return "refuse";

  const finiteDur = Number.isFinite(duration) ? duration : 0;
  const full = Math.max(Number.isFinite(knownDuration) ? knownDuration : 0, finiteDur);
  const farFromEnd = full > 0 && at < full - Math.max(3, full * 0.02);
  const beforeLastCue = lastCueAt > 0 && at < lastCueAt - 1;
  const far = farFromEnd || beforeLastCue;

  if (!far) return "end";
  if (refusals < 2) return "refuse";
  return at >= full * 0.9 && !beforeLastCue ? "end" : "stop";
}
