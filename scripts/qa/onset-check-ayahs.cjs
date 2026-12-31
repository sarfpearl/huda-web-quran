#!/usr/bin/env node
/**
 * Check whether stored word timings for specific ayahs sit on the voice in the
 * cached 20 ms energy envelope ($QA_CACHE/env/<reciter>_<surah>.i8).
 *
 * Reuses scripts/qa/lib/acoustic.cjs (FR, loadEnvelope, alignment).
 * Copies onsetOffset from scripts/qa/verify-ayah-repairs.cjs (not exported
 * there), clamping the scan to [0, E.dur) and using an integer frame count so
 * 10 × 0.02 s is exactly 0.20 s without floating-point drift.
 *
 * Usage:
 *   node scripts/qa/onset-check-ayahs.cjs shuraim/57:7 shatri/10:42 [--json=FILE]
 *
 * Read-only: no network access, no writes other than --json=FILE.
 */
const fs = require("fs");
const path = require("path");
const A = require("./lib/acoustic.cjs");

const ROOT = path.resolve(__dirname, "../..");
const CACHE = process.env.QA_CACHE || path.join(ROOT, ".qa-cache");
const ENV_DIR = path.join(CACHE, "env");
const TIMINGS_DIR = path.join(ROOT, "public/data/quran-timings");

const MIN_PAUSE_SEC = 0.2;
const MIN_PAUSE_FRAMES = Math.round(MIN_PAUSE_SEC / A.FR);
const ONSET_WINDOW_SEC = 1.5;
const LEVEL_WINDOW_SEC = 0.15;
const DIP_RANGE_SEC = 2.0;

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

/**
 * Copied from scripts/qa/verify-ayah-repairs.cjs (onsetOffset, not exported).
 * Finds the voice onset after the quiet run (>= 0.2 s) nearest to t (±1.5 s).
 * Returns { voiceOnsetSec, onsetSec } where onsetSec = t - voiceOnsetSec,
 * or { voiceOnsetSec: null, onsetSec: null } when recited straight on.
 */
function findNearestOnset(E, t) {
  const thr = E.floor + 0.35 * (E.voiced - E.floor);
  const fStart = Math.max(0, Math.floor((t - ONSET_WINDOW_SEC) / A.FR));
  const fEnd = Math.min(E.db.length, Math.ceil((t + ONSET_WINDOW_SEC) / A.FR));
  let best = null;
  let bestOnset = null;
  let quietFrames = 0;

  for (let f = fStart; f < fEnd; f++) {
    const x = f * A.FR;
    if (E.mean(x, A.FR) < thr) {
      quietFrames += 1;
    } else {
      if (quietFrames >= MIN_PAUSE_FRAMES) {
        const diff = t - x;
        if (best === null || Math.abs(diff) < Math.abs(best)) {
          best = diff;
          bestOnset = x;
        }
      }
      quietFrames = 0;
    }
  }

  if (best === null) return { voiceOnsetSec: null, onsetSec: null };
  return {
    voiceOnsetSec: +bestOnset.toFixed(2),
    onsetSec: +best.toFixed(2),
  };
}

/** Maximum dB value in an Int8Array without spreading onto the call stack. */
function maxEnvelopeDb(db) {
  let max = -128;
  for (let i = 0; i < db.length; i++) {
    if (db[i] > max) max = db[i];
  }
  return max;
}

/**
 * Mean envelope level over frames [i0, i1).
 * The .i8 file stores round(10 * log10(meanSquare + 1e-10)) in [-127, 0] dB
 * (written by scripts/qa/voice-match.cjs), so 10^((dB - maxDb) / 10) maps
 * each frame to linear energy in [0, 1] relative to the Surah's peak frame.
 */
function windowLevel(db, maxDb, i0, i1) {
  const a = Math.max(0, i0);
  const b = Math.min(db.length, i1);
  if (b <= a) return { norm: null, db: null };
  let linSum = 0;
  let dbSum = 0;
  for (let i = a; i < b; i++) {
    linSum += Math.pow(10, (db[i] - maxDb) / 10);
    dbSum += db[i];
  }
  const n = b - a;
  return {
    norm: +(linSum / n).toFixed(4),
    db: +(dbSum / n).toFixed(1),
  };
}

function parseArgs(argv) {
  const targets = [];
  let jsonFile = null;

  for (const arg of argv) {
    if (arg.startsWith("--json=")) {
      const v = arg.slice("--json=".length).trim();
      if (!v) fail("--json=FILE requires a file path.");
      jsonFile = v;
      continue;
    }
    if (arg.startsWith("--")) {
      fail(`Unknown flag: ${arg}`);
    }
    const m = arg.match(/^([a-z0-9_-]+)\/(\d+):(\d+)$/i);
    if (!m) {
      fail(`Invalid target "${arg}". Expected format: reciter/surah:ayah (e.g. shuraim/57:7).`);
    }
    const reciter = m[1];
    const surah = Number(m[2]);
    const ayah = Number(m[3]);
    if (!Number.isInteger(surah) || surah < 1 || surah > 114) {
      fail(`Invalid surah number in "${arg}". Must be 1..114.`);
    }
    if (!Number.isInteger(ayah) || ayah < 1) {
      fail(`Invalid ayah number in "${arg}". Must be >= 1.`);
    }
    targets.push({ reciter, surah, ayah, key: `${reciter}/${surah}:${ayah}` });
  }

  if (!targets.length) {
    fail("Usage: node scripts/qa/onset-check-ayahs.cjs <reciter/surah:ayah>... [--json=FILE]");
  }
  return { targets, jsonFile };
}

function main() {
  const { targets, jsonFile } = parseArgs(process.argv.slice(2));

  const streamCache = new Map();
  function loadStream(reciter, surah) {
    const k = `${reciter}/${surah}`;
    if (streamCache.has(k)) return streamCache.get(k);

    const timingPath = path.join(TIMINGS_DIR, reciter, `${surah}.json`);
    if (!fs.existsSync(timingPath)) {
      fail(`Timing file missing: ${timingPath}`);
    }
    const data = JSON.parse(fs.readFileSync(timingPath, "utf8"));
    if (!Array.isArray(data.verseTimings)) {
      fail(`Timing file has no verseTimings array: ${timingPath}`);
    }

    const envPath = path.join(ENV_DIR, `${reciter}_${surah}.i8`);
    const E = A.loadEnvelope(ENV_DIR, reciter, surah);
    if (!E) {
      fail(`Envelope file missing: ${envPath} (QA_CACHE=${CACHE})`);
    }
    if (!E.db.length) {
      fail(`Envelope file is empty: ${envPath}`);
    }

    const byAyah = new Map(data.verseTimings.map((v) => [v.ayahNumber, v]));
    const maxDb = maxEnvelopeDb(E.db);
    const entry = { data, byAyah, E, maxDb };
    streamCache.set(k, entry);
    return entry;
  }

  const targetKeys = new Set(targets.map((t) => t.key));
  const seenKeys = new Set();
  const rows = [];

  for (const t of targets) {
    const { byAyah, E, maxDb } = loadStream(t.reciter, t.surah);
    if (!byAyah.has(t.ayah)) {
      fail(`Ayah ${t.ayah} not found in ${t.reciter}/${t.surah}.json`);
    }

    for (const ayah of [t.ayah - 1, t.ayah, t.ayah + 1]) {
      if (ayah < 1) continue;
      const v = byAyah.get(ayah);
      if (!v) continue;
      const id = `${t.reciter}/${t.surah}:${ayah}`;
      if (seenKeys.has(id)) continue;
      seenKeys.add(id);

      const segs = Array.isArray(v.segments) ? v.segments : [];
      const firstStartSec = segs.length ? +segs[0].startSec.toFixed(3) : null;
      const boundaries = segs.map((x) => x.startSec);
      const validBoundaryCount = boundaries.filter((x) => x > 0.3 && x < E.dur - 0.3).length;

      const onset = firstStartSec !== null
        ? findNearestOnset(E, firstStartSec)
        : { voiceOnsetSec: null, onsetSec: null };

      // Reuse acoustic.cjs alignment() directly (range ±2.0 s, step FR = 0.02 s).
      const al = A.alignment(E, boundaries, DIP_RANGE_SEC);

      let before = { norm: null, db: null };
      let after = { norm: null, db: null };
      if (firstStartSec !== null) {
        const splitIdx = Math.floor(firstStartSec / A.FR);
        const beforeStartIdx = Math.floor((firstStartSec - LEVEL_WINDOW_SEC) / A.FR);
        const afterEndIdx = Math.ceil((firstStartSec + LEVEL_WINDOW_SEC) / A.FR);
        before = windowLevel(E.db, maxDb, beforeStartIdx, splitIdx);
        after = windowLevel(E.db, maxDb, splitIdx, afterEndIdx);
      }

      rows.push({
        id,
        reciter: t.reciter,
        surah: t.surah,
        ayah,
        isTarget: targetKeys.has(id),
        misaligned: Boolean(v.misaligned),
        misalignedReason: v.misaligned || null,
        segments: segs.length,
        firstStartSec,
        voiceOnsetSec: onset.voiceOnsetSec,
        onsetSec: onset.onsetSec,
        n: al ? al.n : validBoundaryCount,
        z0: al ? al.z0 : null,
        bestShift: al ? al.bestShift : null,
        zBest: al ? al.zBest : null,
        levelBefore01: before.norm,
        levelAfter01: after.norm,
        levelBeforeDb: before.db,
        levelAfterDb: after.db,
        surahMaxDb: maxDb,
        surahFloorDb: E.floor,
        surahVoicedDb: E.voiced,
      });
    }
  }

  const fmt = (v, digits = 2) => (v === null || v === undefined ? "-" : typeof v === "number" ? v.toFixed(digits) : String(v));
  const cols = [
    ["ayah", 16, (r) => `${r.isTarget ? "*" : " "}${r.id}`],
    ["mis", 3, (r) => (r.misaligned ? "y" : "n")],
    ["segs", 4, (r) => String(r.segments)],
    ["first", 8, (r) => fmt(r.firstStartSec, 3)],
    ["onset", 8, (r) => fmt(r.voiceOnsetSec, 2)],
    ["off", 6, (r) => (r.onsetSec === null ? "-" : (r.onsetSec >= 0 ? "+" : "") + r.onsetSec.toFixed(2))],
    ["n", 3, (r) => String(r.n)],
    ["z0", 6, (r) => fmt(r.z0, 2)],
    ["best", 6, (r) => (r.bestShift === null ? "-" : (r.bestShift >= 0 ? "+" : "") + r.bestShift.toFixed(2))],
    ["zBest", 6, (r) => fmt(r.zBest, 2)],
    ["pre01", 7, (r) => fmt(r.levelBefore01, 4)],
    ["post01", 7, (r) => fmt(r.levelAfter01, 4)],
  ];

  const header = cols.map(([name, w]) => name.padEnd(w)).join(" ");
  console.log(header);
  console.log("-".repeat(header.length));
  for (const r of rows) {
    console.log(cols.map(([, w, fn]) => fn(r).padEnd(w)).join(" "));
  }
  console.log("");
  console.log("* = requested target ayah; neighbours shown without * (deduplicated).");
  console.log("off = firstStartSec - voiceOnsetSec (s); '-' = no >=0.2s pause within ±1.5s.");
  console.log("z0 / best / zBest = acoustic.cjs alignment() dip z-score in -2.0..+2.0 s (step 0.02 s; '-' if n < 8).");
  console.log("pre01 / post01 = mean linear energy (0..1 of Surah max frame) in 0.15 s before / after firstStartSec.");

  if (jsonFile) {
    const outPath = path.resolve(jsonFile);
    const outDir = path.dirname(outPath);
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(rows, null, 2) + "\n", "utf8");
    console.log(`Wrote JSON: ${outPath}`);
  }
}

main();
