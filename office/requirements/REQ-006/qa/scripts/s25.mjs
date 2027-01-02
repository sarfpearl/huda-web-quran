import { chromium, devices } from "playwright-core";
const S = "/private/tmp/claude-502/s/013597207402/scratchpad";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
// S2.5
{
  const ctx = await b.newContext({ ...devices["Pixel 7"] });
  await ctx.addInitScript(() => { const et = new EventTarget(); et.type = "wifi"; window.__c = et; Object.defineProperty(Navigator.prototype, "connection", { get: () => et, configurable: true }); localStorage.setItem("huda-tour-done", "1"); });
  const p = await ctx.newPage(); let vid = 0; p.on("request", (r) => { if (/\.(mp4|webm)(\?|$)/.test(r.url())) vid++; });
  await p.goto("http://localhost:3102/surah/1", { waitUntil: "load" }); await p.waitForTimeout(6000);
  const vs = () => p.evaluate(() => [...document.querySelectorAll("video")].map(v => ({ paused: v.paused, op: getComputedStyle(v).opacity, t: +v.currentTime.toFixed(1), src: (v.currentSrc || "").split("/").pop() })));
  console.log("S2.5 on wifi: videoReqs", vid, JSON.stringify(await vs()));
  const before = vid;
  await p.evaluate(() => { window.__c.type = "cellular"; window.__c.dispatchEvent(new Event("change")); });
  await p.waitForTimeout(4000);
  const mid = vid; await p.waitForTimeout(8000);
  console.log("S2.5 after change to cellular: videos", JSON.stringify(await vs()), "new video reqs after change:", vid - before, "(further after 8s:", vid - mid, ")");
  console.log("status text:", await p.evaluate(() => [...document.querySelectorAll("[role=status],[aria-live]")].map(e => e.textContent.trim()).filter(Boolean).join(" | ")));
  await p.screenshot({ path: S + "/s25.png" });
  await ctx.close();
}
// S3.3 Play video (API absent)
{
  const ctx = await b.newContext({ ...devices["iPhone 14"].viewport ? { ...devices["Pixel 7"] } : {} });
  await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, "connection", { get: () => undefined, configurable: true }); localStorage.setItem("huda-tour-done", "1"); });
  const p = await ctx.newPage(); let vid = 0; p.on("request", (r) => { if (/\.(mp4|webm)(\?|$)/.test(r.url())) vid++; });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto("http://localhost:3102/surah/1", { waitUntil: "load" }); await p.waitForTimeout(5000);
  console.log("S3.3 before tap: videoReqs", vid, "pill", await p.getByRole("button", { name: /Play video/ }).count());
  await p.getByRole("button", { name: /Play video/ }).first().click(); await p.waitForTimeout(8000);
  console.log("after tap: videoReqs", vid, "stored pref:", await p.evaluate(() => localStorage.getItem("huda:bg-video")), "pill now:", await p.getByRole("button", { name: /Play video/ }).count(), "videos:", await p.evaluate(() => [...document.querySelectorAll("video")].map(v => (v.paused ? "paused" : "playing") + "@" + v.currentTime.toFixed(1)).join(",")));
  await p.reload({ waitUntil: "load" }); await p.waitForTimeout(5000);
  console.log("after reload (choice not saved): pill", await p.getByRole("button", { name: /Play video/ }).count(), "errs", errs.length);
  await ctx.close();
}
await b.close();
