/**
 * HuDa Web Quran — AbortError play guard (src/lib/player/play-overtaken.ts)
 *
 *   node --test tests/player/play-overtaken.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { playOvertaken } = require(path.join(ROOT, "src/lib/player/play-overtaken.ts"));

test("playOvertaken detects AbortError and ignores real refusals", () => {
  assert.equal(playOvertaken({ name: "AbortError" }), true);
  assert.equal(playOvertaken(new DOMException("aborted", "AbortError")), true);
  assert.equal(playOvertaken(new DOMException("blocked", "NotAllowedError")), false);
  assert.equal(playOvertaken(new DOMException("unsupported", "NotSupportedError")), false);
  assert.equal(playOvertaken(new Error("boom")), false);
  assert.equal(playOvertaken(null), false);
  assert.equal(playOvertaken(undefined), false);
  assert.equal(playOvertaken("AbortError"), false);
});
