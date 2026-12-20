// HuDa intro video v4 takes (storyboard v4).
// usage: node rec/takes.mjs [main|script|reciters|reading]
import fs from 'fs';
import path from 'path';
import { record } from './rec.mjs';
import { tapL, tapSel } from './ui.mjs';

const DEFAULT_WORK = '/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/office/grow/2026-12-14-launch/video/work';
const WORK = process.env.HUDA_WORK || DEFAULT_WORK;
const SHURAIM_1 = JSON.parse(fs.readFileSync(new URL('../data/quran-timings/shuraim/1.json', import.meta.url), 'utf8'));
const VERSE = Object.fromEntries(SHURAIM_1.verseTimings.map(v => [v.ayahNumber, v]));

const only = process.argv[2];
const base = 'http://localhost:3111/surah/1/';

const OFF_PREFS = {
  'huda:show-meaning': '0',
  'huda:meaning-audio': JSON.stringify({ on: false, voice: 'cruz', only: false }),
};
const TA_MEAN_OFF_VOICE = {
  'huda:show-meaning': '1',
  'huda:meaning-audio': JSON.stringify({ on: false, voice: 'cruz', only: false }),
};

// Wait until audio log shows an element matching src regex with currentTime >= minCt (and optional <= maxCt)
async function waitAudio(p, re, { minCt = 0.0, maxCt = 9999, ms = 20000, sinceTs = 0 } = {}) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    const hit = await p.evaluate(({ src, minCt, maxCt, sinceTs }) => {
      const rx = new RegExp(src, 'i');
      const l = window.__log;
      const now = Date.now();
      for (let i = l.length - 1; i >= 0 && i > l.length - 400; i--) {
        const [ts, , s, ct] = l[i];
        if (ts < sinceTs) break;
        if (now - ts > 800) break;
        if (!s || s.startsWith('data:') || /\.mp4(\?|$)/i.test(s)) continue;
        if (rx.test(s) && ct >= minCt && ct <= maxCt) return { s, ct, ts };
      }
      return null;
    }, { src: re.source, minCt, maxCt, sinceTs });
    if (hit) return hit;
    await p.waitForTimeout(20);
  }
  console.log('WAIT TIMEOUT', re, { minCt, maxCt });
  return null;
}

// Wait until audio element matching src stops advancing (ended or paused) after having started
async function waitAudioEnd(p, re, { sinceTs = 0, ms = 16000, minCt = 1.0 } = {}) {
  const start = await waitAudio(p, re, { minCt: 0.01, sinceTs, ms });
  if (!start) return null;
  const t = Date.now();
  let lastCt = start.ct;
  let lastMove = Date.now();
  while (Date.now() - t < ms) {
    const st = await p.evaluate(({ src, sinceTs }) => {
      const rx = new RegExp(src, 'i');
      const l = window.__log;
      for (let i = l.length - 1; i >= 0 && i > l.length - 300; i--) {
        const [ts, , s, ct] = l[i];
        if (ts < sinceTs) break;
        if (!s || s.startsWith('data:') || /\.mp4(\?|$)/i.test(s)) continue;
        if (rx.test(s)) return { ts, ct, now: Date.now() };
      }
      return null;
    }, { src: re.source, sinceTs });
    if (st && st.ct > lastCt + 0.01) { lastCt = st.ct; lastMove = Date.now(); }
    if (st && lastCt >= minCt && (st.now - st.ts > 220 || Date.now() - lastMove > 400)) {
      return { ct: lastCt, ts: st.ts };
    }
    await p.waitForTimeout(25);
  }
  console.log('WAIT END TIMEOUT', re, lastCt);
  return { ct: lastCt };
}

async function pauseIfPlaying(p) {
  const paused = await p.evaluate(() => {
    const b = document.querySelector('button[aria-label="Pause"]');
    if (!b) return true;
    const r = b.getBoundingClientRect();
    return r.width < 8 || r.height < 8;
  });
  if (!paused) {
    await tapSel(p, 'button[aria-label="Pause"]');
    return true;
  }
  return false;
}

async function playIfPaused(p) {
  const playing = await p.evaluate(() => {
    const b = document.querySelector('button[aria-label="Pause"]');
    if (!b) return false;
    const r = b.getBoundingClientRect();
    return r.width >= 8 && r.height >= 8;
  });
  if (!playing) {
    await tapSel(p, 'button[aria-label="Play"]');
    return true;
  }
  return false;
}

async function getAyatNum(p) {
  return await p.evaluate(() => {
    const m = (document.body.innerText || '').match(/Ayat\s+(\d+)\s*\/\s*7/i);
    return m ? Number(m[1]) : null;
  });
}

async function gotoAyah(p, target) {
  for (let i = 0; i < 6; i++) {
    const cur = await getAyatNum(p);
    console.log(`  gotoAyah(${target}) current: ${cur}`);
    if (cur === target) return true;
    if (cur === null) { await p.waitForTimeout(200); continue; }
    await tapSel(p, cur < target ? 'button[aria-label="Next Ayah"]' : 'button[aria-label="Previous Ayah"]');
    await p.waitForTimeout(450);
    await pauseIfPlaying(p);
    await p.waitForTimeout(200);
  }
  console.log(`  gotoAyah(${target}) FAILED, final: ${await getAyatNum(p)}`);
  return false;
}

const sw = (T, y0, y1, x = 195, speed = 320) =>
  T.cdp.send('Input.synthesizeScrollGesture', { x, y: y0, yDistance: y1 - y0, speed, gestureSourceType: 'touch' });

const defs = {
  // Scenes 1-5 continuous take: English UI first, both toggles OFF, cruz voice.
  main: {
    lang: 'en',
    uiLang: 'en',
    url: base + '1?reciter=shuraim',
    prefs: OFF_PREFS,
    run: async (p, T) => {
      const v1 = VERSE[1].timestampFromSec;
      const v2 = VERSE[2].timestampFromSec;
      const v3 = VERSE[3].timestampFromSec;
      const v3End = VERSE[3].segments[VERSE[3].segments.length - 1].endSec;
      const v4 = VERSE[4].timestampFromSec;
      const v4End = VERSE[4].segments[VERSE[4].segments.length - 1].endSec;
      const v5 = VERSE[5].timestampFromSec;
      const v5End = VERSE[5].segments[VERSE[5].segments.length - 1].endSec;

      // Scene 1: start immediately when Isti'adhah OR murattal/001.mp3 starts (never wait 25s missing the start)
      const first = await waitAudio(p, /istiadhah|murattal\/001\.mp3/i, { minCt: 0.01, ms: 15000 });
      console.log('  scene1 first audio:', first);
      if (first && /istiadhah/i.test(first.s)) {
        T.mark('s1_istiadhah');
        await waitAudio(p, /murattal\/001\.mp3/i, { minCt: Math.max(0.01, v1), maxCt: v2, ms: 15000 });
      } else {
        T.mark('s1_start_no_istiadhah');
      }
      T.mark('s1_11');

      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v2 + 0.05, maxCt: v3, ms: 10000 });
      T.mark('s1_12');

      // Scene 2: 1:3 recited -> pause cleanly at end of 1:3 -> open translate (both OFF, hold 2.6s) -> Show translation ON (hold 2.8s)
      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v3 + 0.05, maxCt: v4, ms: 10000 });
      T.mark('s2_13');
      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v3End - 0.1, maxCt: v4 + 0.4, ms: 8000 });
      await pauseIfPlaying(p);
      T.mark('s2_pause');
      await p.waitForTimeout(500);
      await tapSel(p, '[data-tour="translation"]');
      T.mark('s2_open');
      await p.waitForTimeout(2600);
      T.mark('s2_bothOffHold');
      await tapL(p, 'Show translation', { sel: 'button[role="switch"]', text: true });
      T.mark('s2_showOn');
      await p.waitForTimeout(2800);
      T.mark('s2_showOnHold');

      // Scene 3: close popup -> 1:4 recited without meaning audio -> pause at end of 1:4 -> hold 2.6s
      await tapL(p, 'Close translation languages');
      T.mark('s3_close');
      await p.waitForTimeout(1500);
      const ts3 = Date.now();
      await playIfPaused(p);
      T.mark('s3_14play');
      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v4 + 0.05, maxCt: v5, ms: 8000, sinceTs: ts3 });
      T.mark('s3_14heard');
      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v4End - 0.08, maxCt: v5 + 0.4, ms: 8000, sinceTs: ts3 });
      await pauseIfPlaying(p);
      T.mark('s3_14end');
      await p.waitForTimeout(2600);
      T.mark('s3_hold');

      // Scene 4: open translate while paused at end of 1:4 -> turn Read the meaning aloud ON -> close -> tap Next Ayah
      // (handleSeekToVerse(12.223) sets meaningSeekFloorRef = 12.223 > 12.22, which skips 1:4's meaning stop!)
      await tapSel(p, '[data-tour="translation"]');
      T.mark('s4_open');
      await p.waitForTimeout(2600);
      await tapL(p, 'Read the meaning aloud', { sel: 'button[role="switch"]', text: true });
      T.mark('s4_aloudOn');
      await p.waitForTimeout(2600);
      await tapL(p, 'Close translation languages');
      T.mark('s4_close');
      await p.waitForTimeout(900);
      const ts4 = Date.now();
      const s4AyPre = await getAyatNum(p);
      console.log('  scene4 ayat before Next Ayah:', s4AyPre);
      const nextBtn = await p.evaluate(() => {
        const b = document.querySelector('button[aria-label="Next Ayah"]');
        if (!b) return null;
        const r = b.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, dis: b.disabled };
      });
      console.log('  scene4 Next Ayah btn:', nextBtn);
      await tapSel(p, 'button[aria-label="Next Ayah"]');
      await p.waitForTimeout(350);
      await playIfPaused(p);
      T.mark('s4_15play');
      const s4sh = await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v5 + 0.01, maxCt: v5End + 0.8, ms: 10000, sinceTs: ts4 });
      console.log('  scene4 shuraim 1:5:', s4sh);
      T.mark('s4_15heard');
      // Wait for FULL cruz English 1:5 to play naturally and finish (the app resumes 1:6 right after ended!)
      const en5 = await waitAudio(p, /\/meaning\/.*\/en\/001005/i, { minCt: 0.01, ms: 12000, sinceTs: ts4 });
      console.log('  scene4 en5 start:', en5);
      T.mark('s4_en5');
      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: 17.01, maxCt: 19.5, ms: 10000, sinceTs: en5 ? en5.ts : ts4 });
      await pauseIfPlaying(p);
      T.mark('s4_en5end');
      await p.waitForTimeout(2500);
      T.mark('s4_hold');

      // Scene 5: open translate -> switch English -> Tamil inside popup -> Tamil text appears (hold 2.8s) -> replay 1:5 + FULL cruz Tamil 1:5 -> pause -> hold 2.6s
      await tapSel(p, '[data-tour="translation"]');
      T.mark('s5_open');
      await p.waitForTimeout(2200);
      const sheetInfo = await p.evaluate(() => {
        const els = [...document.querySelectorAll('[role="radio"]')];
        const ta = els.find(e => /தமிழ்|Tamil/i.test(e.innerText || ''));
        if (!ta) return { found: false, total: els.length };
        ta.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const r = ta.getBoundingClientRect();
        return { found: true, total: els.length, y: r.y, h: r.height };
      });
      console.log('  scene5 tamil radio:', sheetInfo);
      await p.waitForTimeout(2200);
      T.mark('s5_langList');
      const tappedTa = await p.evaluate(() => {
        const els = [...document.querySelectorAll('[role="radio"]')];
        const ta = els.find(e => /தமிழ்|Tamil/i.test(e.innerText || ''));
        if (!ta) return null;
        const r = ta.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, txt: (ta.innerText || '').replace(/\s+/g, ' ').slice(0, 40) };
      });
      console.log('  scene5 tap tamil:', tappedTa);
      if (tappedTa) await p.touchscreen.tap(tappedTa.x, tappedTa.y);
      T.mark('s5_pickTa');
      await p.waitForTimeout(2800);
      T.mark('s5_taTextHold');

      // Replay 1:5 cleanly using keyboard ArrowLeft (mapped to Previous Ayah) + debug logging of button & audio state
      const dbg5 = await p.evaluate(() => {
        const b = document.querySelector('button[aria-label="Previous Ayah"]');
        const r = b ? b.getBoundingClientRect() : null;
        const auds = (window.__els || []).map(a => ({ src: (a.currentSrc || a.src || '').slice(-40), ct: +a.currentTime.toFixed(2), paused: a.paused }));
        const m = (document.body.innerText || '').match(/Ayat\s+(\d+)\s*\/\s*7/i);
        return { ayat: m ? m[1] : null, prevBtn: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null, auds };
      });
      console.log('  scene5 dbg before Previous:', JSON.stringify(dbg5));
      const ts5 = Date.now();
      await p.keyboard.press('ArrowLeft');
      await p.waitForTimeout(450);
      const dbg5After = await p.evaluate(() => {
        const auds = (window.__els || []).map(a => ({ src: (a.currentSrc || a.src || '').slice(-40), ct: +a.currentTime.toFixed(2), paused: a.paused }));
        const m = (document.body.innerText || '').match(/Ayat\s+(\d+)\s*\/\s*7/i);
        return { ayat: m ? m[1] : null, auds };
      });
      console.log('  scene5 dbg after ArrowLeft:', JSON.stringify(dbg5After));
      await playIfPaused(p);
      T.mark('s5_15play');
      const s5sh = await waitAudio(p, /murattal\/001\.mp3/i, { minCt: v5 + 0.01, maxCt: v5End + 0.5, ms: 10000, sinceTs: ts5 });
      console.log('  scene5 shuraim 1:5:', s5sh);
      T.mark('s5_15heard');
      // Wait for FULL cruz Tamil 1:5 (0 -> 5.72s) to finish naturally (app moves to 1:6 right after ended!)
      const ta5 = await waitAudio(p, /\/meaning\/.*\/ta\/001005/i, { minCt: 0.01, ms: 12000, sinceTs: ts5 });
      console.log('  scene5 ta5 start:', ta5);
      T.mark('s5_ta5');
      await waitAudio(p, /murattal\/001\.mp3/i, { minCt: 17.01, maxCt: 19.5, ms: 12000, sinceTs: ta5 ? ta5.ts : ts5 });
      await pauseIfPlaying(p);
      // Hard stop audio elements at the very end of Scene 5 so 1:6 / Surah 2 can never play during the final hold
      await p.evaluate(() => { for (const a of (window.__els || [])) { if (!/\.mp4/i.test(a.currentSrc || a.src || '')) { try { a.pause(); } catch (e) {} } } });
      T.mark('s5_ta5end');
      await p.waitForTimeout(2600);
      T.mark('s5_hold');
    },
  },

  // Scene 6: Tajweed panel, Uthmani -> IndoPak once, Tamil UI
  script: {
    lang: 'ta',
    uiLang: 'ta',
    url: base + '2?reciter=shuraim',
    prefs: TA_MEAN_OFF_VOICE,
    run: async (p, T) => {
      await waitAudio(p, /murattal/i, { minCt: 0.1, ms: 20000 }).catch(() => {});
      await p.waitForTimeout(500);
      await pauseIfPlaying(p);
      await p.waitForTimeout(1000);
      T.mark('s6_start');
      await tapSel(p, '[data-tour="tajweed"]');
      T.mark('s6_open');
      await p.waitForTimeout(2300);
      const tapped = await tapL(p, 'IndoPak', { sel: 'button[role="radio"]', text: true })
        || await tapL(p, 'இந்தோபாக்', { sel: 'button[role="radio"]', text: true });
      console.log('  scene6 tapped IndoPak:', tapped);
      T.mark('s6_indo');
      await p.waitForTimeout(3200);
      T.mark('s6_end');
    },
  },

  // Scene 7: Reciter list, Tamil UI
  reciters: {
    lang: 'ta',
    uiLang: 'ta',
    url: base + '2?reciter=shuraim',
    prefs: TA_MEAN_OFF_VOICE,
    run: async (p, T) => {
      await waitAudio(p, /murattal/i, { minCt: 0.1, ms: 20000 }).catch(() => {});
      await p.waitForTimeout(500);
      await pauseIfPlaying(p);
      await p.waitForTimeout(1000);
      T.mark('s7_start');
      await tapSel(p, '[data-tour="reciter"]');
      T.mark('s7_open');
      // keep the list at its top while the sheet opens
      for (let i = 0; i < 14; i++) {
        await p.waitForTimeout(110);
        await p.evaluate(() => {
          const row = [...document.querySelectorAll('button,[role=button],li,div')]
            .filter(e => /Saud Al Shuraim/.test(e.innerText || '') && e.getBoundingClientRect().height < 110)
            .pop();
          let e = row;
          while (e && !(e.scrollHeight > e.clientHeight + 20 && /(auto|scroll)/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
          if (e) e.scrollTop = 0;
        });
      }
      T.mark('s7_settled');
      await p.waitForTimeout(3200);
      T.mark('s7_end');
    },
  },

  // Scene 8: Reading mode / full page (Al-Baqarah so slow scroll hides the player), Tamil UI
  reading: {
    lang: 'ta',
    uiLang: 'ta',
    url: 'http://localhost:3111/surah/2/1?reciter=shuraim',
    prefs: TA_MEAN_OFF_VOICE,
    run: async (p, T) => {
      await p.waitForTimeout(1800);
      await pauseIfPlaying(p);
      await p.waitForTimeout(600);
      T.mark('s8_start');
      await tapSel(p, '[data-tour="reading"]');
      T.mark('s8_open');
      await p.waitForTimeout(2300);
      T.mark('s8_scrollStart');
      await sw(T, 480, 140, 195, 160);
      await p.waitForTimeout(2000);
      await sw(T, 480, 140, 195, 160);
      await p.waitForTimeout(1200);
      T.mark('s8_scrollEnd');
      await p.waitForTimeout(3200);
      T.mark('s8_end');
    },
  },
};

for (const [k, d] of Object.entries(defs)) {
  if (only && only !== k) continue;
  const takeName = `v4-${k}`;
  await record(takeName, { lang: d.lang, uiLang: d.uiLang, url: d.url, prefs: d.prefs, script: d.run });
  if (k === 'main') {
    const meta = JSON.parse(fs.readFileSync(path.join(WORK, 'takes', takeName, 'meta.json'), 'utf8'));
    const t0 = meta.t0;
    const bad = [];
    const meaningClips = new Set();
    const runs = [];
    for (const [ts, , src, ct] of meta.log) {
      if (!src || src.startsWith('data:') || /\.mp4(\?|$)/i.test(src)) continue;
      if (/\/002|002\.mp3|en\/002|ta\/002/i.test(src)) bad.push(src);
      if (/\/meaning\//i.test(src)) meaningClips.add(src.split('?')[0]);
      const last = runs[runs.length - 1];
      if (!last || last.src !== src || ts - last.t1 > 600 || ct < last.c1 - 0.5) {
        runs.push({ src, t0: ts, t1: ts, c0: ct, c1: ct });
      } else {
        last.t1 = ts;
        last.c1 = ct;
      }
    }
    console.log('=== v4-main AUDIO RUNS ===');
    for (const r of runs) {
      const name = r.src.replace(/^https?:\/\/[^/]+/, '');
      console.log(`  ${((r.t0 - t0) / 1000).toFixed(2)}-${((r.t1 - t0) / 1000).toFixed(2)}s  ct ${r.c0.toFixed(2)}->${r.c1.toFixed(2)}  ${name}`);
    }
    console.log('=== v4-main MARKS ===');
    for (const [mk, mt] of Object.entries(meta.marks)) {
      console.log(`  ${mk}: ${((mt - t0) / 1000).toFixed(2)}s`);
    }
    console.log('=== v4-main MEANING CLIPS ===', [...meaningClips]);
    if (bad.length > 0) {
      console.log('TAKE INVALID: surah 2 audio', [...new Set(bad)]);
      process.exit(1);
    }
    console.log('GUARD PASS: no surah 2 audio');
    // Cruz clip completeness guard: en 1:5 = 3.68s, ta 1:5 = 5.72s
    const EXPECTED_LEN = {
      'en/001005': 3.68,
      'ta/001005': 5.72,
    };
    const cruzRuns = runs.filter(r => /\/meaning\/.*\/cruz\/(en|ta)\/001\d{3}/i.test(r.src));
    let clipCut = false;
    console.log('=== CRUZ CLIP GUARD ===');
    for (const r of cruzRuns) {
      const m = r.src.match(/\/cruz\/(en|ta)\/(001\d{3})/i);
      const key = `${m[1].toLowerCase()}/${m[2]}`;
      const exp = EXPECTED_LEN[key];
      const ok = r.c0 <= 0.3 && (!exp || r.c1 >= exp - 0.3);
      console.log(`  ${key}  start ${((r.t0 - t0) / 1000).toFixed(2)}s  ct ${r.c0.toFixed(2)}->${r.c1.toFixed(2)}${exp ? ` (expected ${exp}s)` : ''}  ${ok ? 'PASS' : 'FAIL'}`);
      if (!ok) clipCut = true;
    }
    for (const req of Object.keys(EXPECTED_LEN)) {
      if (!cruzRuns.some(r => r.src.toLowerCase().includes(`/cruz/${req}`))) {
        console.log(`  MISSING REQUIRED CRUZ CLIP: ${req}`);
        clipCut = true;
      }
    }
    if (clipCut) {
      console.log('TAKE INVALID: clip cut');
      process.exit(1);
    }
    console.log('GUARD PASS: all cruz clips complete');
  }
}
