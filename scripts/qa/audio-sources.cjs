#!/usr/bin/env node
// Audio source check: every URL the app can play.
//  - Audio Only reciters: all 114 surah files (HTTP status, audio content-type,
//    own-reciter folder check, playable duration via ffprobe, duration plausible
//    vs the word-sync masters).
//  - Word Sync reciters: all 114 paired quranicaudio masters (status + duration
//    vs the timing dataset's own duration).
//  - Juz per-ayah (everyayah): every Surah's ayah 1 and each Juz's first/last ayah.
//  - Maher full-Juz files.
// Writes scripts/qa/results/audio-sources.json and regenerates
// src/lib/data/reciterAvailability.ts (which Surahs each Audio Only reciter
// really has) and src/lib/data/reciterCounts.ts (the reciter counts the site
// shows), so the app never offers a file that isn't there.
//
// Usage: node scripts/qa/audio-sources.cjs [--no-probe]
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { R, Q, ROOT, nativeFetch } = require("./lib/load.cjs");

const PROBE = !process.argv.includes("--no-probe");
const OUT = path.join(ROOT, "scripts/qa/results");
fs.mkdirSync(OUT, { recursive: true });

// Expected folder on cdn.mp3quran.net/audio/ for each Audio Only reciter.
// mp3quran.net sometimes redirects missing files to another reciter's recording.
// toure, jazairi, alarabi and shorbaji have no entry here on purpose: when one
// of them comes back in a new folder it shows up in audioOnlyOtherVoice, and a
// person listens and adds the folder.
const OWN_FOLDER = {
  maher: "maher-muaiqly",
  ghamdi: "saad-ghamdi",
  hudhaifi: "ali-hudhaifi",
  ajmi: "ahmad-ajmi",
  juhani: "abdullah-juhani",
  abbad: "fares-abbad",
  jaber: "ali-jaber",
  tablawi: "muhammad-tablawi",
  ayyoub: "muhammad-ayyub",
  balilah: "bandar-baleela",
  bukhatir: "salah-bukhatir",
  basfar: "abdullah-basfar",
  qatami: "nasser-qatami",
  banna: "mahmoud-banna",
  abkar: "idrees-abkar",
  yamani: "wadee-yamani",
  refaat: "muhammad-refaat",
  akhdar: "ibrahim-akhdar",
  kurdi: "raad-kurdi",
  zahrani: "abdulaziz-zahrani",
  jalil: "khalid-jalil",
  balushi: "hazza-balushi",
  mousa: "abdullah-mousa",
  oosi: "abdulrahman-oosi",
  jibril: "muhammad-jibreel",
  saleh: "hassan-saleh",
  barrak: "muhammad-barrak",
  alzain: "zain-ahmad",
  muhaisni: "muhammad-muhaisni",
  lhdan: "muhammad-luhaidan",
  peshawa: "peshawa-kurdi",
  khalaf: "abdullah-khalaf",
  noreen: "noreen-siddiq",
  soufi: "abdulrasheed-sufi",
  salmi: "mansour-salimi",
  rayan: "adel-rayyan",
  nufais: "ahmad-nufais",
  waer: "hatem-waer",
};

const probe = (url) =>
  new Promise((res) =>
    execFile("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", url], { timeout: 90000 }, (e, o) =>
      res(e ? null : Number(String(o).trim()) || null)
    )
  );
async function head(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await nativeFetch(url, { method: "HEAD", redirect: "follow" });
      if (r.status === 429 || r.status >= 500) throw new Error(`status ${r.status}`);
      return { status: r.status, type: r.headers.get("content-type") || "", len: Number(r.headers.get("content-length") || 0), final: r.url };
    } catch (e) {
      if (i === 2) return { status: 0, err: String(e.cause?.code || e.message) };
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
}
async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

(async () => {
  const t0 = Date.now();
  const SYNC = R.QURAN_RECITERS.filter((r) => R.reciterHasWordTiming(r));
  const ONLY = R.QURAN_RECITERS.filter((r) => !R.reciterHasWordTiming(r));

  // Word-sync masters: status + real duration vs dataset duration.
  const syncJobs = [];
  for (const r of SYNC) for (let s = 1; s <= 114; s++) syncJobs.push({ r: r.id, s, url: R.buildReciterSurahUrl(r, s) });
  const sync = await pool(syncJobs, 16, async (j) => {
    const h = await head(j.url);
    const data = JSON.parse(fs.readFileSync(path.join(ROOT, "public/data/quran-timings", j.r, `${j.s}.json`), "utf8"));
    const real = h.status === 200 && PROBE ? await probe(j.url) : null;
    return { ...j, ...h, real, dataDur: data.durationSeconds, drift: real ? +(real - data.durationSeconds).toFixed(2) : null };
  });
  // Median real duration of each surah across the word-sync masters.
  const med = {};
  for (let s = 1; s <= 114; s++) {
    const d = sync.filter((x) => x.s === s && x.real).map((x) => x.real).sort((a, b) => a - b);
    med[s] = d.length ? d[Math.floor(d.length / 2)] : null;
  }

  // Audio-only: every surah.
  const onlyJobs = [];
  for (const r of ONLY) for (let s = 1; s <= 114; s++) onlyJobs.push({ r: r.id, s, base: r.audioBaseUrl.replace(/^https:\/\//, ""), url: R.buildReciterSurahUrl(r, s) });
  const only = await pool(onlyJobs, 16, async (j) => {
    const h = await head(j.url);
    const audio = h.status === 200 && /audio|mpeg|octet-stream/i.test(h.type);
    const finalUrl = h.final || "";
    const ownFolder = OWN_FOLDER[j.r];
    const isOwn = Boolean((ownFolder && finalUrl.includes(`/audio/${ownFolder}/`)) || (j.base && finalUrl.includes(j.base)));
    const otherVoice = audio && !isOwn;
    const real = audio && PROBE ? await probe(j.url) : null;
    const ratio = real && med[j.s] ? +(real / med[j.s]).toFixed(2) : null;
    const ok = audio && isOwn && (!PROBE || (real !== null && ratio !== null && ratio > 0.4 && ratio < 10));
    return { ...j, ...h, real, ratio, otherVoice, ok };
  });

  const checkNoAnswer = (list, label) => {
    const dead = list.filter((x) => x.status === 0);
    if (!dead.length) return;
    const hosts = [...new Set(dead.map((x) => { try { return new URL(x.url).host; } catch { return x.url; } }))];
    console.error(`ERROR: ${dead.length} ${label} link(s) had no answer (status 0) on host(s): ${hosts.join(", ")}. No files written.`);
    process.exit(1);
  };
  checkNoAnswer(sync, "word-sync");
  checkNoAnswer(only, "audio-only");

  if (PROBE) {
    const audio200 = only.filter((x) => x.status === 200 && /audio|mpeg|octet-stream/i.test(x.type));
    const unprobed = audio200.filter((x) => x.real === null);
    if (audio200.length > 0 && unprobed.length > audio200.length / 2) {
      console.error(`ERROR: ${unprobed.length}/${audio200.length} audio-only files could not be probed (ffprobe or network broken). No files written.`);
      process.exit(1);
    }
  }

  // Juz sources.
  const juzJobs = [];
  for (const jz of Q.QURAN_JUZ) juzJobs.push({ kind: "maher-full-juz", j: jz.id, url: jz.audioUrl });
  for (const rid of Object.keys(R.EVERYAYAH_FOLDERS)) {
    for (let j = 1; j <= 30; j++) {
      const u = Q.buildJuzAyahUrls(j, rid);
      juzJobs.push({ kind: "everyayah-juz-first", r: rid, j, url: u[0] }, { kind: "everyayah-juz-last", r: rid, j, url: u[u.length - 1] });
    }
    for (let s = 1; s <= 114; s++) juzJobs.push({ kind: "everyayah-ayah1", r: rid, s, url: `https://everyayah.com/data/${R.EVERYAYAH_FOLDERS[rid]}/${String(s).padStart(3, "0")}001.mp3` });
  }
  const juz = await pool(juzJobs, 16, async (j) => ({ ...j, ...(await head(j.url)) }));

  // Availability of Audio Only reciters (only list the ones with gaps).
  const avail = {};
  for (const r of ONLY) {
    const have = only.filter((x) => x.r === r.id && x.ok).map((x) => x.s);
    if (have.length < 114) avail[r.id] = have;
  }
  const ts = `/**
 * GENERATED by scripts/qa/audio-sources.cjs — do not edit by hand.
 * Surahs each Audio Only reciter really has on its mp3quran.net server
 * (HTTP 200, audio content, playable length). Reciters not listed have all 114.
 * An empty list = the server publishes none of them (reciter unavailable).
 * Checked: ${new Date().toISOString().slice(0, 10)}
 */
export const AUDIO_ONLY_AVAILABLE_SURAHS: Record<string, number[]> = ${JSON.stringify(avail, null, 2)};
`;
  fs.writeFileSync(path.join(ROOT, "src/lib/data/reciterAvailability.ts"), ts);

  const unavailableCount = Object.values(avail).filter((v) => v.length === 0).length;
  const countsTs = `/**
 * GENERATED by scripts/qa/audio-sources.cjs — do not edit by hand.
 * The reciter numbers the site's text shows. Kept apart from quranReciters.ts
 * so the website pages don't load the whole reciter list for a number.
 */
/** Reciters people can choose (at least one Surah with working audio). */
export const RECITER_COUNT = ${R.QURAN_RECITERS.length - unavailableCount};
/** Of those, the reciters with word-by-word highlighting. */
export const WORD_SYNC_RECITER_COUNT = ${SYNC.length};
`;
  fs.writeFileSync(path.join(ROOT, "src/lib/data/reciterCounts.ts"), countsTs);

  const audioOnlyOtherVoice = {};
  for (const x of only) {
    if (!x.otherVoice) continue;
    const folder = x.final ? x.final.slice(0, x.final.lastIndexOf("/") + 1) : "";
    if (!audioOnlyOtherVoice[x.r]) audioOnlyOtherVoice[x.r] = {};
    audioOnlyOtherVoice[x.r][folder] = (audioOnlyOtherVoice[x.r][folder] || 0) + 1;
  }

  const summary = {
    generated: new Date().toISOString(),
    secs: Math.round((Date.now() - t0) / 1000),
    wordSyncStreams: sync.length,
    wordSyncHttpFailures: sync.filter((x) => x.status !== 200).map((x) => `${x.r}/${x.s} ${x.status}`),
    wordSyncDurationDrift2s: sync.filter((x) => x.drift !== null && Math.abs(x.drift) > 2).map((x) => `${x.r}/${x.s} real ${x.real} data ${x.dataDur} Δ${x.drift}`),
    audioOnlyChecked: only.length,
    audioOnlyUnavailable: Object.fromEntries(Object.entries(avail).map(([k, v]) => [k, 114 - v.length])),
    audioOnlyOtherVoice,
    audioOnlyBad: only.filter((x) => !x.ok).length,
    juzChecked: juz.length,
    juzHttpFailures: juz.filter((x) => x.status !== 200).map((x) => `${x.kind} ${x.r || ""} ${x.j ? "j" + x.j : ""}${x.s ? "s" + x.s : ""} ${x.status}`),
  };
  fs.writeFileSync(path.join(OUT, "audio-sources.json"), JSON.stringify({ summary, sync, only, juz }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
})();
