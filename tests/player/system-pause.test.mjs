/**
 * HuDa Web Quran — system-pause recovery controller (src/lib/player/system-pause.ts)
 *
 *   node --test tests/player/system-pause.test.mjs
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
  createSystemPauseController,
  SYSTEM_PAUSE_MAX_AGE_MS,
  SYSTEM_PROBE_UNREFUSED_MS,
} = require(path.join(ROOT, "src/lib/player/system-pause.ts"));

function createHarness(opts = {}) {
  let time = opts.startTime ?? 10_000;
  let visible = opts.visible ?? true;
  let sensorState = opts.sensorState ?? "suspended";
  let sensorClock = opts.sensorClock;
  let playing = opts.playing ?? false;
  let nextId = 1;
  const timers = new Map();
  const resumes = [];
  const logs = [];
  let sensorStarts = 0;
  let sensorStops = 0;

  const ctrl = createSystemPauseController({
    now: () => time,
    setTimer: (fn, ms) => {
      const id = nextId++;
      timers.set(id, { id, fn, at: time + ms });
      return id;
    },
    clearTimer: (id) => {
      timers.delete(id);
    },
    visible: () => visible,
    sensorState: () => sensorState,
    sensorClock: opts.useClock === false ? undefined : () => sensorClock,
    startSensor: () => {
      sensorStarts += 1;
      opts.onStartSensor?.((s) => {
        sensorState = s;
      });
    },
    stopSensor: () => {
      sensorStops += 1;
    },
    playing: () => playing,
    resume: (why) => {
      resumes.push(why);
      if (opts.onResume) opts.onResume(why, (p) => { playing = p; });
      else playing = true;
    },
    log: (msg) => logs.push(msg),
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
    resumes,
    logs,
    get sensorStarts() {
      return sensorStarts;
    },
    get sensorStops() {
      return sensorStops;
    },
    get pendingTimers() {
      return timers.size;
    },
    get time() {
      return time;
    },
    setTime(t) {
      time = t;
    },
    setVisible(v) {
      visible = v;
    },
    setSensor(s) {
      sensorState = s;
    },
    setClock(c) {
      sensorClock = c;
    },
    setPlaying(p) {
      playing = p;
    },
    advanceTo,
    advanceBy,
  };
}

test("unlocked alarm: initial statechange confirms, later statechange resumes once", () => {
  const h = createHarness({
    visible: true,
    sensorState: "suspended",
    onStartSensor: (set) => set("running"),
  });

  h.ctrl.onSystemPause(10_000, 0);
  assert.equal(h.ctrl.armed(), true);

  h.advanceTo(10_050);
  h.ctrl.onStateChange();
  assert.equal(h.resumes.length, 0);

  // Alarm ends 15 s later.
  h.advanceTo(25_000);
  h.ctrl.onStateChange();
  h.advanceBy(300);
  assert.deepEqual(h.resumes, ["statechange"]);

  // Next check sees playing() === true and disarms.
  h.advanceBy(1_000);
  assert.equal(h.ctrl.armed(), false);
  assert.deepEqual(h.resumes, ["statechange"]);
});

test("locked alarm: iOS plays hold clip -> resumes even while hidden", () => {
  const h = createHarness({
    visible: false,
    sensorState: "running",
  });

  h.ctrl.onSystemPause(10_000, 0);
  h.advanceTo(16_000);
  h.ctrl.onHoldSelfPlay();
  h.advanceBy(300);
  assert.deepEqual(h.resumes, ["hold played by iOS"]);
  h.advanceBy(1_000);
  assert.equal(h.ctrl.armed(), false);
});

test("sensor never running -> no resume and stays armed", () => {
  const h = createHarness({ visible: true, sensorState: "suspended" });
  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(22_000);
  h.ctrl.onStateChange();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.ctrl.armed(), true);
  assert.ok(h.sensorStarts >= 4);
});

test("sensor interrupted -> no resume", () => {
  const h = createHarness({ visible: false, sensorState: "interrupted" });
  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(16_000);
  h.ctrl.onHoldSelfPlay();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.ctrl.armed(), true);
});

test("no statechange at pause (headphones) + later statechange -> no resume", () => {
  const h = createHarness({ visible: true, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 0);
  h.advanceTo(22_000);
  h.ctrl.onStateChange();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.sensorStarts, 0);
});

test("hidden since pause -> statechange does not resume", () => {
  const h = createHarness({ visible: true, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(12_000);
  h.setVisible(false);
  h.ctrl.onHidden();
  h.advanceTo(20_000);
  h.setVisible(true);
  h.ctrl.onStateChange();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
});

test("cancel -> no resume and disarms", () => {
  const h = createHarness({ visible: true, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(20_000);
  h.ctrl.onStateChange();
  h.ctrl.cancel("pause button");
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.ctrl.armed(), false);
  assert.equal(h.pendingTimers, 0);
  assert.ok(h.logs.some((m) => m.includes("cancel")));
});

test("refused play on first check is retried and accepted on next check", () => {
  let attempts = 0;
  const h = createHarness({
    visible: false,
    sensorState: "running",
    onResume: (_why, setPlaying) => {
      attempts += 1;
      if (attempts >= 2) setPlaying(true);
    },
  });

  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(15_000);
  h.ctrl.onHoldSelfPlay();
  h.advanceBy(300);
  assert.equal(h.resumes.length, 1);
  assert.equal(h.ctrl.armed(), true);

  h.advanceBy(1_000);
  assert.equal(h.resumes.length, 2);
  assert.equal(h.ctrl.armed(), true);

  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 2);
  assert.equal(h.ctrl.armed(), false);
});

test("hold paused again drops hold checks without resuming and stays armed", () => {
  const h = createHarness({ visible: false, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(15_000);
  h.ctrl.onHoldSelfPlay();
  h.advanceBy(100);
  h.ctrl.onHoldPause();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.ctrl.armed(), true);
});

test("past 10 min limit neither statechange nor hold self-play resumes", () => {
  const h = createHarness({ visible: true, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 9_950);
  h.advanceTo(10_000 + SYSTEM_PAUSE_MAX_AGE_MS + 1);
  h.ctrl.onStateChange();
  h.ctrl.onHoldSelfPlay();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
});

test("resume rounds are capped at 3 per 60 s and cap is logged", () => {
  const h = createHarness({
    visible: false,
    sensorState: "running",
    onResume: () => {
      // Simulate refused play so it stays armed for subsequent rounds.
    },
  });

  h.ctrl.onSystemPause(10_000, 9_950);
  for (let i = 0; i < 4; i++) {
    h.advanceTo(12_000 + i * 5_000);
    h.ctrl.onHoldSelfPlay();
    h.advanceBy(3_500);
  }
  // 3 rounds × 3 checks each = 9 resume calls; 4th round is blocked by cap.
  assert.equal(h.resumes.length, 9);
  assert.ok(h.logs.some((m) => m.includes("cap reached")));
});

test("holdOnly never confirms or resumes from statechange", () => {
  const h = createHarness({ visible: true, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 9_950, { holdOnly: true });
  h.advanceTo(22_000);
  h.ctrl.onStateChange();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.sensorStarts, 0);
});

test("holdOnly resumes on hold self-play and onVisible after early hold play", () => {
  const h = createHarness({ visible: false, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 0, { holdOnly: true });

  // Hold self-play within 500 ms is ignored directly, but remembered for onVisible.
  h.advanceTo(10_200);
  h.ctrl.onHoldSelfPlay();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);

  // Returning to visible triggers checks because iOS already played the hold.
  h.setVisible(true);
  h.ctrl.onVisible();
  h.advanceBy(300);
  assert.deepEqual(h.resumes, ["visible after the hold played by iOS"]);
});

test("onVisible does nothing if iOS never played the hold", () => {
  const h = createHarness({ visible: false, sensorState: "running" });
  h.ctrl.onSystemPause(10_000, 0, { holdOnly: true });
  h.advanceTo(15_000);
  h.setVisible(true);
  h.ctrl.onVisible();
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);
});

test("owner case: double statechange (-329 ms and +2 ms), refused 20 s then allowed -> one resume after 2 allowed looks", () => {
  const h = createHarness({ visible: true, sensorState: "suspended", startTime: 15_801 });
  h.ctrl.onStateChange();
  h.setTime(16_130);
  h.ctrl.onSystemPause(16_130, 15_801);
  h.setTime(16_132);
  h.ctrl.onStateChange();
  assert.ok(h.logs.some((m) => m.includes("probing for the end of the call")));

  // Refused for 20 s.
  h.advanceBy(20_000);
  assert.equal(h.resumes.length, 0);

  // First allowed look does not resume yet.
  h.setSensor("running");
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);

  // Second allowed look resumes once.
  h.advanceBy(2_000);
  assert.deepEqual(h.resumes, ["call over (probe)"]);

  // Next look sees playing() === true and disarms.
  h.advanceBy(2_000);
  assert.equal(h.ctrl.armed(), false);
  assert.equal(h.pendingTimers, 0);
});

test("probe allowed from the start -> never resumes and gives up at 90 s", () => {
  const h = createHarness({ visible: true, sensorState: "running", startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  h.advanceBy(SYSTEM_PROBE_UNREFUSED_MS + 2_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.sensorStops, 1);
  assert.equal(h.pendingTimers, 0);
  assert.equal(h.ctrl.armed(), true);
  assert.ok(h.logs.some((m) => m.includes("never refused")));
});

test("probe allowed while ringing, then refused when answered, then allowed -> resumes", () => {
  const h = createHarness({ visible: true, sensorState: "running", startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);

  // Answered: refused.
  h.setSensor("suspended");
  h.advanceBy(4_000);
  assert.equal(h.resumes.length, 0);

  // Call ended: two allowed looks.
  h.setSensor("running");
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);
  h.advanceBy(2_000);
  assert.deepEqual(h.resumes, ["call over (probe)"]);
});

test("probe treats running with a still clock as refused", () => {
  const h = createHarness({ visible: true, sensorState: "running", sensorClock: 5.0, startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  // First running look establishes baseline 5.0 (allowed, not refused yet).
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);

  // Second running look still at 5.0 -> refused!
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);
  assert.ok(h.logs.some((m) => m.includes("probe refused")));

  // Clock advances past 5.0 -> first allowed after refusal, then second resumes.
  h.setClock(6.0);
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);
  h.setClock(7.0);
  h.advanceBy(2_000);
  assert.deepEqual(h.resumes, ["call over (probe)"]);
});

test("statechanges during probe never resume", () => {
  const h = createHarness({ visible: true, sensorState: "suspended", startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  h.advanceBy(5_000);
  h.ctrl.onStateChange();
  h.advanceBy(5_000);
  h.ctrl.onStateChange();
  assert.equal(h.resumes.length, 0);
  assert.ok(h.logs.some((m) => m.includes("statechange while probing")));
});

test("cancel during probe stops sensor only for stop reasons and never resumes", () => {
  const h1 = createHarness({ visible: true, sensorState: "suspended", startTime: 10_000 });
  h1.ctrl.onStateChange();
  h1.setTime(10_200);
  h1.ctrl.onSystemPause(10_200, 10_000);
  h1.setTime(10_210);
  h1.ctrl.onStateChange();
  h1.ctrl.cancel("pause button");
  assert.equal(h1.sensorStops, 1);
  assert.equal(h1.pendingTimers, 0);
  h1.setSensor("running");
  h1.advanceBy(10_000);
  assert.equal(h1.resumes.length, 0);

  const h2 = createHarness({ visible: true, sensorState: "suspended", startTime: 10_000 });
  h2.ctrl.onStateChange();
  h2.setTime(10_200);
  h2.ctrl.onSystemPause(10_200, 10_000);
  h2.setTime(10_210);
  h2.ctrl.onStateChange();
  h2.ctrl.cancel("manual resume");
  assert.equal(h2.sensorStops, 0);
});

test("hidden stops probe loop and visible restarts it with a reset look", () => {
  const h = createHarness({ visible: true, sensorState: "suspended", startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  // First look sees refused.
  h.advanceBy(2_000);
  assert.ok(h.logs.some((m) => m.includes("probe refused")));

  h.setVisible(false);
  h.ctrl.onHidden();
  assert.equal(h.pendingTimers, 0);

  h.setVisible(true);
  h.setSensor("running");
  h.ctrl.onVisible();
  // First look after visible only resets and restarts sensor; next 2 looks allow & resume.
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);
  h.advanceBy(2_000);
  assert.equal(h.resumes.length, 0);
  h.advanceBy(2_000);
  assert.deepEqual(h.resumes, ["call over (probe)"]);
});

test("probe stops and disarms if playing() becomes true", () => {
  const h = createHarness({ visible: true, sensorState: "suspended", startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  h.setPlaying(true);
  h.advanceBy(2_000);
  assert.equal(h.ctrl.armed(), false);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.pendingTimers, 0);
});

test("probe resumes respect the 3 per 60 s cap", () => {
  const h = createHarness({
    visible: true,
    sensorState: "suspended",
    startTime: 10_000,
    onResume: () => {
      // Simulate refused play so the probe keeps looping.
    },
  });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  // First look refused.
  h.advanceBy(2_000);
  h.setSensor("running");
  // 4 rounds × 4 s = 16 s; only first 3 may call resume.
  h.advanceBy(20_000);
  assert.equal(h.resumes.length, 3);
  assert.ok(h.logs.some((m) => m.includes("cap reached")));
});

test("probe stops at 10 min limit", () => {
  const h = createHarness({ visible: true, sensorState: "suspended", startTime: 10_000 });
  h.ctrl.onStateChange();
  h.setTime(10_200);
  h.ctrl.onSystemPause(10_200, 10_000);
  h.setTime(10_210);
  h.ctrl.onStateChange();

  h.advanceTo(10_200 + SYSTEM_PAUSE_MAX_AGE_MS + 2_000);
  assert.equal(h.resumes.length, 0);
  assert.equal(h.pendingTimers, 0);
  assert.ok(h.sensorStops >= 1);
});
