#!/usr/bin/env node
// Live word-highlight QA runner for HuDa Web Quran (Chrome & Safari/WebKit).
//
// Plays real ayahs in the running app, samples the highlighted word and the
// reciter audio stream's currentTime on every animation frame, and checks
// every change against public/data/quran-timings/<reciter>/<surah>.json.
//
// Usage:
//   node scripts/qa/highlight-live.mjs \
//     --base=http://localhost:3391 \
//     --browser=chrome|safari \
//     --cases=shatri/18/75,hussary/2/3 \
//     --modes=tajweed,plain,indopak \
//     --views=center,reading \
//     --seconds=12 \
//     --jobs=3 \
//     [--jump] \
//     [--out=.qa-cache/highlight-live.json]

import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "../..");
const CACHE_DIR = path.join(ROOT, ".qa-cache");
const SWIFT_SRC = path.join(__dirname, "highlight-live.swift");
const SWIFT_BIN = path.join(CACHE_DIR, "highlight-live-wk");

const BOUNDARY_TOL_SEC = 0.06; // 60 ms tolerance around segment boundaries
const VIEWPORT = { width: 1280, height: 800 };

function parseArgs(argv) {
  const out = {
    base: "http://localhost:3391",
    browser: "chrome",
    cases: "shatri/18/75,hussary/2/3",
    modes: "tajweed,plain,indopak",
    views: "center,reading",
    seconds: 12,
    jobs: 3,
    jump: false,
    out: path.join(CACHE_DIR, "highlight-live.json"),
  };
  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;
    const eq = raw.indexOf("=");
    const key = eq === -1 ? raw.slice(2) : raw.slice(2, eq);
    const val = eq === -1 ? true : raw.slice(eq + 1);
    if (key === "jump") out.jump = val === true || val === "1" || val === "true";
    else if (key === "seconds") out.seconds = Math.max(1, Number(val) || 12);
    else if (key === "jobs") out.jobs = Math.max(1, Math.floor(Number(val) || 1));
    else if (key === "out") out.out = path.resolve(ROOT, String(val));
    else if (key in out) out[key] = String(val);
  }
  if (out.browser !== "chrome" && out.browser !== "safari") {
    throw new Error(`Invalid --browser="${out.browser}" (expected "chrome" or "safari")`);
  }
  return out;
}

function parseCases(raw) {
  return String(raw)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split("/");
      if (parts.length !== 3) throw new Error(`Invalid case "${entry}" (expected reciter/surah/ayah)`);
      const [reciter, surahStr, ayahStr] = parts;
      const surah = Number(surahStr);
      const ayah = Number(ayahStr);
      if (!reciter || !Number.isInteger(surah) || surah < 1 || !Number.isInteger(ayah) || ayah < 1) {
        throw new Error(`Invalid case "${entry}"`);
      }
      return { id: entry, reciter, surah, ayah };
    });
}

function storageForMode(mode) {
  // huda-tour-done from src/lib/tour/steps.ts prevents the tour from covering the page.
  const base = { "huda-tour-done": "1" };
  if (mode === "tajweed") return { ...base, "huda:tajweed2": "1", "huda:script": "uthmani" };
  if (mode === "plain") return { ...base, "huda:tajweed2": "0", "huda:script": "uthmani" };
  if (mode === "indopak") return { ...base, "huda:tajweed2": "0", "huda:script": "indopak" };
  throw new Error(`Invalid mode "${mode}" (expected tajweed, plain, or indopak)`);
}

// Builds the async JS probe executed in both Chrome (page.evaluate) and Safari (WKWebView).
// Returns a JSON string with { events, audioSrc, viewReady, jumpDone, jumpNote, error? }.
function buildProbeBody(cfg) {
  return `
    const cfg = ${JSON.stringify(cfg)};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const isVisible = (el) => {
      if (!el) return false;
      if (el.closest('[aria-hidden="true"], [inert], [data-ayah-ghost]')) return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const cs = getComputedStyle(el);
      return cs.visibility !== "hidden" && cs.display !== "none" && parseFloat(cs.opacity || "1") > 0.05;
    };
    const isStreamAudio = (a) => {
      const s = a.currentSrc || a.src || "";
      return /quranicaudio|qurancdn|mp3quran|quran-cbr|everyayah/.test(s) && !/prelude|\\/meaning\\//.test(s);
    };
    const findStream = () => {
      const all = [...document.querySelectorAll("audio")];
      return all.find((a) => isStreamAudio(a) && !a.paused && a.currentTime > 0)
        ?? all.find((a) => isStreamAudio(a) && !a.paused)
        ?? all.find((a) => isStreamAudio(a))
        ?? null;
    };
    const findReadingButton = () => {
      const list = [...document.querySelectorAll('button[data-tour="reading"], button[aria-label="Reading mode"]')];
      return list.find((b) => isVisible(b) && b.getAttribute("aria-pressed") !== "true") ?? null;
    };
    const readHighlight = (view) => {
      if (view === "reading") {
        const root = [...document.querySelectorAll('[aria-label^="Reading "]')].find((el) => isVisible(el));
        if (!root) return { surah: 0, ayah: 0, idx: -1, ready: false };
        const el = [...root.querySelectorAll('.quran-word--active, .quran-word[aria-current="true"]')]
          .find((n) => !n.closest('[aria-hidden="true"]'));
        if (!el) return { surah: 0, ayah: 0, idx: -1, ready: Boolean(root.querySelector("[data-key]")) };
        const idx = Number(el.dataset.wordIdx);
        const keyHost = el.closest("[data-key]");
        if (keyHost?.dataset.key) {
          const [s, a] = keyHost.dataset.key.split(":").map(Number);
          return { surah: s || 0, ayah: a || 0, idx: Number.isFinite(idx) ? idx : -1, ready: true };
        }
        if (el.dataset.wordId) {
          const [s, a] = el.dataset.wordId.split(":").map(Number);
          return { surah: s || 0, ayah: a || 0, idx: Number.isFinite(idx) ? idx : -1, ready: true };
        }
        return { surah: 0, ayah: 0, idx: Number.isFinite(idx) ? idx : -1, ready: true };
      }
      const stage = [...document.querySelectorAll("[data-verse-stage]")].find((el) => isVisible(el));
      if (!stage) return { surah: 0, ayah: 0, idx: -1, ready: false };
      const active = [...stage.querySelectorAll('.quran-word--active, .quran-word[aria-current="true"]')]
        .find((n) => !n.closest('[aria-hidden="true"], [data-ayah-ghost]'));
      const refEl = active ?? [...stage.querySelectorAll("[data-word-id]")]
        .find((n) => !n.closest('[aria-hidden="true"], [data-ayah-ghost]'));
      const idx = active ? Number(active.dataset.wordIdx) : -1;
      let surah = 0;
      let ayah = 0;
      if (refEl?.dataset.wordId) {
        const parts = refEl.dataset.wordId.split(":").map(Number);
        if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
          surah = parts[0];
          ayah = parts[1];
        }
      }
      return { surah, ayah, idx: Number.isFinite(idx) ? idx : -1, ready: Boolean(refEl) };
    };
    const findPrevButton = () => {
      const btns = [...document.querySelectorAll('button[aria-label="Previous Ayah"]')]
        .filter((b) => !b.disabled && isVisible(b));
      if (btns.length) return { btn: btns[0], kind: "ayah" };
      const pageBtns = [...document.querySelectorAll('button[aria-label="Previous Page"]')]
        .filter((b) => !b.disabled && isVisible(b));
      if (pageBtns.length) return { btn: pageBtns[0], kind: "page" };
      return null;
    };

    try {
      // 1. Wait for app hydration (reading button or verse stage).
      const bootDeadline = Date.now() + 25000;
      let viewReady = cfg.view !== "reading";
      while (Date.now() < bootDeadline) {
        if (cfg.view === "reading") {
          const already = [...document.querySelectorAll('[aria-label^="Reading "]')]
            .some((el) => isVisible(el) && el.querySelector("[data-key]"));
          if (already) {
            viewReady = true;
            break;
          }
          const btn = findReadingButton();
          if (btn) {
            btn.click();
            await sleep(400);
          }
        } else if (document.querySelector("[data-verse-stage]") || document.querySelector("[data-player-dock]")) {
          break;
        }
        await sleep(250);
      }

      // 2. Wait until the recitation audio stream exists, is playing, and currentTime advances.
      const playDeadline = Date.now() + 30000;
      let audio = null;
      let startSample = null;
      while (Date.now() < playDeadline) {
        const a = findStream();
        if (a && !a.paused && a.readyState >= 2) {
          if (startSample === null || startSample.el !== a) {
            startSample = { el: a, t: a.currentTime };
          } else if (a.currentTime > startSample.t + 0.05) {
            audio = a;
            break;
          }
        } else {
          startSample = null;
        }
        await sleep(200);
      }
      if (!audio) {
        return JSON.stringify({
          error: "recitation audio did not start advancing within 30s",
          audioCount: document.querySelectorAll("audio").length,
          audioSrcs: [...document.querySelectorAll("audio")].map((a) => ({
            src: (a.currentSrc || a.src || "").slice(0, 120),
            paused: a.paused,
            t: Number(a.currentTime.toFixed(2)),
            rs: a.readyState,
          })),
          viewReady,
          events: [],
        });
      }

      // Ensure reading view is ready if requested.
      if (cfg.view === "reading" && !viewReady) {
        const rDeadline = Date.now() + 8000;
        while (Date.now() < rDeadline) {
          const ok = [...document.querySelectorAll('[aria-label^="Reading "]')]
            .some((el) => isVisible(el) && el.querySelector("[data-key]"));
          if (ok) {
            viewReady = true;
            break;
          }
          const btn = findReadingButton();
          if (btn) btn.click();
          await sleep(250);
        }
      }

      // 3. Record every highlight change on every animation frame for cfg.seconds.
      const events = [];
      let lastKey = "";
      let jumpPending = false;
      let jumpDone = false;
      let jumpNote = null;
      let jumpFired = false;
      const t0 = performance.now();
      const totalMs = cfg.seconds * 1000;

      const doJump = async () => {
        const first = findPrevButton();
        if (!first) {
          jumpNote = "previous button not found";
          return;
        }
        jumpPending = true;
        first.btn.click();
        await sleep(450);
        const second = findPrevButton();
        if (second) {
          jumpPending = true;
          second.btn.click();
          jumpDone = true;
          jumpNote = "clicked " + first.kind + " previous twice";
        } else {
          jumpDone = true;
          jumpNote = "clicked " + first.kind + " previous once (second disabled/missing)";
        }
      };

      await new Promise((resolve) => {
        const tick = () => {
          const elapsed = performance.now() - t0;
          if (cfg.jump && !jumpFired && elapsed >= 3000) {
            jumpFired = true;
            void doJump();
          }
          const a = findStream() ?? audio;
          const hl = readHighlight(cfg.view);
          const key = hl.surah + ":" + hl.ayah + ":" + hl.idx;
          if (a && key !== lastKey) {
            const ev = {
              t: a.currentTime,
              surah: hl.surah,
              ayah: hl.ayah,
              idx: hl.idx,
            };
            if (jumpPending) {
              ev.jump = true;
              jumpPending = false;
            }
            if (a.paused) ev.paused = true;
            events.push(ev);
            lastKey = key;
          }
          if (elapsed >= totalMs) {
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      return JSON.stringify({
        events,
        audioSrc: audio.currentSrc || audio.src || "",
        viewReady,
        jumpDone,
        jumpNote,
      });
    } catch (err) {
      return JSON.stringify({ error: String(err && err.message ? err.message : err), events: [] });
    }
  `;
}

const timingsCache = new Map();
function loadTimings(reciter, surah) {
  const key = `${reciter}/${surah}`;
  if (timingsCache.has(key)) return timingsCache.get(key);
  const file = path.join(ROOT, "public/data/quran-timings", reciter, `${surah}.json`);
  if (!existsSync(file)) {
    timingsCache.set(key, null);
    return null;
  }
  const data = JSON.parse(readFileSync(file, "utf8"));
  timingsCache.set(key, data.verseTimings ?? []);
  return timingsCache.get(key);
}

// Last segment (file order) with startSec <= t inside that ayah; null before first segment.
function expectedSegAt(segs, t) {
  if (!segs.length || t < segs[0].startSec) return null;
  let found = null;
  for (const s of segs) {
    if (s.startSec <= t) found = s;
  }
  return found;
}

function pct(xs, p) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

function evaluateCase(job, raw) {
  const baseResult = {
    case: job.id,
    reciter: job.reciter,
    surah: job.surah,
    ayah: job.ayah,
    mode: job.mode,
    view: job.view,
    browser: job.browser,
    jump: job.jump,
    url: job.url,
    audioSrc: raw.audioSrc ?? null,
    viewReady: raw.viewReady ?? null,
    jumpDone: raw.jumpDone ?? false,
    jumpNote: raw.jumpNote ?? null,
  };
  if (raw.error) {
    return {
      ...baseResult,
      error: raw.error,
      audioSrcs: raw.audioSrcs,
      wordsSeen: 0,
      right: 0,
      wrong: [],
      noHighlight: true,
      lagMs: { median: null, p95: null, max: null },
      ok: false,
    };
  }

  const verses = loadTimings(job.reciter, job.surah);
  if (!verses) {
    return {
      ...baseResult,
      error: `missing timings file public/data/quran-timings/${job.reciter}/${job.surah}.json`,
      wordsSeen: 0,
      right: 0,
      wrong: [],
      noHighlight: true,
      lagMs: { median: null, p95: null, max: null },
      ok: false,
    };
  }

  const events = Array.isArray(raw.events) ? raw.events : [];
  let wordsSeen = 0;
  let right = 0;
  const wrong = [];
  const lags = [];

  for (const ev of events) {
    if (ev.paused) continue;
    const isLit = Number.isInteger(ev.idx) && ev.idx >= 0;
    if (isLit) wordsSeen++;

    const evSurah = ev.surah > 0 ? ev.surah : job.surah;
    if (evSurah !== job.surah) continue; // safety if track changed surah

    let evAyah = ev.ayah > 0 ? ev.ayah : 0;
    let verse = evAyah ? verses.find((v) => v.ayahNumber === evAyah) : null;
    if (!verse) {
      verse = verses.find((v) => ev.t >= v.timestampFromSec && ev.t < v.timestampToSec) ?? null;
      evAyah = verse?.ayahNumber ?? 0;
    }
    const segs = verse?.segments ?? [];
    if (!segs.length) continue;

    // Skip the very first unlit ReadingView frame before an ayah is known if it is not inside a word segment.
    const shown = isLit ? ev.idx + 1 : null;
    const expSeg = expectedSegAt(segs, ev.t);
    const expected = expSeg ? expSeg.wordIndex : null;

    const allowed = new Set([expected]);
    const expMinus = expectedSegAt(segs, ev.t - BOUNDARY_TOL_SEC);
    const expPlus = expectedSegAt(segs, ev.t + BOUNDARY_TOL_SEC);
    allowed.add(expMinus ? expMinus.wordIndex : null);
    allowed.add(expPlus ? expPlus.wordIndex : null);
    for (const s of segs) {
      if (Math.abs(s.startSec - ev.t) <= BOUNDARY_TOL_SEC) allowed.add(s.wordIndex);
    }

    if (allowed.has(shown)) {
      if (isLit) right++;
    } else {
      wrong.push({
        t: Number(ev.t.toFixed(3)),
        ayah: evAyah,
        shown,
        expected,
        ...(ev.jump ? { jump: true } : {}),
      });
    }

    if (isLit && !ev.jump) {
      const mine = segs.filter((s) => s.wordIndex === shown);
      if (mine.length) {
        const near = mine.reduce((a, b) => (Math.abs(b.startSec - ev.t) < Math.abs(a.startSec - ev.t) ? b : a));
        lags.push(Math.round((ev.t - near.startSec) * 1000));
      }
    }
  }

  const noHighlight = wordsSeen === 0;
  const lagMs = {
    median: pct(lags, 50),
    p95: pct(lags, 95),
    max: lags.length ? Math.max(...lags.map(Math.abs)) : null,
  };
  const ok = !noHighlight && wrong.length === 0;

  return {
    ...baseResult,
    eventsCount: events.length,
    wordsSeen,
    right,
    wrong,
    noHighlight,
    lagMs,
    ok,
  };
}

function loadPlaywrightChromium() {
  const npmRoot = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  const req = createRequire(import.meta.url);
  const pw = req(path.join(npmRoot, "playwright-core"));
  return pw.chromium;
}

function ensureSafariBinary() {
  mkdirSync(CACHE_DIR, { recursive: true });
  const needBuild =
    !existsSync(SWIFT_BIN) || statSync(SWIFT_SRC).mtimeMs > statSync(SWIFT_BIN).mtimeMs;
  if (needBuild) {
    execFileSync("swiftc", [SWIFT_SRC, "-o", SWIFT_BIN], { stdio: "inherit" });
  }
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async (_, workerIdx) => {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i], workerIdx);
    }
  });
  await Promise.all(workers);
  return results;
}

async function runChrome(jobs, args) {
  const chromium = loadPlaywrightChromium();
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  try {
    return await runPool(jobs, args.jobs, async (job) => {
      const context = await browser.newContext({ viewport: VIEWPORT });
      try {
        await context.addInitScript((storage) => {
          try {
            for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v);
          } catch {
            /* ignore */
          }
        }, job.storage);
        const page = await context.newPage();
        await page.goto(job.url, { waitUntil: "domcontentloaded", timeout: 30000 });
        const script = buildProbeBody({
          view: job.view,
          seconds: args.seconds,
          jump: args.jump,
        });
        const rawText = await page.evaluate(`(async () => { ${script} })()`);
        const raw = typeof rawText === "string" ? JSON.parse(rawText) : rawText;
        return evaluateCase(job, raw);
      } catch (err) {
        return evaluateCase(job, { error: err?.message ?? String(err), events: [] });
      } finally {
        await context.close();
      }
    });
  } finally {
    await browser.close();
  }
}

async function runSafari(jobs, args) {
  ensureSafariBinary();
  mkdirSync(CACHE_DIR, { recursive: true });
  return runPool(jobs, args.jobs, async (job, workerIdx) => {
    const jobFile = path.join(CACHE_DIR, `highlight-live-job-${workerIdx}.json`);
    const payload = {
      url: job.url,
      storage: job.storage,
      script: buildProbeBody({
        view: job.view,
        seconds: args.seconds,
        jump: args.jump,
      }),
      width: VIEWPORT.width,
      height: VIEWPORT.height,
      timeoutSec: args.seconds + 60,
    };
    writeFileSync(jobFile, JSON.stringify(payload));
    try {
      const { stdout } = await execFileAsync(SWIFT_BIN, [jobFile], {
        timeout: (args.seconds + 75) * 1000,
        maxBuffer: 10 * 1024 * 1024,
      });
      const raw = JSON.parse(stdout.trim());
      return evaluateCase(job, raw);
    } catch (err) {
      return evaluateCase(job, { error: err?.message ?? String(err), events: [] });
    }
  });
}

function formatLine(r) {
  const status = r.ok ? "OK  " : "FAIL";
  const lag =
    r.lagMs.median === null
      ? "-"
      : `${r.lagMs.median}/${r.lagMs.p95}/${r.lagMs.max}ms`;
  const flags = [];
  if (r.noHighlight) flags.push("no-highlight");
  if (r.error) flags.push(`err=${r.error}`);
  if (r.jumpNote) flags.push(`jump="${r.jumpNote}"`);
  return `[${status}] ${r.browser.padEnd(6)} ${r.case.padEnd(14)} ${r.mode.padEnd(7)} ${r.view.padEnd(7)} words=${r.wordsSeen} right=${r.right} wrong=${r.wrong.length} lag=${lag}${flags.length ? " " + flags.join(" ") : ""}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cases = parseCases(args.cases);
  const modes = args.modes.split(",").map((s) => s.trim()).filter(Boolean);
  const views = args.views.split(",").map((s) => s.trim()).filter(Boolean);
  const base = args.base.replace(/\/+$/, "");

  const jobs = [];
  for (const c of cases) {
    for (const mode of modes) {
      const storage = storageForMode(mode);
      for (const view of views) {
        jobs.push({
          ...c,
          mode,
          view,
          browser: args.browser,
          jump: args.jump,
          storage,
          url: `${base}/surah/${c.surah}/${c.ayah}?reciter=${encodeURIComponent(c.reciter)}&play=1`,
        });
      }
    }
  }

  const results =
    args.browser === "chrome" ? await runChrome(jobs, args) : await runSafari(jobs, args);

  mkdirSync(path.dirname(args.out), { recursive: true });
  writeFileSync(
    args.out,
    JSON.stringify(
      {
        browser: args.browser,
        base,
        seconds: args.seconds,
        jump: args.jump,
        generatedAt: new Date().toISOString(),
        results,
      },
      null,
      2
    )
  );

  for (const r of results) console.log(formatLine(r));
  const failed = results.some((r) => !r.ok);
  process.exitCode = failed ? 1 : 0;
}

main().catch((err) => {
  console.error(err?.stack ?? String(err));
  process.exit(1);
});
