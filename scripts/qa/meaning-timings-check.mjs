#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────
//  Meaning word-timings check — run after build-meaning-timings.mjs (and
//  align-istiadhah-meaning.py), and before a Surah is listed in
//  src/lib/data/meaningAudioManifest.json. $0, local only.
//
//  For public/data/meaning-timings/<voice>/<lang>/<surah>.json:
//    words     every ayah is there and its words are exactly the shown text's
//              (en/ta: textEnglish / textTamil of quran-verses/<s>.json;
//              hi/id/ur/bn: quran-translations/<lang>/<s>.json; Isti'adhah "0":
//              CANONICAL_ISTIADHAH / src/lib/data/istiadhahMeanings.json),
//              split on spaces — the highlight counts on it
//    order     begin <= end, begins and ends never go back
//    end       last end <= clip length + 0.1 s (clip from the local media
//              folder or the build cache; "no clip" is a warning, not a failure)
//    collapse  a word < 0.06 s long is "collapsed" (lights for no time):
//              at most 3% of a Surah's words, at most 2 at the end of an ayah
//
//  English / Tamil (timed before this check, kept byte-identical): "words"
//  and missing ayahs fail; order / end / collapse are printed as "legacy"
//  notes and don't fail (--strict makes them fail too). aeneas runs ~0.16 s
//  past the clip on en/ta; build-meaning-timings.mjs trims that for hi/id/ur/bn.
//
//  Usage:
//    node scripts/qa/meaning-timings-check.mjs --surah=1,108 --lang=hi,id,ur,bn
//    node scripts/qa/meaning-timings-check.mjs --lang=en,ta --voice=all   # whole set
//  Flags: --surah=N|N-M|N,M (default: every file there) · --lang=… (default
//  all six) · --voice=cruz|lora|all (default all; new languages are Cruz only)
//  · --dir=DIR (timings folder) · --json=FILE (per-Surah numbers) · --quiet
//  · --strict (en/ta order / end / collapse fail too)
//  Exit 1 when anything fails.
// ─────────────────────────────────────────────────────────────────────────

import { execFile } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { REPO_ROOT, mediaPath } from "../lib/paths.mjs";

const run = promisify(execFile);
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.length ? v.join("=") : true];
  })
);
const ORIGINAL = ["en", "ta"];
const NEW = ["hi", "id", "ur", "bn"];
const EPS = 0.06;
const MAX_COLLAPSE = 0.03;
const MAX_END_COLLAPSED = 2;
const END_SLACK = 0.1;

const DIR = args.dir ? path.resolve(String(args.dir)) : path.join(REPO_ROOT, "public/data/meaning-timings");
const list = (v, all) => (!v || v === true || v === "all" ? all : String(v).split(","));
const langs = list(args.lang, [...ORIGINAL, ...NEW]);
const voices = list(args.voice, ["cruz", "lora"]);
for (const l of langs) if (![...ORIGINAL, ...NEW].includes(l)) fail(`Unknown language "${l}".`);
const surahFilter = args.surah
  ? new Set(
      String(args.surah)
        .split(",")
        .flatMap((p) => {
          const [a, b] = p.split("-").map(Number);
          return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
        })
    )
  : null;

function fail(msg) {
  console.error(`\n❌ ${msg}\n`);
  process.exit(2);
}

const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const split = (t) => String(t ?? "").trim().split(/\s+/).filter(Boolean);
const pad3 = (n) => String(n).padStart(3, "0");

// The Isti'adhah lines, as shown.
const qv = readFileSync(path.join(REPO_ROOT, "src/lib/data/quranVerses.ts"), "utf8");
const block = /CANONICAL_ISTIADHAH = \{([\s\S]*?)\n\};/.exec(qv)?.[1] ?? "";
const field = (name) => /"(.*)"/.exec(new RegExp(`${name}:.*`).exec(block)?.[0] ?? "")?.[1];
const ISTIADHAH = {
  en: field("textEnglish"),
  ta: field("textTamil"),
  ...json(path.join(REPO_ROOT, "src/lib/data/istiadhahMeanings.json")),
};

function shownTexts(lang, surah) {
  if (ORIGINAL.includes(lang)) {
    const verses = json(path.join(REPO_ROOT, "public/data/quran-verses", `${surah}.json`));
    return verses.map((v) => (lang === "ta" ? v.textTamil : v.textEnglish));
  }
  return json(path.join(REPO_ROOT, "public/data/quran-translations", lang, `${surah}.json`));
}

const AUDIO_DIRS = [mediaPath("assets/audio/meaning/v1"), path.join(REPO_ROOT, "node_modules/.cache/huda-meaning-audio")];
async function clipLength(voice, lang, surah, ayah) {
  for (const d of AUDIO_DIRS) {
    const f = path.join(d, voice, lang, `${pad3(surah)}${pad3(ayah)}.mp3`);
    if (!existsSync(f)) continue;
    const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]);
    const d0 = Number(stdout.trim());
    return Number.isFinite(d0) && d0 > 0 ? d0 : null;
  }
  return null;
}

/** Problems with one ayah's timings ([] = fine) + its counts. */
function checkAyah(words, shown, length) {
  const problems = [];
  const got = words.map((w) => w[0]);
  if (got.length !== shown.length || got.some((w, i) => w !== shown[i])) {
    const at = got.findIndex((w, i) => w !== shown[i]);
    problems.push(`words: ${got.length} timed for ${shown.length} shown (first difference at ${at}: "${got[at]}" ≠ "${shown[at]}")`);
  }
  let collapsed = 0;
  for (let i = 0; i < words.length; i++) {
    const [, b, e] = words[i];
    if (!(Number.isFinite(b) && Number.isFinite(e)) || e < b) problems.push(`order: word ${i} ${b}→${e}`);
    if (i && (b < words[i - 1][1] || e < words[i - 1][2])) problems.push(`order: word ${i} goes back (${words[i - 1][1]}→${words[i - 1][2]}, then ${b}→${e})`);
    if (e - b < EPS) collapsed++;
  }
  let endCollapsed = 0;
  for (let i = words.length - 1; i >= 0 && words[i][2] - words[i][1] < EPS; i--) endCollapsed++;
  if (endCollapsed > MAX_END_COLLAPSED) problems.push(`collapse: last ${endCollapsed} words collapsed`);
  const lastEnd = words.length ? words.at(-1)[2] : 0;
  if (length !== null && lastEnd > length + END_SLACK) problems.push(`end: last word ends at ${lastEnd} s, clip is ${length.toFixed(3)} s`);
  return { problems, collapsed, endCollapsed, words: words.length, lastEnd };
}

async function main() {
  let failures = 0;
  let warnings = 0;
  let legacyNotes = 0;
  let files = 0;
  const report = [];
  for (const voice of voices) {
    for (const lang of langs) {
      if (NEW.includes(lang) && voice !== "cruz") continue;
      const dir = path.join(DIR, voice, lang);
      if (!existsSync(dir)) continue;
      const surahs = readdirSync(dir)
        .map((f) => /^(\d+)\.json$/.exec(f)?.[1])
        .filter(Boolean)
        .map(Number)
        .filter((s) => !surahFilter || surahFilter.has(s))
        .sort((a, b) => a - b);
      for (const surah of surahs) {
        files++;
        const timings = json(path.join(dir, `${surah}.json`));
        const shown = shownTexts(lang, surah);
        const ayahs = shown.map((_, i) => i + 1);
        if (surah === 1 && (timings["0"] || NEW.includes(lang))) ayahs.unshift(0);
        let words = 0;
        let collapsed = 0;
        let maxEndCollapsed = 0;
        let noClip = 0;
        const problems = [];
        const legacy = ORIGINAL.includes(lang) && !args.strict;
        const lengths = await Promise.all(ayahs.map((a) => clipLength(voice, lang, surah, a)));
        ayahs.forEach((a, k) => {
          const t = timings[String(a)];
          const text = a === 0 ? ISTIADHAH[lang] : shown[a - 1];
          if (!t) {
            problems.push(`${surah}:${a} missing`);
            return;
          }
          if (lengths[k] === null) noClip++;
          const r = checkAyah(t, split(text), lengths[k]);
          words += r.words;
          collapsed += r.collapsed;
          maxEndCollapsed = Math.max(maxEndCollapsed, r.endCollapsed);
          for (const p of r.problems) problems.push(`${surah}:${a} ${p}`);
        });
        const share = words ? collapsed / words : 0;
        if (share > MAX_COLLAPSE) problems.push(`collapse: ${(share * 100).toFixed(1)}% of words (max ${MAX_COLLAPSE * 100}%)`);
        const key = `${voice}/${lang}/${surah}`;
        // en/ta: only text / missing ayahs gate; the rest is noted.
        const gating = legacy ? problems.filter((p) => / words: | missing$/.test(p)) : problems;
        const notes = legacy ? problems.filter((p) => !gating.includes(p)) : [];
        report.push({ key, ayahs: ayahs.length, words, collapsed, collapsePct: +(share * 100).toFixed(2), maxEndCollapsed, noClip, problems: gating, notes });
        if (gating.length) failures++;
        if (notes.length) legacyNotes++;
        if (noClip) warnings++;
        if (gating.length || !args.quiet)
          console.log(
            `${gating.length ? "✗" : notes.length ? "~" : "✓"} ${key}: ${ayahs.length} ayahs, ${words} words, collapsed ${collapsed} (${(share * 100).toFixed(1)}%), end-collapsed max ${maxEndCollapsed}${noClip ? `, ${noClip} clips not on disk (end not checked)` : ""}`
          );
        const shownProblems = args.quiet ? gating : [...gating, ...notes.map((n) => `${n} (legacy, not gated)`)];
        for (const p of shownProblems.slice(0, 12)) console.log(`    ${p}`);
        if (shownProblems.length > 12) console.log(`    … ${shownProblems.length - 12} more`);
      }
    }
  }
  if (args.json) writeFileSync(String(args.json), JSON.stringify(report, null, 1));
  console.log(`\n${files} files, ${failures} failing, ${legacyNotes} with en/ta legacy notes, ${warnings} with clips not on disk.`);
  if (!files) fail("No timing files for that selection.");
  process.exit(failures ? 1 : 0);
}

main().catch((e) => fail(e.stack || String(e)));
