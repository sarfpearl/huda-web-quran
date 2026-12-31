/**
 * HuDa Web Quran — VoiceBars time-based smoothing (src/components/player/VoiceBars.tsx)
 *
 *   node --test tests/player/voice-bars.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { smoothHeight } = require(path.join(ROOT, "src/components/player/VoiceBars.tsx"));

function runForHalfSecond(start, target, hz) {
  let h = start;
  const steps = Math.round(0.5 * hz);
  const dt = 1 / hz;
  for (let i = 0; i < steps; i++) {
    h = smoothHeight(h, target, dt);
  }
  return h;
}

function assertWithinTwoPercent(a, b, label) {
  const diff = Math.abs(a - b);
  const limit = 0.02 * Math.max(Math.abs(a), Math.abs(b));
  assert.ok(diff <= limit, `${label}: ${a} vs ${b} (diff ${diff} > ${limit})`);
}

test("smoothHeight matches after 0.5 s at 30, 60 and 120 Hz while rising", () => {
  const h30 = runForHalfSecond(4, 26, 30);
  const h60 = runForHalfSecond(4, 26, 60);
  const h120 = runForHalfSecond(4, 26, 120);
  assertWithinTwoPercent(h30, h60, "rise 30 vs 60");
  assertWithinTwoPercent(h120, h60, "rise 120 vs 60");
});

test("smoothHeight matches after 0.5 s at 30, 60 and 120 Hz while falling", () => {
  const h30 = runForHalfSecond(26, 4, 30);
  const h60 = runForHalfSecond(26, 4, 60);
  const h120 = runForHalfSecond(26, 4, 120);
  assertWithinTwoPercent(h30, h60, "fall 30 vs 60");
  assertWithinTwoPercent(h120, h60, "fall 120 vs 60");
});

test("smoothHeight caps dt at 0.1 s and ignores non-positive dt", () => {
  assert.equal(smoothHeight(4, 26, 0), 4);
  assert.equal(smoothHeight(4, 26, -0.5), 4);
  assert.equal(smoothHeight(4, 26, 5), smoothHeight(4, 26, 0.1));
});
