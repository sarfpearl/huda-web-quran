/**
 * HuDa Web Quran — next meaning selection (src/lib/player/nextMeaning.ts)
 *
 *   node --test tests/player/next-meaning.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { nextMeaningUrl } = require(path.join(ROOT, "src/lib/player/nextMeaning.ts"));

const cues = [
  { key: "2:1", url: "https://example.test/2-1.mp3" },
  { key: "2:2", url: "https://example.test/2-2.mp3" },
  { key: "2:3", url: "https://example.test/2-3.mp3" },
];

test("middle cue returns the next cue url", () => {
  assert.equal(
    nextMeaningUrl({
      key: "2:1",
      then: "resume",
      cues,
      surahNumber: "2",
      lastMeaning: { key: "2:4", url: "https://example.test/2-4.mp3" },
      juz: null,
    }),
    "https://example.test/2-2.mp3",
  );
});

test("last cue returns the Surah's final ayah meaning when it belongs to this Surah", () => {
  assert.equal(
    nextMeaningUrl({
      key: "2:3",
      then: "resume",
      cues,
      surahNumber: "2",
      lastMeaning: { key: "2:4", url: "https://example.test/2-4.mp3" },
      juz: null,
    }),
    "https://example.test/2-4.mp3",
  );
});

test("after the last cue returns null", () => {
  assert.equal(
    nextMeaningUrl({
      key: "2:4",
      then: "advance",
      cues,
      surahNumber: "2",
      lastMeaning: { key: "2:4", url: "https://example.test/2-4.mp3" },
      juz: null,
    }),
    null,
  );
  assert.equal(
    nextMeaningUrl({
      key: "2:3",
      then: "resume",
      cues,
      surahNumber: "2",
      lastMeaning: { key: "2:3", url: "https://example.test/2-3.mp3" },
      juz: null,
    }),
    null,
  );
});

test("other Surah's stale final meaning is skipped", () => {
  assert.equal(
    nextMeaningUrl({
      key: "2:3",
      then: "resume",
      cues,
      surahNumber: "2",
      lastMeaning: { key: "1:7", url: "https://example.test/1-7.mp3" },
      juz: null,
    }),
    null,
  );
});

test("recite cue is skipped", () => {
  assert.equal(
    nextMeaningUrl({
      key: "1:1",
      then: "resume",
      cues: [
        { key: "1:1", url: "https://example.test/1-1.mp3" },
        { key: "1:2", url: "https://example.test/1-2.mp3", recite: true },
      ],
      surahNumber: "1",
      lastMeaning: null,
      juz: null,
    }),
    null,
  );
});

test("Juz primes the next ayah only when it has no preludes and is in range", () => {
  assert.equal(
    nextMeaningUrl({
      key: "2:10",
      then: "advance",
      cues: [],
      surahNumber: null,
      lastMeaning: null,
      juz: {
        index: 0,
        total: 3,
        nextHasPreludes: false,
        nextMeaning: { key: "2:11", url: "https://example.test/2-11.mp3" },
      },
    }),
    "https://example.test/2-11.mp3",
  );
  assert.equal(
    nextMeaningUrl({
      key: "2:10",
      then: "advance",
      cues: [],
      surahNumber: null,
      lastMeaning: null,
      juz: {
        index: 0,
        total: 3,
        nextHasPreludes: true,
        nextMeaning: { key: "2:11", url: "https://example.test/2-11.mp3" },
      },
    }),
    null,
  );
  assert.equal(
    nextMeaningUrl({
      key: "2:12",
      then: "advance",
      cues: [],
      surahNumber: null,
      lastMeaning: null,
      juz: {
        index: 2,
        total: 3,
        nextHasPreludes: false,
        nextMeaning: null,
      },
    }),
    null,
  );
});
