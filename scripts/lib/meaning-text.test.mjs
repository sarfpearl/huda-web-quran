// node --test scripts/lib/meaning-text.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { cleanText, foldTimings, spokenText } from "./meaning-text.mjs";
import { REPO_ROOT } from "./paths.mjs";

const shown = (lang, s) => JSON.parse(readFileSync(path.join(REPO_ROOT, "public/data/quran-translations", lang, `${s}.json`), "utf8"));
const SCRIPT = {
  bn: /^[ঀ-৿‌‍ ,.;:!?()'"‘’“”\-–—।]*$/u,
  hi: /^[ऀ-ॿ‌‍0-9 ,.;:!?()'"‘’“”\-–—]*$/u,
  id: /^[A-Za-z0-9 ,.;:!?()'"‘’“”\-–—/]*$/u,
  ur: /^[؀-ۿﷲﷺ‌‍ ,.;:!?()'"‘’“”\-–—]*$/u,
};

test("cleanText still repairs the junk it was written for", () => {
  assert.equal(cleanText("hi", "वह[2!], जो"), "वह, जो");
  assert.equal(cleanText("hi", "दयावान् हैl"), "दयावान् है।");
  assert.equal(cleanText("id", "para ma]aikat, orang0orang (ke Mesir} lalu"), "para malaikat, orang-orang (ke Mesir) lalu");
  assert.equal(cleanText("bn", "আল্লাহ কতৃꦣ2453; নির্ধারিত"), "আল্লাহ কতৃক নির্ধারিত");
  assert.equal(cleanText("ur", "ایک کے"), "ایک کے");
});

test("the shown text is clean: cleanText is a no-op and only the language's script is used", () => {
  for (const lang of ["hi", "id", "ur", "bn"])
    for (let s = 1; s <= 114; s++)
      shown(lang, s).forEach((t, i) => {
        assert.equal(cleanText(lang, t), t.replace(/\s+/g, " ").trim(), `${lang} ${s}:${i + 1} cleanText changed it`);
        assert.match(t, SCRIPT[lang], `${lang} ${s}:${i + 1} has a stray character`);
      });
});

test("honorifics are read in full; the shown word keeps them", () => {
  assert.equal(spokenText("ur", "(اے محمدﷺ) تم پر").text, "(اے محمد صلی اللہ علیہ وسلم) تم پر");
  assert.equal(spokenText("ur", "رفیق (ﷺ) کو").text, "رفیق (صلی اللہ علیہ وسلم) کو");
  assert.equal(spokenText("ur", "جب نوحؑ نے").text, "جب نوح علیہ السلام نے");
  assert.equal(spokenText("ur", "خاندان ابراہیم ؑ کو").text, "خاندان ابراہیم علیہ السلام کو");
  assert.equal(spokenText("ur", "جب مریمؑ کے").text, "جب مریم علیہا السلام کے");
  assert.equal(spokenText("ur", "(ایک ابوبکرؓ تھے)").text, "(ایک ابوبکر رضی اللہ عنہ تھے)");
  assert.equal(spokenText("bn", "হযরত আদম (আঃ)-কে").text, "হযরত আদম (আলাইহিস সালাম)-কে");
  assert.equal(spokenText("bn", "নবী (সাঃ), যারা").text, "নবী (সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম), যারা");
  assert.equal(spokenText("bn", "রসূলের (সঃ) বিরো").text, "রসূলের (সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম) বিরো");
  assert.equal(spokenText("bn", "ইয়াকুব (আঃ) ও", "2:140").text, "ইয়াকুব (আলাইহিমুস সালাম) ও");
  // en/ta style: nothing to expand → the spoken words are the shown words.
  const hi = "उसने कहा : ऐ मेरे पालनहार!";
  assert.deepEqual(spokenText("hi", hi), { text: hi, words: [0, 1, 2, 3, 4, 5], shownCount: 6 });
});

test("every spoken word maps back to the shown word it came from", () => {
  const t = "جب نوحؑ نے (ﷺ) کہا";
  const sp = spokenText("ur", t);
  assert.deepEqual(sp.words, [0, 1, 1, 1, 2, 3, 3, 3, 3, 4]);
  const timings = sp.text.split(" ").map((w, k) => [w, k, k + 0.9]);
  assert.deepEqual(foldTimings(t, sp, timings), [
    ["جب", 0, 0.9],
    ["نوحؑ", 1, 3.9],
    ["نے", 4, 4.9],
    ["(ﷺ)", 5, 8.9],
    ["کہا", 9, 9.9],
  ]);
  assert.throws(() => foldTimings(t, sp, timings.slice(1)));
});

test("whole Quran: spoken words map onto every shown word, in order", () => {
  for (const lang of ["hi", "id", "ur", "bn"])
    for (let s = 1; s <= 114; s++)
      shown(lang, s).forEach((t, i) => {
        const sp = spokenText(lang, t, `${s}:${i + 1}`);
        assert.equal(sp.shownCount, t.trim().split(/\s+/).length);
        assert.deepEqual([...new Set(sp.words)], [...Array(sp.shownCount).keys()], `${lang} ${s}:${i + 1}`);
      });
});

test("Urdu opening letters are read by name; the shown word stays", () => {
  assert.equal(spokenText("ur", "الم", "2:1").text, "الف، لام، میم");
  assert.equal(spokenText("ur", "الٓرا۔ یہ کتاب روشن کی آیتیں ہیں", "12:1").text, "الف، لام، را۔ یہ کتاب روشن کی آیتیں ہیں");
  const s = spokenText("ur", "طٰسٓمٓ", "26:1");
  assert.equal(s.text, "طا، سین، میم");
  assert.deepEqual(s.words, [0, 0, 0]);
  assert.equal(spokenText("ur", "الم", "").text, "الم");
  assert.throws(() => spokenText("ur", "یہ کتاب", "2:1"));
});

test("every Urdu opening-letters ayah in the shipped text is read by name", async () => {
  const fs = await import("node:fs");
  for (const key of ["2:1", "3:1", "7:1", "10:1", "11:1", "12:1", "13:1", "14:1", "15:1", "19:1", "20:1", "26:1", "27:1", "28:1", "29:1", "30:1", "31:1", "32:1", "36:1", "38:1", "40:1", "41:1", "42:1", "42:2", "43:1", "44:1", "45:1", "46:1", "50:1", "68:1"]) {
    const [s, a] = key.split(":").map(Number);
    const text = JSON.parse(fs.readFileSync(new URL(`../../public/data/quran-translations/ur/${s}.json`, import.meta.url), "utf8"))[a - 1];
    assert.match(spokenText("ur", text, key).text, /^(الف|کاف|طا|یا|صاد|حا|عین|قاف|نون)[،۔ ]/, key);
  }
});
