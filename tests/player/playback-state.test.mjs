/**
 * HuDa Web Quran — MediaSession playbackState guard (src/lib/player/playback-state.ts)
 *
 *   node --test tests/player/playback-state.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { keepPlaybackState, PLAYBACK_STATE_CHECK_MS } = require(
  path.join(ROOT, "src/lib/player/playback-state.ts"),
);

function makeHarness({ initialState = "playing", audios = [], wanted = () => "playing" } = {}) {
  const listeners = new Map();
  const removed = [];
  const timers = [];
  const cleared = [];
  let nextTimerId = 1;
  let writes = 0;
  let state = initialState;

  const session = {
    get playbackState() {
      return state;
    },
    set playbackState(v) {
      writes += 1;
      state = v;
    },
  };

  const doc = {
    addEventListener(type, fn, capture) {
      listeners.set(type, { fn, capture });
    },
    removeEventListener(type, fn, capture) {
      removed.push({ type, fn, capture });
      const cur = listeners.get(type);
      if (cur && cur.fn === fn && cur.capture === capture) listeners.delete(type);
    },
    querySelectorAll(selector) {
      assert.equal(selector, "audio");
      return audios;
    },
  };

  const setInterval = (fn, ms) => {
    const id = nextTimerId++;
    timers.push({ id, fn, ms });
    return id;
  };
  const clearInterval = (id) => {
    cleared.push(id);
  };

  const emit = (type) => {
    const cur = listeners.get(type);
    if (cur) cur.fn();
  };
  const tick = () => {
    for (const t of timers) t.fn();
  };

  return {
    session,
    doc,
    listeners,
    removed,
    timers,
    cleared,
    emit,
    tick,
    writes: () => writes,
    deps: { session, doc, wanted, setInterval, clearInterval },
  };
}

test("restores playing after an outside paused while a clip sounds", () => {
  const h = makeHarness({
    initialState: "paused",
    audios: [{ paused: true, ended: false }, { paused: false, ended: false }],
    wanted: () => "playing",
  });
  const stop = keepPlaybackState(h.deps);

  assert.equal(h.listeners.size, 4);
  for (const type of ["play", "playing", "pause", "ended"]) {
    assert.equal(h.listeners.get(type)?.capture, true);
  }

  h.emit("pause");
  assert.equal(h.session.playbackState, "playing");
  assert.equal(h.writes(), 1);

  h.emit("ended");
  assert.equal(h.writes(), 1);
  stop();
});

test("restores playing on the 500 ms timer", () => {
  const h = makeHarness({
    initialState: "paused",
    audios: [{ paused: false, ended: false }],
    wanted: () => "playing",
  });
  const stop = keepPlaybackState(h.deps);

  assert.equal(h.timers.length, 1);
  assert.equal(h.timers[0].ms, PLAYBACK_STATE_CHECK_MS);
  assert.equal(PLAYBACK_STATE_CHECK_MS, 500);
  assert.equal(h.session.playbackState, "paused");

  h.tick();
  assert.equal(h.session.playbackState, "playing");
  assert.equal(h.writes(), 1);
  stop();
});

test("does not write playing when nothing sounds", () => {
  const h = makeHarness({
    initialState: "paused",
    audios: [{ paused: true, ended: false }, { paused: false, ended: true }],
    wanted: () => "playing",
  });
  const stop = keepPlaybackState(h.deps);

  h.emit("pause");
  h.tick();
  assert.equal(h.session.playbackState, "paused");
  assert.equal(h.writes(), 0);
  stop();
});

test("restores paused when nothing sounds", () => {
  const h = makeHarness({
    initialState: "playing",
    audios: [{ paused: true, ended: false }],
    wanted: () => "paused",
  });
  const stop = keepPlaybackState(h.deps);

  h.emit("ended");
  assert.equal(h.session.playbackState, "paused");
  assert.equal(h.writes(), 1);

  h.session.playbackState = "playing";
  h.tick();
  assert.equal(h.session.playbackState, "paused");
  assert.equal(h.writes(), 3);
  stop();
});

test("does not write paused while an audio element is still sounding", () => {
  const h = makeHarness({
    initialState: "playing",
    audios: [{ paused: false, ended: false }],
    wanted: () => "paused",
  });
  const stop = keepPlaybackState(h.deps);

  h.emit("play");
  h.tick();
  assert.equal(h.session.playbackState, "playing");
  assert.equal(h.writes(), 0);
  stop();
});

test("does nothing when wanted returns null", () => {
  const h = makeHarness({
    initialState: "none",
    audios: [{ paused: false, ended: false }],
    wanted: () => null,
  });
  const stop = keepPlaybackState(h.deps);

  h.emit("play");
  h.tick();
  assert.equal(h.session.playbackState, "none");
  assert.equal(h.writes(), 0);
  stop();
});

test("cleanup removes capture listeners and clears the timer", () => {
  const h = makeHarness({
    initialState: "paused",
    audios: [{ paused: false, ended: false }],
    wanted: () => "playing",
  });
  const stop = keepPlaybackState(h.deps);
  const timerId = h.timers[0].id;

  stop();
  assert.equal(h.listeners.size, 0);
  assert.equal(h.removed.length, 4);
  for (const r of h.removed) {
    assert.equal(r.capture, true);
  }
  assert.deepEqual(h.cleared, [timerId]);
});
