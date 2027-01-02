#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────
//  Meaning clip check (hi, id, ur, bn): does each clip read its text, all of
//  it and nothing else, without a stall?
//
//  For every clip on disk (meaning/v1/<voice>/<lang>/<SSS><AAA>.mp3) this
//  builds the text the clip was made to read — spokenText(lang, shown,
//  "s:a").text, as build-meaning-audio.mjs sends it; for 001000 the
//  Isti'adhah meaning (ISTIADHAH_MEANING in that script) — and hands the list
//  to meaning-clip-check.py: Whisper large-v3 (mlx-whisper, Mac GPU) hears
//  the clip in its language and it is compared word for word; long pauses and
//  a length far off the text's are flagged too. Rules and thresholds: the
//  .py's header.
//
//    node scripts/qa/meaning-clip-check.mjs --lang=hi,id,ur,bn --surah=1,108
//    node scripts/qa/meaning-clip-check.mjs --lang=ur --surah=108 --ayah=1
//
//  Flags: --lang (default hi,id,ur,bn) · --voice (default cruz) ·
//         --surah=N | N-M | N,M (default 1-114; Surah 1 includes the
//         Isti'adhah, 001000) · --ayah=N (one ayah) ·
//         --out=<path without extension> (default <meaning v1>/qa/asr-check)
//  Env:   MLX_PYTHON — the Python with mlx-whisper (default
//         ../pilot-voicestudio/.venv-mlx/bin/python next to huda-media).
//  Exit 1 if any clip is flagged. Writes <out>.json (all detail) and <out>.csv.
// ─────────────────────────────────────────────────────────────────────────

import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { spokenText } from "../lib/meaning-text.mjs";
import { MEDIA_ROOT, REPO_ROOT, mediaPath } from "../lib/paths.mjs";

const GENERATOR = path.join(REPO_ROOT, "scripts/generation/build-meaning-audio.mjs");
const OUT_ROOT = path.join(mediaPath("assets/audio/meaning"), "v1");
const LANGS = ["hi", "id", "ur", "bn"];

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);
const fail = (msg) => {
  console.error(`\n❌ ${msg}\n`);
  process.exit(2);
};
const langs = String(args.lang ?? LANGS.join(",")).split(",");
for (const l of langs) if (!LANGS.includes(l)) fail(`--lang: ${l} is not one of ${LANGS.join(", ")}.`);
const voice = String(args.voice ?? "cruz");
const surahs = String(args.surah ?? "1-114")
  .split(",")
  .flatMap((p) => {
    const [a, b] = p.split("-").map(Number);
    return Array.from({ length: (Number.isFinite(b) ? b : a) - a + 1 }, (_, i) => a + i);
  });
if (!surahs.length || surahs.some((s) => !(s >= 1 && s <= 114))) fail(`Bad --surah "${args.surah}".`);
const onlyAyah = args.ayah === undefined ? null : Number(args.ayah);
const out = String(args.out ?? path.join(OUT_ROOT, "qa/asr-check"));
const python =
  process.env.MLX_PYTHON || path.resolve(MEDIA_ROOT, "../pilot-voicestudio/.venv-mlx/bin/python");
if (!existsSync(python)) fail(`No mlx-whisper Python at ${python} — set MLX_PYTHON.`);

// The generator's own numbers, read from its source (importing it would run it):
// each language's measured chars/second and the Isti'adhah meanings.
const gen = readFileSync(GENERATOR, "utf8");
const charsPerSecond = Object.fromEntries(
  LANGS.map((l) => [l, Number(new RegExp(`\\n\\s*${l}: \\{[^}]*charsPerSecond: ([\\d.]+)`).exec(gen)?.[1])])
);
const istBlock = /const ISTIADHAH_MEANING = \{([\s\S]*?)\n\};/.exec(gen)?.[1] ?? "";
const istiadhah = Object.fromEntries(LANGS.map((l) => [l, new RegExp(`\\n\\s*${l}: "(.*)"`).exec(istBlock)?.[1]]));
for (const l of langs) {
  if (!charsPerSecond[l]) fail(`charsPerSecond for ${l} not found in build-meaning-audio.mjs.`);
  if (!istiadhah[l]) fail(`ISTIADHAH_MEANING.${l} not found in build-meaning-audio.mjs.`);
}

const pad3 = (n) => String(n).padStart(3, "0");
const items = [];
for (const lang of langs)
  for (const s of surahs) {
    const shown = JSON.parse(readFileSync(path.join(REPO_ROOT, "public/data/quran-translations", lang, `${s}.json`), "utf8"));
    const ayahs = [...(s === 1 ? [0] : []), ...shown.map((_, i) => i + 1)].filter((a) => onlyAyah === null || a === onlyAyah);
    for (const a of ayahs) {
      const file = path.join(OUT_ROOT, voice, lang, `${pad3(s)}${pad3(a)}.mp3`);
      if (!existsSync(file)) continue;
      const text = a === 0 ? istiadhah[lang] : spokenText(lang, shown[a - 1], `${s}:${a}`).text;
      items.push({ key: `${voice}/${lang}/${s}:${a}`, lang, file, text, charsPerSecond: charsPerSecond[lang] });
    }
  }
if (args.keys) {
  const want = new Set(readFileSync(String(args.keys), "utf8").split("\n").filter(Boolean));
  for (let i = items.length - 1; i >= 0; i--) if (!want.has(items[i].key)) items.splice(i, 1);
}
if (!items.length) fail("No clips on disk for that selection.");
console.log(`${items.length} clips → Whisper large-v3 (${path.relative(process.cwd(), python) || python})\n`);

const py = spawn(python, ["-I", path.join(REPO_ROOT, "scripts/qa/meaning-clip-check.py"), `--out=${out}`], {
  stdio: ["pipe", "inherit", "inherit"],
});
py.stdin.end(JSON.stringify(items));
py.on("close", (code) => process.exit(code ?? 2));
