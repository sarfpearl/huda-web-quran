/**
 * HuDa Web Quran — per-element audio unlock guard (src/lib/player/element-unlock.ts)
 *
 *   node --test tests/player/element-unlock.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { needsElementUnlock } = require(path.join(ROOT, "src/lib/player/element-unlock.ts"));

test("needsElementUnlock is true only for Apple/WebKit vendors", () => {
  assert.equal(needsElementUnlock({ vendor: "Apple Computer, Inc." }), true);
  assert.equal(needsElementUnlock({ vendor: "Google Inc." }), false);
  assert.equal(needsElementUnlock({ vendor: "" }), false);
  assert.equal(needsElementUnlock({}), false);
  assert.equal(needsElementUnlock(undefined), false);
});
