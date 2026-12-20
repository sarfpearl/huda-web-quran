export async function tapL(p, label, opt = {}) {
  const pt = await p.evaluate(({ label, opt }) => {
    const els = [...document.querySelectorAll(opt.sel || '[aria-label],button,a,[role=button],[role=tab],[role=switch],[role=radio],[role=option],li,div')];
    const vis = els.filter(e => {
      const r = e.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.x < -1 || r.y < -1 || r.x > innerWidth || r.y > innerHeight) return false;
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false;
      const t = (e.getAttribute('aria-label') || '') + '|' + (opt.text ? ((e.innerText || '').trim()) : '');
      return opt.exact ? t.split('|').some(x => x === label) : t.includes(label);
    });
    vis.sort((a, b) => {
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      return ra.width * ra.height - rb.width * rb.height;
    });
    const e = vis[opt.nth || 0];
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, tag: e.tagName, text: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 40) };
  }, { label, opt });
  if (!pt) { console.log('NOT FOUND', label, opt); return false; }
  await p.touchscreen.tap(pt.x, pt.y);
  return true;
}

export async function tapSel(p, selector) {
  const pt = await p.evaluate(sel => {
    const els = [...document.querySelectorAll(sel)].filter(e => {
      const r = e.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.x < -1 || r.y < -1 || r.x > innerWidth || r.y > innerHeight) return false;
      const s = getComputedStyle(e);
      return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity !== 0;
    });
    const e = els[0];
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, selector);
  if (!pt) { console.log('NOT FOUND SEL', selector); return false; }
  await p.touchscreen.tap(pt.x, pt.y);
  return true;
}

export const wait = (p, ms) => p.waitForTimeout(ms);
