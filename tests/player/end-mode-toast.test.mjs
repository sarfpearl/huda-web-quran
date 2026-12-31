/**
 * HuDa Web Quran — player end-mode toast strings (src/lib/i18n/player.ts)
 *
 *   node --test tests/player/end-mode-toast.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const strings = require(path.join(ROOT, "src/lib/i18n/player.ts")).default;
const LANGS = ["ta", "ur", "ml", "hi", "id", "bn", "tr", "fr", "ms"];

const ORDER_KEYS = [
  "In order: Surahs play 1, 2, 3 and so on",
  "In order: Juz play 1, 2, 3 and so on",
];
const REPEAT_KEYS = [
  "Repeat: this Surah plays again and again",
  "Repeat: this Juz plays again and again",
];
const SHUFFLE_KEYS = [
  "Shuffle: Surahs play at random, like 1, 8, 7",
  "Shuffle: Juz play at random, like 1, 8, 7",
];
const ALL_KEYS = [...ORDER_KEYS, ...REPEAT_KEYS, ...SHUFFLE_KEYS];

test("all six end-mode toast keys exist and are non-empty in all nine languages", () => {
  for (const key of ALL_KEYS) {
    assert.ok(strings[key], `"${key}" missing from i18n/player.ts`);
    for (const lang of LANGS) {
      assert.ok(strings[key][lang]?.trim(), `"${key}" has no ${lang}`);
    }
  }
});

test("in-order and shuffle texts contain the example numbers", () => {
  for (const key of ORDER_KEYS) {
    for (const lang of LANGS) {
      assert.ok(strings[key][lang].includes("1, 2, 3"), `"${key}" (${lang}) missing "1, 2, 3"`);
    }
  }
  for (const key of SHUFFLE_KEYS) {
    for (const lang of LANGS) {
      assert.ok(strings[key][lang].includes("1, 8, 7"), `"${key}" (${lang}) missing "1, 8, 7"`);
    }
  }
});
