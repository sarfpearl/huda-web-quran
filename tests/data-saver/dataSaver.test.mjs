/**
 * HuDa Web Quran — Use less mobile data (REQ-006): background-video choice,
 * connection class and the decision table (src/lib/dataSaver.ts).
 *
 *   node --test tests/data-saver/dataSaver.test.mjs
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
  parseBgVideoPref,
  connectionClass,
  decideBgVideo,
  hasConnectionApi,
  readBgVideoPref,
  writeBgVideoPref,
  DESKTOP_UNKNOWN_IS_WIFI,
} = require(path.join(ROOT, "src/lib/dataSaver.ts"));

test("stored choice: missing / corrupt reads as Wi-Fi only", () => {
  assert.equal(parseBgVideoPref(null), "wifi");
  assert.equal(parseBgVideoPref(undefined), "wifi");
  assert.equal(parseBgVideoPref("garbage"), "wifi");
  assert.equal(parseBgVideoPref('"always"'), "wifi");
  assert.equal(parseBgVideoPref("always"), "always");
  assert.equal(parseBgVideoPref("wifi"), "wifi");
  assert.equal(parseBgVideoPref("off"), "off");
});

test("connection class table", () => {
  const n = (connection, maxTouchPoints = 5) => ({ connection, maxTouchPoints });
  assert.equal(connectionClass(undefined, null), "unknown", "no navigator");
  assert.equal(connectionClass(n(undefined), null), "unknown", "no API (iPhone Safari)");
  assert.equal(connectionClass(n({ saveData: true, type: "wifi" }), null), "metered", "Save-Data wins");
  assert.equal(connectionClass(n({ type: "cellular" }), null), "metered");
  assert.equal(connectionClass(n({ effectiveType: "2g" }), null), "metered");
  assert.equal(connectionClass(n({ effectiveType: "slow-2g" }), null), "metered");
  assert.equal(connectionClass(n({ type: "wifi" }), null), "wifi");
  assert.equal(connectionClass(n({ type: "ethernet" }), null), "wifi");
  assert.equal(connectionClass(n({ effectiveType: "4g" }), null), "unknown", "desktop Chrome: no type");
  assert.equal(connectionClass(n({ type: "bluetooth" }), null), "unknown");
});

test("desktop rule follows DESKTOP_UNKNOWN_IS_WIFI (strict = false)", () => {
  assert.equal(DESKTOP_UNKNOWN_IS_WIFI, false, "strict rule until the owner decides");
  const desktop = { connection: { effectiveType: "4g" }, maxTouchPoints: 0 };
  assert.equal(connectionClass(desktop, null), "unknown");
  assert.equal(connectionClass({ maxTouchPoints: 0 }, null), "unknown");
  assert.equal(connectionClass({ maxTouchPoints: 5 }, null), "unknown");
});

test("debug override wins (QA: DevTools cannot set connection.type)", () => {
  const wifi = { connection: { type: "wifi" } };
  assert.equal(connectionClass(wifi, "cellular"), "metered");
  assert.equal(connectionClass(wifi, "unknown"), "unknown");
  assert.equal(connectionClass(undefined, "wifi"), "wifi");
  assert.equal(connectionClass(wifi, "nonsense"), "wifi");
});

test("a throwing connection API reads as unknown", () => {
  const bad = {
    get connection() {
      throw new Error("boom");
    },
  };
  assert.equal(connectionClass(bad, null), "unknown");
  assert.equal(hasConnectionApi(bad), false);
  assert.equal(hasConnectionApi({ connection: {} }), true);
  assert.equal(hasConnectionApi({}), false);
});

test("decision table", () => {
  for (const net of ["wifi", "metered", "unknown"]) {
    for (const pref of ["always", "wifi", "off"]) {
      assert.deepEqual(decideBgVideo(pref, net, true), { allowed: false, reason: "reduced-motion" }, "reduced motion wins");
    }
    assert.deepEqual(decideBgVideo("off", net, false), { allowed: false, reason: "off" });
    assert.deepEqual(decideBgVideo("always", net, false), { allowed: true, reason: "always" });
  }
  assert.deepEqual(decideBgVideo("wifi", "wifi", false), { allowed: true, reason: "wifi" });
  assert.deepEqual(decideBgVideo("wifi", "metered", false), { allowed: false, reason: "metered" });
  assert.deepEqual(decideBgVideo("wifi", "unknown", false), { allowed: false, reason: "unknown" });
});

test("read / write: persists, announces, survives blocked storage", () => {
  const events = [];
  const store = new Map();
  let blocked = false;
  globalThis.window = {
    localStorage: {
      getItem: (k) => {
        if (blocked) throw new Error("SecurityError");
        return store.has(k) ? store.get(k) : null;
      },
      setItem: (k, v) => {
        if (blocked) throw new Error("SecurityError");
        store.set(k, String(v));
      },
    },
    dispatchEvent: (e) => events.push(e.type),
  };
  try {
    assert.equal(readBgVideoPref(), "wifi", "first run");
    writeBgVideoPref("always");
    assert.equal(store.get("huda:bg-video"), "always");
    assert.equal(readBgVideoPref(), "always");
    assert.deepEqual(events, ["huda:bg-video-change"]);
    store.set("huda:bg-video", "{broken");
    assert.equal(readBgVideoPref(), "wifi", "corrupt value");
    blocked = true;
    assert.doesNotThrow(() => writeBgVideoPref("off"));
    assert.equal(readBgVideoPref(), "off", "in-memory for the session");
    // Safari quota: reads work, writes throw — the new choice must not be lost.
    blocked = false;
    writeBgVideoPref("wifi");
    store.set("huda:bg-video", "wifi");
    window.localStorage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    writeBgVideoPref("always");
    assert.equal(store.get("huda:bg-video"), "wifi", "write failed");
    assert.equal(readBgVideoPref(), "always", "memory wins after a failed write");
  } finally {
    delete globalThis.window;
  }
});
