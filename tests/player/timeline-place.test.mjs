/**
 * HuDa Web Quran — timeline meaning placement (src/lib/player/timeline-place.ts)
 *
 *   node --test tests/player/timeline-place.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { placeMeaningOnTimeline } = require(path.join(ROOT, "src/lib/player/timeline-place.ts"));

const cues = [
  { key: "2:1", at: 5 },
  { key: "2:2", at: 12 },
  { key: "2:4", at: 28 },
];

test("unknown key 2:3 is placed after lower ayahs, not at the end", () => {
  const placed = placeMeaningOnTimeline("2:3", cues, "2:286", 120);
  assert.equal(placed.at, 12);
  assert.deepEqual(placed.before.map((c) => c.key), ["2:1", "2:2"]);
});

test("last clip key is placed at the end of the Surah", () => {
  const placed = placeMeaningOnTimeline("2:286", cues, "2:286", 120);
  assert.equal(placed.at, 120);
  assert.deepEqual(placed.before.map((c) => c.key), ["2:1", "2:2", "2:4"]);
});

test("known cue uses its own stop and preceding cues", () => {
  const placed = placeMeaningOnTimeline("2:2", cues, "2:286", 120);
  assert.equal(placed.at, 12);
  assert.deepEqual(placed.before.map((c) => c.key), ["2:1"]);
});
