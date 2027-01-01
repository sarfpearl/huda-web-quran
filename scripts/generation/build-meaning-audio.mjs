// ─────────────────────────────────────────────────────────────────────────
//  Meaning audio generator (Gemini TTS)
//
//  One MP3 per ayah: its meaning — textEnglish / textTamil from
//  public/data/quran-verses/<surah>.json, word for word — read by a Gemini
//  voice (Cruz = male, Lora = female). The app plays it after the ayah
//  (src/lib/data/meaningAudio.ts).
//
//    assets/audio/meaning/v1/<voice>/<lang>/<SSS><AAA>.mp3   (git-ignored)
//    assets/audio/meaning/v1/ledger.jsonl                    (tokens per clip)
//    assets/audio/meaning/v1/batches.json                    (--batch jobs pending)
//    (assets/audio now lives in ../huda-media/1-live-copy/audio — mediaPath())
//
//  Usage (GEMINI_API_KEY in the environment — never commit it — or, in a
//  Claude Code cloud session, a Network secret for
//  generativelanguage.googleapis.com, header x-goog-api-key, no prefix: the
//  proxy adds the key to each request and the script sends a placeholder):
//    node scripts/generation/build-meaning-audio.mjs --estimate
//    node scripts/generation/build-meaning-audio.mjs --surah=1 --voice=cruz --lang=ta   # pilot
//    node scripts/generation/build-meaning-audio.mjs --surah=1-114 --voice=all --lang=all
//    node scripts/generation/build-meaning-audio.mjs --surah=78-114 --batch --max-usd=3   # half price
//    node scripts/generation/build-meaning-audio.mjs --surah=108 --voice=cruz --lang=fa --out=/tmp/meaning-pilot
//    node scripts/generation/build-meaning-audio.mjs --manifest   # after the upload
//  then: node scripts/tools/upload-to-r2.mjs --category=audio-meaning --execute
//  and:  node scripts/generation/build-meaning-stops.mjs   # where each reciter's ayah ends
//
//  Flags:
//    --surah=N | N-M      Surahs (default 1-114)
//    --voice=cruz|lora|all, --lang=en|ta|all   (default all; all = en,ta)
//    --lang=hi,id,ur,bn   the app's translation text for those languages
//                         (quran-translations/<lang>/) as spoken — honorifics
//                         read in full, see spokenText in
//                         scripts/lib/meaning-text.mjs; male only, so with
//                         --voice=cruz
//    --lang=<pilot>       pilot languages (fa, tr, ha, fr, ps, ms, uz, sw,
//                         ku, az, sd, so, yo, ru, kk, ug, zh, ml, am, tg, gu):
//                         male only (--voice=cruz), requires --out=<folder>
//                         except with --estimate; skipped by --lang=all,
//                         --manifest, --clean-report and --istiadhah
//    --out=<folder>       write clips, parts, ledger.jsonl and batches.json
//                         here instead of the live copy (required for pilot
//                         languages)
//    --clean-report       print every ayah text cleanText still changes (0 now
//                         the shown text is fixed) and the honorifics read in
//                         full, per language; no API calls
//    --concurrency=N      requests at once (default 4)
//    --max-usd=N          stop starting new clips once this run has spent $N
//                         (default 2 — raise it for a big run; see --estimate)
//    --estimate           characters, hours of audio and cost; no API calls
//    --batch              Gemini Batch API: half the price, results within 24 h
//                         (usually minutes). Clips go up in jobs of
//                         --batch-size (default 100); the jobs are kept in
//                         batches.json, so a run stopped while waiting picks
//                         them up again (run the same command). --no-wait
//                         submits and exits; --max-usd counts the estimate of
//                         each job before it is sent.
//    --split=N            read a meaning longer than N characters in pieces
//                         (sentences, then clauses) and join them with a short
//                         pause: Gemini returns no audio ("OTHER") for most
//                         long ones. The pieces wait in parts/ until all are
//                         back. Use it to retry the clips a run couldn't make
//                         (e.g. --split=200).
//    --istiadhah          Al-Fatihah's Isti'adhah instead of ayahs (not an
//                         ayah: CANONICAL_ISTIADHAH in src/lib/data/quranVerses.ts),
//                         as "ayah 0" of Surah 1 → 001000.mp3
//    --manifest           write src/lib/data/meaningAudioManifest.json: the
//                         Surahs with every ayah's clip on disk (upload first),
//                         and the voices / languages with the Isti'adhah's clip
//
//  Env: GEMINI_TTS_MODEL (default gemini-3.8-flash-tts); MEANING_VOICE_CRUZ /
//  MEANING_VOICE_LORA — the API's voice names (AI Studio → "Get code" shows
//  them; default "Cruz" / "Lora").
//
//  It RESUMES: clips already on disk are skipped. A clip far shorter or
//  longer than its text should take is flagged "check" in the ledger (a
//  skipped or repeated phrase) — listen to those, delete and re-run.
// ─────────────────────────────────────────────────────────────────────────

import { GoogleGenAI } from "@google/genai";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { appendFile, mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { HONORIFICS, cleanText, spokenText } from "../lib/meaning-text.mjs";
import { mediaPath } from "../lib/paths.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const VERSION = 1;
const MANIFEST = path.join(ROOT, "src/lib/data/meaningAudioManifest.json");
const MODEL = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";

const VOICES = {
  cruz: process.env.MEANING_VOICE_CRUZ || "Cruz",
  lora: process.env.MEANING_VOICE_LORA || "Lora",
};
const LANGS = {
  // Measured on the Surah 1 and 108 clips (both voices): ~12.7 and ~12.2.
  en: { field: "textEnglish", name: "English", charsPerSecond: 12.7 },
  ta: { field: "textTamil", name: "Tamil", charsPerSecond: 12.2 },
  // hi/id/ur/bn speeds measured on the Cruz pilot (Surah 1 + 108 + Isti'adhah, 2026-12-11).
  // Newer languages: the text the app shows for that translation
  // (public/data/quran-translations/<lang>/<surah>.json, one string per ayah),
  // as spoken (spokenText: honorifics in full). Male voice (Cruz) only — owner
  // 2026-12-11. Not part of --lang=all (which stays en + ta) nor of --manifest
  // until the app plays them: name them, e.g. --lang=hi,ur --voice=cruz.
  hi: { translation: true, maleOnly: true, name: "Hindi", charsPerSecond: 13.9 },
  id: { translation: true, maleOnly: true, name: "Indonesian", charsPerSecond: 14.4 },
  ur: { translation: true, maleOnly: true, name: "Urdu", charsPerSecond: 11.9 },
  bn: { translation: true, maleOnly: true, name: "Bengali", charsPerSecond: 13 },
  // Pilot languages: charsPerSecond values below are guesses, not measured.
  // Never written to the live copy (requires --out=<folder>); skipped by
  // --lang=all, --manifest, --clean-report and --istiadhah.
  fa: { translation: true, maleOnly: true, pilot: true, name: "Persian", charsPerSecond: 13 },
  tr: { translation: true, maleOnly: true, pilot: true, name: "Turkish", charsPerSecond: 13 },
  ha: { translation: true, maleOnly: true, pilot: true, name: "Hausa", charsPerSecond: 13 },
  fr: { translation: true, maleOnly: true, pilot: true, name: "French", charsPerSecond: 13 },
  ps: { translation: true, maleOnly: true, pilot: true, name: "Pashto", charsPerSecond: 13 },
  ms: { translation: true, maleOnly: true, pilot: true, name: "Malay", charsPerSecond: 13 },
  uz: { translation: true, maleOnly: true, pilot: true, name: "Uzbek", charsPerSecond: 13 },
  sw: { translation: true, maleOnly: true, pilot: true, name: "Swahili", charsPerSecond: 13 },
  ku: { translation: true, maleOnly: true, pilot: true, name: "Central Kurdish", charsPerSecond: 13 },
  az: { translation: true, maleOnly: true, pilot: true, name: "Azerbaijani", charsPerSecond: 13 },
  sd: { translation: true, maleOnly: true, pilot: true, name: "Sindhi", charsPerSecond: 13 },
  so: { translation: true, maleOnly: true, pilot: true, name: "Somali", charsPerSecond: 13 },
  yo: { translation: true, maleOnly: true, pilot: true, name: "Yoruba", charsPerSecond: 13 },
  ru: { translation: true, maleOnly: true, pilot: true, name: "Russian", charsPerSecond: 13 },
  kk: { translation: true, maleOnly: true, pilot: true, name: "Kazakh", charsPerSecond: 13 },
  ug: { translation: true, maleOnly: true, pilot: true, name: "Uyghur", charsPerSecond: 13 },
  zh: { translation: true, maleOnly: true, pilot: true, name: "Chinese", charsPerSecond: 4.5 },
  ml: { translation: true, maleOnly: true, pilot: true, name: "Malayalam", charsPerSecond: 13 },
  am: { translation: true, maleOnly: true, pilot: true, name: "Amharic", charsPerSecond: 9 },
  tg: { translation: true, maleOnly: true, pilot: true, name: "Tajik", charsPerSecond: 13 },
  gu: { translation: true, maleOnly: true, pilot: true, name: "Gujarati", charsPerSecond: 13 },
};
const ORIGINAL_LANGS = ["en", "ta"];

/**
 * The Isti'adhah's meaning for the translation languages (CANONICAL_ISTIADHAH
 * in quranVerses.ts has English + Tamil only): src/lib/data/istiadhahMeanings.json,
 * the same line the screen shows (translations.ts) and the aligners time.
 * Worded like each translation's own 16:98 ("…seek refuge in Allah from Satan, the accursed").
 */
const ISTIADHAH_MEANINGS = JSON.parse(readFileSync(path.join(ROOT, "src/lib/data/istiadhahMeanings.json"), "utf8"));

// Gemini 3.8 Flash TTS list prices (USD per 1M tokens) as of 2026-10 —
// recheck on Google's pricing page; they double on 2027-01-01.
const PRICE = { input: 0.5, audio: 9 };
const BATCH_DISCOUNT = 0.5; // the Batch API's price, of the above
const AUDIO_TOKENS_PER_SECOND = 25;
const USD_TO_INR = 97;
const GST = 1.18; // 18% GST on top of Google's bill

// ── args ───────────────────────────────────────────────────────────────────
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const s = a.replace(/^--/, "");
    const i = s.indexOf("=");
    return i === -1 ? [s, true] : [s.slice(0, i), s.slice(i + 1)];
  })
);
if ("out" in args && (args.out === true || !String(args.out).trim()))
  fail("--out needs a folder path (e.g. --out=/tmp/meaning-pilot).");
const OUT_ROOT = "out" in args
  ? path.resolve(String(args.out))
  : path.join(mediaPath("assets/audio/meaning"), `v${VERSION}`);
const LEDGER = path.join(OUT_ROOT, "ledger.jsonl");
const BATCHES = path.join(OUT_ROOT, "batches.json");
const pick = (value, all) => (!value || value === "all" ? all : String(value).split(","));
const voices = pick(args.voice, Object.keys(VOICES));
const langs = pick(args.lang, ORIGINAL_LANGS);
for (const v of voices) if (!VOICES[v]) fail(`Unknown voice "${v}" (cruz, lora, all).`);
for (const l of langs) if (!LANGS[l]) fail(`Unknown language "${l}" (${Object.keys(LANGS).join(", ")}, all = en,ta).`);
const maleOnly = langs.filter((l) => LANGS[l].maleOnly);
if (maleOnly.length && voices.some((v) => v !== "cruz"))
  fail(`${maleOnly.join(", ")}: male voice only — use --voice=cruz.`);
const pilotLangs = langs.filter((l) => LANGS[l].pilot);
if (args.manifest && "out" in args)
  fail("--manifest cannot be used with --out (it would overwrite the app's real manifest from a test folder).");
if (pilotLangs.length && !("out" in args) && !args.estimate)
  fail(`${pilotLangs.join(", ")}: pilot language(s) require --out=<folder> so they never write to the live copy.`);
if (pilotLangs.length && !args.estimate) {
  const realPathWithMissing = (p) => {
    let cur = path.resolve(p);
    const missing = [];
    while (!existsSync(cur)) {
      const parent = path.dirname(cur);
      if (parent === cur) break;
      missing.unshift(path.basename(cur));
      cur = parent;
    }
    const base = existsSync(cur) ? realpathSync.native(cur) : cur;
    return path.join(base, ...missing);
  };
  const liveAudio = path.resolve(mediaPath("assets/audio"));
  const rel = path.relative(
    realPathWithMissing(liveAudio).toLowerCase(),
    realPathWithMissing(OUT_ROOT).toLowerCase()
  );
  if (rel === "" || (rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel)))
    fail(`${pilotLangs.join(", ")}: --out cannot be inside the live audio folder (${liveAudio}).`);
}
if (pilotLangs.length && args.istiadhah)
  fail(`${pilotLangs.join(", ")}: --istiadhah is not supported for pilot language(s) (no Isti'adhah meaning yet).`);
const [fromSurah, toSurah] = String(args.istiadhah ? 1 : args.surah ?? "1-114").split("-").map(Number);
const surahs = range(fromSurah, Number.isFinite(toSurah) ? toSurah : fromSurah);
if (!surahs.length || surahs[0] < 1 || surahs.at(-1) > 114) fail(`Bad --surah "${args.surah}".`);
const concurrency = Math.max(1, Number(args.concurrency ?? 4));
const maxUsd = Number(args["max-usd"] ?? 2);
if (!Number.isFinite(maxUsd) || maxUsd <= 0) fail(`Bad --max-usd "${args["max-usd"]}" — give a number of dollars above 0.`);

function fail(msg) {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
}
function range(a, b) {
  return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
}
const pad3 = (n) => String(n).padStart(3, "0");
const clipPath = (voice, lang, s, a) => path.join(OUT_ROOT, voice, lang, `${pad3(s)}${pad3(a)}.mp3`);
// A --split piece's samples (raw 16-bit PCM at PART_RATE) until the clip is joined.
const partPath = (voice, lang, s, a, i) => path.join(OUT_ROOT, "parts", voice, lang, `${pad3(s)}${pad3(a)}.${i}.pcm`);
const PART_RATE = 24000;
const PART_GAP_SECONDS = 0.35;
const splitAt = args.split === true ? 200 : Number(args.split) || 0;

/** Pieces of at most `max` characters: whole sentences where they fit, then clauses, then words. */
function splitText(text, max) {
  const pack = (bits, sep, limit = max) => {
    const out = [];
    for (const bit of bits) {
      if (out.length && (out.at(-1) + sep + bit).length <= limit) out[out.length - 1] += sep + bit;
      else out.push(bit);
    }
    return out;
  };
  // Mid-sentence, cut into even pieces rather than a full one and a scrap.
  const byWords = (t) => (t.length <= max ? [t] : pack(t.split(/\s+/), " ", Math.ceil(t.length / Math.ceil(t.length / max)) + 15));
  const byClauses = (t) => (t.length <= max ? [t] : pack(t.split(/(?<=[,;:])\s+|\s+(?=[-–—]\s)/).flatMap(byWords), " "));
  return pack(text.split(/(?<=[.!?]["”’)\]]*)\s+/).flatMap(byClauses), " ");
}

/** The Isti'adhah's meaning, as shown on screen (CANONICAL_ISTIADHAH), as ayah 0. */
function istiadhah() {
  const src = readFileSync(path.join(ROOT, "src/lib/data/quranVerses.ts"), "utf8");
  const block = /CANONICAL_ISTIADHAH = \{([\s\S]*?)\n\};/.exec(src)?.[1] ?? "";
  const field = (name) => /"(.*)"/.exec(new RegExp(`${name}:.*`).exec(block)?.[0] ?? "")?.[1];
  const v = { ayahNumber: 0, textEnglish: field("textEnglish"), textTamil: field("textTamil") };
  if (!v.textEnglish || !v.textTamil) fail("CANONICAL_ISTIADHAH not found in quranVerses.ts.");
  for (const lang of Object.keys(LANGS).filter((l) => LANGS[l].translation && !LANGS[l].pilot)) {
    if (!ISTIADHAH_MEANINGS[lang]) fail(`No Isti'adhah meaning for ${lang} in src/lib/data/istiadhahMeanings.json.`);
    v[`meaning_${lang}`] = ISTIADHAH_MEANINGS[lang];
  }
  return v;
}

const translationCache = new Map();
/** A translation language's ayah texts for a Surah as shown (one string per ayah). */
function translation(lang, surah) {
  const key = `${lang}/${surah}`;
  if (!translationCache.has(key))
    translationCache.set(key, JSON.parse(readFileSync(path.join(ROOT, "public/data/quran-translations", lang, `${surah}.json`), "utf8")));
  return translationCache.get(key);
}

/**
 * The text a clip reads: the verse's own field (en, ta: word for word) or the
 * translation as spoken (spokenText: cleaned, honorifics in full).
 */
// Read differently from the shown text, same word count (the timings stay
// shown-word for shown-word). Tamil 26:1, 28:1: the voice said "தாங்" or a
// short "த" for "தா, ஸீன்"; the owner wants a long "தா" (2026-12-14).
const SPOKEN_AS = {
  "ta/26:1": "தா... சீன்... மீம்.",
  "ta/28:1": "தா... சீன்... மீம்.",
};

function textOf(v, lang, surah) {
  const L = LANGS[lang];
  const as = SPOKEN_AS[`${lang}/${surah}:${v.ayahNumber}`];
  if (as) return as;
  if (!L.translation) return v[L.field] ?? "";
  if (v.ayahNumber === 0) return v[`meaning_${lang}`] ?? "";
  return spokenText(lang, translation(lang, surah)[v.ayahNumber - 1] ?? "", `${surah}:${v.ayahNumber}`).text;
}

function verses(surah) {
  if (args.istiadhah) return surah === 1 ? [istiadhah()] : [];
  return JSON.parse(readFileSync(path.join(ROOT, "public/data/quran-verses", `${surah}.json`), "utf8"));
}

// --clean-report: what cleanText still changes in the translation languages,
// and the honorifics read in full (no API calls).
if (args["clean-report"]) {
  const report = {};
  for (const lang of Object.keys(LANGS).filter((l) => LANGS[l].translation && !LANGS[l].pilot)) {
    const r = (report[lang] = { cleaned: 0, honorifics: {}, ayahs: 0, shownChars: 0, spokenChars: 0 });
    for (const s of range(1, 114))
      translation(lang, s).forEach((t, i) => {
        const c = cleanText(lang, t);
        if (c !== String(t).replace(/\s+/g, " ").trim()) {
          r.cleaned++;
          console.log(`${lang} ${s}:${i + 1}\n  - ${t}\n  + ${c}`);
        }
        // Rule by rule, as spokenText applies them (so "مریمؑ" counts once).
        const forms = [];
        let x = String(t);
        for (const [re, to] of HONORIFICS[lang]) {
          for (const m of x.matchAll(re)) forms.push(m[0].trim());
          x = x.replace(re, to(`${s}:${i + 1}`));
        }
        for (const f of forms) r.honorifics[f] = (r.honorifics[f] ?? 0) + 1;
        if (forms.length) r.ayahs++;
        r.shownChars += String(t).length;
        r.spokenChars += spokenText(lang, t, `${s}:${i + 1}`).text.length;
      });
  }
  for (const [lang, r] of Object.entries(report))
    console.log(
      `${LANGS[lang].name.padEnd(10)} cleanText changes ${r.cleaned} · honorifics in ${r.ayahs} ayahs ` +
        `${JSON.stringify(r.honorifics)} · ${r.shownChars.toLocaleString()} chars shown → ${r.spokenChars.toLocaleString()} spoken`
    );
  process.exit(0);
}

// ── --estimate ─────────────────────────────────────────────────────────────
if (args.estimate) {
  let usd = 0;
  console.log(`\nSurahs ${surahs[0]}–${surahs.at(-1)} · voices ${voices.join(", ")}${args.batch ? " · Batch API (half price)" : ""}\n`);
  for (const lang of langs) {
    const chars = surahs.reduce((n, s) => n + verses(s).reduce((m, v) => m + textOf(v, lang, s).length, 0), 0);
    const seconds = chars / LANGS[lang].charsPerSecond;
    const perVoice =
      ((seconds * AUDIO_TOKENS_PER_SECOND * PRICE.audio + chars * PRICE.input) / 1e6) * (args.batch ? BATCH_DISCOUNT : 1);
    usd += perVoice * voices.length;
    console.log(
      `  ${LANGS[lang].name.padEnd(8)} ${chars.toLocaleString()} chars ≈ ${(seconds / 3600).toFixed(1)} h of audio` +
        ` → $${perVoice.toFixed(2)} (₹${Math.round(perVoice * USD_TO_INR * GST).toLocaleString()}) per voice`
    );
  }
  console.log(
    `\n  Total ≈ $${usd.toFixed(2)} (≈ ₹${Math.round(usd * USD_TO_INR * GST).toLocaleString()} with GST), + ~10% for re-takes.\n`
  );
  process.exit(0);
}

// ── --manifest ─────────────────────────────────────────────────────────────
if (args.manifest) {
  const out = { version: VERSION, surahs: {}, istiadhah: undefined };
  for (const voice of Object.keys(VOICES)) {
    out.surahs[voice] = {};
    for (const lang of ORIGINAL_LANGS) {
      const dir = path.join(OUT_ROOT, voice, lang);
      const have = new Set(existsSync(dir) ? await readdir(dir) : []);
      out.surahs[voice][lang] = range(1, 114).filter((s) =>
        verses(s).every((v) => have.has(`${pad3(s)}${pad3(v.ayahNumber)}.mp3`))
      );
      if (have.has("001000.mp3")) ((out.istiadhah ??= {})[voice] ??= []).push(lang);
    }
  }
  await writeFile(MANIFEST, JSON.stringify(out, null, 2) + "\n");
  for (const [voice, ls] of Object.entries(out.surahs))
    for (const [lang, list] of Object.entries(ls)) console.log(`  ${voice}/${lang}: ${list.length} Surahs`);
  console.log(`\n✅ Wrote ${path.relative(ROOT, MANIFEST)} — upload the clips before deploying it.\n`);
  process.exit(0);
}

// ── generate ───────────────────────────────────────────────────────────────
// No key here: the cloud session's proxy adds the real one (see Usage).
const API_KEY = process.env.GEMINI_API_KEY || "proxy-injected";
const ai = new GoogleGenAI({ apiKey: API_KEY });

// The verse text alone: the TTS model read any style direction aloud along
// with it (a paragraph, and even a one-line "Say in a calm voice: …").
const prompt = (text) => text;

/** 16-bit PCM (see toPcm) → mono MP3 (48 kbps, small and clear for speech). */
function encodeMp3(pcm, sampleRate, outFile) {
  return new Promise((resolve, reject) => {
    const ff = spawn("ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-y",
      "-f", "s16le", "-ar", String(sampleRate), "-ac", "1", "-i", "pipe:0",
      "-codec:a", "libmp3lame", "-b:a", "48k", outFile,
    ]);
    let err = "";
    ff.stderr.on("data", (d) => (err += d));
    ff.on("error", reject);
    ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg: ${err.trim()}`))));
    ff.stdin.end(pcm);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Gemini sends either raw 16-bit PCM ("audio/L16;rate=24000") or a whole WAV
 * file ("audio/wav") whose trailing C2PA chunk — read as samples — plays as
 * ~0.3 s of loud noise. Return just the samples and their rate.
 */
function toPcm(buf, mimeType = "") {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return { pcm: buf, rate: Number(/rate=(\d+)/.exec(mimeType)?.[1] ?? 24000) };
  }
  let rate = 24000;
  for (let o = 12; o + 8 <= buf.length; ) {
    const id = buf.toString("ascii", o, o + 4);
    const size = buf.readUInt32LE(o + 4);
    if (id === "fmt ") {
      if (buf.readUInt16LE(o + 8) !== 1 || buf.readUInt16LE(o + 10) !== 1 || buf.readUInt16LE(o + 22) !== 16)
        throw new Error("WAV is not 16-bit mono PCM");
      rate = buf.readUInt32LE(o + 12);
    }
    if (id === "data") return { pcm: buf.subarray(o + 8, o + 8 + size), rate };
    o += 8 + size + (size & 1);
  }
  throw new Error("WAV has no data chunk");
}

/** One clip's request (the same for a direct call and a batch job). */
const request = (voice, text) => ({
  contents: [{ role: "user", parts: [{ text: prompt(text) }] }],
  config: {
    responseModalities: ["AUDIO"],
    // Lower than the default: the same calm reading on every ayah.
    temperature: 0.5,
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES[voice] } } },
  },
});

/** The samples of a GenerateContentResponse (direct or from a batch). */
function audioOf(res) {
  const part = res?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error(`no audio in the response (${res?.candidates?.[0]?.finishReason ?? "?"})`);
  const { pcm, rate } = toPcm(Buffer.from(part.inlineData.data, "base64"), part.inlineData.mimeType);
  return { pcm, rate, usage: res.usageMetadata ?? {} };
}

async function synthesize(voice, lang, text) {
  for (let attempt = 1; ; attempt++) {
    try {
      return audioOf(await ai.models.generateContent({ model: MODEL, ...request(voice, text) }));
    } catch (e) {
      const status = e?.status ?? e?.code;
      const msg = String(e?.message);
      // The daily request quota doesn't come back for hours, and a text that
      // got no audio twice keeps getting none: retries only spend the quota.
      if (/PerDay/.test(msg)) throw Object.assign(e, { daily: true });
      const retry = /no audio/i.test(msg)
        ? attempt < 2
        : attempt < 6 && (status === 429 || status >= 500 || /fetch failed|ECONNRESET/i.test(msg));
      if (!retry) throw e;
      await sleep(Math.min(60000, 2000 * 2 ** attempt));
    }
  }
}

const keyOf = (job) => `${job.voice}/${job.lang}/${job.s}:${job.a}${job.whole ? `#${job.part}` : ""}`;

/**
 * What to ask Gemini for one ayah's clip: the clip itself, or (--split, long
 * text) the pieces not yet on disk — each `{ ...piece, whole: clip, part: i }`.
 */
function jobsFor(voice, lang, s, v) {
  const text = textOf(v, lang, s).trim();
  const clip = { voice, lang, s, a: v.ayahNumber, text, file: clipPath(voice, lang, s, v.ayahNumber) };
  if (!splitAt || text.length <= splitAt) return [clip];
  clip.parts = splitText(text, splitAt);
  return clip.parts.map((t, i) => ({ ...clip, text: t, file: partPath(voice, lang, s, v.ayahNumber, i), whole: clip, part: i }));
}

/** Saves a response: a clip's MP3, or a piece — and the clip once all its pieces are in. */
async function saveResult(job, res, batch = false) {
  if (!job.whole) return saveClip(job, res, batch);
  if (res.rate !== PART_RATE) throw new Error(`piece at ${res.rate} Hz, expected ${PART_RATE}`);
  await mkdir(path.dirname(job.file), { recursive: true });
  await writeFile(job.file, res.pcm);
  audioTokens += res.usage.candidatesTokenCount ?? 0;
  inputTokens += res.usage.promptTokenCount ?? 0;
  await joinParts(job.whole, batch);
}

/** Writes a --split clip from its pieces once every piece is on disk. */
async function joinParts(clip, batch = false) {
  const files = clip.parts.map((_, i) => partPath(clip.voice, clip.lang, clip.s, clip.a, i));
  if (existsSync(clip.file) || !files.every((f) => existsSync(f))) return;
  const gap = Buffer.alloc(Math.round(PART_RATE * PART_GAP_SECONDS) * 2);
  const pcms = await Promise.all(files.map((f) => readFile(f)));
  await saveClip(clip, { pcm: Buffer.concat(pcms.flatMap((p, i) => (i ? [gap, p] : [p]))), rate: PART_RATE, usage: {} }, batch);
  await Promise.all(files.map((f) => unlink(f)));
}

/** Writes a clip's MP3 and its ledger line. */
async function saveClip(job, { pcm, rate, usage }, batch = false) {
  await mkdir(path.dirname(job.file), { recursive: true });
  const tmp = `${job.file}.part.mp3`;
  await encodeMp3(pcm, rate, tmp);
  await rename(tmp, job.file);
  const seconds = pcm.length / 2 / rate;
  const expected = job.text.length / LANGS[job.lang].charsPerSecond;
  const check = seconds < expected * 0.5 || seconds > expected * 2;
  audioTokens += usage.candidatesTokenCount ?? 0;
  inputTokens += usage.promptTokenCount ?? 0;
  await appendFile(
    LEDGER,
    JSON.stringify({
      key: keyOf(job), seconds: Number(seconds.toFixed(2)), expected: Number(expected.toFixed(1)), check,
      inputTokens: usage.promptTokenCount, audioTokens: usage.candidatesTokenCount, ...(batch && { batch: true }),
      at: new Date().toISOString(),
    }) + "\n"
  );
  done++;
  if (check) console.warn(`  ⚠️  ${keyOf(job)}: ${seconds.toFixed(1)} s for ~${expected.toFixed(0)} s of text — listen to it`);
}

const jobs = [];
for (const voice of voices)
  for (const lang of langs)
    for (const s of surahs)
      for (const v of verses(s)) {
        const list = jobsFor(voice, lang, s, v);
        const clip = list[0].whole ?? list[0];
        if (!clip.text || existsSync(clip.file)) continue;
        if (clip.parts && list.every((j) => existsSync(j.file))) await joinParts(clip); // stopped before joining
        else jobs.push(...list.filter((j) => !existsSync(j.file)));
      }

console.log(`\n${MODEL} · ${jobs.length} clips to make (existing ones skipped)\n`);
let done = 0;
let failed = 0;
let audioTokens = 0;
let inputTokens = 0;
const started = Date.now();
let stopped = false;
const spentUsd = () => ((audioTokens * PRICE.audio + inputTokens * PRICE.input) / 1e6) * (args.batch ? BATCH_DISCOUNT : 1);

if (args.batch) {
  await mkdir(OUT_ROOT, { recursive: true });
  await runBatches();
  progress();
  process.exit(0);
}

async function worker() {
  while (jobs.length) {
    if (spentUsd() >= maxUsd) {
      if (!stopped) console.warn(`  ⛔ $${maxUsd} budget reached — stopping (raise --max-usd to go on).`);
      stopped = true;
      return;
    }
    const job = jobs.shift();
    try {
      await saveResult(job, await synthesize(job.voice, job.lang, job.text));
      if (done % 25 === 0) progress();
    } catch (e) {
      if (e?.daily) {
        if (!stopped) console.warn(`  ⛔ Daily request quota used up — run again after it resets (midnight Pacific).`);
        stopped = true;
        jobs.unshift(job);
        return;
      }
      failed++;
      console.error(`  ❌ ${keyOf(job)}: ${e?.message ?? e}`);
    }
  }
}

function progress() {
  const usd = spentUsd();
  const mins = ((Date.now() - started) / 60000).toFixed(1);
  console.log(`  ${done} done, ${failed} failed, ${jobs.length} left · ${mins} min · $${usd.toFixed(3)} so far`);
}

await mkdir(OUT_ROOT, { recursive: true });
await Promise.all(Array.from({ length: concurrency }, worker));
progress();
if (stopped) console.log(`\n⛔ Stopped — ${jobs.length} requests left.\n`);
else console.log(failed ? `\n⚠️  ${failed} failed — run again to retry them.\n` : "\n✅ Done.\n");

// ── --batch ────────────────────────────────────────────────────────────────
// Half price; Google runs the requests within 24 h. Each job's clips are
// listed in batches.json (by key) until their MP3s are written, so a run
// stopped while it waits picks the jobs up again, and those clips aren't
// sent twice.

function readBatches() {
  try {
    return JSON.parse(readFileSync(BATCHES, "utf8"));
  } catch {
    return [];
  }
}
function writeBatches(list) {
  return writeFile(BATCHES, JSON.stringify(list, null, 1) + "\n");
}

/** What a clip should cost in a batch (its text's expected length). */
function estimateUsd(job) {
  const seconds = job.text.length / LANGS[job.lang].charsPerSecond;
  return ((seconds * AUDIO_TOKENS_PER_SECOND * PRICE.audio + job.text.length * PRICE.input) / 1e6) * BATCH_DISCOUNT;
}

async function runBatches() {
  let pending = readBatches();
  const inFlight = new Set(pending.flatMap((b) => b.keys));
  const todo = jobs.filter((j) => !inFlight.has(keyOf(j)));
  const size = Math.max(1, Number(args["batch-size"] ?? 100));
  // Jobs still running from an earlier run count against this run's budget.
  const jobByKey = new Map(jobs.map((j) => [keyOf(j), j]));
  let committed = pending.flatMap((b) => b.keys).reduce((n, k) => n + (jobByKey.has(k) ? estimateUsd(jobByKey.get(k)) : 0), 0);
  let next = 0;
  // Sends chunks until the budget is reached or Google's concurrent-batch
  // quota (429) says to wait for running jobs; later calls go on from there.
  async function sendMore() {
    while (next < todo.length && !stopped) {
      const chunk = todo.slice(next, next + size);
      const cost = chunk.reduce((n, j) => n + estimateUsd(j), 0);
      // What results already back really cost (their tokens, as in the
      // ledger) plus the estimate of jobs still running: if clips come out
      // longer than estimated, this stops new submissions.
      const actual = spentUsd() + pending.flatMap((b) => b.keys).reduce((n, k) => n + (jobByKey.has(k) ? estimateUsd(jobByKey.get(k)) : 0), 0);
      if (Math.max(committed, actual) + cost > maxUsd) {
        console.warn(`  ⛔ $${maxUsd} budget: ${todo.length - next} clips not sent (≈ $${committed.toFixed(2)} sent, $${spentUsd().toFixed(2)} billed) — raise --max-usd to go on.`);
        stopped = true;
        break;
      }
      let job;
      try {
        job = await ai.batches.create({
          model: MODEL,
          src: chunk.map((j) => ({ ...request(j.voice, j.text), metadata: { key: keyOf(j) } })),
          config: { displayName: `meaning-${keyOf(chunk[0]).replace(/[/:]/g, "-")}-${chunk.length}` },
        });
      } catch (e) {
        // Google frees the quota a little after jobs finish, so a 429 can come
        // with nothing running too: wait and try again either way.
        if (e?.status === 429) return;
        throw e;
      }
      committed += cost;
      next += chunk.length;
      pending.push({ name: job.name, keys: chunk.map(keyOf), at: new Date().toISOString() });
      await writeBatches(pending);
      console.log(`  📤 ${job.name}: ${chunk.length} clips (≈ $${cost.toFixed(3)})`);
    }
  }
  await sendMore();
  if (args["no-wait"]) {
    jobs.splice(0, jobs.length, ...todo.slice(next));
    console.log(`\n${pending.length} job(s) pending — run the same command later to collect them.\n`);
    return;
  }

  // Every clip this run could need, by key (texts / files for the responses).
  const byKey = new Map();
  const batchKeys = [...pending.flatMap((b) => b.keys), ...todo.map(keyOf)];
  const batchLangs = new Set([...langs, ...batchKeys.map((k) => k.split("/")[1])]);
  const batchSurahs = new Set(batchKeys.map((k) => Number(k.split("/")[2].split(":")[0])));
  for (const voice of Object.keys(VOICES))
    for (const lang of Object.keys(LANGS)) {
      if (LANGS[lang].pilot && !batchLangs.has(lang)) continue;
      if (LANGS[lang].maleOnly && voice !== "cruz") continue;
      for (const s of batchSurahs)
        for (const v of verses(s)) for (const j of jobsFor(voice, lang, s, v)) byKey.set(keyOf(j), j);
    }

  const DONE = new Set(["JOB_STATE_SUCCEEDED", "JOB_STATE_FAILED", "JOB_STATE_CANCELLED", "JOB_STATE_EXPIRED", "JOB_STATE_PARTIALLY_SUCCEEDED"]);
  while (pending.length || (next < todo.length && !stopped)) {
    for (const b of [...pending]) {
      let job;
      try {
        job = await ai.batches.get({ name: b.name });
      } catch (e) {
        // A network blip or 5xx: the job is still in batches.json, look again next round.
        console.warn(`  ⚠️  ${b.name}: ${e?.message ?? e} — will look again`);
        continue;
      }
      if (!DONE.has(job.state)) continue;
      const responses = job.dest?.inlinedResponses ?? [];
      for (const [i, r] of responses.entries()) {
        const key = r.metadata?.key ?? b.keys[i];
        const clip = byKey.get(key);
        try {
          if (r.error) throw new Error(r.error.message ?? JSON.stringify(r.error));
          if (!clip) throw new Error("unknown clip");
          await saveResult(clip, audioOf(r.response), true);
        } catch (e) {
          failed++;
          console.error(`  ❌ ${key}: ${e?.message ?? e}`);
        }
      }
      if (job.state !== "JOB_STATE_SUCCEEDED") console.warn(`  ⚠️  ${b.name}: ${job.state} ${job.error?.message ?? ""}`);
      pending = pending.filter((p) => p !== b);
      await writeBatches(pending);
      console.log(`  📥 ${b.name}: ${responses.length} of ${b.keys.length} back · $${spentUsd().toFixed(3)} so far`);
    }
    await sendMore();
    if (pending.length || (next < todo.length && !stopped)) {
      process.stdout.write(`  … ${pending.length} job(s) running (${((Date.now() - started) / 60000).toFixed(0)} min)\r`);
      await sleep(30000);
    }
  }
  // What's left for a later run (the progress line counts these).
  jobs.splice(0, jobs.length, ...todo.slice(next));
  console.log(failed ? `\n⚠️  ${failed} failed — run again to retry them.\n` : "\n✅ Done.\n");
}
