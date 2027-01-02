import { chromium, devices } from "playwright-core";
const S = "/private/tmp/claude-502/s/013597207402/scratchpad";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const PORT = 3102;
// each case: name, device, init (localStorage + navigator.connection mock), reducedMotion
const cases = [
  ["S2.3 wifi override, default pref, phone", "Pixel 7", { net: "wifi" }, "video"],
  ["S2.1 cellular override, default pref, phone", "Pixel 7", { net: "cellular" }, "still"],
  ["S2.1b real API type=cellular (mock), phone", "Pixel 7", { mock: { type: "cellular" } }, "still"],
  ["S2.2 saveData=true (mock), phone", "Pixel 7", { mock: { type: "wifi", saveData: true } }, "still"],
  ["S2.3b type=wifi (mock), phone", "Pixel 7", { mock: { type: "wifi", saveData: false } }, "video"],
  ["S2.3c type=ethernet (mock), desktop", null, { mock: { type: "ethernet" } }, "video"],
  ["S2.4 effectiveType=2g (mock), phone", "Pixel 7", { mock: { type: "wifi", effectiveType: "2g" } }, "still"],
  ["S3.1 API absent (iPhone-like), default", "Pixel 7", { noApi: true }, "still+pill"],
  ["S3.4 API absent, pref always", "Pixel 7", { noApi: true, pref: "always" }, "video"],
  ["S4.2 cellular + pref always", "Pixel 7", { net: "cellular", pref: "always" }, "video"],
  ["S4.2b saveData + pref always", "Pixel 7", { mock: { saveData: true }, pref: "always" }, "video"],
  ["S4.3 wifi + pref off", "Pixel 7", { net: "wifi", pref: "off" }, "still"],
  ["S4.5 corrupt pref + wifi", "Pixel 7", { net: "wifi", pref: "garbage<>" }, "video"],
  ["S6.2 reduced motion + wifi + always", "Pixel 7", { net: "wifi", pref: "always", rm: true }, "still"],
  ["Desktop default (owner rule: still + Play video)", null, {}, "still+pill"],
];
const rows = [];
for (const path of ["/surah/1", "/juz/30"]) {
  for (const [name, dev, o, expect] of cases) {
    const ctx = await b.newContext({ ...(dev ? devices[dev] : { viewport: { width: 1280, height: 800 } }), ...(o.rm ? { reducedMotion: "reduce" } : {}) });
    await ctx.addInitScript((o) => {
      if (o.net) localStorage.setItem("huda:debug-net", o.net);
      if (o.pref) localStorage.setItem("huda:bg-video", o.pref);
      if (o.noApi) Object.defineProperty(Navigator.prototype, "connection", { get: () => undefined, configurable: true });
      if (o.mock) { const et = new EventTarget(); Object.assign(et, o.mock); Object.defineProperty(Navigator.prototype, "connection", { get: () => et, configurable: true }); }
    }, o);
    const p = await ctx.newPage();
    const errs = []; let vid = 0; const vurls = [];
    p.on("pageerror", (e) => errs.push(e.message.slice(0, 80)));
    p.on("request", (r) => { if (/\.(mp4|webm|m4v)(\?|$)/.test(r.url())) { vid++; vurls.push(r.url().split("/").slice(-1)[0]); } });
    await p.goto(`http://localhost:${PORT}${path}`, { waitUntil: "load" });
    await p.waitForTimeout(6000);
    const pill = await p.getByRole("button", { name: /Play video/i }).count();
    const vEl = await p.evaluate(() => [...document.querySelectorAll("video")].filter(v => v.currentSrc || v.src).length);
    const ok = (expect.startsWith("video") ? vid > 0 : vid === 0);
    rows.push({ path, name, expect, videoReqs: vid, videoEls: vEl, pill, errs: errs.length, PASS: ok });
    await ctx.close();
  }
}
console.log(JSON.stringify(rows, null, 0).replace(/\},/g, "},\n"));
await b.close();
