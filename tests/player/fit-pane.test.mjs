/**
 * HuDa Web Quran — fit-pane helpers (src/lib/fit-pane.ts)
 *
 *   node --test tests/player/fit-pane.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { samePx, edgeFade } = require(path.join(ROOT, "src/lib/fit-pane.ts"));

test("samePx treats rounded browser margin strings as equal", () => {
  assert.equal(samePx("-58.74px", "-58.739999999999995px"), true);
});

test("samePx treats empty string as 0px", () => {
  assert.equal(samePx("", "0px"), true);
  assert.equal(samePx("0px", ""), true);
});

test("samePx rejects clearly different lengths", () => {
  assert.equal(samePx("-58.74px", "-60px"), false);
});

test("edgeFade returns whole-px fades based on scroll position", () => {
  assert.deepEqual(edgeFade(0, 120), { top: 0, bottom: 16 });
  assert.deepEqual(edgeFade(5, 120), { top: 5, bottom: 16 });
  assert.deepEqual(edgeFade(60, 120), { top: 16, bottom: 16 });
  assert.deepEqual(edgeFade(120, 120), { top: 16, bottom: 0 });
  assert.deepEqual(edgeFade(0, 0), { top: 0, bottom: 0 });
});
