/**
 * HuDa Web Quran — lock screen eligibility rules (src/lib/player/lock-eligible.ts)
 *
 *   node --test tests/player/lock-eligible.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { computeLockMuted } = require(path.join(ROOT, "src/lib/player/lock-eligible.ts"));

function baseElements(overrides = {}) {
  const list = [
    { id: "hold", isRealClip: false, sounding: true, isActive: false, isUnlocking: false },
    { id: "mainA", isRealClip: true, sounding: false, isActive: false, isUnlocking: false },
    { id: "mainB", isRealClip: true, sounding: false, isActive: false, isUnlocking: false },
    { id: "prelude", isRealClip: true, sounding: false, isActive: false, isUnlocking: false },
    { id: "meaningA", isRealClip: true, sounding: false, isActive: false, isUnlocking: false },
    { id: "meaningB", isRealClip: true, sounding: false, isActive: false, isUnlocking: false },
  ];
  return list.map((item) => ({ ...item, ...(overrides[item.id] ?? {}) }));
}

test("playing meaning keeps hold and meaning unmuted while muting main and standby", () => {
  const out = computeLockMuted(
    baseElements({
      meaningA: { isActive: true, sounding: true },
      mainA: { sounding: false },
      meaningB: { sounding: false },
    }),
    false,
  );
  assert.deepEqual(out, {
    hold: false,
    mainA: true,
    mainB: true,
    prelude: true,
    meaningA: false,
    meaningB: true,
  });
});

test("gap between clips keeps only hold and active unmuted", () => {
  const out = computeLockMuted(
    baseElements({
      meaningA: { isActive: true, sounding: false },
    }),
    false,
  );
  assert.deepEqual(out, {
    hold: false,
    mainA: true,
    mainB: true,
    prelude: true,
    meaningA: false,
    meaningB: true,
  });
});

test("paused by listener keeps active unmuted so lock screen keeps controls", () => {
  const out = computeLockMuted(
    baseElements({
      hold: { sounding: false },
      mainA: { isActive: true, sounding: false },
    }),
    false,
  );
  assert.deepEqual(out, {
    hold: false,
    mainA: false,
    mainB: true,
    prelude: true,
    meaningA: true,
    meaningB: true,
  });
});

test("listener muted keeps only hold unmuted so lock screen keeps controls", () => {
  const out = computeLockMuted(
    baseElements({
      mainA: { isActive: true, sounding: true },
    }),
    true,
  );
  assert.deepEqual(out, {
    hold: false,
    mainA: true,
    mainB: true,
    prelude: true,
    meaningA: true,
    meaningB: true,
  });
});

test("elements unlocking with SILENT_WAV are left untouched", () => {
  const out = computeLockMuted(
    baseElements({
      mainA: { isActive: true, sounding: true },
      meaningB: { isUnlocking: true },
    }),
    false,
  );
  assert.equal("meaningB" in out, false);
  assert.equal(out.mainA, false);
  assert.equal(out.hold, false);
  assert.equal(out.mainB, true);
});
