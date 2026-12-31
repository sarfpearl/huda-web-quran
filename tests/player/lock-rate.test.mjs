/**
 * HuDa Web Quran — lock screen grace rate decision (src/lib/player/lock-rate.ts)
 *
 *   node --test tests/player/lock-rate.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { decideLockPosition, LOCK_GRACE_MS } = require(path.join(ROOT, "src/lib/player/lock-rate.ts"));

test("running for 10 s then held keeps the running rate and clamps tiny backward tick", () => {
  const run = decideLockPosition({
    now: 0,
    trackId: "surah-2",
    position: 10.5,
    total: 120,
    rate: 1.25,
    held: false,
    opening: false,
    forceHeld: false,
    userPaused: false,
    inCall: false,
    lastRunningRate: null,
    heldSince: null,
    lastSent: null,
  });
  assert.equal(run.rate, 1.25);
  assert.equal(run.heldSince, null);
  assert.equal(run.scheduleMs, null);

  // Hand-over 10 s after the last running push: grace starts now, not at t=0.
  const held = decideLockPosition({
    now: 10_000,
    trackId: "surah-2",
    position: 10.0,
    total: 120,
    rate: 0.01,
    held: true,
    opening: false,
    forceHeld: false,
    userPaused: false,
    inCall: false,
    lastRunningRate: run.lastRunningRate,
    heldSince: run.heldSince,
    lastSent: { trackId: "surah-2", position: run.position },
  });
  assert.equal(held.rate, 1.25);
  assert.equal(held.position, 10.5);
  assert.equal(held.heldSince, 10_000);
  assert.equal(held.scheduleMs, LOCK_GRACE_MS);
  assert.equal(held.inGrace, true);
});

test("still held after 700 ms sends 0.01", () => {
  const out = decideLockPosition({
    now: 10_700,
    trackId: "surah-2",
    position: 10.5,
    total: 120,
    rate: 0.01,
    held: true,
    opening: false,
    forceHeld: false,
    userPaused: false,
    inCall: false,
    lastRunningRate: 1.25,
    heldSince: 10_000,
    lastSent: { trackId: "surah-2", position: 10.5 },
  });
  assert.equal(out.rate, 0.01);
  assert.equal(out.scheduleMs, null);
  assert.equal(out.inGrace, false);
});

test("listener pause sends 0.01 at once", () => {
  const out = decideLockPosition({
    now: 10_050,
    trackId: "surah-2",
    position: 10.5,
    total: 120,
    rate: 0.01,
    held: true,
    opening: false,
    forceHeld: false,
    userPaused: true,
    inCall: false,
    lastRunningRate: 1.25,
    heldSince: null,
    lastSent: { trackId: "surah-2", position: 10.5 },
  });
  assert.equal(out.rate, 0.01);
  assert.equal(out.scheduleMs, null);
  assert.equal(out.inGrace, false);
});
