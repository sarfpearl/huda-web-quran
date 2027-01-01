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
 * - Audio, video, Supabase, location: not touched (streams with ranges, live data).
 *
 * Bump VERSION to drop every cache except the clips cache on the next visit.
 */
const VERSION = "v12"; // v12: remove on-phone audio debug card and log (v11: app screens on /mobile-app come from R2 (v10: new app video on /mobile-app (v9: player moved from /app to /web-quran (v8: lock screen state stays right during meanings (v7: debounced SW trim + fetch timeouts for /data and pages, Dec 25 fixes, Arabic and English word timings, 480p phone clips kept across versions (v6: player loading icon fix (v5: phone search sheet, player auto-shrink, lighter recorder watermark (v4: the app moved from / to /app))))))))
const PAGES = `huda-pages-${VERSION}`;
const STATIC = `huda-static-${VERSION}`;
const DATA = `huda-data-${VERSION}`;
const IMAGES = `huda-images-${VERSION}`;
const CACHES = [PAGES, STATIC, DATA, IMAGES];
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
          keys.filter((k) => k.startsWith("huda-") && !k.startsWith("huda-clips-") && !CACHES.includes(k)).map((k) => caches.delete(k)),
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

  // Audio / video: ranged streams; leave to the browser.
  if (request.destination === "audio" || request.destination === "video" || request.headers.has("range")) return;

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
