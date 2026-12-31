/**
 * HuDa Web Quran — statechange call guess guard (src/lib/player/call-guess.ts)
 *
 *   node --test tests/player/call-guess.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { guessCallFromStateChange } = require(path.join(ROOT, "src/lib/player/call-guess.ts"));

function baseInput(overrides = {}) {
  return {
    now: 20_000,
    why: "statechange",
    hasSessionState: false,
    alreadyInCall: false,
    userPaused: false,
    lastPlayAt: 10_000,
    lastOwnPauseAt: 0,
    sysPauseAt: 0,
    autoResumeAt: 0,
    elementSounding: true,
    elementPlayingSince: 10_000,
    elementCurrentTime: 16.6,
    ...overrides,
  };
}

test("own play 2 ms ago is not a call", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 10_002,
      lastPlayAt: 10_000,
      elementPlayingSince: 0,
    }),
  );
  assert.equal(out, "none");
});

test("sounding 10 s with statechange out of nowhere is a call", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 20_000,
      lastPlayAt: 10_000,
      elementPlayingSince: 10_000,
    }),
  );
  assert.equal(out, "while-sounding");
});

test("own pause just now is not a call", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 20_050,
      lastOwnPauseAt: 20_000,
      sysPauseAt: 20_010,
      userPaused: true,
    }),
  );
  assert.equal(out, "none");
});

test("system pause without us followed by statechange is still a call", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 20_050,
      sysPauseAt: 20_000,
      lastOwnPauseAt: 0,
      userPaused: true,
      elementSounding: false,
    }),
  );
  assert.equal(out, "after-pause");
});

test("clip not sounding steadily for > 2 s is not treated as a call", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 20_000,
      lastPlayAt: 10_000,
      elementPlayingSince: 19_500,
      elementCurrentTime: 16.6,
    }),
  );
  assert.equal(out, "none");
});

test("while-sounding 5 s after an auto-resume is ignored", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 25_000,
      autoResumeAt: 20_000,
      lastPlayAt: 20_000,
      elementPlayingSince: 20_000,
    }),
  );
  assert.equal(out, "none");
});

test("while-sounding 60 s after an auto-resume is treated as a call", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 80_000,
      autoResumeAt: 20_000,
      lastPlayAt: 20_000,
      elementPlayingSince: 20_000,
    }),
  );
  assert.equal(out, "while-sounding");
});

test("after-pause 60 s after an auto-resume stays ignored", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 80_000,
      autoResumeAt: 20_000,
      sysPauseAt: 79_950,
      lastPlayAt: 20_000,
      userPaused: true,
      elementSounding: false,
    }),
  );
  assert.equal(out, "none");
});

test("recent sysPause inside 5 min auto-resume guard does not fall through to while-sounding", () => {
  const out = guessCallFromStateChange(
    baseInput({
      now: 80_000,
      autoResumeAt: 20_000,
      sysPauseAt: 79_950,
      lastPlayAt: 20_000,
      userPaused: false,
      elementSounding: true,
      elementPlayingSince: 20_000,
    }),
  );
  assert.equal(out, "none");
});
