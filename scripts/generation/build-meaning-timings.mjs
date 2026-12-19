#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────
//  Meaning audio word-timings generator (Forced Alignment)
//
//  For every ayah that HAS meaning audio per src/lib/data/meaningAudioManifest.json,
//  aligns the clip to its exact translation text from public/data/quran-verses/<surah>.json
//  (en/ta) or public/data/quran-translations/<lang>/<surah>.json (hi/id/ur/bn)
//  and emits per-word timings [word, begin, end] in compact per-surah JSON files:
//
//    public/data/meaning-timings/<voice>/<lang>/<surah>.json
//      { "<ayah>": [["word", begin, end], ...] }
//
//  Usage:
//    node scripts/generation/build-meaning-timings.mjs --estimate
//    node scripts/generation/build-meaning-timings.mjs --surah=1,112,114 --voice=cruz --lang=en,ta   # pilot
//    node scripts/generation/build-meaning-timings.mjs --surah=1,67-114 --voice=all --lang=all       # all manifest surahs
//    node scripts/generation/build-meaning-timings.mjs --force                                        # overwrite existing
//    node scripts/generation/build-meaning-timings.mjs --surah=1,108 --lang=hi,id,ur,bn --force       # new-language pilot
//  then: node scripts/qa/meaning-timings-check.mjs --surah=1,108 --lang=hi,id,ur,bn
//
//  hi/id/ur/bn (male voice Cruz only): the clip reads spokenText(lang, shown)
//  (scripts/lib/meaning-text.mjs — honorifics in full, so it can have MORE
//  words than the screen). The clip is aligned against spoken.text, then
//  foldTimings() gives one [word, begin, end] per SHOWN word, the same shape
//  as en/ta. A word-count mismatch stops the run (never written silently).
//  Their Surahs are aligned when listed in the manifest OR when every clip
//  of the Surah is on disk locally (the pilot is timed before it is listed).
//
//  Flags:
//    --surah=N | N-M | N,M   Surahs to process (default: all manifest surahs)
//    --voice=cruz|lora|all   Voices (default: all)
//    --lang=en,ta,hi,id,ur,bn|all  Languages (default all = en, ta + every new
//                            language the manifest lists)
//    --engine=aeneas|whisper Aligner (default per language: ENGINE below).
//                            aeneas = docs/meaning-word-sync-spike/aligner.py
//                            (espeak for en/ta, espeak-ng for hi/id/ur/bn);
//                            whisper = scripts/generation/align-meaning-whisper.py
//                            (mlx-whisper large-v3; $MLX_PYTHON or
//                            ../pilot-voicestudio/.venv-mlx/bin/python)
//    --out=DIR               Write timings under DIR instead of public/data/meaning-timings
//                            (engine comparisons)
//    --concurrency=N         Parallel aligner workers (default: 8 aeneas, 1 whisper)
//    --force                 Overwrite existing timings (default: resume / skip done)
//    --stale-only            Re-time only ayahs whose clip is newer than the Surah's
//                            timing file (clips remade after timing); keep the rest
//    --ayahs=N,M             With one --surah: re-time only these ayahs, keep the rest
//    --estimate              Print counts and estimated time without running
// ─────────────────────────────────────────────────────────────────────────

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import readline from "node:readline";
import { foldTimings, spokenText } from "../lib/meaning-text.mjs";
import { MEDIA_ROOT, mediaPath } from "../lib/paths.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const MANIFEST_PATH = path.join(ROOT, "src/lib/data/meaningAudioManifest.json");
const VERSES_DIR = path.join(ROOT, "public/data/quran-verses");
const TRANSLATIONS_DIR = path.join(ROOT, "public/data/quran-translations");
const LOCAL_AUDIO_DIR = mediaPath("assets/audio/meaning/v1");
const ALIGNER_PY = path.join(ROOT, "docs/meaning-word-sync-spike/aligner.py");
const WHISPER_PY = path.join(ROOT, "scripts/generation/align-meaning-whisper.py");
const R2_BASE = "https://media.hudaguidance.com";

const PYTHON_BIN =
  process.env.PYTHON ||
  (existsSync(path.join(ROOT, ".venv/bin/python"))
    ? path.join(ROOT, ".venv/bin/python")
    : "python3");
const MLX_PYTHON = process.env.MLX_PYTHON || path.resolve(MEDIA_ROOT, "../pilot-voicestudio/.venv-mlx/bin/python");

// ── CLI Args ──────────────────────────────────────────────────────────────
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));

const OUT_DIR = args.out ? path.resolve(String(args.out)) : path.join(ROOT, "public/data/meaning-timings");
const VOICES = args.voice === "cruz" ? ["cruz"] : args.voice === "lora" ? ["lora"] : ["cruz", "lora"];
const ORIGINAL_LANGS = ["en", "ta"];
// The translation languages: the app's shown text, read as spokenText; Cruz only.
const NEW_LANGS = ["hi", "id", "ur", "bn"];
const MALE_ONLY = new Set(NEW_LANGS);
// Aligner per language — chosen on the 44-clip pilot (Surah 1 + 108 + Isti'adhah,
// 2026-12-11; numbers in the PR): aeneas where its timings pass
// meaning-timings-check.mjs (collapse <= 3%), else Whisper. aeneas (espeak-ng)
// collapsed 4.6% (hi), 16.7% (ur), 2.3% (bn), 0% (id) of words and ran
// 0.14-0.19 s past every clip's end; Whisper: 0% everywhere, ends on the voice.
const ENGINE = { en: "aeneas", ta: "aeneas", hi: "whisper", id: "whisper", ur: "whisper", bn: "whisper" };
const listedNew = NEW_LANGS.filter((l) => Object.values(manifest.surahs).some((v) => v[l]?.length));
const LANGS =
  !args.lang || args.lang === "all" || args.lang === true
    ? [...ORIGINAL_LANGS, ...listedNew]
    : String(args.lang).split(",");
for (const l of LANGS)
  if (![...ORIGINAL_LANGS, ...NEW_LANGS].includes(l)) {
    console.error(`Unknown language "${l}" (${[...ORIGINAL_LANGS, ...NEW_LANGS].join(", ")}, all).`);
    process.exit(1);
  }
if (args.engine && !["aeneas", "whisper"].includes(String(args.engine))) {
  console.error(`Unknown --engine "${args.engine}" (aeneas, whisper).`);
  process.exit(1);
}
const engineFor = (lang) => (args.engine ? String(args.engine) : ENGINE[lang]);
const voicesFor = (lang) => (MALE_ONLY.has(lang) ? VOICES.filter((v) => v === "cruz") : VOICES);
const FORCE = Boolean(args.force);
const STALE_ONLY = Boolean(args["stale-only"]);
const ONLY_AYAHS = args.ayahs ? new Set(String(args.ayahs).split(",").map((x) => x.trim())) : null;

function parseSurahList() {
  if (args.surah) {
    return String(args.surah)
      .split(",")
      .flatMap((part) => {
        const [a, b] = part.split("-").map(Number);
        return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
      });
  }
  // Default: union of all manifest surahs
  const s = new Set();
  for (const v of Object.values(manifest.surahs)) {
    for (const list of Object.values(v)) {
      for (const num of list) s.add(num);
    }
  }
  return [...s].sort((a, b) => a - b);
}

const targetSurahs = parseSurahList();

function pad3(n) {
  return String(n).padStart(3, "0");
}

function loadSurahVerses(surahNum) {
  const p = path.join(VERSES_DIR, `${surahNum}.json`);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8"));
}

// ── Estimate mode ─────────────────────────────────────────────────────────
if (args.estimate) {
  console.log("=== Meaning Audio Word-Timings Estimation ===");
  console.log(`Voices: ${VOICES.join(", ")}`);
  console.log(`Languages: ${LANGS.join(", ")}`);
  console.log(`Surahs (${targetSurahs.length}): ${targetSurahs.join(", ")}`);

  let totalAyahs = 0;
  let totalClips = 0;
  for (const surah of targetSurahs) {
    const verses = loadSurahVerses(surah);
    if (!verses) continue;
    totalAyahs += verses.length;
    for (const lang of LANGS) {
      for (const voice of voicesFor(lang)) {
        if (manifest.surahs[voice]?.[lang]?.includes(surah)) {
          totalClips += verses.length;
        }
      }
    }
  }
  console.log(`Total Ayahs across selected Surahs: ${totalAyahs}`);
  console.log(`Total Meaning Audio Clips to align: ${totalClips}`);
  console.log(`Estimated time (at ~0.3s/clip, 4 workers): ~${Math.round((totalClips * 0.3) / 4)} seconds`);
  console.log(`Cost: $0.00 (Forced alignment runs locally with aeneas)`);
  process.exit(0);
}

// ── Worker Pool for Aligner ───────────────────────────────────────────────
class AlignerPool {
  constructor(size, python = PYTHON_BIN, script = ALIGNER_PY) {
    this.size = size;
    this.python = python;
    this.script = script;
    this.workers = [];
    this.freeWorkers = [];
    this.queue = [];
    this.pendingCallbacks = new Map();
    this.seq = 0;
  }

  start() {
    for (let i = 0; i < this.size; i++) {
      const proc = spawn(this.python, [this.script, "--worker"], {
        stdio: ["pipe", "pipe", "inherit"],
      });
      const worker = { id: i, proc };

      const rl = readline.createInterface({ input: proc.stdout });
      rl.on("line", (line) => {
        if (!line.trim()) return;
        try {
          const res = JSON.parse(line);
          const cb = this.pendingCallbacks.get(res.id);
          if (cb) {
            this.pendingCallbacks.delete(res.id);
            cb(null, res);
          }
        } catch (err) {
          console.error(`Worker ${i} JSON parse error:`, err, line);
        }
        this.freeWorkers.push(worker);
        this.pump();
      });

      proc.on("error", (err) => {
        console.error(`Worker ${i} error:`, err);
      });

      this.workers.push(worker);
      this.freeWorkers.push(worker);
    }
  }

  pump() {
    while (this.freeWorkers.length > 0 && this.queue.length > 0) {
      const worker = this.freeWorkers.pop();
      const task = this.queue.shift();
      this.pendingCallbacks.set(task.id, task.cb);
      worker.proc.stdin.write(JSON.stringify(task.req) + "\n");
    }
  }

  align(mp3, lang, text) {
    return new Promise((resolve, reject) => {
      const id = String(++this.seq);
      this.queue.push({
        id,
        req: { id, mp3, lang, text },
        cb: (err, res) => {
          if (err) return reject(err);
          if (res.error) return reject(new Error(res.error));
          resolve(res);
        },
      });
      this.pump();
    });
  }

  stop() {
    for (const w of this.workers) {
      try {
        w.proc.stdin.end();
      } catch {}
    }
  }
}

// ── Audio Download / Cache Helper ─────────────────────────────────────────
async function ensureLocalAudio(voice, lang, surah, ayah) {
  const filename = `${pad3(surah)}${pad3(ayah)}.mp3`;
  // Check local assets first
  const localAsset = path.join(LOCAL_AUDIO_DIR, voice, lang, filename);
  if (existsSync(localAsset)) return localAsset;

  // Temp cache directory
  const cacheDir = path.join(ROOT, "node_modules/.cache/huda-meaning-audio", voice, lang);
  await mkdir(cacheDir, { recursive: true });
  const cachedFile = path.join(cacheDir, filename);
  if (existsSync(cachedFile)) return cachedFile;

  // Fetch from R2
  const url = `${R2_BASE}/audio/meaning/v1/${voice}/${lang}/${filename}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(cachedFile, buf);
  return cachedFile;
}

// ── Main Processing Loop ──────────────────────────────────────────────────
function loadTranslation(lang, surah) {
  const p = path.join(TRANSLATIONS_DIR, lang, `${surah}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
}

/** Every clip of the Surah is in the local media folder (new languages, before they are listed). */
function allLocal(voice, lang, surah, count) {
  for (let a = 1; a <= count; a++)
    if (!existsSync(path.join(LOCAL_AUDIO_DIR, voice, lang, `${pad3(surah)}${pad3(a)}.mp3`))) return false;
  return true;
}

const ms = (x) => Math.round(x * 1000) / 1000;

/**
 * hi/id/ur/bn only (en/ta stay as aligned): nothing past the clip's end
 * (aeneas runs ~0.16 s over), and a word ends where the next begins when the
 * aligner's minimum word length made them overlap — so begins and ends never
 * go back (meaning-timings-check.mjs).
 */
function tidy(words, dur) {
  const out = words.map(([w, b, e]) => [w, b, e]);
  if (dur > 0)
    for (const x of out) {
      x[2] = Math.min(x[2], dur);
      x[1] = Math.min(x[1], x[2]);
    }
  for (let i = 1; i < out.length; i++) {
    if (out[i][1] < out[i - 1][1]) out[i][1] = out[i - 1][1];
    if (out[i][2] < out[i][1]) out[i][2] = out[i][1];
    if (out[i - 1][2] > out[i][1]) out[i - 1][2] = Math.max(out[i - 1][1], out[i][1]);
  }
  return out.map(([w, b, e]) => [w, ms(b), ms(e)]);
}

async function main() {
  console.log(`Starting meaning audio alignment...`);
  console.log(`Voices: ${VOICES.join(", ")}`);
  console.log(`Languages: ${LANGS.map((l) => `${l} (${engineFor(l)})`).join(", ")}`);
  console.log(`Surahs: ${targetSurahs.length}`);
  if (OUT_DIR !== path.join(ROOT, "public/data/meaning-timings")) console.log(`Writing to: ${OUT_DIR}`);

  // One pool per engine, started only if some language uses it.
  const pools = {};
  const poolFor = (engine) => {
    if (!pools[engine]) {
      if (engine === "whisper" && !existsSync(MLX_PYTHON)) throw new Error(`No mlx-whisper Python at ${MLX_PYTHON} — set MLX_PYTHON.`);
      pools[engine] =
        engine === "whisper"
          ? new AlignerPool(Number(args.concurrency) || 1, MLX_PYTHON, WHISPER_PY)
          : new AlignerPool(Number(args.concurrency) || 8, PYTHON_BIN, ALIGNER_PY);
      console.log(`${engine}: ${engine === "whisper" ? MLX_PYTHON : PYTHON_BIN}`);
      pools[engine].start();
    }
    return pools[engine];
  };

  let completedSurahs = 0;
  let totalWordsAligned = 0;

  try {
    for (const voice of VOICES) {
      for (const lang of LANGS) {
        if (!voicesFor(lang).includes(voice)) continue; // hi/id/ur/bn: Cruz only
        const isNew = NEW_LANGS.includes(lang);
        const outVoiceLangDir = path.join(OUT_DIR, voice, lang);
        await mkdir(outVoiceLangDir, { recursive: true });

        const manifestSurahs = new Set(manifest.surahs[voice]?.[lang] ?? []);

        for (const surah of targetSurahs) {
          const verses = loadSurahVerses(surah);
          if (!verses || verses.length === 0) continue;
          const shownTexts = isNew ? loadTranslation(lang, surah) : null;
          if (isNew && !shownTexts) continue;
          if (!manifestSurahs.has(surah) && !(isNew && allLocal(voice, lang, surah, shownTexts.length))) {
            continue; // Not in manifest for this voice/lang (nor, new languages, all on disk)
          }

          const outFile = path.join(outVoiceLangDir, `${surah}.json`);

          // Check resume
          if (!FORCE && !STALE_ONLY && !ONLY_AYAHS && existsSync(outFile)) {
            try {
              const existing = JSON.parse(readFileSync(outFile, "utf8"));
              const allPresent = verses.every((v) => existing[String(v.ayahNumber ?? v.verseNumber)]?.length > 0);
              if (allPresent) {
                // console.log(`✓ Surah ${surah} (${voice}/${lang}): already aligned (skipped)`);
                continue;
              }
            } catch {}
          }

          // --stale-only: keep every ayah whose clip is not newer than this file.
          let keep = null;
          if (STALE_ONLY || ONLY_AYAHS) {
            if (!existsSync(outFile)) continue;
            const existing = JSON.parse(readFileSync(outFile, "utf8"));
            const fileTime = statSync(outFile).mtimeMs;
            const local = (a) => path.join(LOCAL_AUDIO_DIR, voice, lang, `${pad3(surah)}${pad3(a)}.mp3`);
            keep = {};
            for (const v of verses) {
              const a = v.ayahNumber ?? v.verseNumber;
              const f = local(a);
              const newer = ONLY_AYAHS ? ONLY_AYAHS.has(String(a)) : existsSync(f) && statSync(f).mtimeMs > fileTime;
              if (!newer && existing[String(a)]?.length > 0) keep[String(a)] = existing[String(a)];
            }
            if (Object.keys(keep).length === verses.length) continue;
          }

          process.stdout.write(`Aligning Surah ${surah} (${voice}/${lang}, ${verses.length} ayahs${keep ? `, ${verses.length - Object.keys(keep).length} stale` : ""})... `);
          const t0 = performance.now();
          const pool = poolFor(engineFor(lang));

          const surahTimings = {};

          const results = await Promise.all(
            verses.map(async (v) => {
              const ayah = v.ayahNumber ?? v.verseNumber;
              if (keep && keep[String(ayah)]) return { ayah: String(ayah), words: keep[String(ayah)] };
              const text = isNew ? shownTexts[ayah - 1] : lang === "ta" ? v.textTamil : v.textEnglish;
              if (!text || !text.trim()) return null;

              const mp3Path = await ensureLocalAudio(voice, lang, surah, ayah);
              if (!isNew) {
                const aligned = await pool.align(mp3Path, lang, text);
                const words = (aligned.words || []).map(([w, b, e]) => [w, ms(b), ms(e)]);
                return { ayah: String(ayah), words };
              }
              // New languages: align what the clip reads, fold back onto the shown words.
              const spoken = spokenText(lang, text, `${surah}:${ayah}`);
              const aligned = await pool.align(mp3Path, lang, spoken.text);
              const got = aligned.words || [];
              // Whisper: share of the text's letters it heard; low = listen to that clip.
              if (typeof aligned.match === "number" && aligned.match < 0.8)
                console.warn(`\n  ⚠ ${voice}/${lang} ${surah}:${ayah}: Whisper matched only ${Math.round(aligned.match * 100)}% of the text — listen.`);
              if (got.length !== spoken.words.length)
                throw new Error(
                  `${voice}/${lang} ${surah}:${ayah}: the aligner returned ${got.length} words for ${spoken.words.length} spoken words — not written.`
                );
              const words = foldTimings(text, spoken, tidy(got, Number(aligned.dur) || 0));
              return { ayah: String(ayah), words };
            })
          );

          // Keep Al-Fatihah's Isti'adhah ("0", align-istiadhah-meaning.py): not an ayah, so not aligned here.
          // (Run that script after this one: it rewrites the file, so its bytes are Python's.)
          if (existsSync(outFile)) {
            try {
              const kept = JSON.parse(readFileSync(outFile, "utf8"))["0"];
              if (kept) surahTimings["0"] = kept;
            } catch {}
          }
          for (const item of results) {
            if (item) {
              surahTimings[item.ayah] = item.words;
              totalWordsAligned += item.words.length;
            }
          }
          writeFileSync(outFile, JSON.stringify(surahTimings), "utf8");
          const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
          console.log(`done in ${elapsed}s`);
          completedSurahs++;
        }
      }
    }
    console.log(`\n🎉 Alignment finished successfully!`);
    console.log(`Surahs processed/updated: ${completedSurahs}`);
    console.log(`Total words timed: ${totalWordsAligned}`);
  } finally {
    for (const p of Object.values(pools)) p.stop();
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
