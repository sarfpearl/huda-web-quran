/**
 * HuDa Web Quran — resume place persistence guard (src/lib/player/resume-place.ts)
 *
 *   node --test tests/player/resume-place.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const {
  parseResumePlace,
  parseResumeClose,
  wasLiveAtClose,
  shouldRestorePlace,
  RESUME_WINDOW_MS,
  RESUME_RELOAD_MS,
} = require(path.join(ROOT, "src/lib/player/resume-place.ts"));

const NOW = 1_700_000_000_000;

test("valid surah place parses cleanly", () => {
  const input = { kind: "surah", surah: 18, reciter: "alafasy", position: 42.5, at: NOW - 5_000 };
  assert.deepEqual(parseResumePlace(JSON.stringify(input), NOW), input);
});

test("valid juz place parses cleanly", () => {
  const input = { kind: "juz", juz: 30, index: 12, reciter: "maher", at: NOW - 10_000 };
  assert.deepEqual(parseResumePlace(JSON.stringify(input), NOW), input);
});

test("expired place returns null", () => {
  const input = { kind: "surah", surah: 2, reciter: "alafasy", position: 10, at: NOW - RESUME_WINDOW_MS - 1 };
  assert.equal(parseResumePlace(JSON.stringify(input), NOW), null);
});

test("exact window edge stays valid", () => {
  const input = { kind: "surah", surah: 2, reciter: "alafasy", position: 10, at: NOW - RESUME_WINDOW_MS };
  assert.deepEqual(parseResumePlace(JSON.stringify(input), NOW), input);
});

test("place more than 60 s in the future returns null", () => {
  const tooFar = { kind: "juz", juz: 1, index: 0, reciter: "alafasy", at: NOW + 60_001 };
  assert.equal(parseResumePlace(JSON.stringify(tooFar), NOW), null);

  const atEdge = { kind: "juz", juz: 1, index: 0, reciter: "alafasy", at: NOW + 60_000 };
  assert.deepEqual(parseResumePlace(JSON.stringify(atEdge), NOW), atEdge);
});

test("out of range and bad types return null", () => {
  const bad = [
    { kind: "surah", surah: 0, reciter: "alafasy", position: 1, at: NOW },
    { kind: "surah", surah: 115, reciter: "alafasy", position: 1, at: NOW },
    { kind: "surah", surah: 1.5, reciter: "alafasy", position: 1, at: NOW },
    { kind: "surah", surah: 1, reciter: "alafasy", position: -0.1, at: NOW },
    { kind: "surah", surah: 1, reciter: " ", position: 1, at: NOW },
    { kind: "juz", juz: 0, index: 0, reciter: "maher", at: NOW },
    { kind: "juz", juz: 31, index: 0, reciter: "maher", at: NOW },
    { kind: "juz", juz: 30, index: -1, reciter: "maher", at: NOW },
    { kind: "juz", juz: 30, index: 2.5, reciter: "maher", at: NOW },
    { kind: "other", surah: 1, reciter: "alafasy", position: 0, at: NOW },
    [],
    "hello",
  ];
  for (const item of bad) {
    assert.equal(parseResumePlace(JSON.stringify(item), NOW), null);
  }
});

test("broken JSON and null return null", () => {
  assert.equal(parseResumePlace(null, NOW), null);
  assert.equal(parseResumePlace("", NOW), null);
  assert.equal(parseResumePlace("{not-json", NOW), null);
});

test("parseResumePlace with Infinity maxAgeMs ignores age but keeps future guard", () => {
  const veryOld = { kind: "surah", surah: 18, reciter: "alafasy", position: 42, at: NOW - 10 * 24 * 60 * 60_000 };
  assert.deepEqual(parseResumePlace(JSON.stringify(veryOld), NOW, Infinity), veryOld);

  const tooFuture = { kind: "surah", surah: 18, reciter: "alafasy", position: 42, at: NOW + 60_001 };
  assert.equal(parseResumePlace(JSON.stringify(tooFuture), NOW, Infinity), null);
});

test("parseResumeClose rejects bad input and parses valid close marks", () => {
  assert.deepEqual(parseResumeClose(JSON.stringify({ at: NOW, live: true })), { at: NOW, live: true });
  assert.deepEqual(parseResumeClose(JSON.stringify({ at: NOW, live: false })), { at: NOW, live: false });

  const bad = [
    null,
    "",
    "{bad",
    "[]",
    JSON.stringify({ at: "123", live: true }),
    JSON.stringify({ at: NOW, live: "yes" }),
    JSON.stringify({ at: NOW }),
    JSON.stringify({ live: true }),
  ];
  for (const raw of bad) {
    assert.equal(parseResumeClose(raw), null);
  }
});

test("wasLiveAtClose handles playing, recent call, old call and idle", () => {
  assert.equal(wasLiveAtClose({ now: NOW, playing: true, callAt: 0 }), true);
  assert.equal(wasLiveAtClose({ now: NOW, playing: false, callAt: NOW - 600 }), true);
  assert.equal(wasLiveAtClose({ now: NOW, playing: false, callAt: NOW - 10_000 }), false);
  assert.equal(wasLiveAtClose({ now: NOW, playing: false, callAt: 0 }), false);
});

test("shouldRestorePlace restores only fast live reloads within 8 s", () => {
  assert.equal(shouldRestorePlace({ at: NOW - 1_200, live: true }, NOW), true);
  assert.equal(shouldRestorePlace({ at: NOW - 5_200, live: true }, NOW), true);
  assert.equal(shouldRestorePlace({ at: NOW - RESUME_RELOAD_MS, live: true }, NOW), true);
  assert.equal(shouldRestorePlace({ at: NOW - 12_000, live: true }, NOW), false);
  assert.equal(shouldRestorePlace({ at: NOW - 1_000, live: false }, NOW), false);
  assert.equal(shouldRestorePlace(null, NOW), false);
  assert.equal(shouldRestorePlace({ at: NOW + 1_000, live: true }, NOW), false);
});
