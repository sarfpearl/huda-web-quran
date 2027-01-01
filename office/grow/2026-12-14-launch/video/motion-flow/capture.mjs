// Deterministic Playwright frame capture for HuDa Quran motion-flow
// Usage:
//   node capture.mjs         -> writes 30 fps PNGs to ./frames/frame-0001.png .. frame-0420.png
//   node capture.mjs beats   -> writes 28 PNGs (t = beat*0.5 - 0.25) to ./beats/beat-01.png .. beat-28.png

import fs from 'fs';
import path from 'path';
import { pathToFileURL, fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

const MODE = (process.argv[2] || 'frames').toLowerCase();
const FPS = 30;
const WIDTH = 1440;
const HEIGHT = 1440;

const HTML_PATH = path.join(__dirname, 'index.html');
const FRAMES_DIR = path.join(__dirname, 'frames');
const BEATS_DIR = path.join(__dirname, 'beats');

function loadPlaywright() {
  const candidates = [
    'playwright',
    'playwright-core',
    process.env.NODE_GLOBAL && path.join(process.env.NODE_GLOBAL, 'playwright'),
    process.env.NODE_GLOBAL && path.join(process.env.NODE_GLOBAL, 'playwright-core'),
    process.env.NODE_GLOBAL && path.join(process.env.NODE_GLOBAL, 'node_modules', 'playwright'),
    process.env.NODE_GLOBAL && path.join(process.env.NODE_GLOBAL, 'node_modules', 'playwright-core'),
    '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/playwright',
    '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/playwright-core',
    '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/node_modules/playwright',
    path.resolve(__dirname, '../node_modules/playwright'),
    path.resolve(__dirname, '../src/node_modules/playwright'),
  ].filter(Boolean);

  for (const mod of candidates) {
    try {
      const loaded = require(mod);
      if (loaded && loaded.chromium) {
        return loaded;
      }
    } catch {
      // keep trying next candidate
    }
  }
  throw new Error('Could not locate playwright/playwright-core in local or parent node_modules.');
}

function findChromeExecutable() {
  const candidates = [
    process.env.REEL_CHROME,
    process.env.CHROME_PATH,
    '/Users/pearl-9744/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  ].filter(Boolean);

  for (const exe of candidates) {
    try {
      if (fs.existsSync(exe)) return exe;
    } catch {
      // ignore
    }
  }
  return undefined;
}

async function main() {
  const { chromium } = loadPlaywright();
  const executablePath = findChromeExecutable();

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: [
      '--disable-gpu-sandbox',
      '--no-sandbox',
      '--font-render-hinting=none',
    ],
  });

  try {
    const context = await browser.newContext({
      viewport: { width: WIDTH, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    await page.goto(pathToFileURL(HTML_PATH).href, { waitUntil: 'load' });
    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });

    const meta = await page.evaluate(() => ({
      beats: window.BEATS,
      duration: window.DURATION,
      hasSeek: typeof window.seek === 'function',
    }));

    if (!meta.hasSeek || !Number.isFinite(meta.duration) || !Number.isFinite(meta.beats)) {
      throw new Error(`Invalid page contract: ${JSON.stringify(meta)}`);
    }

    if (MODE === 'beats') {
      fs.mkdirSync(BEATS_DIR, { recursive: true });
      const totalBeats = meta.beats;
      console.log(`Capturing ${totalBeats} beat stills to ${BEATS_DIR}`);
      for (let b = 1; b <= totalBeats; b++) {
        const t = b * 0.5 - 0.25;
        await page.evaluate((time) => {
          window.seek(time);
          void document.body.offsetHeight;
        }, t);
        const out = path.join(BEATS_DIR, `beat-${String(b).padStart(2, '0')}.png`);
        await page.screenshot({ path: out, type: 'png', animations: 'disabled' });
        console.log(`beat-${String(b).padStart(2, '0')}.png  (t=${t.toFixed(2)}s)`);
      }
    } else if (MODE === 'frames') {
      fs.mkdirSync(FRAMES_DIR, { recursive: true });
      const totalFrames = Math.round(meta.duration * FPS);
      console.log(`Capturing ${totalFrames} frames at ${FPS} fps to ${FRAMES_DIR}`);
      for (let i = 0; i < totalFrames; i++) {
        const t = i / FPS;
        await page.evaluate((time) => {
          window.seek(time);
          void document.body.offsetHeight;
        }, t);
        const out = path.join(FRAMES_DIR, `frame-${String(i + 1).padStart(4, '0')}.png`);
        await page.screenshot({ path: out, type: 'png', animations: 'disabled' });
        if ((i + 1) % 30 === 0 || i === 0 || i === totalFrames - 1) {
          console.log(`frame-${String(i + 1).padStart(4, '0')}.png  (t=${t.toFixed(3)}s)`);
        }
      }
    } else {
      throw new Error(`Unknown mode "${MODE}". Use "frames" (default) or "beats".`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
