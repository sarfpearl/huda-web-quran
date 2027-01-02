// The splash inlines these functions with toString(), so each must run on its
// own: no helper or module constant. A broken one fails silently in the browser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as bleed from "../../src/lib/safariBleed.ts";

const duo = {
  navigator: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_1 like Mac OS X) Version/27.1 Safari/605.1", maxTouchPoints: 5 },
  screen: { width: 466, height: 680 },
  window: { innerHeight: 580, matchMedia: (q) => ({ matches: q.includes("portrait") }) },
  document: { documentElement: { clientWidth: 382 } },
};
const alone = (fn) => new Function(...Object.keys(duo), `return (${fn.toString()})()`)(...Object.values(duo));

test("each function runs alone, as the inlined script has it", () => {
  assert.equal(alone(bleed.isSafari26Tab), true);
  assert.equal(alone(bleed.safariSideStrip), 84);
  assert.equal(alone(bleed.safariBottomTail), 100);
  assert.equal(alone(bleed.safariToolbarTail), 80);
});

test("the splash script and MainLayout agree on which pages are the app", () => {
  const read = (f) => readFileSync(new URL(`../../src/components/layout/${f}`, import.meta.url), "utf8");
  const regexes = read("MainLayout.tsx").match(/const isHome = .*/)[0].match(/\/\^.*?\/(?=\.test)|\/\\\/read.*?\$\/(?=\.test)/g);
  const splash = read("SplashScreen.tsx").replaceAll("\\\\", "\\");
  assert.equal(regexes.length, 2);
  for (const r of regexes) assert.ok(splash.includes(r), r);
});
