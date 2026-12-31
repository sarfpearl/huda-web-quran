/**
 * HuDa Web Quran — hold WAV generator (src/lib/player/hold.ts)
 *
 *   node --test tests/player/hold.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { makeHoldWav } = require(path.join(ROOT, "src/lib/player/hold.ts"));

test("makeHoldWav produces a valid 16-bit mono PCM WAV of the requested length", () => {
  const wav = makeHoldWav(2, 8000);
  const view = new DataView(wav);
  const ascii = (start, len) => String.fromCharCode(...new Uint8Array(wav, start, len));

  assert.equal(ascii(0, 4), "RIFF");
  assert.equal(ascii(8, 4), "WAVE");
  assert.equal(ascii(12, 4), "fmt ");
  assert.equal(view.getUint16(20, true), 1); // PCM
  assert.equal(view.getUint16(22, true), 1); // mono
  assert.equal(view.getUint32(24, true), 8000); // sample rate
  assert.equal(view.getUint16(34, true), 16); // bits per sample
  assert.equal(ascii(36, 4), "data");

  const samples = 2 * 8000;
  assert.equal(view.getUint32(40, true), samples * 2);
  assert.equal(wav.byteLength, 44 + samples * 2);
  assert.equal(view.getInt16(44 + 0 * 2, true), 1);
  assert.equal(view.getInt16(44 + 1 * 2, true), 0);
  assert.equal(view.getInt16(44 + 2 * 2, true), 0);
  assert.equal(view.getInt16(44 + 3 * 2, true), 1);
});
