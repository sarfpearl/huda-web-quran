/**
 * HuDa Web Quran — AudioContext call sensor (src/lib/player/call-sensor.ts)
 *
 *   node --test tests/player/call-sensor.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { createCallSensor } = require(path.join(ROOT, "src/lib/player/call-sensor.ts"));

function makeFakeContext(initial = "running") {
  let suspendCalls = 0;
  let resumeCalls = 0;
  const ctx = {
    state: initial,
    onstatechange: null,
    async resume() {
      resumeCalls += 1;
      ctx.state = "running";
      ctx.onstatechange?.();
    },
    async suspend() {
      suspendCalls += 1;
      ctx.state = "suspended";
      ctx.onstatechange?.();
    },
    async close() {
      ctx.state = "closed";
    },
    setState(s) {
      ctx.state = s;
      ctx.onstatechange?.();
    },
    get suspendCalls() { return suspendCalls; },
    get resumeCalls() { return resumeCalls; },
  };
  return ctx;
}

test("running -> interrupted -> running fires onInterrupted then onOver(true)", () => {
  const ctx = makeFakeContext("running");
  let interrupted = 0;
  const overs = [];
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => { interrupted += 1; },
    onOver: (mayResume) => { overs.push(mayResume); },
  });

  sensor.start();
  ctx.setState("interrupted");
  assert.equal(interrupted, 1);
  assert.deepEqual(overs, []);

  ctx.setState("running");
  assert.deepEqual(overs, [true]);
});

test("running -> interrupted -> suspended fires onOver(false)", () => {
  const ctx = makeFakeContext("running");
  let interrupted = 0;
  const overs = [];
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => { interrupted += 1; },
    onOver: (mayResume) => { overs.push(mayResume); },
  });

  sensor.start();
  ctx.setState("interrupted");
  ctx.setState("suspended");
  assert.equal(interrupted, 1);
  assert.deepEqual(overs, [false]);
});

test("own suspend and resume emit no callbacks, and stop is skipped while interrupted", () => {
  const ctx = makeFakeContext("suspended");
  let interrupted = 0;
  const overs = [];
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => { interrupted += 1; },
    onOver: (mayResume) => { overs.push(mayResume); },
  });

  sensor.start();
  assert.equal(ctx.resumeCalls, 1);
  assert.equal(interrupted, 0);
  assert.deepEqual(overs, []);

  sensor.stop();
  assert.equal(ctx.suspendCalls, 1);
  assert.equal(interrupted, 0);
  assert.deepEqual(overs, []);

  ctx.setState("running");
  ctx.setState("interrupted");
  assert.equal(interrupted, 1);

  sensor.stop();
  assert.equal(ctx.suspendCalls, 1, "must not suspend while interrupted");
  assert.equal(sensor.state(), "interrupted");
});

test("stop then quick start resumes when delayed suspend lands", async () => {
  let resolveSuspend;
  let resumeCalls = 0;
  let interrupted = 0;
  const overs = [];
  const ctx = {
    state: "running",
    onstatechange: null,
    suspend() {
      return new Promise((resolve) => {
        resolveSuspend = () => {
          ctx.state = "suspended";
          ctx.onstatechange?.();
          resolve();
        };
      });
    },
    async resume() {
      resumeCalls += 1;
      ctx.state = "running";
      ctx.onstatechange?.();
    },
    async close() {
      ctx.state = "closed";
    },
  };
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => { interrupted += 1; },
    onOver: (mayResume) => { overs.push(mayResume); },
  });

  sensor.start();
  sensor.stop();
  // start() sees "running" before suspend finishes.
  sensor.start();
  assert.equal(resumeCalls, 0);

  // Delayed suspend lands while running is wanted: sensor must resume itself.
  resolveSuspend();
  await Promise.resolve();
  assert.equal(resumeCalls, 1);
  assert.equal(sensor.state(), "running");
  assert.equal(interrupted, 0);
  assert.deepEqual(overs, []);
});

test("start while interrupted then suspended reports onOver(false) and resumes context", async () => {
  const ctx = makeFakeContext("running");
  let interrupted = 0;
  const overs = [];
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => { interrupted += 1; },
    onOver: (mayResume) => { overs.push(mayResume); },
  });

  sensor.start();
  ctx.setState("interrupted");
  assert.equal(interrupted, 1);

  // start() called while interrupted keeps running wanted.
  sensor.start();
  const resumesBefore = ctx.resumeCalls;
  ctx.setState("suspended");
  await Promise.resolve();

  assert.deepEqual(overs, [false]);
  assert.equal(ctx.resumeCalls, resumesBefore + 1);
  assert.equal(sensor.state(), "running");
});

test("mayTakeBack false blocks auto resume, and running -> suspended calls onLost", async () => {
  const ctx = makeFakeContext("running");
  let lost = 0;
  const overs = [];
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => {},
    onOver: (mayResume) => { overs.push(mayResume); },
    mayTakeBack: () => false,
    onLost: () => { lost += 1; },
  });

  sensor.start();
  const resumesBefore = ctx.resumeCalls;
  ctx.setState("suspended");
  await Promise.resolve();
  assert.equal(lost, 1);
  assert.equal(ctx.resumeCalls, resumesBefore);

  ctx.setState("interrupted");
  ctx.setState("suspended");
  await Promise.resolve();
  assert.deepEqual(overs, [false]);
  assert.equal(ctx.resumeCalls, resumesBefore);
});

test("own suspend does not fire onLost", () => {
  const ctx = makeFakeContext("running");
  let lost = 0;
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => {},
    onOver: () => {},
    onLost: () => { lost += 1; },
  });

  sensor.start();
  sensor.stop();
  assert.equal(lost, 0);
});

test("clock returns AudioContext currentTime", () => {
  const ctx = makeFakeContext("running");
  ctx.currentTime = 12.5;
  const sensor = createCallSensor({
    create: () => ctx,
    onInterrupted: () => {},
    onOver: () => {},
  });

  assert.equal(sensor.clock(), undefined);
  sensor.start();
  assert.equal(sensor.clock(), 12.5);
});
