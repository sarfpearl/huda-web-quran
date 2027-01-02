/**
 * HuDa Web Quran — audio kept on the device by the service worker (public/sw.js, REQ-006)
 *
 * Runs the real sw.js in a fake worker scope (in-memory CacheStorage, scripted
 * fetch) and checks the range rules: exact 206 headers, a short or partial
 * body is never stored, a piece never answers for the whole file, LRU limit,
 * video untouched.
 *
 *   node --test tests/sw/audio-cache.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SW = fs.readFileSync(path.join(ROOT, "public/sw.js"), "utf8");
const ORIGIN = "https://www.hudaguidance.com";
const MiB = 1024 * 1024;

// ── fake worker scope ──────────────────────────────────────────────────────
function makeCaches() {
  const stores = new Map();
  const keyOf = (r) => (typeof r === "string" ? new URL(r, ORIGIN).href : r.url);
  const open = async (name) => {
    if (!stores.has(name)) {
      const m = new Map();
      stores.set(name, {
        m,
        match: async (r) => (m.has(keyOf(r)) ? m.get(keyOf(r)).clone() : undefined),
        put: async (r, res) => {
          const buf = await res.arrayBuffer();
          m.set(keyOf(r), new Response(buf, { status: res.status, headers: res.headers }));
        },
        delete: async (r) => m.delete(keyOf(r)),
        keys: async () => [...m.keys()].map((url) => ({ url })),
      });
    }
    return stores.get(name);
  };
  return { open, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n), _stores: stores };
}

// A file of `size` bytes where byte i = i % 251.
const fileCache = new Map();
const fileBytes = (size) => {
  if (!fileCache.has(size)) fileCache.set(size, Uint8Array.from({ length: size }, (_, i) => i % 251));
  return fileCache.get(size);
};

/**
 * Scripted host: files { url: size }, opts { cors: bool, exposeRange: bool }.
 * Records every network call.
 */
function makeHost(files, { cors = true, exposeRange = true, ignoreRange = false, bytesPerTick = 0, tickMs = 10 } = {}) {
  const calls = [];
  const sent = { bytes: 0 };
  // Body as a stream; on a "slow link" bytesPerTick arrive every tickMs.
  const bodyOf = (bytes) => {
    if (!bytesPerTick) {
      sent.bytes += bytes.length;
      return bytes;
    }
    let off = 0;
    return new ReadableStream({
      async pull(ctrl) {
        await new Promise((r) => setTimeout(r, tickMs));
        const chunk = bytes.slice(off, off + bytesPerTick);
        off += chunk.length;
        sent.bytes += chunk.length;
        ctrl.enqueue(chunk);
        if (off >= bytes.length) ctrl.close();
      },
    });
  };
  const fetch = async (req) => {
    const url = typeof req === "string" ? req : req.url;
    const headers = req.headers instanceof Headers ? req.headers : new Headers(req.headers || {});
    const range = headers.get("range");
    const method = (req.method || "GET").toUpperCase();
    calls.push({ url, range, mode: req.mode, method });
    if (!(url in files)) throw new TypeError("network error");
    if (!cors && req.mode === "cors") throw new TypeError("CORS");
    if (method === "HEAD") {
      return new Response(null, { status: 200, headers: { "Content-Type": "audio/mpeg", "Content-Length": String(files[url]) } });
    }
    const all = fileBytes(files[url]);
    const m = /bytes=(\d+)-(\d*)/.exec(range || "");
    if (!m || ignoreRange) {
      return new Response(bodyOf(all.slice()), { status: 200, headers: { "Content-Type": "audio/mpeg", "Content-Length": String(all.length) } });
    }
    const a = Number(m[1]);
    const b = m[2] ? Math.min(Number(m[2]), all.length - 1) : all.length - 1;
    const h = { "Content-Type": "audio/mpeg", "Content-Length": String(b - a + 1) };
    if (exposeRange) h["Content-Range"] = `bytes ${a}-${b}/${all.length}`;
    return new Response(bodyOf(all.slice(a, b + 1)), { status: 206, headers: h });
  };
  return { fetch, calls, sent, gets: () => calls.filter((c) => c.method !== "HEAD") };
}

function loadSW(host, opts = {}) {
  const search = "search" in opts ? opts.search : "?audio=1";
  const listeners = {};
  const caches = makeCaches();
  const ctx = {
    console,
    URL,
    Request,
    Response,
    Headers,
    Blob,
    ReadableStream,
    Promise,
    setTimeout,
    clearTimeout,
    caches,
    fetch: (...a) => host.fetch(...a),
    location: { origin: ORIGIN, search },
    registration: {},
    clients: {},
    addEventListener: (type, fn) => (listeners[type] = fn),
    skipWaiting: () => {},
  };
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(SW, ctx, { filename: "sw.js" });
  const api = ctx.__hudaAudio;

  /** Dispatch a fetch; resolves { res, handled } after waitUntil work. */
  async function request(url, { range, destination = "audio", method = "GET" } = {}) {
    const headers = new Headers(range ? { Range: range } : {});
    const req = { url, method, headers, destination, mode: "no-cors" };
    let responded = null;
    const waits = [];
    listeners.fetch({ request: req, respondWith: (p) => (responded = p), waitUntil: (p) => waits.push(p) });
    if (!responded) return { handled: false };
    const res = await responded;
    const body = res.body ? new Uint8Array(await res.arrayBuffer()) : new Uint8Array();
    await Promise.all(waits);
    await Promise.all(waits); // waitUntil calls made while settling
    return { handled: true, res, body };
  }
  /** Dispatch only: { responded, waits } (for timing the first bytes). */
  function dispatch(url, { range, destination = "audio" } = {}) {
    const headers = new Headers(range ? { Range: range } : {});
    const req = { url, method: "GET", headers, destination, mode: "no-cors" };
    let responded = null;
    const waits = [];
    listeners.fetch({ request: req, respondWith: (p) => (responded = p), waitUntil: (p) => waits.push(p) });
    return { responded, waits };
  }
  const audioStore = () => caches._stores.get(api.consts.AUDIO)?.m ?? new Map();
  return { api, request, dispatch, caches, audioStore };
}

const EA = "https://everyayah.com/data/Alafasy_128kbps/001001.mp3";
const MQ = "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/002.mp3";
const R2 = "https://media.hudaguidance.com/meanings/ta/001001.mp3?v=2";

// ── pure helpers ───────────────────────────────────────────────────────────
test("parseRange: open, closed, none; suffix / several ranges / reversed → not handled", () => {
  const { api } = loadSW(makeHost({}));
  const p = (h) => JSON.parse(JSON.stringify(api.parseRange(h)));
  assert.deepEqual(p(null), { ranged: false, a: 0 });
  assert.deepEqual(p("bytes=0-1"), { ranged: true, a: 0, b: 1 });
  assert.deepEqual(p("bytes=0-"), { ranged: true, a: 0 });
  assert.deepEqual(p("bytes=500-"), { ranged: true, a: 500 });
  assert.equal(api.parseRange("bytes=-500"), null);
  assert.equal(api.parseRange("bytes=0-1,5-9"), null);
  assert.equal(api.parseRange("bytes=9-3"), null);
  assert.equal(api.parseRange("items=0-1"), null);
});

test("isAudioUrl: allow-listed .mp3 hosts only (R2 included: its CORS rule is live); never /media-cors/ or video", () => {
  const { api } = loadSW(makeHost({}));
  const ok = (u) => api.isAudioUrl(new URL(u));
  assert.equal(ok(EA), true);
  assert.equal(ok(MQ), true);
  assert.equal(ok("https://server8.mp3quran.net/afs/001.mp3"), true);
  assert.equal(ok("https://download.quranicaudio.com/quran/x/001.mp3"), true);
  assert.equal(api.consts.R2_CORS, true);
  assert.equal(ok(R2), true, "R2 meaning audio is saved (CORS rule live)");
  assert.equal(ok("https://media.hudaguidance.com/videos/s1.mp4"), false, "R2 video never");
  assert.equal(ok(`${ORIGIN}/media-cors/meanings/a.mp3`), false);
  assert.equal(ok("https://everyayah.com/data/x.mp4"), false);
  assert.equal(ok("http://everyayah.com/data/x.mp3"), false);
  assert.equal(ok("https://evil-everyayah.com/x.mp3"), false);
});

test("buildAudioResponse: exact 206 headers, 200 for a whole file, 416 past the end", async () => {
  const { api } = loadSW(makeHost({}));
  const blob = new Blob([fileBytes(1000)]);
  const r1 = api.buildAudioResponse(blob, 0, 1000, { ranged: true, a: 0, b: 1 }, "audio/mpeg");
  assert.equal(r1.status, 206);
  assert.equal(r1.headers.get("content-range"), "bytes 0-1/1000");
  assert.equal(r1.headers.get("content-length"), "2");
  assert.equal(r1.headers.get("accept-ranges"), "bytes");
  assert.equal(r1.headers.get("content-type"), "audio/mpeg");
  assert.deepEqual([...new Uint8Array(await r1.arrayBuffer())], [0, 1]);
  const r2 = api.buildAudioResponse(blob, 0, 1000, { ranged: true, a: 500 }, "audio/mpeg");
  assert.equal(r2.headers.get("content-range"), "bytes 500-999/1000");
  const r3 = api.buildAudioResponse(blob, 0, 1000, { ranged: false, a: 0 }, "audio/mpeg");
  assert.equal(r3.status, 200);
  assert.equal(r3.headers.get("content-length"), "1000");
  const r4 = api.buildAudioResponse(blob, 0, 1000, { ranged: true, a: 1000 }, "audio/mpeg");
  assert.equal(r4.status, 416);
  assert.equal(r4.headers.get("content-range"), "bytes */1000");
  // A piece in the middle of a long file answers with file offsets.
  const piece = new Blob([fileBytes(3000).slice(1000, 2000)]);
  const r5 = api.buildAudioResponse(piece, 1000, 5000, { ranged: true, a: 1500 }, "audio/mpeg");
  assert.equal(r5.headers.get("content-range"), "bytes 1500-1999/5000");
  assert.equal((await r5.arrayBuffer()).byteLength, 500);
});

test("lruVictims: oldest first, never the recent (playing) files, total fits", () => {
  const { api } = loadSW(makeHost({}));
  const items = {
    a: { url: "A", bytes: 60, at: 1 },
    b: { url: "B", bytes: 60, at: 2 },
    c: { url: "C", bytes: 60, at: 3 },
    d: { url: "D", bytes: 60, at: 4 },
  };
  assert.deepEqual([...api.lruVictims(items, [], 1000)], []);
  assert.deepEqual([...api.lruVictims(items, [], 150)], ["a", "b"]);
  assert.deepEqual([...api.lruVictims(items, ["A"], 150)], ["b", "c"]);
  assert.equal(api.consts.AUDIO_MAX_BYTES, 150 * MiB);
  assert.equal(api.consts.AUDIO_KEEP_RECENT, 3);
  assert.equal(api.consts.SEG, MiB);
});

// ── the fetch handler end to end ───────────────────────────────────────────
test("short clip: first play stores it whole, replay makes no network request", async () => {
  const host = makeHost({ [EA]: 146830 }, { exposeRange: false }); // everyayah hides Content-Range
  const sw = loadSW(host);
  const first = await sw.request(EA, { range: "bytes=0-" });
  assert.equal(first.res.status, 206);
  assert.equal(first.res.headers.get("content-range"), "bytes 0-146829/146830");
  assert.equal(first.body.length, 146830);
  assert.ok(sw.audioStore().has(EA), "stored under its own URL as a whole file");
  const n = host.calls.length;
  const probe = await sw.request(EA, { range: "bytes=0-1" });
  assert.equal(probe.res.status, 206);
  assert.deepEqual([...probe.body], [0, 1]);
  const rest = await sw.request(EA, { range: "bytes=100000-" });
  assert.equal(rest.res.headers.get("content-range"), "bytes 100000-146829/146830");
  assert.deepEqual([...rest.body.slice(0, 3)], [...fileBytes(100003).slice(100000)]);
  const blobFetch = await sw.request(EA, { destination: "" }); // Juz prefetch: fetch(url), no Range
  assert.equal(blobFetch.res.status, 200);
  assert.equal(blobFetch.body.length, 146830);
  assert.equal(host.calls.length, n, "replay served from the device");
});

test("long Surah file: 1 MiB pieces, a piece never answers for the whole file, replay is offline", async () => {
  const size = 3 * MiB + 1234;
  const host = makeHost({ [MQ]: size });
  const sw = loadSW(host);
  // Safari's probe: only 2 bytes go back, but the 1 MiB piece is kept.
  const probe = await sw.request(MQ, { range: "bytes=0-1" });
  assert.equal(probe.res.status, 206);
  assert.equal(probe.res.headers.get("content-range"), `bytes 0-1/${size}`);
  assert.equal(probe.res.headers.get("content-length"), "2");
  assert.equal(host.calls.at(-1).range, "bytes=0-1", "the probe is fetched as asked, never waits for a piece");
  assert.equal(sw.audioStore().has(MQ), false, "no piece under the whole-file key");
  // Play through: the player asks from where it got to.
  let a = 0;
  while (a < size) {
    const r = await sw.request(MQ, { range: `bytes=${a}-` });
    assert.equal(r.res.status, 206);
    const cr = /bytes (\d+)-(\d+)\/(\d+)/.exec(r.res.headers.get("content-range"));
    assert.equal(Number(cr[1]), a);
    assert.equal(Number(cr[3]), size);
    assert.equal(r.body.length, Number(cr[2]) - a + 1);
    assert.equal(r.body[0], a % 251);
    a = Number(cr[2]) + 1;
  }
  const net = host.calls.length;
  // Replay and a seek: no network.
  for (const rg of ["bytes=0-", "bytes=0-1", `bytes=${2 * MiB + 10}-`, `bytes=${MiB - 1}-${MiB + 5}`]) {
    const r = await sw.request(MQ, { range: rg });
    assert.equal(r.res.status, 206, rg);
  }
  assert.equal(host.calls.length, net, "replay and seek served from the device");
  // Without Range the whole long file is not on the device as one piece → network.
  host.calls.length = 0;
  await sw.request(MQ, {});
  assert.ok(host.calls.length > 0);
  // Past the end → 416 from the network host path is the host's answer; from a stored whole file it is ours.
});

test("a body cut short is never stored", async () => {
  const size = 2 * MiB;
  const host = makeHost({ [MQ]: size });
  const realFetch = host.fetch;
  host.fetch = async (req) => {
    const res = await realFetch(req);
    if (res.status !== 206) return res;
    // Network drops half way: the body is shorter than Content-Range says.
    const buf = new Uint8Array(await res.arrayBuffer()).slice(0, 1000);
    return new Response(buf, { status: 206, headers: res.headers });
  };
  const sw = loadSW(host);
  await sw.request(MQ, { range: "bytes=0-" });
  const keys = [...sw.audioStore().keys()].filter((k) => !k.endsWith("/__huda-audio-index"));
  assert.deepEqual(keys, []);
});

test("150 MB limit: oldest removed first, the 3 newest files are kept", async () => {
  const files = {};
  const urls = [];
  for (let i = 0; i < 160; i++) {
    const u = `https://everyayah.com/data/R/${String(i).padStart(6, "0")}.mp3`;
    files[u] = MiB - 1; // just under one piece: stored whole
    urls.push(u);
  }
  const host = makeHost(files);
  const sw = loadSW(host);
  for (const u of urls) await sw.request(u, { range: "bytes=0-" });
  await sw.api.flush();
  const store = sw.audioStore();
  let bytes = 0;
  for (const [k, res] of store) if (!k.endsWith("/__huda-audio-index")) bytes += Number(res.headers.get("x-huda-bytes"));
  assert.ok(bytes <= 150 * MiB, `total ${bytes} within the limit`);
  assert.equal(store.has(urls[0]), false, "oldest removed");
  for (const u of urls.slice(-3)) assert.ok(store.has(u), "newest kept");
  // The index is written back and matches the cache.
  const idx = await store.get(`${ORIGIN}/__huda-audio-index`).clone().json();
  assert.equal(idx.v, 1);
  assert.equal(Object.keys(idx.items).length, store.size - 1);
});

test("index lost (worker restart with a broken index): rebuilt from the cache, replay still offline", async () => {
  const host = makeHost({ [EA]: 5000 });
  const sw = loadSW(host);
  await sw.request(EA, { range: "bytes=0-" });
  sw.audioStore().set(`${ORIGIN}/__huda-audio-index`, new Response("{broken"));
  sw.api.reset();
  const n = host.calls.length;
  const r = await sw.request(EA, { range: "bytes=10-" });
  assert.equal(r.res.headers.get("content-range"), "bytes 10-4999/5000");
  assert.equal(host.calls.length, n);
});

test("no CORS / offline: falls back to the plain network request, nothing stored, no throw", async () => {
  const host = makeHost({ [EA]: 5000 }, { cors: false });
  const sw = loadSW(host);
  const r = await sw.request(EA, { range: "bytes=0-" });
  assert.equal(r.res.status, 206); // the browser's own (no-cors) request
  assert.equal(host.calls.at(-1).mode, "no-cors");
  assert.equal(sw.audioStore().size, 0);

  const off = loadSW(makeHost({}));
  await assert.rejects(off.request(EA, { range: "bytes=0-" })); // same network error as without the worker
});

test("host ignores Range (200): small file stored whole and the range answered", async () => {
  const host = makeHost({ [MQ]: 4000 }, { ignoreRange: true });
  const sw = loadSW(host);
  const r = await sw.request(MQ, { range: "bytes=1000-" });
  assert.equal(r.res.status, 206);
  assert.equal(r.res.headers.get("content-range"), "bytes 1000-3999/4000");
  assert.ok(sw.audioStore().has(MQ));
});

test("untouched: video, other sites, suffix ranges", async () => {
  const host = makeHost({ [EA]: 5000 });
  const sw = loadSW(host);
  assert.equal((await sw.request("https://media.hudaguidance.com/videos/s1.mp4", { destination: "video", range: "bytes=0-" })).handled, false);
  assert.equal((await sw.request("https://example.com/a.mp3", { range: "bytes=0-" })).handled, false);
  // Suffix range: handled by passing the browser's own request through, never stored.
  const sfx = await sw.request(EA, { range: "bytes=-100" });
  assert.equal(sw.audioStore().size, 0);
  assert.ok(sfx.handled);
  assert.equal(host.calls.at(-1).mode, "no-cors");
});

const QA = "https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/2.mp3";

// Play a file through the way <audio> does: each request starts where the last reply ended.
async function playThrough(sw, url, size) {
  let a = 0;
  while (a < size) {
    const r = await sw.request(url, { range: `bytes=${a}-` });
    assert.equal(r.res.status, 206);
    const cr = /bytes (\d+)-(\d+)\/(\d+)/.exec(r.res.headers.get("content-range"));
    assert.equal(Number(cr[1]), a);
    assert.equal(Number(cr[3]), size);
    assert.equal(r.body.length, Number(cr[2]) - a + 1);
    assert.equal(r.body[0], a % 251);
    a = Number(cr[2]) + 1;
  }
}

test("DEF-001 default reciter (quranicaudio hides Content-Range): size learnt once by HEAD, pieces saved, nothing downloaded twice, replay offline", async () => {
  const size = 20 * MiB + 4321;
  const host = makeHost({ [QA]: size }, { exposeRange: false });
  const sw = loadSW(host);
  await sw.request(QA, { range: "bytes=0-1" }); // Safari probe
  await playThrough(sw, QA, size);
  assert.equal(host.calls.filter((c) => c.method === "HEAD").length, 1, "one HEAD for the file");
  assert.ok(host.calls.every((c) => c.mode === "cors"), "never the browser's own (opaque) request");
  assert.equal(host.sent.bytes, size + 2, "every byte downloaded once (+2 for the probe)");
  const pieces = [...sw.audioStore().keys()].filter((k) => k.includes("/__huda-audio-seg/"));
  assert.equal(pieces.length, 21, "21 one-MiB pieces saved");
  // Replay, seek, then airplane mode: all from the device.
  const n = host.calls.length;
  await playThrough(sw, QA, size);
  await sw.request(QA, { range: `bytes=${15 * MiB + 7}-` });
  assert.equal(host.calls.length, n, "replay and seek use no data");
  host.fetch = async () => {
    throw new TypeError("offline");
  };
  await playThrough(sw, QA, size);
});

test("a long ayah on everyayah (hides Content-Range) is saved in pieces, never fetched whole", async () => {
  const size = (2.3 * MiB) | 0;
  const host = makeHost({ [EA]: size }, { exposeRange: false });
  const sw = loadSW(host);
  // iPhone: probe and first real request together.
  const [probe] = await Promise.all([sw.request(EA, { range: "bytes=0-1" }), sw.request(EA, { range: "bytes=0-" })]);
  assert.equal(probe.res.headers.get("content-range"), `bytes 0-1/${size}`);
  assert.deepEqual([...probe.body], [0, 1]);
  await playThrough(sw, EA, size);
  assert.ok(host.gets().every((c) => c.range !== null), "no whole-file download");
  const n = host.calls.length;
  await playThrough(sw, EA, size);
  assert.equal(host.calls.length, n, "replay from the device");
});

test("an unlisted host found hiding Content-Range is learnt: the body already downloaded is used, not thrown away", async () => {
  const size = 2 * MiB + 77;
  const MQ2 = "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/003.mp3";
  const host = makeHost({ [MQ]: size, [MQ2]: size }, { exposeRange: false });
  const sw = loadSW(host);
  const r = await sw.request(MQ, { range: "bytes=0-" });
  assert.equal(r.res.headers.get("content-range"), `bytes 0-${MiB - 1}/${size}`);
  assert.deepEqual(host.calls.map((c) => c.method + " " + c.range), [`GET bytes=0-${MiB - 1}`, "HEAD null"]);
  assert.equal(host.sent.bytes, MiB, "the first piece is downloaded once");
  assert.ok(sw.api.noRangeHosts.has("cdn.mp3quran.net"));
  host.calls.length = 0;
  await sw.request(MQ2, { range: "bytes=0-" });
  assert.equal(host.calls[0].method, "HEAD", "next file: size asked up front (in parallel)");
});

test("DEF-002 slow link (64 KB per 10 ms): playback starts on the first bytes, not after the whole piece", async () => {
  const size = (2.3 * MiB) | 0;
  const host = makeHost({ [EA]: size }, { exposeRange: false, bytesPerTick: 64 * 1024, tickMs: 10 });
  const sw = loadSW(host);
  fileBytes(size); // build the fake file before timing
  const t0 = Date.now();
  const { responded, waits } = sw.dispatch(EA, { range: "bytes=0-" });
  const res = await responded;
  const reader = res.body.getReader();
  const first = await reader.read();
  const tFirst = Date.now() - t0;
  assert.ok(first.value.length > 0);
  let got = first.value.length;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    got += value.length;
  }
  const tAll = Date.now() - t0;
  assert.equal(got, MiB);
  assert.ok(tAll >= 140, `piece takes ~160 ms on this link (${tAll} ms)`);
  assert.ok(tFirst < tAll / 3, `first bytes after ${tFirst} ms, whole piece after ${tAll} ms`);
  await Promise.all(waits);
  assert.equal([...sw.audioStore().keys()].filter((k) => k.includes("/__huda-audio-seg/")).length, 1, "and the piece is still saved");
  // Safari's probe on the slow link: answered from the first chunk.
  const sw2 = loadSW(makeHost({ [EA]: size }, { exposeRange: false, bytesPerTick: 64 * 1024, tickMs: 10 }));
  const t1 = Date.now();
  const p = await sw2.request(EA, { range: "bytes=0-1" });
  assert.deepEqual([...p.body], [0, 1]);
  assert.ok(Date.now() - t1 < 80, `probe answered in ${Date.now() - t1} ms`);
});

test("Content-Range with an unknown total (bytes a-b/*) is not guessed: passed through, nothing stored", async () => {
  const size = 3 * MiB;
  const host = makeHost({ [MQ]: size });
  const real = host.fetch;
  host.fetch = async (req) => {
    const res = await real(req);
    if (req.mode !== "cors" || res.status !== 206) return res;
    const h = new Headers(res.headers);
    h.set("Content-Range", h.get("Content-Range").replace(/\/\d+$/, "/*"));
    return new Response(await res.arrayBuffer(), { status: 206, headers: h });
  };
  const sw = loadSW(host);
  const r = await sw.request(MQ, { range: "bytes=0-" });
  assert.equal(host.calls.at(-1).mode, "no-cors", "the browser's own request answered");
  assert.equal(r.res.headers.get("content-range"), `bytes 0-${size - 1}/${size}`);
  assert.equal([...sw.audioStore().keys()].filter((k) => !k.endsWith("/__huda-audio-index")).length, 0);
});

test("two requests for the same piece at once: one network download", async () => {
  const size = 3 * MiB;
  const host = makeHost({ [MQ]: size });
  const sw = loadSW(host);
  const [x, y] = await Promise.all([sw.request(MQ, { range: "bytes=0-" }), sw.request(MQ, { range: "bytes=0-" })]);
  assert.equal(host.calls.length, 1);
  assert.equal(x.res.headers.get("content-range"), y.res.headers.get("content-range"));
  assert.equal(y.body.length, MiB);
});

test("R2 meaning clip (CORS rule live, Content-Range exposed): saved on first play, replay offline", async () => {
  const host = makeHost({ [R2]: 90000 });
  const sw = loadSW(host);
  const r = await sw.request(R2, { range: "bytes=0-" });
  assert.equal(r.res.status, 206);
  assert.equal(r.res.headers.get("content-range"), "bytes 0-89999/90000");
  assert.equal(host.calls[0].mode, "cors");
  assert.ok(sw.audioStore().has(R2), "stored whole under its ?v= URL");
  await sw.request(R2, { range: "bytes=0-1" });
  assert.equal(host.calls.length, 1, "replay from the device");
});

test("AUDIO_CACHE kill switch: false leaves every audio request to the browser", async () => {
  const src = SW.replace("const AUDIO_CACHE = true;", "const AUDIO_CACHE = false;");
  assert.notEqual(src, SW, "switch present");
  const listeners = {};
  const ctx = { URL, Headers, Response, Request, Blob, location: { origin: ORIGIN, search: "?audio=1" }, caches: makeCaches(), addEventListener: (t, f) => (listeners[t] = f) };
  ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  let responded = false;
  listeners.fetch({
    request: { url: EA, method: "GET", headers: new Headers({ Range: "bytes=0-" }), destination: "audio", mode: "no-cors" },
    respondWith: () => (responded = true),
    waitUntil: () => {},
  });
  assert.equal(responded, false);
});

test("without ?audio=1, audio requests are not intercepted (AUDIO_FOR_ALL = false)", async () => {
  for (const search of [undefined, "", "?audio=0", "?audio=10"]) {
    const host = makeHost({ [EA]: 5000, [R2]: 9000 });
    const sw = loadSW(host, { search });
    assert.equal(sw.api.consts.AUDIO_FOR_ALL, false);
    assert.equal(sw.api.consts.AUDIO_ON, false);
    const r1 = await sw.request(EA, { range: "bytes=0-" });
    const r2 = await sw.request(R2, { range: "bytes=0-" });
    assert.equal(r1.handled, false, `EA not intercepted for search=${String(search)}`);
    assert.equal(r2.handled, false, `R2 not intercepted for search=${String(search)}`);
    assert.equal(host.calls.length, 0);
    assert.equal(sw.audioStore().size, 0);
  }
});

test("the audio cache is in CACHES and independent of VERSION", () => {
  assert.match(SW, /const CACHES = \[[^\]]*\bAUDIO\b[^\]]*\]/);
  assert.match(SW, /const AUDIO = "huda-audio-1"/);
  assert.doesNotMatch(SW, /const AUDIO = `huda-audio-\$\{VERSION\}`/);
});
