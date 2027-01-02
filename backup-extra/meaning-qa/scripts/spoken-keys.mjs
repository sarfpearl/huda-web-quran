import { readFileSync } from "node:fs";
import { spokenText } from "./lib/meaning-text.mjs";
const keys = process.argv.slice(2);
const out = {};
for (const k of keys) { const [l, sa] = k.split("/"); const [s, a] = sa.split(":").map(Number);
  const shown = JSON.parse(readFileSync(`public/data/quran-translations/${l}/${s}.json`, "utf8"))[a - 1];
  out[k] = { shown, spoken: spokenText(l, shown, `${s}:${a}`).text }; }
console.log(JSON.stringify(out));
