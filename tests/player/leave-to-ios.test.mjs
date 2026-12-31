/**
 * HuDa Web Quran — leave-to-ios controller (src/lib/player/leave-to-ios.ts)
 *
 *   node --test tests/player/leave-to-ios.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const {
  createLeaveToIosController,
  LEAVE_TO_IOS_WAIT_MS,
  LEAVE_TO_IOS_MEDIA_PAUSE_GRACE_MS,
} = require(path.join(ROOT, "src/lib/player/leave-to-ios.ts"));

function makeAudio(id, paused = false) {
  const el = {
    id,
    paused,
    pauseCalls: 0,
    pause() {
      this.pauseCalls += 1;
      this.paused = true;
    },
  };
  return el;
}

function createHarness(startTime = 10_000) {
  let time = startTime;
  let nextId = 1;
  const timers = new Map();
  const logs = [];

  const ctrl = createLeaveToIosController({
    now: () => time,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { id, fn, at: time + ms });
      return id;
    },
    clearTimer: (id) => {
      timers.delete(id);
    },
    log: (msg) => logs.push(msg),
    describe: (el) => el.id,
  });

  function advanceTo(targetTime) {
    while (true) {
      let earliest = null;
      for (const t of timers.values()) {
        if (t.at <= targetTime && (!earliest || t.at < earliest.at || (t.at === earliest.at && t.id < earliest.id))) {
          earliest = t;
        }
      }
      if (!earliest) break;
      timers.delete(earliest.id);
      time = earliest.at;
      earliest.fn();
    }
    time = targetTime;
  }

  function advanceBy(ms) {
    advanceTo(time + ms);
  }

  return {
    ctrl,
    logs,
    get pendingTimers() {
      return timers.size;
    },
    get time() {
      return time;
    },
    setTime(t) {
      time = t;
    },
    advanceTo,
    advanceBy,
  };
}

test("rule 1: leave logs id, sets one 400 ms timer, pauses and forgets if iOS did not pause it", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  assert.deepEqual(h.logs, ["leave-to-ios: left main"]);
  assert.equal(h.pendingTimers, 1);
  assert.equal(h.ctrl.isLeft(el), true);
  assert.equal(h.ctrl.isWaiting(el), true);

  h.advanceBy(LEAVE_TO_IOS_WAIT_MS - 1);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.ctrl.isWaiting(el), true);
  assert.equal(h.pendingTimers, 1);

  h.advanceBy(1);
  assert.equal(el.pauseCalls, 1);
  assert.equal(el.paused, true);
  assert.equal(h.pendingTimers, 0);
  assert.equal(h.ctrl.isLeft(el), false);
  assert.equal(h.ctrl.isWaiting(el), false);
  assert.equal(h.logs[1], "leave-to-ios: iOS did not pause it -> paused by us");
});

test("rule 1: if iOS paused the element before 400 ms, keeps it remembered and does not call pause()", () => {
  const h = createHarness(10_000);
  const el = makeAudio("meaning", false);

  h.ctrl.leave(el);
  h.advanceBy(150);
  el.paused = true;

  h.advanceBy(LEAVE_TO_IOS_WAIT_MS - 150);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.pendingTimers, 0);
  assert.equal(h.ctrl.isLeft(el), true);
  assert.equal(h.ctrl.isWaiting(el), false);
  assert.deepEqual(h.logs, ["leave-to-ios: left meaning", "leave-to-ios: iOS paused it"]);
});

test("rule 1: controller holds at most one left element and replaces previous timer", () => {
  const h = createHarness(10_000);
  const first = makeAudio("main", false);
  const second = makeAudio("prelude", false);

  h.ctrl.leave(first);
  h.advanceBy(200);
  h.ctrl.leave(second);

  assert.equal(h.pendingTimers, 1);
  assert.equal(h.ctrl.isLeft(first), false);
  assert.equal(h.ctrl.isWaiting(first), false);
  assert.equal(h.ctrl.isLeft(second), true);
  assert.equal(h.ctrl.isWaiting(second), true);

  // Original timer for `first` must not fire at +200 ms.
  h.advanceBy(200);
  assert.equal(first.pauseCalls, 0);
  assert.equal(second.pauseCalls, 0);
  assert.equal(h.ctrl.isLeft(second), true);

  h.advanceBy(200);
  assert.equal(first.pauseCalls, 0);
  assert.equal(second.pauseCalls, 1);
  assert.equal(h.ctrl.isLeft(second), false);
});

test("rule 3 helper: late timer still counts as waiting and pauses element if still playing", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  assert.equal(h.ctrl.isWaiting(el), true);

  // Simulate background throttling where `now()` jumped past 400 ms before the timer callback ran.
  h.setTime(10_000 + LEAVE_TO_IOS_WAIT_MS + 500);
  assert.equal(h.ctrl.isWaiting(el), true);
  assert.equal(h.ctrl.isLeft(el), true);
  assert.equal(el.pauseCalls, 0);

  // Once the late timer actually runs with the element still playing, it pauses and forgets it.
  h.advanceTo(10_000 + LEAVE_TO_IOS_WAIT_MS + 500);
  assert.equal(el.pauseCalls, 1);
  assert.equal(el.paused, true);
  assert.equal(h.ctrl.isWaiting(el), false);
  assert.equal(h.ctrl.isLeft(el), false);
  assert.equal(h.logs[1], "leave-to-ios: iOS did not pause it -> paused by us");
});

test("rule 4: pause button calls el.pause() even when el.paused is already true, then forgets it", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  el.paused = true;
  h.advanceBy(LEAVE_TO_IOS_WAIT_MS);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.ctrl.isLeft(el), true);

  assert.equal(h.ctrl.forcePause("button"), true);
  assert.equal(el.pauseCalls, 1);
  assert.equal(h.ctrl.isLeft(el), false);
  assert.equal(h.ctrl.forcePause("button"), false);
  assert.equal(el.pauseCalls, 1);
});

test("rule 4: media-pause within 1500 ms is ignored; after 1500 ms calls el.pause() even if already paused", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  el.paused = true;
  h.advanceBy(LEAVE_TO_IOS_WAIT_MS);

  // At 1500 ms exact boundary: still within 1500 ms -> ignore.
  h.advanceTo(10_000 + LEAVE_TO_IOS_MEDIA_PAUSE_GRACE_MS);
  assert.equal(h.ctrl.forcePause("media-pause"), false);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.ctrl.isLeft(el), true);

  // At 1501 ms: more than 1500 ms after leave -> listener's stop wins.
  h.advanceTo(10_000 + LEAVE_TO_IOS_MEDIA_PAUSE_GRACE_MS + 1);
  assert.equal(h.ctrl.forcePause("media-pause"), true);
  assert.equal(el.pauseCalls, 1);
  assert.equal(h.ctrl.isLeft(el), false);
});

test("rule 4: media-pause within 1500 ms while still waiting keeps timer alive", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  h.advanceBy(100);
  assert.equal(h.ctrl.forcePause("media-pause"), false);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.pendingTimers, 1);
  assert.equal(h.ctrl.isWaiting(el), true);

  el.paused = true;
  h.advanceBy(LEAVE_TO_IOS_WAIT_MS - 100);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.ctrl.isLeft(el), true);
});

test("rule 4: pagehide and unmount call el.pause() even when already paused and clear timer", () => {
  for (const source of ["pagehide", "unmount"]) {
    const h = createHarness(10_000);
    const el = makeAudio("main", true);

    h.ctrl.leave(el);
    assert.equal(h.pendingTimers, 1);
    assert.equal(h.ctrl.forcePause(source), true);
    assert.equal(el.pauseCalls, 1);
    assert.equal(h.pendingTimers, 0);
    assert.equal(h.ctrl.isLeft(el), false);

    h.advanceBy(LEAVE_TO_IOS_WAIT_MS);
    assert.equal(el.pauseCalls, 1);
  }
});

test("rule 4: forgetting happens before el.pause() runs (re-entrancy safe)", () => {
  const h = createHarness(10_000);
  let leftDuringPause = null;
  const el = {
    id: "main",
    paused: true,
    pauseCalls: 0,
    pause() {
      this.pauseCalls += 1;
      leftDuringPause = h.ctrl.isLeft(el);
    },
  };

  h.ctrl.leave(el);
  h.ctrl.forcePause("button");
  assert.equal(el.pauseCalls, 1);
  assert.equal(leftDuringPause, false);
});

test("rule 5: forget() clears timer and forgets element without calling el.pause()", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  assert.equal(h.pendingTimers, 1);
  assert.equal(h.ctrl.isLeft(el), true);

  h.ctrl.forget();
  assert.equal(h.pendingTimers, 0);
  assert.equal(h.ctrl.isLeft(el), false);
  assert.equal(h.ctrl.isWaiting(el), false);
  assert.equal(el.pauseCalls, 0);

  h.advanceBy(LEAVE_TO_IOS_WAIT_MS * 2);
  assert.equal(el.pauseCalls, 0);
  assert.equal(h.logs.length, 1);
});

test("rule 5: forget() after iOS paused it prevents later button/media pause from calling el.pause()", () => {
  const h = createHarness(10_000);
  const el = makeAudio("main", false);

  h.ctrl.leave(el);
  el.paused = true;
  h.advanceBy(LEAVE_TO_IOS_WAIT_MS);
  assert.equal(h.ctrl.isLeft(el), true);

  h.ctrl.forget();
  assert.equal(h.ctrl.isLeft(el), false);
  assert.equal(h.ctrl.forcePause("button"), false);
  assert.equal(h.ctrl.forcePause("media-pause"), false);
  assert.equal(el.pauseCalls, 0);
});
