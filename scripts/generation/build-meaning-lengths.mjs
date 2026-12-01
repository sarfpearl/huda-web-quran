#!/usr/bin/env node
/**
 * Each meaning clip's length in seconds, for the lock screen's total (the
 * recitation plus every ayah's meaning): public/audio/meaning-lengths/v1/
 * {voice}-{lang}.json — { "<surah>": [ayah 1, ayah 2, …] }.
 *
 * Measured with ffprobe on a local copy of the published clips:
 *   node scripts/generation/build-meaning-lengths.mjs ../huda-media/1-live-copy/audio/meaning/v1
 *
 * Run it again after new meaning audio is published.
 */
import { execFile } from "node:child_process";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = process.argv[2];
if (!root) {
  console.error("usage: build-meaning-lengths.mjs <dir with {voice}/{lang}/SSSAAA.mp3>");
  process.exit(1);
}
const version = path.basename(path.resolve(root)); // v1
const outDir = path.resolve("public/audio/meaning-lengths", version);
await mkdir(outDir, { recursive: true });

const probe = async (file) => {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(stdout.trim());
};

for (const voice of await readdir(root)) {
  if (voice.startsWith(".")) continue;
  for (const lang of await readdir(path.join(root, voice))) {
    if (lang.startsWith(".")) continue;
    const dir = path.join(root, voice, lang);
    const files = (await readdir(dir)).filter((f) => /^\d{6}\.mp3$/.test(f));
    const out = {};
    let next = 0;
    const worker = async () => {
      while (next < files.length) {
        const f = files[next++];
        const surah = Number(f.slice(0, 3));
        const ayah = Number(f.slice(3, 6));
        if (ayah === 0) continue; // the Isti'adhah: not an ayah
        const d = await probe(path.join(dir, f));
        (out[surah] ??= [])[ayah - 1] = Math.round(d * 100) / 100;
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    const target = path.join(outDir, `${voice}-${lang}.json`);
    await writeFile(target, JSON.stringify(out));
    console.log(`${target}: ${files.length} clips`);
  }
}
