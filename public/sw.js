/*
 * HuDa service worker: the site opens and reads offline.
 *
 * - Pages: network first; offline → the same page from cache, else the
 *   cached app ("/web-quran"), else a small "You're offline" page.
 * - /_next/static (hashed) and the Mushaf page fonts (versioned): cache first.
 * - /data (verses, translations, timings, glyphs; same origin in dev, R2
 *   media.hudaguidance.com/data on the live site): network first, so a fix
 *   reaches everyone at once; offline → the cached copy.
 * - Images (scenes, thumbnails, icons): cache first, the newest IMAGE_MAX kept.
 * - Audio (recitation and meaning clips on the AUDIO_HOSTS below): kept on the
 *   device up to 150 MB, least recently used out first; long Surah files in
 *   1 MiB pieces (the player asks for byte ranges), short clips whole. A replay
 *   then costs no mobile data. Off by default unless the worker is registered
 *   with ?audio=1 or AUDIO_FOR_ALL = true; AUDIO_CACHE = false turns this off.
 * - Video, Supabase, location: not touched (video streams, live data).
 *
 * Bump VERSION to drop every cache except the clips cache and the audio cache
 * (huda-audio-1) on the next visit.
 */
const VERSION = "v14"; // v14: lock screen cannot restart playback after a call until in-app Play (v13: Duo Safari side strip covered, Arabic verse padding even (v12: remove on-phone audio debug card and log (v11: app screens on /mobile-app come from R2 (v10: new app video on /mobile-app (v9: player moved from /app to /web-quran (v8: lock screen state stays right during meanings (v7: debounced SW trim + fetch timeouts for /data and pages, Dec 25 fixes, Arabic and English word timings, 480p phone clips kept across versions (v6: player loading icon fix (v5: phone search sheet, player auto-shrink, lighter recorder watermark (v4: the app moved from / to /app))))))))))
const PAGES = `huda-pages-${VERSION}`;
const STATIC = `huda-static-${VERSION}`;
const DATA = `huda-data-${VERSION}`;
const IMAGES = `huda-images-${VERSION}`;
const AUDIO = "huda-audio-1";
const CACHES = [PAGES, STATIC, DATA, IMAGES, AUDIO];
const STATIC_MAX = 400;
const DATA_MAX = 600;
const IMAGE_MAX = 80;
const PAGE_MAX = 40;
const TRIM_EVERY = 20;
const TRIM_DELAY_MS = 3000;
const NAV_TIMEOUT_MS = 8000;
const DATA_TIMEOUT_MS = 6000;

// The home page (it can open any Surah) and what its first paint needs.
const PRECACHE_PAGES = ["/web-quran", "/manifest.webmanifest"];
const PRECACHE_STATIC = ["/fonts/UthmanicHafs1Ver18.woff2"];
const PRECACHE_IMAGES = ["/huda-logo.webp?v=3", "/icon-192.png", "/notification-badge.png"];

// App JSON data: /data/… here (dev) or on R2 (live site, src/lib/media.ts dataUrl).
const isData = (url) =>
  url.pathname.startsWith("/data/") && (url.origin === self.location.origin || url.hostname === "media.hudaguidance.com");

const OFFLINE_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · HuDa</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0e100f;color:#f3eee4;font:16px/1.5 system-ui,sans-serif;text-align:center;padding:24px}button{margin-top:16px;height:44px;padding:0 24px;border-radius:999px;border:0;background:#1a5140;color:#fff;font:inherit;font-weight:600}</style></head><body><div><h1 style="font-size:20px;margin:0 0 8px">You're offline</h1><p style="margin:0;opacity:.8">Connect to the internet to open HuDa.<br>இணையத்துடன் இணைந்து HuDa-வைத் திறக்கவும்.</p><button onclick="location.reload()">Try again</button></div></body></html>`;

self.addEventListener("install", (event) => {
  const add = (name, urls) => caches.open(name).then((cache) => cache.addAll(urls)).catch(() => {});
  event.waitUntil(
    Promise.all([add(PAGES, PRECACHE_PAGES), add(STATIC, PRECACHE_STATIC), add(IMAGES, PRECACHE_IMAGES)]).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          // The clips cache belongs to src/lib/clipCache.ts and has its own version and size limit.
          keys.filter((k) => k.startsWith("huda-") && !k.startsWith("huda-clips-") && (!CACHES.includes(k) || (k === AUDIO && !AUDIO_ON))).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Keep a cache to its newest `max` entries (keys come back oldest first).
const trimPending = new Map();
const trimTimers = new Map();
const trimRunning = new Set();

async function trim(name, max) {
  if (trimRunning.has(name)) return;
  trimRunning.add(name);
  trimPending.set(name, 0);
  try {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
  } finally {
    trimRunning.delete(name);
  }
}

// Batch cache trims so concurrent tabs fetching assets don't scan cache.keys()
// and delete entries on every single put.
function scheduleTrim(name, max) {
  const count = (trimPending.get(name) || 0) + 1;
  trimPending.set(name, count);
  if (count >= TRIM_EVERY) {
    const old = trimTimers.get(name);
    if (old) {
      clearTimeout(old);
      trimTimers.delete(name);
    }
    return trim(name, max);
  }
  if (!trimTimers.has(name)) {
    trimTimers.set(
      name,
      setTimeout(() => {
        trimTimers.delete(name);
        void trim(name, max);
      }, TRIM_DELAY_MS),
    );
  }
  return Promise.resolve();
}

// Race a live network fetch against a timer WITHOUT aborting the request.
// On a slow but working connection: if the timer fires first and a cached
// copy exists, serve the cache while letting the network response refresh
// the cache in the background; if no cached copy exists, keep waiting on
// the network instead of showing an offline page or failing the load.
function startNetworkFetch(event, shouldCache, store) {
  let done = false;
  let resolveSave;
  const saveDone = new Promise((r) => {
    resolveSave = r;
  });
  const net = fetch(event.request).then(
    (response) => {
      done = true;
      if (shouldCache(response)) {
        store(response.clone()).finally(resolveSave);
      } else {
        resolveSave();
      }
      return { kind: "response", response };
    },
    (error) => {
      done = true;
      resolveSave();
      return { kind: "error", error };
    },
  );
  // Keep the service worker alive until the background fetch & cache write settle.
  event.waitUntil(saveDone);
  return { net, isDone: () => done };
}

async function networkWithCacheRace(event, ms, { shouldCache, store, lookupCache, fallback }) {
  const { net, isDone } = startNetworkFetch(event, shouldCache, store);
  // A rejected cache lookup (e.g. storage blocked) must not fail a request
  // the live network can still answer.
  const safeLookupCache = async () => {
    try {
      return await lookupCache();
    } catch {
      return undefined;
    }
  };
  let timer;
  const timerPromise = new Promise((resolve) => {
    timer = setTimeout(() => {
      if (!isDone()) resolve({ kind: "timeout" });
    }, ms);
  });
  const winner = await Promise.race([net, timerPromise]);
  clearTimeout(timer);

  if (winner.kind === "response") return winner.response;

  if (winner.kind === "timeout") {
    const cached = await safeLookupCache();
    if (cached) return cached;
    // No cached copy: keep waiting for the live request (never abort).
    const late = await net;
    if (late.kind === "response") return late.response;
    if (fallback) return fallback();
    throw late.error;
  }

  // Real network failure: fall back to cache / offline page.
  const cached = await safeLookupCache();
  if (cached) return cached;
  if (fallback) return fallback();
  throw winner.error;
}

async function put(name, max, request, response) {
  try {
    const cache = await caches.open(name);
    // Re-adding moves it to the end (newest).
    await cache.delete(request);
    await cache.put(request, response);
    await scheduleTrim(name, max);
  } catch {
    /* quota or storage blocked */
  }
}

function networkFirst(event, name, max, fallback) {
  const { request } = event;
  return networkWithCacheRace(event, DATA_TIMEOUT_MS, {
    shouldCache: (response) => response.ok,
    store: (copy) => put(name, max, request, copy),
    lookupCache: async () => (await caches.open(name)).match(request, { ignoreVary: true }),
    fallback,
  });
}

async function cacheFirst(event, name, max) {
  const { request } = event;
  const cached = await (await caches.open(name)).match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  // Opaque (cross-origin <img>, status 0) is fine to keep for images.
  if (response.ok || response.type === "opaque") event.waitUntil(put(name, max, request, response.clone()));
  return response;
}

async function offlinePage(request) {
  const url = new URL(request.url);
  const cache = await caches.open(PAGES);
  // The page itself, ignoring ?query; then the home, which can open any Surah.
  const page = (await cache.match(url.pathname, { ignoreSearch: true })) || (await cache.match("/web-quran"));
  if (page) return page;
  return new Response(OFFLINE_HTML, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// ── Audio kept on the device (REQ-006, docs/adr/0001) ───────────────────────
// Kill switch: false = exactly the old behaviour (all audio left to the browser).
const AUDIO_CACHE = true;
// Opt-in switch: false = only devices registered with ?audio=1 save audio;
// true = every device saves audio (unless AUDIO_CACHE is false).
const AUDIO_FOR_ALL = false;
// Synchronous per-worker decision; safe when self.location.search is undefined.
const AUDIO_ON =
  AUDIO_CACHE &&
  (AUDIO_FOR_ALL || /(?:^|[?&])audio=1(?:&|$)/.test((self.location && self.location.search) || ""));
// R2 (media.hudaguidance.com: meaning audio, preludes, CBR streams): its
// read-only CORS rule (docs/r2-cors-audio.md) is live since 2026-12-13, so its
// audio is saved too. false = R2 audio streams from the network, not saved
// (use it if that rule is ever removed).
const R2_CORS = true;
const AUDIO_MAX_BYTES = 150 * 1024 * 1024; // whole audio cache
const WHOLE_MAX = 8 * 1024 * 1024; // a file this small may be stored in one piece
const SEG = 1024 * 1024; // one network piece of a long file
const AUDIO_KEEP_RECENT = 3; // the newest files asked for are never removed (now playing)
const AUDIO_INDEX_SAVE_MS = 2000;
// Hosts that send CORS but hide Content-Range from the worker (everyayah,
// quranicaudio: the default and Word Sync reciters). The size of each file is
// learnt once with a HEAD request (Content-Length is readable), then pieces
// are placed by the byte the player asked for. A host seen hiding it at run
// time is added (audioNoRangeHosts).
const NO_CONTENT_RANGE_HOSTS = ["everyayah.com", "www.everyayah.com", "quranicaudio.com", "download.quranicaudio.com"];
const audioNoRangeHosts = new Set(NO_CONTENT_RANGE_HOSTS);
const hidesContentRange = (h) => audioNoRangeHosts.has(h) || h.endsWith(".quranicaudio.com");
const AUDIO_PROBE_MAX = 64 * 1024; // a closed range this small is fetched as asked (Safari's bytes=0-1)
const AUDIO_WAIT_MS = 1500; // longest wait for the same piece already downloading

// Keys. A whole file is stored under its own URL. A piece gets its own
// same-origin fake URL (never fetched): a "#fragment" would NOT do, the Cache
// API ignores fragments and a piece would then answer for the whole file.
const audioIndexKey = () => `${self.location.origin}/__huda-audio-index`;
const audioSegKey = (url, start, end) => `${self.location.origin}/__huda-audio-seg/${start}-${end}/${encodeURIComponent(url)}`;

function isAudioUrl(url) {
  if (url.protocol !== "https:") return false;
  if (!/\.mp3$/i.test(url.pathname) || url.pathname.startsWith("/media-cors/")) return false;
  const h = url.hostname;
  if (h === "everyayah.com" || h === "www.everyayah.com") return true;
  if (h === "mp3quran.net" || h.endsWith(".mp3quran.net")) return true;
  if (h === "quranicaudio.com" || h.endsWith(".quranicaudio.com")) return true;
  if (R2_CORS && (h === "media.hudaguidance.com" || /^pub-[a-z0-9]+\.r2\.dev$/.test(h))) return true;
  return false;
}

// Range header → { ranged, a, b } (b undefined = to the end), or null when the
// worker should not handle it (suffix "bytes=-n", several ranges, garbage).
function parseRange(header) {
  if (header == null || header === "") return { ranged: false, a: 0, b: undefined };
  const m = /^\s*bytes\s*=\s*(\d+)\s*-\s*(\d*)\s*$/i.exec(header);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] === "" ? undefined : Number(m[2]);
  if (!Number.isSafeInteger(a) || (b !== undefined && (!Number.isSafeInteger(b) || b < a))) return null;
  return { ranged: true, a, b };
}

// "bytes s-e/total" → { s, e, total } (total null when "*"), else null.
function parseContentRange(header) {
  const m = /^\s*bytes\s+(\d+)-(\d+)\/(\d+|\*)\s*$/i.exec(header || "");
  if (!m) return null;
  const s = Number(m[1]);
  const e = Number(m[2]);
  const total = m[3] === "*" ? null : Number(m[3]);
  if (e < s || (total !== null && e >= total)) return null;
  return { s, e, total };
}

// Answer `range` from a blob that holds bytes [start .. start+size-1] of a file
// of `total` bytes. Exact 206 headers: WebKit plays nothing without them.
function buildAudioResponse(blob, start, total, range, type) {
  const end = start + blob.size - 1;
  const base = { "Content-Type": type || "audio/mpeg", "Accept-Ranges": "bytes" };
  if (!range.ranged) {
    // Only a whole file can answer a request without Range.
    return new Response(blob, { status: 200, headers: { ...base, "Content-Length": String(blob.size) } });
  }
  if (range.a >= total) {
    return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${total}` } });
  }
  const e = Math.min(range.b === undefined ? end : range.b, end, total - 1);
  const body = blob.slice(range.a - start, e - start + 1);
  return new Response(body, {
    status: 206,
    headers: { ...base, "Content-Length": String(e - range.a + 1), "Content-Range": `bytes ${range.a}-${e}/${total}` },
  });
}

// The stored piece of `url` that holds byte `a` (whole file first), else null.
function pickSegment(items, url, a) {
  let best = null;
  for (const key in items) {
    const it = items[key];
    if (it.url !== url || a < it.start || a > it.end) continue;
    if (it.whole) return { key, ...it };
    if (!best || it.end > best.end) best = { key, ...it };
  }
  return best;
}

// Keys to delete so the total fits in `max`: least recently used first, never
// a piece of the `keepUrls` (what is playing now and the clips around it).
function lruVictims(items, keepUrls, max) {
  let total = 0;
  for (const key in items) total += items[key].bytes;
  if (total <= max) return [];
  const keep = new Set(keepUrls);
  const order = Object.keys(items)
    .filter((key) => !keep.has(items[key].url))
    .sort((x, y) => items[x].at - items[y].at);
  const out = [];
  for (const key of order) {
    if (total <= max) break;
    total -= items[key].bytes;
    out.push(key);
  }
  return out;
}

// In-memory index { key: { url, start, end, bytes, total, whole, type, at } },
// written back to the cache as a hint; rebuilt from the cache when missing.
let audioIndex = null;
let audioIndexLoading = null;
let audioIndexTimer = null;
let audioStoreOff = false; // quota hit: stop storing for this worker's life
const audioRecent = []; // newest first, distinct URLs
const audioInflight = new Map(); // `${url}|${a}` → promise (piece being stored)

function noteAudioRecent(url) {
  const i = audioRecent.indexOf(url);
  if (i >= 0) audioRecent.splice(i, 1);
  audioRecent.unshift(url);
  audioRecent.length = Math.min(audioRecent.length, AUDIO_KEEP_RECENT);
}

async function loadAudioIndex() {
  if (audioIndex) return audioIndex;
  if (!audioIndexLoading) {
    audioIndexLoading = (async () => {
      const cache = await caches.open(AUDIO);
      try {
        const saved = await cache.match(audioIndexKey());
        const json = saved ? await saved.json() : null;
        if (json && json.v === 1 && json.items && typeof json.items === "object") return json.items;
      } catch {
        /* corrupt: rebuild */
      }
      const items = {};
      const keys = await cache.keys();
      let at = 0;
      for (const req of keys) {
        if (req.url === audioIndexKey()) continue;
        const res = await cache.match(req);
        if (!res) continue;
        const total = Number(res.headers.get("x-huda-total"));
        const start = Number(res.headers.get("x-huda-start") || 0);
        const bytes = Number(res.headers.get("x-huda-bytes"));
        const url = res.headers.get("x-huda-url") || req.url;
        if (!total || !bytes) continue;
        items[req.url] = {
          url,
          start,
          end: start + bytes - 1,
          bytes,
          total,
          whole: start === 0 && bytes === total,
          type: res.headers.get("content-type") || "audio/mpeg",
          at: ++at,
        };
      }
      return items;
    })()
      .catch(() => ({}))
      .then((items) => {
        audioIndex = items;
        audioIndexLoading = null;
        return items;
      });
  }
  return audioIndexLoading;
}

async function saveAudioIndex() {
  if (audioIndexTimer) clearTimeout(audioIndexTimer);
  audioIndexTimer = null;
  if (!audioIndex) return;
  try {
    const cache = await caches.open(AUDIO);
    await cache.put(audioIndexKey(), new Response(JSON.stringify({ v: 1, items: audioIndex }), { headers: { "Content-Type": "application/json" } }));
  } catch {
    /* hint only */
  }
}

function saveAudioIndexSoon() {
  if (audioIndexTimer) return;
  audioIndexTimer = setTimeout(() => void saveAudioIndex(), AUDIO_INDEX_SAVE_MS);
}

async function trimAudio(max = AUDIO_MAX_BYTES) {
  const items = await loadAudioIndex();
  const victims = lruVictims(items, audioRecent, max);
  if (!victims.length) return;
  const cache = await caches.open(AUDIO);
  for (const key of victims) {
    delete items[key];
    try {
      await cache.delete(key);
    } catch {
      /* gone already */
    }
  }
}

// Store bytes [start .. start+buf.byteLength-1] of `url` (a file of `total`).
async function storeAudio(url, start, total, buf, type) {
  if (!AUDIO_ON || audioStoreOff) return;
  const bytes = buf.byteLength;
  if (!bytes || start + bytes > total) return;
  const whole = start === 0 && bytes === total;
  if (whole && total > WHOLE_MAX) return;
  const key = whole ? url : audioSegKey(url, start, start + bytes - 1);
  const items = await loadAudioIndex();
  try {
    const cache = await caches.open(AUDIO);
    const headers = {
      "Content-Type": type || "audio/mpeg",
      "x-huda-url": url,
      "x-huda-start": String(start),
      "x-huda-bytes": String(bytes),
      "x-huda-total": String(total),
    };
    await cache.put(key, new Response(buf, { headers }));
    items[key] = { url, start, end: start + bytes - 1, bytes, total, whole, type: type || "audio/mpeg", at: Date.now() };
    await trimAudio();
  } catch (err) {
    if (err && err.name === "QuotaExceededError") {
      audioStoreOff = true;
      await trimAudio(AUDIO_MAX_BYTES / 2).catch(() => {});
    }
  }
  await saveAudioIndex();
}

async function audioFromCache(url, range) {
  const items = await loadAudioIndex();
  const hit = pickSegment(items, url, range.a);
  if (!hit || (!range.ranged && !hit.whole)) return null;
  const res = await (await caches.open(AUDIO)).match(hit.key);
  if (!res) {
    delete items[hit.key]; // the browser dropped it
    saveAudioIndexSoon();
    return null;
  }
  const blob = await res.blob();
  if (blob.size !== hit.bytes) {
    delete items[hit.key];
    saveAudioIndexSoon();
    return null;
  }
  items[hit.key].at = Date.now();
  saveAudioIndexSoon();
  return buildAudioResponse(blob, hit.start, hit.total, range, hit.type);
}

// The size of each file, once learnt (index entries carry it too).
const audioTotals = new Map();
const audioHeads = new Map(); // url → HEAD in flight

function rememberAudioTotal(url, total) {
  if (!(total > 0)) return;
  audioTotals.delete(url);
  audioTotals.set(url, total);
  if (audioTotals.size > 300) audioTotals.delete(audioTotals.keys().next().value);
}

function knownAudioTotal(url) {
  if (audioTotals.has(url)) return audioTotals.get(url);
  if (audioIndex) for (const key in audioIndex) if (audioIndex[key].url === url) return audioIndex[key].total;
  return null;
}

// File size from a HEAD request (Content-Length is always readable over CORS).
function headAudioTotal(url) {
  if (!audioHeads.has(url)) {
    const p = fetch(new Request(url, { method: "HEAD", mode: "cors", credentials: "omit" }))
      .then((res) => {
        const n = Number(res.headers.get("content-length"));
        if (!res.ok || !(n > 0)) return null;
        rememberAudioTotal(url, n);
        return n;
      })
      .catch(() => null)
      .finally(() => audioHeads.delete(url));
    audioHeads.set(url, p);
  }
  return audioHeads.get(url);
}

// `take` bytes after skipping `skip` bytes of a stream, as they arrive.
// Stops reading its source once it has them (a tee'd copy keeps downloading).
function sliceStream(body, skip, take) {
  const reader = body.getReader();
  let left = take;
  return new ReadableStream({
    async pull(ctrl) {
      for (;;) {
        if (left <= 0) {
          ctrl.close();
          reader.cancel().catch(() => {});
          return;
        }
        const { done, value } = await reader.read();
        if (done) {
          ctrl.error(new TypeError("audio body ended early")); // like a cut connection
          return;
        }
        let chunk = value;
        if (skip > 0) {
          if (chunk.byteLength <= skip) {
            skip -= chunk.byteLength;
            continue;
          }
          chunk = chunk.subarray(skip);
          skip = 0;
        }
        if (chunk.byteLength > left) chunk = chunk.subarray(0, left);
        left -= chunk.byteLength;
        ctrl.enqueue(chunk);
        return;
      }
    },
    cancel(reason) {
      return reader.cancel(reason).catch(() => {});
    },
  });
}

// Reply to the player from a network body holding bytes
// [bodyStart .. bodyStart+bodyLen-1] of a `total`-byte file, as the bytes
// arrive (playback never waits for the whole piece). `store(buf)`, if given,
// gets a copy once the body is complete and exactly bodyLen long.
function streamAudioReply(res, bodyStart, bodyLen, total, range, type, store) {
  let body = res.body;
  let stored = null;
  if (store) {
    const [toPlayer, toCache] = body.tee();
    body = toPlayer;
    stored = new Response(toCache)
      .arrayBuffer()
      .then((buf) => (buf.byteLength === bodyLen ? store(buf) : undefined))
      .catch(() => {});
  }
  const headers = { "Content-Type": type, "Accept-Ranges": "bytes" };
  if (!range.ranged) {
    // Only a whole file answers a request without Range.
    return { response: new Response(body, { status: 200, headers: { ...headers, "Content-Length": String(bodyLen) } }), stored };
  }
  const bodyEnd = bodyStart + bodyLen - 1;
  const e = Math.min(range.b === undefined ? bodyEnd : range.b, bodyEnd, total - 1);
  const skip = range.a - bodyStart;
  const take = e - range.a + 1;
  if (skip !== 0 || take !== bodyLen) body = sliceStream(body, skip, take);
  const response = new Response(body, {
    status: 206,
    headers: { ...headers, "Content-Length": String(take), "Content-Range": `bytes ${range.a}-${e}/${total}` },
  });
  return { response, stored };
}

// A small closed range (Safari's bytes=0-1 probe): fetched as asked, not
// stored, and never made to wait for a whole piece.
const isAudioProbe = (range) => range.ranged && range.b !== undefined && range.b - range.a + 1 <= AUDIO_PROBE_MAX;

// One network piece starting at `range.a`. Returns { response, stored } where
// `stored` settles once the bytes are in the cache (or were not kept).
async function audioFromNetwork(event, url, range) {
  const passThrough = () => fetch(event.request);
  const host = new URL(url).hostname;
  const known = knownAudioTotal(url);
  if (range.ranged && known && range.a >= known) {
    return { response: buildAudioResponse(new Blob([]), 0, known, range, "audio/mpeg"), stored: null };
  }
  const probe = isAudioProbe(range);
  const pieceEnd = probe ? range.b : range.a + SEG - 1;
  // Hosts that hide Content-Range: learn the size alongside the first piece.
  const totalP = known ? Promise.resolve(known) : hidesContentRange(host) ? headAudioTotal(url) : null;
  let res;
  try {
    const headers = range.ranged ? { Range: `bytes=${range.a}-${pieceEnd}` } : {};
    res = await fetch(new Request(url, { mode: "cors", credentials: "omit", headers }));
  } catch {
    return { response: passThrough(), stored: null }; // no CORS, offline, …
  }
  const type = (res.headers.get("content-type") || "audio/mpeg").split(";")[0].trim();
  const discard = () => res.body && res.body.cancel().catch(() => {});
  const len = res.headers.get("content-length");
  const length = len === null ? null : Number(len);

  if (res.type === "opaque" || (res.status !== 200 && res.status !== 206)) {
    discard();
    return { response: passThrough(), stored: null };
  }

  if (res.status === 200) {
    // The whole file (no Range asked, or the host ignored it).
    if (length === null || !(length > 0)) {
      discard();
      return { response: passThrough(), stored: null };
    }
    rememberAudioTotal(url, length);
    if (range.ranged && range.a >= length) {
      discard();
      return { response: buildAudioResponse(new Blob([]), 0, length, range, type), stored: null };
    }
    const store = length <= WHOLE_MAX ? (buf) => storeAudio(url, 0, length, buf, type) : null;
    return streamAudioReply(res, 0, length, length, range, type, store);
  }

  // 206
  if (!range.ranged) {
    discard();
    return { response: passThrough(), stored: null };
  }
  const crHeader = res.headers.get("content-range");
  let bodyStart;
  let bodyLen;
  let total;
  if (crHeader !== null) {
    const cr = parseContentRange(crHeader);
    // Unparsable, "/*" total, or not starting where asked: do not guess.
    if (!cr || cr.total === null || cr.s !== range.a) {
      discard();
      return { response: passThrough(), stored: null };
    }
    ({ total } = cr);
    bodyStart = cr.s;
    bodyLen = cr.e - cr.s + 1;
    rememberAudioTotal(url, total);
  } else {
    // Content-Range hidden (everyayah, quranicaudio): a single range starts
    // at the asked byte; the file size comes from HEAD.
    audioNoRangeHosts.add(host);
    total = await (totalP || headAudioTotal(url));
    if (!total || range.a >= total) {
      discard();
      return { response: passThrough(), stored: null };
    }
    bodyStart = range.a;
    bodyLen = Math.min(pieceEnd, total - 1) - range.a + 1;
    if (length !== null && length !== bodyLen) {
      discard();
      return { response: passThrough(), stored: null };
    }
  }
  const store = probe ? null : (buf) => storeAudio(url, bodyStart, total, buf, type);
  return streamAudioReply(res, bodyStart, bodyLen, total, range, type, store);
}

async function serveAudio(event) {
  const url = event.request.url.split("#")[0];
  const range = parseRange(event.request.headers.get("range"));
  if (!range) return fetch(event.request);
  noteAudioRecent(url);
  try {
    const hit = await audioFromCache(url, range);
    if (hit) return hit;
  } catch {
    /* cache unreadable: network */
  }
  const probe = isAudioProbe(range);
  const flightKey = `${url}|${range.a}`;
  if (!probe) {
    // Same piece already on its way (the player sometimes asks twice): wait a
    // little for it rather than download it again, never long on a slow link.
    const pending = audioInflight.get(flightKey);
    if (pending) {
      let timer;
      await Promise.race([pending, new Promise((r) => (timer = setTimeout(r, AUDIO_WAIT_MS)))]);
      clearTimeout(timer);
      try {
        const again = await audioFromCache(url, range);
        if (again) return again;
      } catch {
        /* network */
      }
    }
  }
  // Claim the piece before the fetch starts (a second request sees it at once).
  let release = () => {};
  let gate = null;
  if (!probe) {
    gate = new Promise((resolve) => (release = resolve));
    audioInflight.set(flightKey, gate);
  }
  const finish = () => {
    release();
    if (gate && audioInflight.get(flightKey) === gate) audioInflight.delete(flightKey);
  };
  let out;
  try {
    out = await audioFromNetwork(event, url, range);
  } catch (err) {
    finish();
    throw err;
  }
  if (out.stored) {
    event.waitUntil(Promise.resolve(out.stored).catch(() => {}).finally(finish));
  } else {
    finish();
  }
  return out.response;
}

// For tests (tests/sw/audio-cache.test.mjs); harmless in the browser.
self.__hudaAudio = {
  isAudioUrl,
  parseRange,
  parseContentRange,
  buildAudioResponse,
  pickSegment,
  lruVictims,
  audioSegKey,
  noRangeHosts: audioNoRangeHosts,
  totals: audioTotals,
  consts: { AUDIO, AUDIO_MAX_BYTES, WHOLE_MAX, SEG, AUDIO_KEEP_RECENT, AUDIO_CACHE, AUDIO_FOR_ALL, AUDIO_ON, R2_CORS },
  flush: () => saveAudioIndex(),
  reset: () => {
    audioIndex = null;
    audioIndexLoading = null;
    audioStoreOff = false;
    audioRecent.length = 0;
    audioInflight.clear();
    audioTotals.clear();
    audioNoRangeHosts.clear();
    for (const h of NO_CONTENT_RANGE_HOSTS) audioNoRangeHosts.add(h);
  },
};

// The page's own files from before this worker controlled it (the first visit
// loads its JS, fonts and Surah data before the worker is ready): the page
// sends their URLs and they are cached now, so the very next open works offline.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "cache-urls" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      for (const href of data.urls.slice(0, 300)) {
        try {
          const url = new URL(href, self.location.origin);
          if (url.origin !== self.location.origin && !isData(url)) continue;
          const name = isData(url)
            ? DATA
            : url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/fonts/")
              ? STATIC
              : null;
          const page = data.page && href === data.page;
          if (!name && !page) continue;
          const cacheName = page ? PAGES : name;
          const key = page ? url.origin + url.pathname : url.href;
          const cache = await caches.open(cacheName);
          if (await cache.match(key)) continue;
          const response = await fetch(key, page ? undefined : isData(url) && url.origin !== self.location.origin ? { mode: "cors", credentials: "omit" } : { credentials: "same-origin" });
          if (response.ok) await cache.put(key, response);
        } catch {
          /* offline or blocked: skip */
        }
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Video: never stored, never touched.
  if (request.destination === "video") return;
  // Audio on the allow-listed hosts: from the device when it has the bytes.
  if (AUDIO_ON && isAudioUrl(url)) {
    event.respondWith(serveAudio(event));
    return;
  }
  // Any other audio / ranged stream: leave to the browser.
  if (request.destination === "audio" || request.headers.has("range")) return;

  if (request.mode === "navigate") {
    if (!sameOrigin || url.pathname.startsWith("/admin")) return;
    const key = new Request(url.origin + url.pathname);
    event.respondWith(
      networkWithCacheRace(event, NAV_TIMEOUT_MS, {
        // Cache by path: /surah/36/3 and /surah/36/4 are different pages.
        shouldCache: (response) => response.ok && response.type === "basic",
        store: (copy) => put(PAGES, PAGE_MAX, key, copy),
        // On a slow response (not offline), serve only this exact page if cached;
        // never swap a different page for /web-quran while the real request is still running.
        lookupCache: async () => (await caches.open(PAGES)).match(url.pathname, { ignoreSearch: true }),
        fallback: () => offlinePage(request),
      }),
    );
    return;
  }

  if (sameOrigin) {
    // App-router data requests and API routes: always live.
    if (request.headers.has("RSC") || url.searchParams.has("_rsc") || url.pathname.startsWith("/api/")) return;
    if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/fonts/")) {
      event.respondWith(cacheFirst(event, STATIC, STATIC_MAX));
      return;
    }
    if (url.pathname === "/manifest.webmanifest") {
      event.respondWith(networkFirst(event, PAGES, PAGE_MAX));
      return;
    }
  }

  if (isData(url)) {
    event.respondWith(networkFirst(event, DATA, DATA_MAX));
    return;
  }

  if (request.destination === "image" && (sameOrigin || url.hostname === "media.hudaguidance.com")) {
    event.respondWith(cacheFirst(event, IMAGES, IMAGE_MAX));
  }
});

// ── Quran-reading reminders (Settings › Reminders) ──────────────────────────
// The sender (/api/reminders/send) pushes { title, body, url, tag, lang }.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Time to read the Quran";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icon-192.png",
      // Android draws the status-bar badge from the alpha channel only: the
      // opaque app tile showed as a plain square. White logo, clear background.
      badge: "/notification-badge.png",
      tag: data.tag || "huda-reading-reminder",
      // Yesterday's reminder may still sit in the Notification Center with
      // the same tag: without this the new one replaces it silently.
      renotify: true,
      // A reminder, not news: stays on screen until tapped or closed (macOS
      // shows it as an alert, not only in the Notification Center), and
      // vibrates on Android so it is noticed.
      requireInteraction: true,
      vibrate: [200, 100, 200],
      lang: data.lang || "en",
      dir: data.lang === "ur" ? "rtl" : "auto",
      data: { url: data.url || "/web-quran" },
    }),
  );
});

// Tap: focus an open HuDa window, else open one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/web-quran", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (open) return open.focus();
      return self.clients.openWindow(url);
    })(),
  );
});
