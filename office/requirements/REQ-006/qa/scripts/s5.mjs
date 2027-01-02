// usage: node s5.mjs <scenario> <appPort> <www|local> [tlsPort]   env RATE=bytes/sec for slow network
import { chromium, devices } from "playwright-core";
import http from "node:http";
import net from "node:net";
const [scn, appPort, mode, tlsPort] = process.argv.slice(2);
const WWW = mode === "www";
const BASE = WWW ? "https://www.hudaguidance.com" : `http://localhost:${appPort}`;
const RATE = +(process.env.RATE || 0);
let free = 0; const delayFor = (n) => { if (!RATE) return 0; free = Math.max(free, Date.now()) + (n / RATE) * 1000; return free - Date.now(); };
let gate = true; // flipped by scenarios to cut the network (offline->online without Playwright)
const proxy = http.createServer((req, res) => {
  const u = new URL(req.url);
  const up = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
  req.pipe(up); up.on("error", () => res.end());
});
proxy.on("connect", (req, sock, head) => {
  const [h, p] = req.url.split(":");
  const mapped = WWW && h === "www.hudaguidance.com";
  const up = net.connect(mapped ? +tlsPort : (+p || 443), mapped ? "127.0.0.1" : h, () => { sock.write("HTTP/1.1 200 OK\r\n\r\n"); up.write(head); });
  up.on("data", (d) => { const w = (RATE && !/everyayah|mp3quran|quranicaudio/.test(h)) ? 0 : delayFor(d.length); if (w > 0) setTimeout(() => sock.writable && sock.write(d), w); else sock.write(d); });
  sock.on("data", (d) => up.writable && up.write(d));
  up.on("error", () => sock.destroy()); sock.on("error", () => up.destroy());
  up.on("end", () => setTimeout(() => sock.end(), RATE ? 200 : 0));
});
await new Promise((r) => proxy.listen(0, "127.0.0.1", r));
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true,
  args: ["--autoplay-policy=no-user-gesture-required", `--proxy-server=http://127.0.0.1:${proxy.address().port}`, "--proxy-bypass-list=<-loopback>", "--ignore-certificate-errors"] });
const ctx = await b.newContext({ ...devices["Pixel 7"], ignoreHTTPSErrors: true });
const reciter = process.env.RECITER || "";
await ctx.addInitScript(([rec]) => {
  localStorage.setItem("huda:meaning-audio", '{"on":true,"voice":"cruz","only":false}'); localStorage.setItem("huda:show-meaning", "1"); localStorage.setItem("huda:debug-net", "cellular");
  if (rec) localStorage.setItem("huda-selected-reciter", rec);
}, [reciter]);
const p = await ctx.newPage();
const resp = [];
p.on("response", (r) => { if (r.request().resourceType() === "media") resp.push(`${r.status()} ${r.fromServiceWorker() ? "SW " : "NET"} ${r.url().split("/").slice(-3).join("/")} ${r.request().headers().range || ""}`); });
const cacheDump = () => p.evaluate(async () => { const c = await caches.open((await caches.keys()).find((k) => k.startsWith("huda-audio"))); const ks = (await c.keys()).filter((r) => !r.url.includes("__index")); const o = []; for (const r of ks) { const x = await c.match(r); o.push(r.url.split("/").slice(-3).join("/") + " " + (r.headers.get("range") || "") + " " + (await x.clone().arrayBuffer()).byteLength); } return o; });
const ready = async () => { await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(5000); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2000);
  if (process.env.RECITER_UI) { await p.goto(BASE + "/surah/1", { waitUntil: "load" }); await p.waitForTimeout(3000); await p.getByRole("button", { name: /Choose Quran Reciter/ }).first().click(); await p.waitForTimeout(1500); await p.screenshot({ path: "/private/tmp/claude-502/s/013597207402/scratchpad/rec.png" }); await p.getByText("Audio Only").first().click(); await p.waitForTimeout(1000); await p.getByText(new RegExp(process.env.RECITER_UI), { exact: false }).first().click(); await p.waitForTimeout(2500); console.log("reciter key:", await p.evaluate(() => localStorage.getItem("huda-selected-reciter"))); } };

if (scn === "slow") { // time to first sound of a long everyayah ayah (2:282) on a slow link
  await ready();
  const url = process.env.URL || "https://everyayah.com/data/Alafasy_128kbps/002282.mp3";
  for (let i = 0; i < 2; i++) {
    const ms = await p.evaluate(async (u) => { const a = new Audio(u); const t = performance.now(); await a.play(); await new Promise((r) => { const f = () => { if (a.currentTime > 0.3) r(); else requestAnimationFrame(f); }; f(); }); const d = performance.now() - t; a.pause(); return Math.round(d); }, url).catch((e) => "ERR " + e.message.slice(0, 60));
    console.log(`pass ${i + 1} (${i ? "second listen" : "first listen"}): time to first sound ms =`, ms);
  }
  console.log(resp.slice(-6).join("\n"));
}
if (scn === "store") { // what the SW saved after real playback, then replay offline
  await ready();
  await p.goto(BASE + "/surah/2", { waitUntil: "load" }); await p.waitForTimeout(+(process.env.SECS || 60) * 1000);
  console.log("cache after play:", JSON.stringify(await cacheDump(), null, 1));
  await p.evaluate(() => { localStorage.removeItem("huda-player:positions"); localStorage.removeItem("huda-player:last"); });
  await ctx.setOffline(true); resp.length = 0;
  await p.goto(BASE + "/surah/2", { waitUntil: "load" }).catch((e) => console.log("goto offline:", e.message.slice(0, 80)));
  await p.waitForTimeout(20000);
  console.log("offline replay media responses:\n" + resp.join("\n"));
  console.log(await p.evaluate(() => JSON.stringify([...document.querySelectorAll("audio")].map((a) => (a.currentSrc || "").split("/").slice(-2).join("/") + "@" + a.currentTime.toFixed(1) + (a.paused ? "P" : "") + (a.error ? " ERR" + a.error.code : "")))));
}
if (scn === "offline-seek") { // m2: offline mid-surah, back online, seek
  await ready();
  await p.goto(BASE + "/surah/"+(process.env.SURAH||2), { waitUntil: "load" }); await p.waitForTimeout(25000);
  const st = () => p.evaluate(() => JSON.stringify([...document.querySelectorAll("audio")].filter((a) => a.currentSrc).map((a) => (a.currentSrc || "").split("/").slice(-2).join("/") + "@" + a.currentTime.toFixed(1) + (a.paused ? "P" : "") + (a.error ? " ERR" + a.error.code : ""))));
  console.log("playing:", await st());
  await ctx.setOffline(true); await p.waitForTimeout(15000); console.log("offline 15s:", await st());
  await ctx.setOffline(false); await p.waitForTimeout(8000); console.log("back online 8s:", await st());
  const r = await p.evaluate(() => { const a = [...document.querySelectorAll("audio")].find((x) => /\/\d+\.mp3|\d{3}\.mp3/.test(x.currentSrc) && !/cruz|prelude|names/.test(x.currentSrc)); if (!a) return "no stream element"; const was = a.currentTime; a.currentTime = was + 600; return was.toFixed(1) + " -> seek +600"; });
  console.log("seek:", r); await p.waitForTimeout(10000); console.log("after seek:", await st());
  console.log(resp.slice(-8).join("\n"));
}
await b.close(); proxy.close(); process.exit(0);
