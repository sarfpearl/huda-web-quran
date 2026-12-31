/**
 * HuDa Web Quran — false Surah end guard (src/lib/player/end-guard.ts)
 *
 *   node --test tests/player/end-guard.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { judgeSurahEnd } = require(path.join(ROOT, "src/lib/player/end-guard.ts"));

test("19.8 s of 7000 s is refused before 2 refusals, then stopped", () => {
  assert.equal(
    judgeSurahEnd({ at: 19.8, duration: 7000, knownDuration: 7000, lastCueAt: 0, meaningUp: false, refusals: 0 }),
    "refuse",
  );
  assert.equal(
    judgeSurahEnd({ at: 19.8, duration: 7000, knownDuration: 7000, lastCueAt: 0, meaningUp: false, refusals: 1 }),
    "refuse",
  );
  assert.equal(
    judgeSurahEnd({ at: 19.8, duration: 7000, knownDuration: 7000, lastCueAt: 0, meaningUp: false, refusals: 2 }),
    "stop",
  );
});

test("duration shrunk to 19.8 with known 7000 is still caught", () => {
  assert.equal(
    judgeSurahEnd({ at: 19.8, duration: 19.8, knownDuration: 7000, lastCueAt: 0, meaningUp: false, refusals: 0 }),
    "refuse",
  );
  assert.equal(
    judgeSurahEnd({ at: 19.8, duration: 19.8, knownDuration: 7000, lastCueAt: 0, meaningUp: false, refusals: 2 }),
    "stop",
  );
});

test("no known duration ends normally when currentTime matches duration", () => {
  assert.equal(
    judgeSurahEnd({ at: 19.8, duration: 19.8, knownDuration: 0, lastCueAt: 0, meaningUp: false, refusals: 0 }),
    "end",
  );
});

test("real end and short 8 s Surah end normally", () => {
  assert.equal(
    judgeSurahEnd({ at: 6998, duration: 7000, knownDuration: 7000, lastCueAt: 6990, meaningUp: false, refusals: 0 }),
    "end",
  );
  assert.equal(
    judgeSurahEnd({ at: 7.9, duration: 8, knownDuration: 8, lastCueAt: 0, meaningUp: false, refusals: 0 }),
    "end",
  );
});

test("overestimated length: 1% ends at once; 8% ends only after 2 refusals", () => {
  assert.equal(
    judgeSurahEnd({ at: 99, duration: 99, knownDuration: 100, lastCueAt: 0, meaningUp: false, refusals: 0 }),
    "end",
  );
  assert.equal(
    judgeSurahEnd({ at: 92, duration: 92, knownDuration: 100, lastCueAt: 0, meaningUp: false, refusals: 0 }),
    "refuse",
  );
  assert.equal(
    judgeSurahEnd({ at: 92, duration: 92, knownDuration: 100, lastCueAt: 0, meaningUp: false, refusals: 2 }),
    "end",
  );
});

test("meaningUp always refuses even at the end", () => {
  assert.equal(
    judgeSurahEnd({ at: 100, duration: 100, knownDuration: 100, lastCueAt: 0, meaningUp: true, refusals: 5 }),
    "refuse",
  );
});

test("ending before the last cue stops after 2 refusals even past 90%", () => {
  assert.equal(
    judgeSurahEnd({ at: 92, duration: 92, knownDuration: 100, lastCueAt: 96, meaningUp: false, refusals: 2 }),
    "stop",
  );
});
