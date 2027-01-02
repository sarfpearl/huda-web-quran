import { chromium } from "playwright-core";
const S = "/private/tmp/claude-502/s/013597207402/scratchpad";
const b = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const out = [];
const say = (k, v) => { out.push(k + ": " + v); console.log(k + ": " + v); };
async function openSettings(p) {
  await p.getByRole("button", { name: /Settings/ }).first().click(); await p.waitForTimeout(800);
  await p.locator("button[aria-label*=Settings i],button[aria-label*=அமைப்பு]").last().click().catch(() => {}); await p.waitForTimeout(800);
}
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => localStorage.setItem("huda-tour-done", "1"));
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message.slice(0, 100)));
let vid = 0; p.on("request", (r) => { if (/\.(mp4|webm)(\?|$)/.test(r.url())) vid++; });
await p.goto("http://localhost:3102/surah/1", { waitUntil: "load" }); await p.waitForTimeout(3000);
await openSettings(p);
await p.screenshot({ path: S + "/s4b.png" });
const rg = p.getByRole("radiogroup", { name: /Background video/ });
say("radiogroup present", await rg.count());
const state = () => p.evaluate(() => [...document.querySelectorAll('[role=radiogroup][aria-label="Background video"] [role=radio]')].map(r => r.textContent.trim() + "=" + r.getAttribute("aria-checked")).join(", "));
say("default selection", await state());
say("help text", await p.evaluate(() => [...document.querySelectorAll("p,div,span")].map(e => e.textContent.trim()).filter(t => /Saves mobile data|kept on this device/.test(t) && t.length < 150).slice(0, 3).join(" || ")));
vid = 0;
await rg.getByRole("radio", { name: "Always" }).click(); await p.waitForTimeout(500);
say("after click Always", await state() + " | stored=" + await p.evaluate(() => localStorage.getItem("huda:bg-video")));
await p.keyboard.press("Escape"); await p.getByRole("button", { name: /Close/ }).first().click().catch(() => {});
await p.waitForTimeout(5000);
say("video requests right after choosing Always (no reload)", vid);
// keyboard
await openSettings(p);
await rg.getByRole("radio", { name: "Always" }).focus();
await p.keyboard.press("ArrowRight"); await p.waitForTimeout(300);
say("ArrowRight from Always", await state() + " | stored=" + await p.evaluate(() => localStorage.getItem("huda:bg-video")));
await p.keyboard.press("ArrowLeft"); await p.keyboard.press("ArrowLeft"); await p.waitForTimeout(300);
say("ArrowLeft x2", await state());
await p.screenshot({ path: S + "/s4c.png" });
await rg.getByRole("radio", { name: "Off" }).click(); await p.waitForTimeout(300);
// persists after reload
await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2500);
say("stored after reload (Off)", await p.evaluate(() => localStorage.getItem("huda:bg-video")));
vid = 0; await p.waitForTimeout(3000); say("video reqs with Off (desktop, no network override)", vid);
// corrupt
await p.evaluate(() => localStorage.setItem("huda:bg-video", "{{garbage"));
await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2500);
await openSettings(p);
say("corrupt value -> selection", await state());
// tamil
await p.evaluate(() => localStorage.setItem("huda-ui-lang", "ta"));
await p.reload({ waitUntil: "load" }); await p.waitForTimeout(2500);
await p.getByRole("button", { name: /Settings|அமைப்பு/ }).first().click(); await p.waitForTimeout(800);
await p.locator("button[aria-label*=Settings i],button[aria-label*=அமைப்பு]").last().click().catch(() => {}); await p.waitForTimeout(800);
say("Tamil radiogroup/labels", await p.evaluate(() => { const g = document.querySelector('[role=radiogroup][aria-label]'); const all = [...document.querySelectorAll("[role=radiogroup]")].map(x => x.getAttribute("aria-label") + ":" + [...x.querySelectorAll("[role=radio]")].map(r => r.textContent.trim()).join("/")); return all.join(" ## "); }));
await p.screenshot({ path: S + "/s4d.png" });
say("page errors", errs.length + " " + errs.slice(0, 2).join(";"));
await b.close();
