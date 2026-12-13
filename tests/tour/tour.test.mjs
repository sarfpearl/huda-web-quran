/**
 * HuDa Web Quran — tap-to-try tour (REQ-007): the tour's geometry
 * (src/lib/tour/holes.ts) and its session (src/lib/tour/session.ts).
 *
 *   node --test tests/tour/tour.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
// The session talks through window events.
const bus = new EventTarget();
globalThis.window = Object.assign(globalThis.window ?? {}, {
  addEventListener: bus.addEventListener.bind(bus),
  removeEventListener: bus.removeEventListener.bind(bus),
  dispatchEvent: bus.dispatchEvent.bind(bus),
});
const { blockerRects, placeCard, intersects } = require(path.join(ROOT, "src/lib/tour/holes.ts"));
const session = require(path.join(ROOT, "src/lib/tour/session.ts"));

const VIEW = { w: 360, h: 640 };
const area = (rs) => rs.reduce((n, r) => n + r.w * r.h, 0);
const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const pad = (b, p) => ({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p });

// ── T1 blockerRects ──
test("T1 no holes: one blocker, the whole view", () => {
  assert.deepEqual(blockerRects(VIEW, []), [{ x: 0, y: 0, w: 360, h: 640 }]);
});

test("T1 one hole: blockers + hole cover the view, no overlap, hole uncovered", () => {
  const hole = { x: 100, y: 20, w: 44, h: 44 };
  const rs = blockerRects(VIEW, [hole], 4);
  const padded = pad(hole, 4);
  assert.equal(area(rs) + padded.w * padded.h, 360 * 640);
  for (const r of rs) assert.equal(overlap(r, padded), 0);
  for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) assert.equal(overlap(rs[i], rs[j]), 0);
});

test("T1 two holes (text only): both uncovered", () => {
  const a = { x: 20, y: 20, w: 40, h: 40 };
  const b = { x: 290, y: 580, w: 44, h: 44 };
  const rs = blockerRects(VIEW, [a, b], 4);
  for (const r of rs) {
    assert.equal(overlap(r, pad(a, 4)), 0);
    assert.equal(overlap(r, pad(b, 4)), 0);
  }
  assert.equal(area(rs) + 48 * 48 + 52 * 52, 360 * 640);
  assert.ok(rs.length <= 9);
});

test("T1 a hole partly off screen is clamped to the view", () => {
  const rs = blockerRects(VIEW, [{ x: -20, y: 300, w: 40, h: 40 }], 4);
  const visible = { x: 0, y: 296, w: 24, h: 48 };
  assert.equal(area(rs) + visible.w * visible.h, 360 * 640);
  for (const r of rs) assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= 360 && r.y + r.h <= 640);
});

// ── T2 placeCard ──
const base = { view: VIEW, cardW: 328, cardH: 196 };
const cardBox = (p, h = 196) => ({ x: p.card.x, y: p.card.y, w: 328, h });

test("T2 a control at the top: the card goes below it", () => {
  const control = { x: 300, y: 16, w: 44, h: 44 };
  const p = placeCard({ ...base, control });
  assert.equal(p.below, true);
  assert.ok(p.card.y > control.y + control.h);
  assert.equal(intersects(cardBox(p), control), false);
});

test("T2 a control at the bottom: the card goes above it", () => {
  const control = { x: 158, y: 580, w: 44, h: 44 };
  const p = placeCard({ ...base, control });
  assert.equal(p.below, false);
  assert.ok(p.card.y + 196 < control.y);
  assert.equal(p.compact, false);
});

test("T2 a card that would cover the control after clamping flips side", () => {
  // Just above the middle: below would run off the bottom and be clamped onto it.
  const control = { x: 158, y: 300, w: 44, h: 44 };
  const p = placeCard({ ...base, control, cardH: 230 });
  assert.equal(intersects(cardBox(p, 230), { x: 150, y: 292, w: 60, h: 60 }), false);
  assert.equal(p.below, false);
});

test("T2 no side fits (568 px): compact, never over the control", () => {
  const view = { w: 320, h: 568 };
  const control = { x: 138, y: 250, w: 44, h: 44 };
  const p = placeCard({ view, control, cardW: 288, cardH: 260 });
  assert.equal(p.compact, true);
  const ring = { x: 130, y: 242, w: 60, h: 60 };
  // The compact card (title and beads hidden) is ~120 px high.
  assert.equal(intersects({ x: p.card.x, y: p.card.y, w: 288, h: 120 }, ring), false);
});

test("T2 an opened popover is avoided too", () => {
  const control = { x: 300, y: 16, w: 44, h: 44 };
  const panel = { x: 60, y: 60, w: 288, h: 200 };
  const p = placeCard({ ...base, control, panel });
  assert.equal(intersects(cardBox(p), panel), false);
});

test("T2 dock mode: the whole card just under the control's row, never over it", () => {
  const control = { x: 300, y: 16, w: 44, h: 44 };
  const p = placeCard({ ...base, control, dock: true, safeTop: 20 });
  assert.equal(p.dock, true);
  assert.equal(p.compact, false);
  assert.ok(p.card.y >= control.y + control.h + 5);
  assert.ok(p.card.y < 90);
});

test("T2 a control near the right edge (not cut by it) gets the whole lantern", () => {
  // 360 px wide: its right edge at 344, inside the screen.
  const control = { x: 300, y: 16, w: 44, h: 44 };
  const p = placeCard({ ...base, control });
  assert.ok(p.hook.x + 17 <= 360 - 16, "the lantern stays inside the screen");
});

test("D5 the lantern never touches the ring: ≥ 8 px of string, under a top control, over a bottom one", () => {
  const top = { x: 150, y: 16, w: 44, h: 44 };
  const pt = placeCard({ ...base, control: top, haloPad: 5, lanternH: 58 });
  assert.ok(pt.hook.y - (top.y + top.h + 5) >= 8);
  const bottom = { x: 158, y: 560, w: 44, h: 44 };
  const pb = placeCard({ ...base, control: bottom, haloPad: 5, lanternH: 58 });
  assert.ok(bottom.y - 5 - (pb.hook.y + 58) >= 8);
});

test("D6 a control cut by the screen's edge: the lantern stays ≥ 8 px inside", () => {
  const p = placeCard({ ...base, control: { x: 342, y: 300, w: 40, h: 40 }, lanternW: 34 });
  assert.ok(p.hook.x + 17 <= 360 - 8);
});

test("D7 on a phone the card is centred, whatever the control", () => {
  const xs = [16, 150, 300].map((x) => placeCard({ ...base, view: { w: 375, h: 812 }, cardW: 340, control: { x, y: 16, w: 44, h: 44 } }).card.x);
  for (const x of xs) assert.equal(x, 17.5);
});

test("sheetTopFor: under the docked card for a top control; 180 otherwise", async () => {
  const { sheetTopFor } = require(path.join(ROOT, "src/lib/tour/holes.ts"));
  assert.equal(sheetTopFor(VIEW, { x: 300, y: 16, w: 44, h: 44 }, 196), 16 + 44 + 5 + 8 + 196 + 8);
  assert.equal(sheetTopFor(VIEW, { x: 158, y: 580, w: 44, h: 44 }, 196), 180);
  assert.equal(sheetTopFor(VIEW, null, 196), 180);
});

// ── T3 session ──
test("T3 begin / step-end / end are dispatched synchronously; end is idempotent", () => {
  const seen = [];
  const on = (e) => seen.push([e.detail.phase, e.detail.step, session.isTourActive()]);
  window.addEventListener(session.TOUR_SESSION_EVENT, on);
  try {
    session.beginTourSession(false);
    assert.deepEqual(seen.at(-1), ["begin", null, true]);
    session.endTourStep("play");
    assert.deepEqual(seen.at(-1), ["step-end", "play", true]);
    session.endTourSession();
    assert.deepEqual(seen.at(-1), ["end", null, true]);
    assert.equal(session.isTourActive(), false);
    const n = seen.length;
    session.endTourSession();
    session.endTourStep("x");
    assert.equal(seen.length, n, "nothing after the end");
  } finally {
    window.removeEventListener(session.TOUR_SESSION_EVENT, on);
  }
});

test("T3 playback is stored only outside the tour, or when it was playing before", () => {
  assert.equal(session.shouldPersistPlayback(), true);
  session.beginTourSession(false);
  assert.equal(session.shouldPersistPlayback(), false);
  session.endTourSession();
  assert.equal(session.shouldPersistPlayback(), true);
  session.beginTourSession(true);
  assert.equal(session.shouldPersistPlayback(), true);
  session.endTourSession();
});

// ── T4 order: the restore (pause) runs before the stage ends ──
test("T4 after endTourSession the tour is over and the restore has run", () => {
  const log = [];
  const home = (e) => e.detail.phase === "end" && log.push("pause");
  window.addEventListener(session.TOUR_SESSION_EVENT, home);
  // What an onboarding-done listener (e.g. a deep link's autoplay) sees.
  const onDone = () => log.push(session.isTourActive() ? "done-while-active" : "done");
  try {
    session.beginTourSession(false);
    // endTour(): endTourSession() first, then finishStage("tour").
    session.endTourSession();
    onDone();
    assert.deepEqual(log, ["pause", "done"]);
  } finally {
    window.removeEventListener(session.TOUR_SESSION_EVENT, home);
  }
});

// ── Restore: the paused player's way back (src/lib/tour/useTourRestore.ts) ──
const { planAudioRestore } = require(path.join(ROOT, "src/lib/tour/useTourRestore.ts"));
const snapA = (o = {}) => ({ wasPlaying: false, trackId: "s1", time: 12, seqIndex: null, ...o });
const nowA = (o = {}) => ({ trackId: "s1", time: 30, isPrelude: false, seqIndex: null, ...o });

test("R1 nothing loaded before the tour: the tour's track is cued again (first open)", () => {
  assert.deepEqual(planAudioRestore(snapA({ trackId: null, time: 0 }), nowA()), { kind: "cue" });
  // Paused in the Isti'adhah too: cued, never a seek.
  assert.deepEqual(planAudioRestore(snapA({ trackId: null, time: 0 }), nowA({ isPrelude: true })), { kind: "cue" });
});

test("R2 same track: a seek back to the old time (a cue in the prelude); none when it hasn't moved", () => {
  assert.deepEqual(planAudioRestore(snapA(), nowA()), { kind: "seek", t: 12 });
  // In the prelude a seek would play on: cued again at the old time instead (m12).
  assert.deepEqual(planAudioRestore(snapA(), nowA({ isPrelude: true })), { kind: "cueAt", t: 12 });
  assert.deepEqual(planAudioRestore(snapA(), nowA({ time: 12.2 })), { kind: "none" });
});

test("R3 a per-ayah sequence moved to another clip: no seek (it would land in the wrong ayah)", () => {
  assert.deepEqual(planAudioRestore(snapA({ seqIndex: 3 }), nowA({ seqIndex: 4 })), { kind: "none" });
  assert.deepEqual(planAudioRestore(snapA({ seqIndex: 3 }), nowA({ seqIndex: 3 })), { kind: "seek", t: 12 });
});

test("R4 playing before the tour, another track, or nothing loaded now: left alone", () => {
  assert.deepEqual(planAudioRestore(snapA({ wasPlaying: true }), nowA()), { kind: "none" });
  assert.deepEqual(planAudioRestore(snapA(), nowA({ trackId: "s2" })), { kind: "none" });
  assert.deepEqual(planAudioRestore(snapA({ trackId: null }), nowA({ trackId: null })), { kind: "none" });
});

// ── P: the tour's Play (owner, 2026-12-13) ──
test("P1 the opening only, stopped at its last sound's end (m13)", () => {
  const { openingPause } = session;
  const base = { isPrelude: false, preludeType: null, preludeTime: 0, preludeDuration: 0, surah: 36, time: 0, ayah1End: null, rate: 1 };
  // Surah name, then the Bismillah: wait through the name; time the Bismillah's end.
  assert.deepEqual(openingPause({ ...base, isPrelude: true, preludeType: "name" }), { kind: "wait" });
  const b = openingPause({ ...base, isPrelude: true, preludeType: "bismillah", preludeTime: 2, preludeDuration: 5 });
  assert.equal(b.kind, "in");
  assert.ok(b.ms < 3000 && b.ms > 2800, "before the Bismillah's end, never after");
  // At 1.25x the clip ends sooner.
  assert.ok(openingPause({ ...base, isPrelude: true, preludeType: "bismillah", preludeTime: 2, preludeDuration: 5, rate: 1.25 }).ms < 2400);
  // Past the prelude already (another Surah): at once.
  assert.deepEqual(openingPause(base), { kind: "now" });
  // Al-Fatihah: through its Isti'adhah prelude, then up to ayah 1's (Bismillah's) end.
  assert.deepEqual(openingPause({ ...base, surah: 1, isPrelude: true, preludeType: "fatihah", preludeDuration: 6.57 }), { kind: "wait" });
  const f = openingPause({ ...base, surah: 1, time: 1.0, ayah1End: 6.2 });
  assert.equal(f.kind, "in");
  assert.ok(f.ms <= 5200 - 1, "stops before ayah 1 ends: ayah 2 never heard");
  assert.deepEqual(openingPause({ ...base, surah: 1, time: 6.19, ayah1End: 6.2 }), { kind: "now" });
});

test("P1b back to where it was: a Surah restarted for its opening is cued at its old time (m12)", () => {
  const restoreMod = require(path.join(ROOT, "src/lib/tour/useTourRestore.ts"));
  const plan = restoreMod.planAudioRestore;
  const snap = { wasPlaying: false, trackId: "surah-36", time: 120, seqIndex: null };
  assert.deepEqual(plan(snap, { trackId: "surah-36", time: 0, isPrelude: true, seqIndex: null }), { kind: "cueAt", t: 120 });
  assert.deepEqual(plan({ ...snap, time: 0 }, { trackId: "surah-36", time: 0, isPrelude: true, seqIndex: null }), { kind: "none" });
  assert.deepEqual(plan(snap, { trackId: "surah-36", time: 3, isPrelude: false, seqIndex: null }), { kind: "seek", t: 120 });
});

test("P2 the tour's Play is marked only when nothing played before the tour", () => {
  session.beginTourSession(true);
  session.markTourPlay();
  assert.equal(session.isTourPlay(), false);
  session.endTourSession();
  session.beginTourSession(false);
  session.markTourPlay();
  assert.equal(session.isTourPlay(), true);
  session.clearTourPlay();
  assert.equal(session.isTourPlay(), false);
  session.markTourPlay();
  session.endTourSession();
  assert.equal(session.isTourPlay(), false, "ends with the tour");
});

test("P3 Skip while it plays: step-end and end carry keepAudio, so nothing is put back", () => {
  const seen = [];
  const on = (e) => seen.push(e.detail);
  window.addEventListener(session.TOUR_SESSION_EVENT, on);
  session.beginTourSession(false);
  session.endTourStep("play", true);
  session.endTourSession(true);
  session.beginTourSession(false);
  session.endTourStep("play");
  session.endTourSession();
  window.removeEventListener(session.TOUR_SESSION_EVENT, on);
  assert.deepEqual(seen.map((d) => [d.phase, Boolean(d.keepAudio)]), [
    ["begin", false], ["step-end", true], ["end", true],
    ["begin", false], ["step-end", false], ["end", false],
  ]);
});

test("desktop: a tall panel under the control — the card goes beside it, never over it", () => {
  const view = { w: 1280, h: 800 };
  const control = { x: 980, y: 16, w: 44, h: 44 };
  const panel = { x: 696, y: 72, w: 384, h: 706 };
  const p = placeCard({ view, cardW: 340, cardH: 204, control, panel });
  assert.equal(overlap({ x: p.card.x, y: p.card.y, w: 340, h: 204 }, panel), 0);
  assert.ok(p.card.x + 340 <= panel.x);
});

// ── P4 no Surah / Juz sheet over the big player the tour has just ended on ──
test("P4 tourEndedThisVisit: false until a tour ends (finished or skipped) in this visit", () => {
  const file = path.join(ROOT, "src/lib/tour/session.ts");
  delete require.cache[require.resolve(file)];
  const fresh = require(file);
  try {
    assert.equal(fresh.tourEndedThisVisit(), false, "a visit without the tour: the usual rule");
    fresh.endTourSession();
    assert.equal(fresh.tourEndedThisVisit(), false, "no tour ran: nothing ended");
    fresh.beginTourSession(false);
    assert.equal(fresh.tourEndedThisVisit(), false, "still running");
    fresh.endTourSession();
    assert.equal(fresh.tourEndedThisVisit(), true, "ended in this visit: no sheet");
  } finally {
    delete require.cache[require.resolve(file)];
  }
});

// ── O1 keepSteps: a re-made list never loses a step ──
const { keepSteps } = require(path.join(ROOT, "src/lib/tour/order.ts"));
const ALL17 = ["hello", "prayer", "translation", "tajweed", "reciter", "text-only", "reading", "browse", "account", "feedback", "install", "favourites", "bookmark", "share", "community", "play", "bye"];

test("O1 big player folding: Play and Download out of sight for a moment, still 17 steps", () => {
  const shown = ALL17.filter((s) => s !== "play" && s !== "install");
  const list = keepSteps(ALL17, shown);
  assert.equal(list.length, 17);
  assert.deepEqual(list, ALL17);
});

test("O1 folded to the pill: new screen order is taken, nothing dropped or doubled", () => {
  const shown = ["hello", "prayer", "translation", "tajweed", "reciter", "text-only", "reading", "browse", "account", "feedback", "favourites", "bookmark", "install", "play", "share", "community", "bye"];
  assert.deepEqual(keepSteps(ALL17, shown), shown);
});

test("O1 every fold timing (big or compact at start): always 17, each once, ends kept", () => {
  for (let mask = 0; mask < 4; mask++) {
    const hidden = [mask & 1 ? "play" : null, mask & 2 ? "install" : null];
    let list = ALL17;
    list = keepSteps(list, ALL17.filter((s) => !hidden.includes(s)));
    list = keepSteps(list, ALL17);
    assert.equal(list.length, 17);
    assert.equal(new Set(list).size, 17);
    assert.equal(list[0], "hello");
    assert.equal(list.at(-1), "bye");
  }
});

test("O1 a step missing from the first list comes in once it is on screen", () => {
  assert.deepEqual(keepSteps(ALL17.filter((s) => s !== "play"), ALL17), ALL17);
});

// ── O2 restartsOnClose: a panel closed by itself starts the step over ──
const { restartsOnClose } = require(path.join(ROOT, "src/lib/tour/order.ts"));
test("O2 sheet and opened-list steps (prayer, reciter, tajweed) start over; others don't", () => {
  assert.equal(restartsOnClose("sheet"), true);
  assert.equal(restartsOnClose("expanded"), true);
  for (const k of ["play", "text-only", undefined]) assert.equal(restartsOnClose(k), false);
});

// ── D13 the card stays put when the tap's panel opens ──
const panels = require(path.join(ROOT, "src/lib/tour/panels.ts"));
const D13 = [
  // [view, control, target, real panel as measured (no tour)]
  [{ w: 1440, h: 900 }, { x: 1076, y: 22, w: 108, h: 48 }, "tajweed", { x: 1120, y: 83, w: 288, h: 411 }],
  [{ w: 1440, h: 900 }, { x: 1192, y: 22, w: 48, h: 48 }, "reciter", { x: 856, y: 78, w: 384, h: 761 }],
  [{ w: 1440, h: 900 }, { x: 1304, y: 22, w: 48, h: 48 }, "browse", { x: 904, y: 22, w: 448, h: 863 }],
  [{ w: 1440, h: 900 }, { x: 1360, y: 22, w: 48, h: 48 }, "account", { x: 960, y: 22, w: 448, h: 486 }],
  [{ w: 1800, h: 950 }, { x: 1436, y: 22, w: 108, h: 48 }, "tajweed", { x: 1480, y: 83, w: 288, h: 411 }],
  [{ w: 1800, h: 950 }, { x: 1720, y: 22, w: 48, h: 48 }, "account", { x: 1320, y: 22, w: 448, h: 486 }],
  [{ w: 1024, h: 768 }, { x: 660, y: 22, w: 108, h: 48 }, "tajweed", { x: 704, y: 83, w: 288, h: 411 }],
  [{ w: 1024, h: 768 }, { x: 776, y: 22, w: 48, h: 48 }, "reciter", { x: 440, y: 78, w: 384, h: 688 }],
  [{ w: 1024, h: 768 }, { x: 888, y: 22, w: 48, h: 48 }, "browse", { x: 488, y: 22, w: 448, h: 731 }],
  [{ w: 768, h: 1024 }, { x: 458, y: 22, w: 108, h: 48 }, "tajweed", { x: 448, y: 83, w: 288, h: 411 }],
];
for (const [view, control, target, real] of D13) {
  test(`D13 ${target} at ${view.w}: placed clear of its panel before the tap, so the tap doesn't move it`, () => {
    panels.forgetPanels();
    const cardW = 360, cardH = 240;
    const guess = panels.expectedPanel(target, control, view);
    assert.ok(guess, "a guess on tablet / desktop");
    const before = placeCard({ view, control, cardW, cardH, panel: guess });
    const box = { x: before.card.x, y: before.card.y, w: cardW, h: cardH };
    assert.equal(panels.cardStays(box, real, false), true, JSON.stringify({ box, real }));
    // and never over the control
    assert.equal(intersects(box, { x: control.x - 8, y: control.y - 8, w: control.w + 16, h: control.h + 16 }), false);
  });
}

test("D13 a panel seen once is remembered at that size; a phone moves the card", () => {
  panels.forgetPanels();
  const view = { w: 1280, h: 800 };
  const control = { x: 900, y: 22, w: 108, h: 48 };
  panels.rememberPanel("tajweed", view, { x: 950, y: 90, w: 300, h: 400 });
  assert.deepEqual(panels.expectedPanel("tajweed", control, view), { x: 950, y: 90, w: 300, h: 400 });
  assert.equal(panels.expectedPanel("tajweed", control, { w: 390, h: 844 }), null);
  assert.equal(panels.cardStays({ x: 0, y: 0, w: 10, h: 10 }, { x: 500, y: 500, w: 10, h: 10 }, true), false);
  assert.equal(panels.expectedPanel("prayer", control, view), null);
});

// ── Play: the greeting, then the tagline in the app's language ──
const clip = require(path.join(ROOT, "src/lib/tour/clip.ts"));
test("Tagline clip: the app's language, English when there is none", () => {
  assert.equal(clip.taglineSrc("ta"), "/audio/tour/tagline-ta.mp3");
  assert.equal(clip.taglineSrc("ms"), "/audio/tour/tagline-ms.mp3");
  assert.equal(clip.taglineSrc("pt-BR"), "/audio/tour/tagline-en.mp3");
  assert.equal(clip.taglineSrc(undefined), "/audio/tour/tagline-en.mp3");
  assert.equal(clip.TOUR_TAGLINE_LANGS.length, 10);
});

test("Tagline clip: greeting then tagline as one sequence; pause stops both", () => {
  class FakeAudio extends EventTarget {
    constructor() { super(); this.src = ""; this.paused = true; this.ended = false; this.currentTime = 0; this.muted = false; this.preload = ""; }
    play() { this.paused = false; this.ended = false; return Promise.resolve(); }
    pause() { if (!this.paused) { this.paused = true; this.dispatchEvent(new Event("pause")); } }
    finish() { this.paused = true; this.ended = true; this.dispatchEvent(new Event("pause")); this.dispatchEvent(new Event("ended")); }
  }
  globalThis.Audio = FakeAudio;
  const parts = [];
  const offP = clip.onTourClipPart((p) => parts.push(p));
  const ons = [];
  const offO = clip.onTourClip((o) => ons.push(o));
  const a = clip.prepareTourClip("ta");
  clip.playTourClip("ta");
  assert.equal(clip.tourClipPart(), "salam");
  a.finish();
  assert.equal(clip.tourClipPart(), "tagline");
  assert.ok(a.src.endsWith("tagline-ta.mp3"), "chained on the same element (iOS: no new tap)");
  assert.equal(clip.isTourClipOn(), true);
  a.finish();
  assert.equal(clip.isTourClipOn(), false);
  assert.deepEqual(parts, ["salam", "tagline", null]);
  assert.deepEqual(ons, [true, false], "one sequence: on once, off once");
  // ⏸ during the greeting stops both: no tagline after.
  clip.playTourClip("ta");
  clip.stopTourClip();
  assert.equal(clip.isTourClipOn(), false);
  // A missing tagline file: the English one.
  clip.playTourClip("ta");
  a.finish();
  a.dispatchEvent(new Event("error"));
  assert.ok(a.src.endsWith("tagline-en.mp3"));
  assert.equal(clip.tourClipPart(), "tagline");
  a.finish();
  assert.equal(clip.isTourClipOn(), false);
  offP();
  offO();
  delete globalThis.Audio;
});
