#!/usr/bin/env node
// Offline check for reciter counts and hidden unavailable reciters.
// Usage: node scripts/qa/reciter-count.cjs
const fs = require("fs");
const path = require("path");
const { R, ROOT, store } = require("./lib/load.cjs");
const C = require(path.join(ROOT, "src/lib/data/reciterCounts.ts"));

let failed = 0;
function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed++;
}

const availableWordSync = R.AVAILABLE_RECITERS.filter((r) => R.reciterHasWordTiming(r));
check(
  "RECITER_COUNT === AVAILABLE_RECITERS.length",
  C.RECITER_COUNT === R.AVAILABLE_RECITERS.length,
  `${C.RECITER_COUNT} vs ${R.AVAILABLE_RECITERS.length}`
);
check(
  "WORD_SYNC_RECITER_COUNT === available word-sync reciters",
  C.WORD_SYNC_RECITER_COUNT === availableWordSync.length,
  `${C.WORD_SYNC_RECITER_COUNT} vs ${availableWordSync.length}`
);

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "public/manifest.webmanifest"), "utf8"));
const mRec = /(\d+) reciters/.exec(manifest.description || "");
const mSync = /(\d+) with word-by-word/.exec(manifest.description || "");
check(
  "manifest description reciters count matches RECITER_COUNT",
  Boolean(mRec) && Number(mRec[1]) === C.RECITER_COUNT,
  mRec ? `${mRec[1]} vs ${C.RECITER_COUNT}` : "pattern not found"
);
check(
  "manifest description word-by-word count matches WORD_SYNC_RECITER_COUNT",
  Boolean(mSync) && Number(mSync[1]) === C.WORD_SYNC_RECITER_COUNT,
  mSync ? `${mSync[1]} vs ${C.WORD_SYNC_RECITER_COUNT}` : "pattern not found"
);

const def = R.getDefaultReciter();
const unavailable = R.QURAN_RECITERS.filter((r) => R.reciterIsUnavailable(r));
for (const r of unavailable) {
  const id = r.id;
  check(
    `unavailable ${id}: not in AVAILABLE_RECITERS`,
    !R.AVAILABLE_RECITERS.some((x) => x.id === id)
  );
  check(
    `unavailable ${id}: still in QURAN_RECITERS`,
    R.QURAN_RECITERS.some((x) => x.id === id)
  );
  check(
    `unavailable ${id}: getReciterById returns default`,
    R.getReciterById(id).id === def.id,
    `${R.getReciterById(id).id} vs ${def.id}`
  );
  store.set(R.RECITER_STORAGE_KEY, id);
  const fromStorage = R.resolveActiveReciter();
  store.delete(R.RECITER_STORAGE_KEY);
  check(
    `unavailable ${id}: resolveActiveReciter from localStorage returns default`,
    fromStorage.id === def.id,
    `${fromStorage.id} vs ${def.id}`
  );
  const fromTrack = R.resolveActiveReciter({
    speaker: { id: `reciter-${id}`, slug: id },
    speakerId: `reciter-${id}`,
    audioUrl: `${r.audioBaseUrl}001.mp3`,
  });
  check(
    `unavailable ${id}: resolveActiveReciter from track returns default`,
    fromTrack.id === def.id,
    `${fromTrack.id} vs ${def.id}`
  );
}

for (const r of R.AVAILABLE_RECITERS) {
  const got = R.getReciterById(r.id);
  check(
    `available ${r.id}: getReciterById returns itself`,
    got.id === r.id,
    got.id !== r.id ? `got ${got.id}` : ""
  );
}

const hardCodedRe = /\b\d+ (reciters|voices|காரி|குரல்)/;
const hits = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) {
      const lines = fs.readFileSync(full, "utf8").split("\n");
      lines.forEach((line, i) => {
        if (/^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line)) return;
        if (hardCodedRe.test(line)) {
          hits.push(`${path.relative(ROOT, full)}:${i + 1}: ${line.trim().slice(0, 120)}`);
        }
      });
    }
  }
}
for (const sub of ["src/app", "src/components", "src/lib"]) walk(path.join(ROOT, sub));
check(
  "no hard-coded reciter counts in src/app, src/components, src/lib",
  hits.length === 0,
  hits.length ? `\n  ${hits.join("\n  ")}` : ""
);

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll reciter-count checks passed.");
