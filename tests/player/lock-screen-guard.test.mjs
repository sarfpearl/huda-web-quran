/**
 * HuDa Web Quran — lock-screen call guard (src/lib/player/lock-screen-guard.ts)
 *
 *   node --test tests/player/lock-screen-guard.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { lockScreenBlockReason, formatLockScreenBlock } = require(
  path.join(ROOT, "src/lib/player/lock-screen-guard.ts"),
);

const ALL_ACTIONS = [
  "play",
  "seekbackward",
  "seekforward",
  "seekto",
  "previoustrack",
  "nexttrack",
];

const base = (overrides = {}) => ({
  action: "play",
  now: 20_000,
  callLocked: false,
  inCall: false,
  interrupted: false,
  sysPauseAt: 0,
  callStopAt: 0,
  ...overrides,
});

test("allows all lock-screen actions when there was no call and no bounce", () => {
  for (const action of ALL_ACTIONS) {
    assert.equal(lockScreenBlockReason(base({ action, sysPauseAt: 10_000 })), null);
  }
});

test("blocks every lock-screen action while callLocked is true, even long after hang-up", () => {
  for (const action of ALL_ACTIONS) {
    assert.equal(
      lockScreenBlockReason(
        base({ action, callLocked: true, sysPauseAt: 10_000, callStopAt: 12_000 }),
      ),
      "after-call",
    );
  }
});

test("blocks every lock-screen action during an active call even 8s after media pause", () => {
  for (const action of ALL_ACTIONS) {
    assert.equal(
      lockScreenBlockReason(base({ action, now: 18_000, inCall: true, sysPauseAt: 10_000 })),
      "in-call",
    );
  }
});

test("blocks every lock-screen action while audio/call-sensor is interrupted", () => {
  for (const action of ALL_ACTIONS) {
    assert.equal(
      lockScreenBlockReason(base({ action, now: 18_000, interrupted: true, sysPauseAt: 10_000 })),
      "interrupted",
    );
  }
});

test("blocks rapid bounce (< 1000ms) for play and seek actions, allows after 1000ms", () => {
  for (const action of ["play", "seekbackward", "seekforward", "seekto"]) {
    assert.equal(
      lockScreenBlockReason(base({ action, now: 10_500, sysPauseAt: 10_000 })),
      "sys-bounce",
    );
    assert.equal(
      lockScreenBlockReason(base({ action, now: 10_500, callStopAt: 10_000 })),
      "call-bounce",
    );
    assert.equal(
      lockScreenBlockReason(base({ action, now: 11_000, sysPauseAt: 10_000, callStopAt: 10_000 })),
      null,
    );
  }
});

test("does not apply rapid bounce guard to track skips when there was no call", () => {
  for (const action of ["previoustrack", "nexttrack"]) {
    assert.equal(
      lockScreenBlockReason(base({ action, now: 10_500, sysPauseAt: 10_000 })),
      null,
    );
  }
});

test("formats clear log descriptions for each block reason", () => {
  assert.match(formatLockScreenBlock("after-call", 20_000, 10_000, 12_000), /after a call/);
  assert.match(formatLockScreenBlock("in-call", 20_000, 10_000, 12_000), /during a call/);
  assert.match(formatLockScreenBlock("interrupted", 20_000, 10_000, 12_000), /interrupted/);
  assert.equal(formatLockScreenBlock("sys-bounce", 10_400, 10_000, 0), "400ms after system pause");
  assert.equal(formatLockScreenBlock("call-bounce", 10_350, 0, 10_000), "350ms after call stop");
});
