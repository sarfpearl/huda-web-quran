/**
 * HuDa Web Quran — one-copy BroadcastChannel coordinator & manifest id check
 *
 *   node --test tests/player/one-copy.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { createOneCopyCoordinator, PLAYER_CHANNEL } = require(path.join(ROOT, "src/lib/player/oneCopy.ts"));

function makeFakeBus() {
  const channels = new Set();
  return (name) => {
    assert.equal(name, PLAYER_CHANNEL);
    const listeners = new Set();
    const ch = {
      postMessage(data) {
        for (const other of channels) {
          for (const fn of other._listeners) fn({ data });
        }
      },
      addEventListener(type, fn) {
        if (type === "message") listeners.add(fn);
      },
      removeEventListener(type, fn) {
        if (type === "message") listeners.delete(fn);
      },
      close() {
        channels.delete(ch);
        listeners.clear();
      },
      _listeners: listeners,
    };
    channels.add(ch);
    return ch;
  };
}

test("another copy pauses without answering, and own message is ignored", () => {
  const makeChannel = makeFakeBus();
  let pausedA = 0;
  let pausedB = 0;

  const a = createOneCopyCoordinator("copy-a", () => {
    pausedA += 1;
  }, makeChannel);
  const b = createOneCopyCoordinator("copy-b", () => {
    pausedB += 1;
  }, makeChannel);

  // Opening copies does not stop anything.
  assert.equal(pausedA, 0);
  assert.equal(pausedB, 0);

  a.announcePlaying();
  assert.equal(pausedA, 0, "own message must be ignored");
  assert.equal(pausedB, 1, "other copy must pause");

  b.announcePlaying();
  assert.equal(pausedA, 1, "first copy must pause when second starts");
  assert.equal(pausedB, 1, "second copy must ignore its own message");

  a.close();
  b.close();
});

test("safe when BroadcastChannel is missing", () => {
  let paused = 0;
  const saved = globalThis.BroadcastChannel;
  globalThis.BroadcastChannel = undefined;
  try {
    const handle = createOneCopyCoordinator("copy-a", () => {
      paused += 1;
    });
    assert.doesNotThrow(() => handle.announcePlaying());
    assert.doesNotThrow(() => handle.close());
    assert.equal(paused, 0);
  } finally {
    globalThis.BroadcastChannel = saved;
  }
});
