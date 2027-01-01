// HuDa launch video v5 takes: real app (origin/main dev server on :3955), silent screencast, no recitation audio used.
// usage: HUDA_WORK=<dir> node rec/v5takes.mjs <search|reciter|wbw|meaning-en|meaning-ta|aloud|tajweed|reading>
import { record } from './rec5.mjs';
import { tapL, tapSel } from './ui.mjs';
const B = 'http://localhost:3955';
const P_OFF = { 'huda:show-meaning': '0', 'huda:meaning-audio': JSON.stringify({ on: false, voice: 'cruz', only: false }) };
const P_MEAN = { 'huda:show-meaning': '1', 'huda:meaning-audio': JSON.stringify({ on: false, voice: 'cruz', only: false }) };
const P_ALOUD = { 'huda:show-meaning': '1', 'huda:meaning-audio': JSON.stringify({ on: true, voice: 'cruz', only: false }) };
const sleep = (p, ms) => p.waitForTimeout(ms);

async function typeSlow(p, sel, text, gap = 170) {
  await tapSel(p, sel);
  await sleep(p, 500);
  for (const ch of text) { await p.keyboard.type(ch); await sleep(p, gap); }
}

const TAKES = {
  // Scene 2: search -> choose surah -> the player loads
  search: { lang: 'en', url: B + '/quran', prefs: P_OFF, run: async (p, T) => {
    await sleep(p, 1800); T.mark('open');
    await typeSlow(p, 'input', 'fatihah'); T.mark('typed');
    await sleep(p, 900);
    await p.evaluate(() => { const a = [...document.querySelectorAll('section div[class*="rounded-[18px]"]')].find(x => /Fatihah/i.test(x.textContent || '')); if (a) { a.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
    await sleep(p, 1600); T.mark('scrolled');
    const ok = await p.evaluate(() => { const a = [...document.querySelectorAll('section div[class*="rounded-[18px]"]')].find(x => /Fatihah/i.test(x.textContent || '')); if (!a) return null; const bt = [...a.querySelectorAll('a,button')].find(x => /Listen/i.test(x.innerText || '')) || a; const r = bt.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    console.log('result tap', ok);
    if (ok) await p.touchscreen.tap(ok.x, ok.y);
    T.mark('chosen');
    await sleep(p, 9000); T.mark('loaded');
  } },
  // Scene 3: reciter button -> list -> pick a reciter
  reciter: { lang: 'en', url: B + '/surah/1', prefs: P_OFF, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, '[data-tour="reciter"]'); T.mark('open');
    await sleep(p, 1600);
    const scroll = y => p.evaluate(yy => { const sc = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY)).pop(); if (sc) sc.scrollTo({ top: yy, behavior: 'smooth' }); }, y);
    await scroll(480); await sleep(p, 2200); T.mark('scrolled');
    await scroll(0); await sleep(p, 1800); T.mark('back');
    const pick = true;
    const pt = await p.evaluate(() => { const e = [...document.querySelectorAll('button,[role=radio],[role=option],li')].find(x => /Sudais/i.test(x.innerText || '') && x.getBoundingClientRect().height < 200); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    console.log('pick', pick, pt);
    if (pt) await p.touchscreen.tap(pt.x, pt.y);
    T.mark('picked'); await sleep(p, 2500); T.mark('end');
  } },
  // Scene 4: word by word (Isti'adhah, 1:1, 1:2)
  wbw: { lang: 'en', url: B + '/surah/1?reciter=alafasy', prefs: P_OFF, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, 'button[aria-label="Play"]'); T.mark('play');
    await sleep(p, 30000); T.mark('end');
    await p.evaluate(() => { for (const a of document.querySelectorAll('audio,video')) { try { a.pause(); } catch (e) {} } });
  } },
  'meaning-en': { lang: 'en', url: B + '/surah/1?reciter=alafasy', prefs: P_MEAN, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, 'button[aria-label="Play"]'); T.mark('play');
    await sleep(p, 30000); T.mark('end');
    await p.evaluate(() => { for (const a of document.querySelectorAll('audio,video')) { try { a.pause(); } catch (e) {} } });
  } },
  'meaning-ta': { lang: 'ta', uiLang: 'en', url: B + '/surah/1?reciter=alafasy', prefs: P_MEAN, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, 'button[aria-label="Play"]'); T.mark('play');
    await sleep(p, 30000); T.mark('end');
    await p.evaluate(() => { for (const a of document.querySelectorAll('audio,video')) { try { a.pause(); } catch (e) {} } });
  } },
  aloud: { lang: 'ta', uiLang: 'en', url: B + '/surah/1?reciter=alafasy', prefs: P_MEAN, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, '[data-tour="translation"]'); T.mark('sheet');
    await sleep(p, 2500);
    await tapL(p, 'Read the meaning aloud', { sel: 'button[role="switch"]', text: true }); T.mark('switch');
    await sleep(p, 1800);
    await tapL(p, 'Close translation languages'); T.mark('closed');
    await sleep(p, 800);
    await tapSel(p, 'button[aria-label="Play"]'); T.mark('play');
    await sleep(p, 26000); T.mark('end');
    await p.evaluate(() => { for (const a of document.querySelectorAll('audio,video')) { try { a.pause(); } catch (e) {} } });
  } },
  tajweed2: { lang: 'en', url: B + '/surah/1/3?reciter=alafasy', prefs: P_OFF, run: async (p, T) => {
    await sleep(p, 4500); T.mark('ready');
    await tapSel(p, '[data-tour="tajweed"]'); T.mark('open');
    await sleep(p, 2800);
    await tapL(p, 'IndoPak', { sel: 'button[role="radio"]', text: true }); T.mark('indopak');
    await sleep(p, 1500);
    await p.mouse.click(60, 560); await p.touchscreen.tap(40, 300); T.mark('closed');
    await sleep(p, 2600);
    await tapSel(p, '[data-tour="tajweed"]'); await sleep(p, 1200);
    await tapL(p, 'Uthmani', { sel: 'button[role="radio"]', text: true }); T.mark('uthmani');
    await sleep(p, 1500);
    await p.touchscreen.tap(40, 300); T.mark('closed2');
    await sleep(p, 2600); T.mark('end');
  } },
  tajweed: { lang: 'en', url: B + '/surah/2', prefs: P_OFF, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, '[data-tour="tajweed"]'); T.mark('open');
    await sleep(p, 3500);
    await tapL(p, 'IndoPak', { sel: 'button[role="radio"]', text: true }); T.mark('indopak');
    await sleep(p, 2800);
    await tapL(p, 'Uthmani', { sel: 'button[role="radio"]', text: true }); T.mark('uthmani');
    await sleep(p, 2200); T.mark('end');
  } },
  reading: { lang: 'en', url: B + '/surah/1', prefs: P_MEAN, run: async (p, T) => {
    await sleep(p, 3500); T.mark('ready');
    await tapSel(p, '[data-tour="reading"]'); T.mark('open');
    await sleep(p, 3500);
    await p.evaluate(() => { const sc = [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY)).pop(); if (sc) sc.scrollTo({ top: 500, behavior: 'smooth' }); else window.scrollTo({ top: 500, behavior: 'smooth' }); });
    await sleep(p, 3000); T.mark('scrolled');
    await tapSel(p, '[data-tour="bookmark"]'); T.mark('bookmark');
    await sleep(p, 2500); T.mark('end');
  } },
};
const name = process.argv[2];
const d = TAKES[name];
if (!d) { console.log('unknown take', name, Object.keys(TAKES).join(',')); process.exit(1); }
await record('v5-' + name, { lang: d.lang, uiLang: d.uiLang, url: d.url, prefs: d.prefs, script: d.run });
