// Records one take of the real app (localhost): screencast frames + audio element log.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/playwright');
const DEFAULT_WORK = '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/office/grow/2026-12-14-launch/video/work';
const DEFAULT_CHROME = '/Users/pearl-9744/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const WORK = process.env.HUDA_WORK || DEFAULT_WORK;
const OUT = path.join(WORK, 'takes') + '/';
export const VW = 390, VH = 616, DSF = 937 / 390; // card 937x1478

export async function record(name, { lang = 'ta', uiLang, url, prefs = {}, script, secs = 6, viewport, dsf }) {
  const vp = viewport || { width: VW, height: VH };
  dsf = dsf || (viewport ? 1 : DSF);
  const dir = OUT + name + '/';
  fs.mkdirSync(dir + 'f', { recursive: true });
  const exe = process.env.REEL_CHROME || DEFAULT_CHROME;
  const b = await chromium.launch({
    executablePath: exe,
    args: [
      '--autoplay-policy=no-user-gesture-required',
      '--force-device-scale-factor=' + dsf,
      '--window-size=' + vp.width + ',' + vp.height,
    ],
  });
  const ctx = await b.newContext({
    viewport: null,
    hasTouch: !viewport,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    colorScheme: 'dark',
    locale: uiLang === 'ta' || (!uiLang && lang === 'ta') ? 'ta-IN' : 'en-US',
    timezoneId: 'Asia/Kolkata',
  });
  const AUD_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'audio');
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (/vercel-scripts|vitals\.vercel|google-analytics|googletagmanager/.test(u)) return r.abort();
    if (/supabase\.co/.test(u) && r.request().method() !== 'GET' && !/rpc\/get_/.test(u)) return r.abort();
    // Fulfill app audio paths from local src/audio/ so localhost works offline (Rs 0, exact same clips)
    let localFile = null;
    if (/\/audio\/prelude\/istiadhah-only-prelude\.mp3/i.test(u)) {
      localFile = path.join(AUD_DIR, 'istiadhah-only-prelude.mp3');
    } else {
      const m = u.match(/\/audio\/meaning\/v\d+\/cruz\/(en|ta)\/(00100[2-7])\.mp3/i);
      if (m) localFile = path.join(AUD_DIR, `${m[1].toLowerCase()}-${m[2]}.mp3`);
    }
    if (localFile && fs.existsSync(localFile)) {
      const buf = fs.readFileSync(localFile);
      const range = r.request().headers()['range'];
      if (range) {
        const [, s, e] = range.match(/bytes=(\d+)-(\d*)/) || [];
        const start = Number(s || 0);
        const end = e ? Math.min(Number(e), buf.length - 1) : buf.length - 1;
        return r.fulfill({
          status: 206,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Accept-Ranges': 'bytes',
            'Content-Range': `bytes ${start}-${end}/${buf.length}`,
            'Content-Length': String(end - start + 1),
          },
          body: buf.subarray(start, end + 1),
        });
      }
      return r.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'audio/mpeg',
          'Accept-Ranges': 'bytes',
          'Content-Length': String(buf.length),
        },
        body: buf,
      });
    }
    return r.continue();
  });
  const effUiLang = uiLang || lang;
  await ctx.addInitScript(({ lang, effUiLang, prefs }) => {
    try {
      if (!sessionStorage.getItem('rec-init')) {
        localStorage.clear();
        sessionStorage.setItem('rec-init', '1');
        localStorage.setItem('huda-translation-lang', lang);
        localStorage.setItem('huda-ui-lang', effUiLang);
        localStorage.setItem('huda-tour-done', '1');
        for (const k in prefs) localStorage.setItem(k, prefs[k]);
      }
    } catch (e) {}
    try {
      document.documentElement.classList.add('huda-ready');
      const st = document.createElement('style');
      st.textContent = '#huda-splash{display:none!important}';
      document.documentElement.appendChild(st);
    } catch (e) {}
    // audio log
    window.__els = [];
    window.__log = [];
    const P = HTMLMediaElement.prototype, op = P.play;
    P.play = function () {
      if (!this.__id) { this.__id = window.__els.length + 1; window.__els.push(this); }
      return op.apply(this, arguments);
    };
    setInterval(() => {
      for (const a of window.__els) {
        if (!a.paused && !a.ended) {
          window.__log.push([Date.now(), a.__id, a.currentSrc || a.src, +a.currentTime.toFixed(3), +a.volume.toFixed(2), a.muted ? 1 : 0]);
        }
      }
    }, 20);
    // tap ripple (a soft ring where a finger touches)
    const css = document.createElement('style');
    css.textContent = '.rec-tap{position:fixed;z-index:2147483647;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid rgba(255,255,255,.85);background:rgba(255,255,255,.25);pointer-events:none;animation:rtap .8s ease-out forwards}@keyframes rtap{0%{transform:scale(.6);opacity:0}25%{opacity:1}100%{transform:scale(1.7);opacity:0}}';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(css));
    const ripple = e => {
      const t = (e.touches && e.touches[0]) || e;
      const d = document.createElement('div');
      d.className = 'rec-tap';
      d.style.left = t.clientX + 'px';
      d.style.top = t.clientY + 'px';
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 900);
    };
    window.__taps = [];
    addEventListener('pointerdown', () => { window.__taps.push(Date.now()); }, true);
    addEventListener('pointerdown', ripple, true);
  }, { lang, effUiLang, prefs });

  const p = await ctx.newPage();
  p.on('console', m => {
    if (m.type() === 'error' && !/vibrate|Failed to load resource/.test(m.text())) {
      console.log('ERR', m.text().slice(0, 140));
    }
  });
  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', async e => {
    const i = n++;
    const f = String(i).padStart(5, '0') + '.jpg';
    fs.writeFileSync(dir + 'f/' + f, Buffer.from(e.data, 'base64'));
    frames.push([e.metadata.timestamp * 1000, f]);
    cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {});
  });

  // full open on a quiet page first (the splash shows only on a full open), then move to the ayah inside the app
  await p.goto('http://localhost:3111/privacy', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => document.documentElement.classList.contains('huda-ready'), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1200);
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: Math.round(vp.width * dsf),
    maxHeight: Math.round(vp.height * dsf),
    everyNthFrame: 1,
  });
  const u = new URL(url);
  const t0 = Date.now();
  await p.evaluate(path => { window.__log.length = 0; window.next.router.push(path); }, u.pathname + u.search);
  const marks = {};
  const T = { mark: k => { marks[k] = Date.now(); console.log(`  mark ${k} @ ${((marks[k] - t0) / 1000).toFixed(2)}s`); }, t0, cdp };
  await (script ? script(p, T) : p.waitForTimeout(secs * 1000));
  const tEnd = Date.now();
  await cdp.send('Page.stopScreencast').catch(() => {});
  const log = await p.evaluate(() => window.__log);
  const taps = await p.evaluate(() => window.__taps || []);
  await b.close();
  fs.writeFileSync(dir + 'meta.json', JSON.stringify({ frames, log, taps, marks, t0, tEnd, lang, uiLang: effUiLang, url }));
  console.log(name, 'frames', frames.length, 'log', log.length, 'taps', taps.length, 'dur', ((tEnd - t0) / 1000).toFixed(1) + 's');
}
