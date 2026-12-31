#!/usr/bin/env node
/**
 * Seek-accuracy capture runner for recitation MP3s (Chrome via playwright-core or Safari via wk.swift).
 *
 * Usage:
 *   node scripts/qa/seek-accuracy/run.mjs --browser=chrome|safari [options]
 *
 * Options:
 *   --browser=chrome|safari   Browser engine to test (default: chrome)
 *   --port=3379               Local HTTP server port (default: 3379)
 *   --jobs=8                  Parallel Audio players inside the page (default: 8)
 *   --only=shatri/18,hussary  Comma-separated reciter or reciter/surah filter
 *   --mp3=.qa-cache/mp3       Directory containing <reciter>_<surah>.mp3 files
 *   --env=.qa-cache/env       Directory containing <key>.i8 loudness files (int8 dB / 20 ms)
 *   --out=.qa-cache/seek/<browser>  Output directory for captured binary point files (resumable)
 *
 * Exits 0 when all keys complete, or 2 (listing unfinished keys) if no result arrives for 90 s.
 * Then run: python3 scripts/qa/seek-accuracy/analyse.py --in .qa-cache/seek/<browser>
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE_PATH = path.join(HERE, 'page.html');
const WK_SWIFT = path.join(HERE, 'wk.swift');
const WK_BIN = path.resolve('.qa-cache/seek/wk');
const IDLE_TIMEOUT_MS = 90_000;
const HOP_SEC = 0.02;
const VOICED_WINDOW_SEC = 1.5;

function parseArgs(argv) {
  const opts = {
    browser: 'chrome',
    port: 3379,
    jobs: 8,
    only: '',
    mp3: '.qa-cache/mp3',
    env: '.qa-cache/env',
    out: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const eq = arg.indexOf('=');
    const k = eq >= 0 ? arg.slice(2, eq) : arg.slice(2);
    const v = eq >= 0 ? arg.slice(eq + 1) : argv[++i];
    if (k in opts) opts[k] = v;
    else throw new Error(`Unknown option: --${k}`);
  }
  opts.port = Number(opts.port);
  opts.jobs = Math.max(1, Number(opts.jobs));
  if (opts.browser !== 'chrome' && opts.browser !== 'safari') {
    throw new Error(`--browser must be chrome or safari, got: ${opts.browser}`);
  }
  if (!opts.out) opts.out = path.join('.qa-cache/seek', opts.browser);
  opts.mp3 = path.resolve(opts.mp3);
  opts.env = path.resolve(opts.env);
  opts.out = path.resolve(opts.out);
  return opts;
}

function splitKey(key) {
  const idx = key.lastIndexOf('_');
  if (idx < 0) return [key, ''];
  return [key.slice(0, idx), key.slice(idx + 1)];
}

function matchesOnly(key, filters) {
  if (filters.length === 0) return true;
  const [rec, sur] = splitKey(key);
  for (const f of filters) {
    if (f.includes('/')) {
      const [fr, fsVal] = f.split('/');
      if (rec === fr && (sur === fsVal || (sur !== '' && /^\d+$/.test(sur) && /^\d+$/.test(fsVal) && Number(sur) === Number(fsVal)))) {
        return true;
      }
    } else if (rec === f) {
      return true;
    }
  }
  return false;
}

function probeDuration(mp3Path) {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', mp3Path],
      { encoding: 'utf8' }
    ).trim();
    const d = Number(out);
    return Number.isFinite(d) ? d : 0;
  } catch {
    return 0;
  }
}

function nearestVoicedTime(env, targetSec, durSec) {
  const n = env.length;
  const need = Math.ceil(VOICED_WINDOW_SEC / HOP_SEC);
  if (n <= need) {
    return Math.max(0, Math.min(targetSec, Math.max(0, durSec - VOICED_WINDOW_SEC)));
  }

  const sorted = Int8Array.from(env).sort();
  const pct = (p) => sorted[Math.min(n - 1, Math.max(0, Math.floor((p / 100) * (n - 1))))];
  const p10 = pct(10);
  const p60 = pct(60);
  const thr = p10 + 0.35 * (p60 - p10);

  // Prefix sum of unvoiced frames for O(1) window checks.
  const bad = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    bad[i + 1] = bad[i] + (env[i] > thr ? 0 : 1);
  }

  const maxStart = n - need;
  const center = Math.max(0, Math.min(maxStart, Math.round(targetSec / HOP_SEC)));

  for (let d = 0; d <= Math.max(center, maxStart - center); d++) {
    const lo = center - d;
    if (lo >= 0 && bad[lo + need] - bad[lo] === 0) {
      return +(lo * HOP_SEC).toFixed(3);
    }
    if (d > 0) {
      const hi = center + d;
      if (hi <= maxStart && bad[hi + need] - bad[hi] === 0) {
        return +(hi * HOP_SEC).toFixed(3);
      }
    }
  }

  // Fallback if no strictly consecutive 1.5 s voiced window exists: highest voiced count, nearest tie-break.
  let bestIdx = center;
  let bestBad = need + 1;
  let bestDist = Infinity;
  for (let i = 0; i <= maxStart; i++) {
    const b = bad[i + need] - bad[i];
    const dist = Math.abs(i - center);
    if (b < bestBad || (b === bestBad && dist < bestDist)) {
      bestBad = b;
      bestIdx = i;
      bestDist = dist;
    }
  }
  return +(bestIdx * HOP_SEC).toFixed(3);
}

function buildPoints(key, mp3Path, envDir) {
  const envPath = path.join(envDir, `${key}.i8`);
  let env = null;
  let dur = 0;
  if (fs.existsSync(envPath)) {
    const buf = fs.readFileSync(envPath);
    env = new Int8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    dur = env.length * HOP_SEC;
  } else {
    dur = probeDuration(mp3Path);
  }

  if (dur <= 6) return [];

  const points = [{ label: '0', T: 0 }];
  const fracs = dur < 40 ? [[50, 0.5]] : [[25, 0.25], [50, 0.5], [75, 0.75], [95, 0.95]];
  for (const [pct, frac] of fracs) {
    const rawT = dur * frac;
    const T = env
      ? nearestVoicedTime(env, rawT, dur)
      : +Math.max(0, Math.min(rawT, dur - 2.0)).toFixed(3);
    points.push({ label: String(pct), T });
  }
  return points;
}

function serveAudio(req, res, filePath) {
  const stat = fs.statSync(filePath);
  const size = stat.size;
  const range = req.headers.range || '';
  const m = /bytes=(\d+)-(\d*)/.exec(range);
  if (m) {
    const start = Number(m[1]);
    const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': end - start + 1,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Length': size,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  }
}

async function launchBrowser(browserName, url) {
  if (browserName === 'chrome') {
    const npmRoot = execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim();
    const req = createRequire(path.join(npmRoot, 'x.js'));
    const pw = req('playwright-core');
    const browser = await pw.chromium.launch({
      channel: 'chrome',
      headless: true,
      args: ['--autoplay-policy=no-user-gesture-required'],
    });
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error('[pageerror]', e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') console.error('[console.error]', m.text());
    });
    await page.goto(url);
    return {
      stop: async () => {
        try { await browser.close(); } catch {}
      },
      onUnexpectedExit: () => {},
    };
  }

  // Safari (system WebKit via wk.swift)
  if (!fs.existsSync(WK_BIN)) {
    fs.mkdirSync(path.dirname(WK_BIN), { recursive: true });
    console.log(`Compiling ${WK_SWIFT} -> ${WK_BIN}`);
    execFileSync('swiftc', ['-O', WK_SWIFT, '-o', WK_BIN], { stdio: 'inherit' });
  }
  const child = spawn(WK_BIN, [url, '14400'], { stdio: 'inherit' });
  return {
    stop: async () => {
      if (!child.killed) {
        try { child.kill('SIGTERM'); } catch {}
      }
    },
    onUnexpectedExit: (cb) => {
      child.on('exit', (code) => cb(code));
    },
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const pointsDir = path.join(opts.out, 'points');
  fs.mkdirSync(pointsDir, { recursive: true });

  const filters = opts.only
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (!fs.existsSync(opts.mp3)) {
    throw new Error(`MP3 directory not found: ${opts.mp3}`);
  }

  const allFiles = fs.readdirSync(opts.mp3).filter((f) => f.endsWith('.mp3')).sort();
  const mp3Map = new Map();
  const expected = new Map();
  const jobs = [];
  let skippedDone = 0;
  let skippedShort = 0;

  for (const file of allFiles) {
    const key = file.slice(0, -4);
    if (!matchesOnly(key, filters)) continue;
    const mp3Path = path.join(opts.mp3, file);
    mp3Map.set(key, mp3Path);

    const doneFile = path.join(opts.out, `${key}.json`);
    if (fs.existsSync(doneFile)) {
      skippedDone++;
      continue;
    }

    const points = buildPoints(key, mp3Path, opts.env);
    if (points.length === 0) {
      skippedShort++;
      continue;
    }

    expected.set(key, points);
    jobs.push({ key, url: `/audio/${encodeURIComponent(key)}.mp3`, points });
  }

  console.log(
    `[${opts.browser}] queued=${jobs.length} resumed_skip=${skippedDone} short_skip=${skippedShort} jobs=${opts.jobs} out=${opts.out}`
  );
  if (jobs.length === 0) {
    process.exit(0);
  }

  const pageHtml = fs.readFileSync(PAGE_PATH, 'utf8');
  const received = new Map();
  const finishedKeys = new Set();
  let lastActivity = Date.now();
  let shuttingDown = false;
  let runner = null;
  let watchdog = null;

  const unfinished = () => jobs.map((j) => j.key).filter((k) => !finishedKeys.has(k));

  const shutdown = async (code, reason) => {
    if (shuttingDown) return;
    shuttingDown = true;
    if (watchdog) clearInterval(watchdog);
    if (reason) console.error(reason);
    if (code !== 0) {
      const left = unfinished();
      console.error(`Unfinished keys (${left.length}): ${left.join(', ')}`);
    }
    if (runner) await runner.stop();
    await new Promise((r) => server.close(r));
    process.exit(code);
  };

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);

    if (urlPath === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (urlPath === '/jobs') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ engine: opts.browser, concurrency: opts.jobs, keys: jobs }));
      return;
    }

    if (urlPath.startsWith('/audio/') && urlPath.endsWith('.mp3')) {
      const key = urlPath.slice('/audio/'.length, -4);
      const filePath = mp3Map.get(key);
      if (!filePath) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      serveAudio(req, res, filePath);
      return;
    }

    if (urlPath === '/result' && req.method === 'POST') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        try {
          const buf = Buffer.concat(chunks);
          if (buf.length < 4) {
            res.writeHead(400);
            res.end('bad payload');
            return;
          }
          const headerLen = buf.readUInt32LE(0);
          const header = JSON.parse(buf.subarray(4, 4 + headerLen).toString('utf8'));
          const { key, label } = header;
          const expPoints = expected.get(key);
          if (!expPoints) {
            res.writeHead(400);
            res.end('unknown key');
            return;
          }

          const relFile = path.join('points', `${key}__${label}.bin`);
          const absFile = path.join(opts.out, relFile);
          fs.writeFileSync(`${absFile}.tmp`, buf);
          fs.renameSync(`${absFile}.tmp`, absFile);

          let map = received.get(key);
          if (!map) {
            map = new Map();
            received.set(key, map);
          }
          map.set(String(label), {
            label: String(label),
            T: header.T,
            file: relFile,
            sampleRate: header.sampleRate,
            duration: header.duration,
            samples: header.samples,
            err: header.err || null,
          });

          lastActivity = Date.now();
          res.writeHead(200);
          res.end('ok');

          if (map.size >= expPoints.length && !finishedKeys.has(key)) {
            const summary = {
              key,
              engine: opts.browser,
              points: expPoints.map((p) => map.get(String(p.label))),
            };
            const donePath = path.join(opts.out, `${key}.json`);
            fs.writeFileSync(`${donePath}.tmp`, JSON.stringify(summary, null, 2));
            fs.renameSync(`${donePath}.tmp`, donePath);
            finishedKeys.add(key);
            console.log(`[${opts.browser}] done ${finishedKeys.size}/${jobs.length}: ${key}`);
          }

          if (finishedKeys.size >= jobs.length) {
            shutdown(0, `[${opts.browser}] all ${jobs.length} keys completed`);
          }
        } catch (err) {
          console.error('[result error]', err);
          res.writeHead(500);
          res.end('error');
        }
      });
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(pageHtml);
  });

  await new Promise((resolve) => server.listen(opts.port, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${opts.port}/`;
  console.log(`[${opts.browser}] serving ${url}`);

  watchdog = setInterval(() => {
    if (Date.now() - lastActivity > IDLE_TIMEOUT_MS) {
      shutdown(2, `[${opts.browser}] idle timeout after 90 s`);
    }
  }, 2000);

  runner = await launchBrowser(opts.browser, url);
  runner.onUnexpectedExit((code) => {
    if (!shuttingDown && finishedKeys.size < jobs.length) {
      shutdown(2, `[${opts.browser}] runner exited early (code=${code})`);
    }
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
