/**
 * HuDa Web Quran — iOS Safari rapid-tap zoom guard (src/lib/tapZoomGuard.ts)
 *
 *   node --test tests/player/tap-zoom-guard.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
require(path.join(ROOT, "scripts/qa/lib/load.cjs"));
const { isRepeatTap, installTapZoomGuard } = require(path.join(ROOT, "src/lib/tapZoomGuard.ts"));

class FakeMouseEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = Boolean(init.bubbles);
    this.cancelable = Boolean(init.cancelable);
    this.composed = Boolean(init.composed);
    this.clientX = init.clientX ?? 0;
    this.clientY = init.clientY ?? 0;
    this.detail = init.detail ?? 0;
  }
}

function matchesSelector(el, selector) {
  const parts = selector.split(",").map((s) => s.trim());
  return parts.some((part) => {
    if (part === "[data-player-shell]") return Boolean(el.attrs?.["data-player-shell"]);
    if (part === "[role=button]") return el.attrs?.role === "button";
    if (part === "[role=slider]") return el.attrs?.role === "slider";
    if (part === "[role=dialog]") return el.attrs?.role === "dialog";
    if (part === "[aria-modal]") return el.attrs?.["aria-modal"] !== undefined;
    if (part === "[contenteditable]") return Boolean(el.attrs?.contenteditable);
    return el.tag === part;
  });
}

function createFakeElement(
  tag,
  {
    attrs = {},
    parent = null,
    rect = null,
    disabled = false,
    isConnected = true,
    style = {},
    scrollHeight = 0,
    clientHeight = 0,
  } = {},
) {
  const dispatched = [];
  const nodeListeners = new Map();
  const el = {
    tag,
    attrs,
    parentElement: parent,
    disabled,
    isConnected,
    style,
    scrollHeight,
    clientHeight,
    dispatched,
    nodeListeners,
    closest(selector) {
      let cur = el;
      while (cur) {
        if (matchesSelector(cur, selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    },
    contains(other) {
      for (let cur = other; cur; cur = cur.parentElement) if (cur === el) return true;
      return false;
    },
    getAttribute(name) {
      return el.attrs?.[name] ?? null;
    },
    getBoundingClientRect() {
      return rect;
    },
    addEventListener(type, fn, opts) {
      if (!nodeListeners.has(type)) nodeListeners.set(type, []);
      nodeListeners.get(type).push({ fn, once: Boolean(opts?.once) });
    },
    removeEventListener(type, fn) {
      const list = nodeListeners.get(type);
      if (!list) return;
      nodeListeners.set(
        type,
        list.filter((entry) => entry.fn !== fn),
      );
    },
    emitSelf(type, ev) {
      const list = [...(nodeListeners.get(type) ?? [])];
      for (const entry of list) {
        if (entry.once) el.removeEventListener(type, entry.fn);
        entry.fn(ev);
      }
      return ev;
    },
    dispatchEvent(ev) {
      dispatched.push(ev);
      return true;
    },
  };
  return el;
}

function createFakeDocument({ documentElement = null, scrollingElement = documentElement } = {}) {
  const listeners = new Map();
  const calls = [];
  const doc = {
    documentElement,
    scrollingElement,
    defaultView: {
      MouseEvent: FakeMouseEvent,
      getComputedStyle(node) {
        return node?.style ?? {};
      },
    },
    listeners,
    calls,
    addEventListener(type, fn, opts) {
      calls.push({ action: "add", type, opts });
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ fn, opts });
    },
    removeEventListener(type, fn, opts) {
      calls.push({ action: "remove", type, opts });
      const list = listeners.get(type);
      if (!list) return;
      listeners.set(
        type,
        list.filter((entry) => entry.fn !== fn),
      );
    },
    emit(type, ev) {
      const list = listeners.get(type) ?? [];
      for (const entry of [...list]) {
        entry.fn(ev);
      }
      return ev;
    },
  };
  return doc;
}

function makeTouchEvent({
  target,
  touches = [],
  changedTouches = touches,
  timeStamp = 0,
  cancelable = true,
}) {
  return {
    target,
    touches,
    changedTouches,
    timeStamp,
    cancelable,
    defaultPrevented: false,
    preventDefault() {
      if (this.cancelable) this.defaultPrevented = true;
    },
  };
}

function tap(
  doc,
  target,
  { x = 100, y = 200, start = 0, end = 40, endX = x, endY = y, cancelable = true } = {},
) {
  const startEv = doc.emit(
    "touchstart",
    makeTouchEvent({
      target,
      touches: [{ clientX: x, clientY: y }],
      timeStamp: start,
      cancelable,
    }),
  );
  const endEv = doc.emit(
    "touchend",
    makeTouchEvent({
      target,
      touches: [],
      changedTouches: [{ clientX: endX, clientY: endY }],
      timeStamp: end,
      cancelable,
    }),
  );
  return { startEv, endEv };
}

test("isRepeatTap checks < 500 ms and < 80 px", () => {
  assert.equal(isRepeatTap({ x: 100, y: 100, t: 1000 }, { x: 100, y: 100, t: 1499 }), true);
  assert.equal(isRepeatTap({ x: 100, y: 100, t: 1000 }, { x: 100, y: 100, t: 1500 }), false);
  assert.equal(isRepeatTap({ x: 100, y: 100, t: 1000 }, { x: 179, y: 100, t: 1100 }), true);
  assert.equal(isRepeatTap({ x: 100, y: 100, t: 1000 }, { x: 180, y: 100, t: 1100 }), false);
  assert.equal(isRepeatTap({ x: 100, y: 100, t: 1000 }, { x: 100, y: 100, t: 900 }), false);
});

test("first tap is left wholly untouched", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  const { startEv, endEv } = tap(doc, btn, { x: 50, y: 50, start: 100, end: 140 });
  assert.equal(startEv.defaultPrevented, false);
  assert.equal(endEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);
});

test("repeat tap in the same control is cancelled and emits one click", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 50, y: 50, start: 100, end: 140 });
  const { startEv, endEv } = tap(doc, btn, { x: 60, y: 55, start: 300, end: 340 });

  assert.equal(startEv.defaultPrevented, true);
  assert.equal(endEv.defaultPrevented, true);
  assert.equal(btn.dispatched.length, 1);
  assert.equal(btn.nodeListeners.get("touchend")?.length ?? 0, 0);
  assert.equal(btn.nodeListeners.get("touchcancel")?.length ?? 0, 0);

  const click = btn.dispatched[0];
  assert.equal(click.type, "click");
  assert.equal(click.bubbles, true);
  assert.equal(click.cancelable, true);
  assert.equal(click.composed, true);
  assert.equal(click.clientX, 60);
  assert.equal(click.clientY, 55);
  assert.equal(click.detail, 1);
});

test("tap that is too late (500 ms) or too far (80 px) is untouched", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 100, y: 100, start: 100, end: 140 });
  const late = tap(doc, btn, { x: 100, y: 100, start: 640, end: 680 });
  assert.equal(late.startEv.defaultPrevented, false);
  assert.equal(late.endEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);

  const far = tap(doc, btn, { x: 180, y: 100, start: 800, end: 840 });
  assert.equal(far.startEv.defaultPrevented, false);
  assert.equal(far.endEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);
});

test("different buttons on a scrolling page outside the player shell are untouched", () => {
  const root = createFakeElement("html", { scrollHeight: 2000, clientHeight: 800 });
  const doc = createFakeDocument({ documentElement: root });
  installTapZoomGuard(doc);
  const btnA = createFakeElement("button", { parent: root });
  const btnB = createFakeElement("button", { parent: root });

  tap(doc, btnA, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, btnB, { x: 120, y: 100, start: 250, end: 290 });

  assert.equal(second.startEv.defaultPrevented, false);
  assert.equal(second.endEv.defaultPrevented, false);
  assert.equal(btnA.dispatched.length, 0);
  assert.equal(btnB.dispatched.length, 0);
});

test("two spots inside the player shell are held", () => {
  const root = createFakeElement("html", { scrollHeight: 2000, clientHeight: 800 });
  const doc = createFakeDocument({ documentElement: root });
  installTapZoomGuard(doc);
  const shell = createFakeElement("div", {
    parent: root,
    attrs: { "data-player-shell": "true" },
  });
  const prevBtn = createFakeElement("button", { parent: shell });
  const nextBtn = createFakeElement("button", { parent: shell });

  tap(doc, prevBtn, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, nextBtn, { x: 140, y: 100, start: 260, end: 300 });

  assert.equal(second.startEv.defaultPrevented, true);
  assert.equal(second.endEv.defaultPrevented, true);
  assert.equal(prevBtn.dispatched.length, 0);
  assert.equal(nextBtn.dispatched.length, 1);
});

test("near miss after a button tap clicks that button once and keeps remembering it", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const bg = createFakeElement("div");
  const btn = createFakeElement("button", {
    parent: bg,
    rect: { left: 100, right: 140, top: 100, bottom: 140 },
  });

  tap(doc, btn, { x: 120, y: 120, start: 100, end: 140 });
  const nearMiss = tap(doc, bg, { x: 160, y: 120, start: 250, end: 290 });
  assert.equal(nearMiss.startEv.defaultPrevented, true);
  assert.equal(nearMiss.endEv.defaultPrevented, true);
  assert.equal(btn.dispatched.length, 1);
  assert.equal(bg.dispatched.length, 0);

  const secondNearMiss = tap(doc, bg, { x: 155, y: 120, start: 350, end: 390 });
  assert.equal(secondNearMiss.startEv.defaultPrevented, true);
  assert.equal(btn.dispatched.length, 2);
  assert.equal(bg.dispatched.length, 0);
});

test("a miss over 20 px away clicks the touched element", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const bg = createFakeElement("div");
  const btn = createFakeElement("button", {
    parent: bg,
    rect: { left: 100, right: 140, top: 100, bottom: 140 },
  });

  tap(doc, btn, { x: 120, y: 120, start: 100, end: 140 });
  const farMiss = tap(doc, bg, { x: 161, y: 120, start: 250, end: 290 });
  assert.equal(farMiss.startEv.defaultPrevented, true);
  assert.equal(farMiss.endEv.defaultPrevented, true);
  assert.equal(btn.dispatched.length, 0);
  assert.equal(bg.dispatched.length, 1);
});

test("repeat on a scrolling area without a control is untouched", () => {
  const root = createFakeElement("html", { scrollHeight: 800, clientHeight: 800 });
  const scroller = createFakeElement("div", {
    parent: root,
    style: { overflowY: "auto" },
    scrollHeight: 1200,
    clientHeight: 400,
  });
  const text = createFakeElement("p", { parent: scroller });
  const doc = createFakeDocument({ documentElement: root });
  installTapZoomGuard(doc);

  tap(doc, text, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, text, { x: 102, y: 102, start: 240, end: 280 });
  assert.equal(second.startEv.defaultPrevented, false);
  assert.equal(second.endEv.defaultPrevented, false);
  assert.equal(text.dispatched.length, 0);
});

test("repeat on a non-scrolling background (including overflow: hidden doc) is held", () => {
  const root = createFakeElement("html", {
    style: { overflow: "hidden" },
    scrollHeight: 1200,
    clientHeight: 800,
  });
  const bg = createFakeElement("div", { parent: root });
  const doc = createFakeDocument({ documentElement: root });
  installTapZoomGuard(doc);

  tap(doc, bg, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, bg, { x: 105, y: 100, start: 240, end: 280 });
  assert.equal(second.startEv.defaultPrevented, true);
  assert.equal(second.endEv.defaultPrevented, true);
  assert.equal(bg.dispatched.length, 1);
});

test("icon removed during the tap still gives exactly one click on the button", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");
  const icon = createFakeElement("svg", { parent: btn });

  tap(doc, icon, { x: 100, y: 100, start: 100, end: 140 });
  const startEv = doc.emit(
    "touchstart",
    makeTouchEvent({
      target: icon,
      touches: [{ clientX: 100, clientY: 100 }],
      timeStamp: 240,
    }),
  );
  assert.equal(startEv.defaultPrevented, true);

  // React swaps out the icon before touchend; detached node fires touchend directly.
  icon.isConnected = false;
  icon.parentElement = null;
  const endEv = icon.emitSelf(
    "touchend",
    makeTouchEvent({
      target: icon,
      touches: [],
      changedTouches: [{ clientX: 100, clientY: 100 }],
      timeStamp: 280,
    }),
  );
  assert.equal(endEv.defaultPrevented, true);
  assert.equal(icon.dispatched.length, 0);
  assert.equal(btn.dispatched.length, 1);
  assert.equal(icon.nodeListeners.get("touchend")?.length ?? 0, 0);
  assert.equal(icon.nodeListeners.get("touchcancel")?.length ?? 0, 0);
});

test("disabled button gives no click", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button", { disabled: true });
  const icon = createFakeElement("svg", { parent: btn });

  tap(doc, icon, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, icon, { x: 100, y: 100, start: 240, end: 280 });
  assert.equal(second.startEv.defaultPrevented, true);
  assert.equal(icon.dispatched.length, 0);
  assert.equal(btn.dispatched.length, 0);
});

test("non-cancelable event is never held and gives no click", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, btn, { x: 100, y: 100, start: 240, end: 280, cancelable: false });
  assert.equal(second.startEv.defaultPrevented, false);
  assert.equal(second.endEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);
});

test("editable elements are never held", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const shell = createFakeElement("div", { attrs: { "data-player-shell": "true" } });
  const input = createFakeElement("input", { parent: shell });

  tap(doc, input, { x: 100, y: 100, start: 100, end: 140 });
  const second = tap(doc, input, { x: 102, y: 101, start: 200, end: 240 });

  assert.equal(second.startEv.defaultPrevented, false);
  assert.equal(second.endEv.defaultPrevented, false);
  assert.equal(input.dispatched.length, 0);
});

test("drag (> 10 px) gives no click and resets the previous tap", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 100, y: 100, start: 100, end: 140 });
  const dragged = tap(doc, btn, { x: 100, y: 100, endX: 111, endY: 100, start: 250, end: 300 });
  assert.equal(dragged.startEv.defaultPrevented, true);
  assert.equal(dragged.endEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);

  const afterDrag = tap(doc, btn, { x: 100, y: 100, start: 350, end: 390 });
  assert.equal(afterDrag.startEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);
});

test("two fingers and touchcancel reset the tap state", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 100, y: 100, start: 100, end: 140 });
  doc.emit(
    "touchstart",
    makeTouchEvent({
      target: btn,
      touches: [
        { clientX: 100, clientY: 100 },
        { clientX: 150, clientY: 150 },
      ],
      timeStamp: 200,
    }),
  );
  const afterPinch = tap(doc, btn, { x: 100, y: 100, start: 250, end: 290 });
  assert.equal(afterPinch.startEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);

  doc.emit("touchcancel", makeTouchEvent({ target: btn, touches: [], timeStamp: 320 }));
  const afterCancel = tap(doc, btn, { x: 100, y: 100, start: 350, end: 390 });
  assert.equal(afterCancel.startEv.defaultPrevented, false);
  assert.equal(btn.dispatched.length, 0);
});

test("clean-up removes document and active node listeners", () => {
  const doc = createFakeDocument();
  const cleanup = installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 100, y: 100, start: 100, end: 140 });
  doc.emit(
    "touchstart",
    makeTouchEvent({
      target: btn,
      touches: [{ clientX: 100, clientY: 100 }],
      timeStamp: 240,
    }),
  );
  assert.equal(btn.nodeListeners.get("touchend")?.length, 1);
  assert.equal(btn.nodeListeners.get("touchcancel")?.length, 1);

  for (const type of ["touchstart", "touchend", "touchcancel"]) {
    assert.equal(doc.listeners.get(type)?.length, 1);
    assert.deepEqual(doc.listeners.get(type)[0].opts, { passive: false, capture: true });
  }

  cleanup();
  assert.equal(btn.nodeListeners.get("touchend")?.length, 0);
  assert.equal(btn.nodeListeners.get("touchcancel")?.length, 0);
  for (const type of ["touchstart", "touchend", "touchcancel"]) {
    assert.equal(doc.listeners.get(type)?.length, 0);
  }
});

function safariClick(doc, target, timeStamp, isTrusted = true, x = 50, y = 50) {
  const ev = {
    clientX: x,
    clientY: y,
    target,
    timeStamp,
    isTrusted,
    defaultPrevented: false,
    stopped: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopImmediatePropagation() {
      this.stopped = true;
    },
  };
  return doc.emit("click", ev);
}

const NEXT_RECT = { left: 100, right: 140, top: 100, bottom: 140 };

test("a slider beside the button gets its own tap, not a near miss", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const shell = createFakeElement("div", { attrs: { "data-player-shell": "1" } });
  const next = createFakeElement("button", { parent: shell, rect: NEXT_RECT });
  const ring = createFakeElement("div", { parent: shell, attrs: { role: "slider" } });
  const cover = createFakeElement("span", { parent: ring });

  tap(doc, next, { x: 120, y: 120, start: 100, end: 140 });
  tap(doc, cover, { x: 150, y: 120, start: 250, end: 290 });
  assert.equal(next.dispatched.length, 0);
  assert.equal(cover.dispatched.length, 1);
});

test("a button covered by a sheet's backdrop is not clicked by a near miss", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button", { rect: NEXT_RECT });
  const backdrop = createFakeElement("div");

  tap(doc, btn, { x: 120, y: 120, start: 100, end: 140 });
  doc.elementFromPoint = () => backdrop;
  tap(doc, backdrop, { x: 150, y: 120, start: 250, end: 290 });
  assert.equal(btn.dispatched.length, 0);
  assert.equal(backdrop.dispatched.length, 1);
});

test("a sideways scrolling row keeps its swipe after a tap on a neighbour", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const row = createFakeElement("div", { style: { overflowX: "auto" } });
  row.scrollWidth = 900;
  row.clientWidth = 300;
  const one = createFakeElement("button", { parent: row });
  const two = createFakeElement("button", { parent: row });

  tap(doc, one, { x: 100, y: 100, start: 100, end: 140 });
  const { startEv } = tap(doc, two, { x: 130, y: 100, start: 250, end: 290 });
  assert.equal(startEv.defaultPrevented, false);
});

test("a run that starts with a near miss learns the button from Safari's click", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const bg = createFakeElement("div");
  const btn = createFakeElement("button", { parent: bg, rect: NEXT_RECT });

  tap(doc, bg, { x: 150, y: 120, start: 100, end: 140 });
  const native = safariClick(doc, btn, 150);
  assert.equal(native.stopped, false);
  tap(doc, bg, { x: 152, y: 120, start: 250, end: 290 });
  assert.equal(btn.dispatched.length, 1);
  assert.equal(bg.dispatched.length, 0);
});

test("Safari's extra click for a held tap is dropped, the owed one is not", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");

  tap(doc, btn, { x: 50, y: 50, start: 100, end: 140 });
  assert.equal(safariClick(doc, btn, 160).stopped, false);
  tap(doc, btn, { x: 50, y: 50, start: 300, end: 340 });
  assert.equal(safariClick(doc, btn, 345, false).stopped, false);
  assert.equal(safariClick(doc, btn, 360).stopped, true);
  assert.equal(btn.dispatched.length, 1);

  tap(doc, btn, { x: 50, y: 50, start: 2000, end: 2040 });
  assert.equal(safariClick(doc, btn, 2060).stopped, false);
});

test("a click away from the held tap goes through", () => {
  const doc = createFakeDocument();
  installTapZoomGuard(doc);
  const btn = createFakeElement("button");
  const other = createFakeElement("button");

  tap(doc, btn, { x: 50, y: 50, start: 100, end: 140 });
  safariClick(doc, btn, 160);
  tap(doc, btn, { x: 50, y: 50, start: 300, end: 340 });
  assert.equal(safariClick(doc, other, 400, true, 300, 50).stopped, false);
  assert.equal(safariClick(doc, btn, 410).stopped, true);
});
