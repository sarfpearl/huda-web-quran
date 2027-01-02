// usage: node session.mjs <appPort> <label> <cellular|none>
import { chromium, devices } from "playwright-core";
import http from "node:http";
import net from "node:net";
const [appPort, label, net_, mode, tlsPort] = process.argv.slice(2);
const WWW = mode === "www";
const BASE = WWW ? "https://www.hudaguidance.com" : `http://localhost:${appPort}`;
const by = {}; // host -> bytes
const add = (h, n) => { by[h] = (by[h] || 0) + n; };
const proxy = http.createServer((req, res) => {
  const u = new URL(req.url);
  const up = http.request({ host: u.hostname, port: u.port, path: u.pathname + u.search, method: req.method, headers: req.headers }, (r) => {
    res.writeHead(r.statusCode, r.headers);
    r.on("data", (d) => add("localhost", d.length));
    r.pipe(res);
  });
  req.pipe(up);
  up.on("error", () => res.end());
});
proxy.on("connect", (req, sock, head) => {
  const [h, p] = req.url.split(":");
  const mapped = WWW && h === "www.hudaguidance.com";
  const up = net.connect(mapped ? +tlsPort : (+p || 443), mapped ? "127.0.0.1" : h, () => { sock.write("HTTP/1.1 200 OK\r\n\r\n"); up.write(head); up.pipe(sock); sock.pipe(up); });
  up.on("data", (d) => add(h, d.length));
  sock.on("data", (d) => add(h, d.length));
  up.on("error", () => sock.destroy()); sock.on("error", () => up.destroy());
});
await new Promise((r) => proxy.listen(0, "127.0.0.1", r));
const pport = proxy.address().port;
const total = () => Object.values(by).reduce((a, b) => a + b, 0);
const snap = () => JSON.parse(JSON.stringify(by));

const b = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true,
  args: ["--autoplay-policy=no-user-gesture-required", `--proxy-server=http://127.0.0.1:${pport}`, "--proxy-bypass-list=<-loopback>", "--ignore-certificate-errors"],
});
const ctx = await b.newContext({ ...devices["Pixel 7"], ignoreHTTPSErrors: true });
await ctx.addInitScript((cell) => {
  localStorage.setItem("huda:meaning-audio", '{"on":true,"voice":"cruz","only":false}');
  localStorage.setItem("huda:show-meaning", "1");
  if (cell === "cellular") localStorage.setItem("huda:debug-net", "cellular");
}, net_);
const p = await ctx.newPage();
let seen = new Set(); const reqs = { video: 0, media: 0 }; let swCtl = false;
p.on("request", (r) => {
  const u = r.url();
  const m = u.match(/\/cruz\/en\/(\d{6})\.mp3/);
  if (m) seen.add(m[1]);
  if (/\.(mp4|webm|m4v)(\?|$)/.test(u)) reqs.video++;
  if (r.resourceType() === "media") reqs.media++;
});
const playTen = async () => {
  seen = new Set();
  const t0 = Date.now();
  while (!seen.has("002010")) { if (Date.now() - t0 > 420000) throw new Error("timeout waiting ayah 10"); await p.waitForTimeout(1000); }
  await p.waitForTimeout(22000); // let ayah 10 meaning finish
};
const out = { label };
await p.goto(BASE + "/", { waitUntil: "load" }); await p.waitForTimeout(6000);
// make sure SW is active before the session (cold open already happened)
out.sw = await p.evaluate(() => navigator.serviceWorker.getRegistrations().then(r => r.length));
await p.goto(BASE + "/surah/1", { waitUntil: "load" }); await p.waitForTimeout(6000);
await p.goto(BASE + "/surah/2", { waitUntil: "load" });
await playTen();
out.afterFirstPlay = total(); out.byHost1 = snap(); out.reqs1 = { ...reqs };
await p.evaluate(() => { localStorage.removeItem("huda-player:positions"); localStorage.removeItem("huda-player:last"); });
await p.goto(BASE + "/surah/2", { waitUntil: "load" });
await playTen();
out.afterReplay = total(); out.byHost2 = snap(); out.reqs2 = { ...reqs };
out.MBfirst = +(out.afterFirstPlay / 1048576).toFixed(2); out.MBtotal = +(out.afterReplay / 1048576).toFixed(2);
console.log(JSON.stringify(out));
await b.close(); proxy.close(); process.exit(0);
