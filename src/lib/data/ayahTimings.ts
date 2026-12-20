/**
 * Ayah-level timings for Audio Only reciters (no word timing).
 *
 * Their full-Surah audio streams from mp3quran.net (reciter.audioBaseUrl),
 * whose servers redirect to cdn.mp3quran.net/audio/<reciter>/rN/ — the very
 * files mp3quran's own ayah-timing API was measured on. So each ayah's real
 * start and end in the streamed file are known, and the app shows (and
 * resumes at) the right ayah instead of a letter-count estimate.
 *
 * READ_IDS: app reciter id → mp3quran timing "read" id. Matched 2026-12-15 by
 * following each reciter's audio redirect (Surahs 1, 2, 36, 112) to the
 * timing read whose folder_url it lands on. A reciter absent here keeps the
 * estimate (Al-Hudhaifi: his lists lack every Surah's last ayah). A Surah
 * whose list misses an ayah keeps the estimate too. Word Sync reciters (quranicaudio.com masters, a different file)
 * are left out: these windows don't fit their audio.
 */

const READ_IDS: Record<string, number> = {
  ghamdi: 30,
  ajmi: 5,
  juhani: 62,
  abbad: 81,
  jaber: 76,
  tablawi: 106,
  ayyoub: 109,
  balilah: 217,
  bukhatir: 46,
  basfar: 60,
  qatami: 86,
  abkar: 12,
  yamani: 219,
  akhdar: 1,
  kurdi: 221,
  zahrani: 56,
  jalil: 20,
  mousa: 243,
  oosi: 225,
  saleh: 299,
  alzain: 13,
  peshawa: 268,
  khalaf: 244,
  noreen: 138,
  soufi: 258,
  salmi: 245,
  rayan: 48,
  nufais: 259,
  shorbaji: 31,
};

export type AyahTiming = { from: number; to: number };

/** Whether the reciter's streamed Surah audio has measured ayah timings. */
export function hasAyahTimings(reciterId: string | null | undefined): boolean {
  return Boolean(reciterId && READ_IDS[reciterId]);
}

const cache = new Map<string, Promise<Map<number, AyahTiming> | null>>();

/**
 * The ayah windows (seconds, in the streamed Surah file) for an Audio Only
 * reciter, keyed by ayah number (0 = the opening before ayah 1). Null when the
 * reciter has none or the timings can't be loaded (a failure is not cached).
 */
export function fetchAyahTimings(
  reciterId: string | null | undefined,
  surahNumber: number
): Promise<Map<number, AyahTiming> | null> {
  const read = reciterId ? READ_IDS[reciterId] : undefined;
  if (!read || surahNumber < 1 || surahNumber > 114) return Promise.resolve(null);
  const key = `${read}:${surahNumber}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async () => {
    const res = await fetch(`https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahNumber}&read=${read}`);
    if (!res.ok) throw new Error(`ayat_timing ${res.status}`);
    const rows = (await res.json()) as { ayah: number; start_time: number; end_time: number }[];
    const out = new Map<number, AyahTiming>();
    for (const r of Array.isArray(rows) ? rows : []) {
      if (typeof r?.ayah !== "number" || typeof r.start_time !== "number" || typeof r.end_time !== "number") continue;
      if (r.end_time <= r.start_time) continue;
      out.set(r.ayah, { from: r.start_time / 1000, to: r.end_time / 1000 });
    }
    // Every ayah, or none: a partial list would mix measured and estimated.
    return out.has(1) ? out : null;
  })().catch(() => {
    cache.delete(key);
    return null;
  });
  cache.set(key, p);
  return p;
}
