/**
 * HuDa Web Quran — hold pause watcher (src/lib/player/hold-pause.ts)
 *
 *   node --test tests/player/hold-pause.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { createHoldPauseWatch } = require(path.join(ROOT, "src/lib/player/hold-pause.ts"));

function createHarness(initialSnapshot = {}, startTime = 10_000) {
  let time = startTime;
  let nextId = 1;
  const timers = new Map();
  const stops = [];
  let keeps = 0;
  const logs = [];
  let snapshot = {
    interrupted: false,
    ownPlayRecently: false,
    stateChangedAt: 0,
    hiddenAt: 0,
    active: { paused: false, ended: false, readyState: 4, currentTime: 22.8 },
    ...initialSnapshot,
  };

  const watch = createHoldPauseWatch({
    now: () => time,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { id, fn, at: time + ms });
      return id;
    },
    clearTimer: (id) => {
      timers.delete(id);
    },
    read: () => snapshot,
    stop: (pausedAt) => stops.push(pausedAt),
    keep: () => {
      keeps += 1;
    },
    log: (msg) => logs.push(msg),
  });

  function setSnapshot(patch) {
    snapshot = { ...snapshot, ...patch };
  }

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

  function jumpAndFireNext(newTime) {
    let earliest = null;
    for (const t of timers.values()) {
      if (!earliest || t.at < earliest.at || (t.at === earliest.at && t.id < earliest.id)) {
        earliest = t;
      }
    }
    assert.ok(earliest, "expected a pending timer");
    timers.delete(earliest.id);
    time = newTime;
    earliest.fn();
  }

  return {
    watch,
    stops,
    get keeps() {
      return keeps;
    },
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
    setSnapshot,
    advanceTo,
    advanceBy,
    jumpAndFireNext,
  };
}

test("replay of iPhone lock log: main playing, hidden, hold paused, time moves on -> keep once, never stop", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 22.8 },
    },
    10_002,
  );

  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);
  assert.equal(h.stops.length, 0);
  assert.equal(h.keeps, 0);

  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 23.05 } });
  h.advanceBy(250);

  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), false);
  assert.equal(h.pendingTimers, 0);

  // Even a late statechange 10 s later must not trigger anything from the watch.
  h.advanceBy(10_000);
  h.watch.onStateChange();
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
});

test("hold pause a few ms before hidden -> keep when clip advances", () => {
  const h = createHarness(
    {
      hiddenAt: 0,
      active: { paused: false, ended: false, readyState: 4, currentTime: 10.0 },
    },
    10_000,
  );

  // Page is already hidden in read() when hold pause arrives before visibilitychange.
  h.setSnapshot({ hiddenAt: 10_000 });
  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);

  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 10.25 } });
  h.advanceBy(250);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
});

test("hold pause in gap a few ms before visibilitychange (hiddenAt = now) -> watches and keeps", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: null,
    },
    10_000,
  );

  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.1 } });
  h.advanceBy(250);
  assert.equal(h.watch.pending(), true);
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.85 } });
  h.advanceBy(750);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
});

test("real call: hold paused, then main paused by iOS -> stop at 1000 ms, once, with pausedAt", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 22.8 },
    },
    10_050,
  );

  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);

  // First paused reading at 250 ms waits to confirm it is not a short hand-over.
  h.setSnapshot({ active: { paused: true, ended: false, readyState: 4, currentTime: 22.9 } });
  h.advanceBy(250);
  assert.equal(h.stops.length, 0);
  assert.equal(h.keeps, 0);
  assert.equal(h.watch.pending(), true);

  // Still paused at 1000 ms -> stop once with original pausedAt.
  h.advanceBy(750);
  assert.deepEqual(h.stops, [10_050]);
  assert.equal(h.keeps, 0);
  assert.equal(h.watch.pending(), false);
  assert.equal(h.pendingTimers, 0);

  h.advanceBy(5_000);
  assert.deepEqual(h.stops, [10_050]);
});

test("lock in the gap where main waits paused after a meaning, plays again by 1000 ms -> keep", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: true, ended: false, readyState: 4, currentTime: 20.0 },
    },
    10_000,
  );

  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);

  // Still paused at 250 ms while handing over from the meaning clip.
  h.advanceBy(250);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), true);

  // Main starts playing again by 1000 ms and moves forward.
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 20.1 } });
  h.advanceBy(750);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), true);

  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 22.1 } });
  h.advanceBy(2_000);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), false);
});

test("hand-over exactly on the 250 ms check -> keep", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 18.0 },
    },
    10_000,
  );

  h.watch.onHoldPause();
  h.setSnapshot({ active: { paused: true, ended: false, readyState: 4, currentTime: 18.5 } });
  h.advanceBy(250);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), true);

  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.2 } });
  h.advanceBy(750);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), true);

  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 2.2 } });
  h.advanceBy(2_000);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), false);
});

test("late single timer past 3000 ms with clip paused -> stop", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 15.0 },
    },
    10_000,
  );

  h.watch.onHoldPause();
  h.setSnapshot({ active: { paused: true, ended: false, readyState: 4, currentTime: 15.1 } });
  h.jumpAndFireNext(13_500);
  assert.deepEqual(h.stops, [10_000]);
  assert.equal(h.keeps, 0);
  assert.equal(h.pendingTimers, 0);
});

test("sensor interrupted stops at once on hold pause", () => {
  const h = createHarness({ interrupted: true }, 12_000);
  h.watch.onHoldPause();
  assert.deepEqual(h.stops, [12_000]);
  assert.equal(h.keeps, 0);
  assert.equal(h.watch.pending(), false);
  assert.equal(h.pendingTimers, 0);
});

test("sensor interrupted during watch stops with original pausedAt", () => {
  const h = createHarness(
    {
      interrupted: false,
      active: { paused: false, ended: false, readyState: 4, currentTime: 5.0 },
    },
    12_000,
  );
  h.watch.onHoldPause();
  h.setSnapshot({ interrupted: true });
  h.advanceBy(250);
  assert.deepEqual(h.stops, [12_000]);
  assert.equal(h.keeps, 0);
  assert.equal(h.pendingTimers, 0);
});

test("statechange just before hold pause stops at once; with ownPlayRecently it watches", () => {
  const h1 = createHarness({ stateChangedAt: 9_800, ownPlayRecently: false }, 10_000);
  h1.watch.onHoldPause();
  assert.deepEqual(h1.stops, [10_000]);
  assert.equal(h1.watch.pending(), false);

  const h2 = createHarness({ stateChangedAt: 9_800, ownPlayRecently: true }, 10_000);
  h2.watch.onHoldPause();
  assert.equal(h2.stops.length, 0);
  assert.equal(h2.watch.pending(), true);
  h2.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 23.1 } });
  h2.advanceBy(250);
  assert.equal(h2.keeps, 1);
});

test("statechange during watch stops unless ownPlayRecently", () => {
  const h1 = createHarness({ ownPlayRecently: false }, 10_000);
  h1.watch.onHoldPause();
  h1.advanceTo(10_100);
  h1.watch.onStateChange();
  assert.deepEqual(h1.stops, [10_000]);
  assert.equal(h1.watch.pending(), false);
  assert.equal(h1.pendingTimers, 0);

  const h2 = createHarness({ ownPlayRecently: true }, 10_000);
  h2.watch.onHoldPause();
  h2.advanceTo(10_100);
  h2.watch.onStateChange();
  assert.equal(h2.stops.length, 0);
  assert.equal(h2.watch.pending(), true);
  h2.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 23.1 } });
  h2.advanceBy(200);
  assert.equal(h2.keeps, 1);
});

test("hold paused while nothing sounds and page is visible -> stop at once", () => {
  for (const active of [
    null,
    { paused: true, ended: false, readyState: 4, currentTime: 10 },
    { paused: true, ended: true, readyState: 4, currentTime: 10 },
  ]) {
    const h = createHarness({ hiddenAt: 0, active }, 10_000);
    h.watch.onHoldPause();
    assert.deepEqual(h.stops, [10_000]);
    assert.equal(h.watch.pending(), false);
    assert.equal(h.pendingTimers, 0);
  }
});

test("lock in the gap between two clips: next clip starts -> keep", () => {
  const h = createHarness(
    {
      hiddenAt: 9_900,
      active: { paused: true, ended: true, readyState: 4, currentTime: 18.4 },
    },
    10_000,
  );
  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);

  // At 250 ms the next clip has just started from 0.0 (time went backwards).
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.02 } });
  h.advanceBy(250);
  assert.equal(h.watch.pending(), true);

  // At 1000 ms it moved forward past +0.05 s.
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.75 } });
  h.advanceBy(750);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
});

test("lock in the gap between two clips: next clip never starts -> stop at final check", () => {
  const h = createHarness(
    {
      hiddenAt: 9_900,
      active: { paused: true, ended: true, readyState: 4, currentTime: 18.4 },
    },
    10_000,
  );
  h.watch.onHoldPause();
  h.advanceBy(250);
  assert.equal(h.watch.pending(), true);
  h.advanceBy(750);
  assert.equal(h.watch.pending(), true);
  h.advanceBy(2000);
  assert.deepEqual(h.stops, [10_000]);
  assert.equal(h.keeps, 0);
  assert.equal(h.watch.pending(), false);
});

test("clip changed mid-watch (time went backwards) restarts progress comparison", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 40.0 },
    },
    10_000,
  );
  h.watch.onHoldPause();

  // New clip starts at 0.2 s: goes backwards, so restart comparison instead of deciding.
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.2 } });
  h.advanceBy(250);
  assert.equal(h.watch.pending(), true);

  // Barely moved: still waiting.
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 0.24 } });
  h.advanceBy(750);
  assert.equal(h.watch.pending(), true);

  // Moved forward > 0.05 s from 0.2 -> keep.
  h.setSnapshot({ active: { paused: false, ended: false, readyState: 4, currentTime: 2.1 } });
  h.advanceBy(2000);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
});

test("buffering (not paused, readyState < 3) at final check -> keep", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 2, currentTime: 15.0 },
    },
    10_000,
  );
  h.watch.onHoldPause();
  h.advanceBy(3_000);
  assert.equal(h.keeps, 1);
  assert.equal(h.stops.length, 0);
  assert.equal(h.watch.pending(), false);
});

test("late background timer uses snapshot elapsed time, not timer count", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 15.0 },
    },
    10_000,
  );
  h.watch.onHoldPause();
  // First timer runs 3.5 s late with no progress and readyState 4 -> final stop immediately.
  h.jumpAndFireNext(13_500);
  assert.deepEqual(h.stops, [10_000]);
  assert.equal(h.keeps, 0);
  assert.equal(h.pendingTimers, 0);
});

test("cancel() triggers neither keep nor stop and clears timers", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 15.0 },
    },
    10_000,
  );
  h.watch.onHoldPause();
  assert.equal(h.watch.pending(), true);
  h.watch.cancel();
  assert.equal(h.watch.pending(), false);
  assert.equal(h.pendingTimers, 0);
  h.advanceBy(5_000);
  assert.equal(h.keeps, 0);
  assert.equal(h.stops.length, 0);
});

test("second onHoldPause during a watch produces only one decision", () => {
  const h = createHarness(
    {
      hiddenAt: 10_000,
      active: { paused: false, ended: false, readyState: 4, currentTime: 22.8 },
    },
    10_000,
  );
  h.watch.onHoldPause();
  h.advanceTo(10_100);
  h.watch.onHoldPause();
  assert.equal(h.pendingTimers, 3);

  h.setSnapshot({ active: { paused: true, ended: false, readyState: 4, currentTime: 22.8 } });
  h.advanceBy(3_000);
  assert.deepEqual(h.stops, [10_000]);
  assert.equal(h.keeps, 0);
  assert.equal(h.pendingTimers, 0);
});
