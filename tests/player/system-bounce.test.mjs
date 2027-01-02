/**
 * HuDa Web Quran — system bounce guard (src/lib/player/system-bounce.ts)
 *
 *   node --test tests/player/system-bounce.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { SYSTEM_BOUNCE_MS, isSystemBounce } = require(
  path.join(ROOT, "src/lib/player/system-bounce.ts"),
);

test("SYSTEM_BOUNCE_MS is 1000", () => {
  assert.equal(SYSTEM_BOUNCE_MS, 1000);
});

test("returns true for same-tick and short bounce intervals under 1000 ms", () => {
  assert.equal(isSystemBounce(10_000, 10_000), true);
  assert.equal(isSystemBounce(10_000, 10_020), true);
  assert.equal(isSystemBounce(10_000, 10_350), true);
  assert.equal(isSystemBounce(10_000, 10_999), true);
});

test("returns false at or after 1000 ms", () => {
  assert.equal(isSystemBounce(10_000, 11_000), false);
  assert.equal(isSystemBounce(10_000, 12_500), false);
});

test("returns false when since is unset (<= 0) or in the future", () => {
  assert.equal(isSystemBounce(0, 500), false);
  assert.equal(isSystemBounce(-100, 500), false);
  assert.equal(isSystemBounce(10_000, 9_999), false);
});
