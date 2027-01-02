# REQ-003 — Urdu meaning audio (pilot first, then whole Quran; male voice only)

Source: owner phone reply 2026-12-11 (`office/activity.jsonl`, PhoneReply) and `office/meaning-audio-language-order.md` (#2, Urdu).
Sibling REQs in the same pilot: REQ-001 Hindi, REQ-002 Indonesian, REQ-004 Bengali. Model: REQ-001.

## The ask, in plain words
When the translation language is **Urdu**, "Read the meaning aloud" works as for Tamil and English: after each ayah the recitation
pauses, a voice reads that ayah's Urdu meaning, and the Urdu words light up (right-to-left) as they are read.
**Male voice (Cruz) only** — female choice still plays Cruz. Surah + Juz player, "Ayah + meaning" and "Meaning only".
**Pilot first** (Surah 1 + Surah 108 + Isti'adhah); whole Quran only after the owner listens and says OK.

## Why
~17 crore Muslim Urdu speakers (#2 on the language-order list). Urdu text and the Urdu Surah-name announcement already exist;
the meaning voice does not. Gemini TTS price doubles on 2027-01-01.

## Owner decisions (2026-12-11)
1. Pilot first: Surah 1 + 108 + Isti'adhah; whole Quran only after the owner's OK.
2. Male voice (Cruz) only.
3. Read the same translation the app shows; clean junk first (screen and audio use the same text).
4. Batch API only; up to **₹4,000 GST-incl. shared across REQ-001..004**; AI Studio cap ₹8,000; over ₹4,000 → stop and ask; done before 2027-01-01.

## What exists today (checked 2026-12-11)
- Text: `public/data/quran-translations/ur/<s>.json` — edition **`ur.jalandhry`** (alquran.cloud), shown as
  "Urdu · Fateh Muhammad Jalandhry"; `dir: "rtl"`, font `var(--font-urdu)` = **Noto Nastaliq Urdu** (`src/app/fonts.ts`).
- Size: **6,236 ayahs, 801,663 characters**. Longest 2:282 = 1,341 chars. **891 ayahs > 220 chars** → `--split=200` re-run expected.
- Pilot text: Surah 1 + 108 = 10 ayahs, 489 chars (+ Isti'adhah). 108:1 is `(اے محمدﷺ) ہم نے تم کو کوثر عطا فرمائی ہے` — the pilot already tests the ﷺ case.
- Surah-name announcement: `public/audio/prelude/names/ur/001–114.mp3` (114 files) exist and are live (R2); `ur` in `SURAH_NAME_MEANING_LANGS`.
- Generator / gating / aligner / canonical Isti'adhah: same en/ta-only gaps as REQ-001; `ur` is added to the shared wiring.

## Text findings (scan of all 6,236 ayahs)
No footnote numbers, digits, HTML, brackets or `*` — the cleanest of the four. Items that matter for TTS / word sync:
| What | Where (examples) | Count | Handling |
|---|---|---|---|
| ﷺ ligature U+FDFA glued to a word | 2:4 `(اے محمدﷺ)`, 2:14 `محمدﷺ سے`, 2:23 `(محمدﷺ عربی)`, 108:1 | 89 ayahs | Keep on screen; TTS text expands to "صلی اللہ علیہ وسلم" (or the voice reads it) — decide in pilot. The display word `محمدﷺ` stays one word for timings. |
| small honorific ؑ U+0611 (علیہ السلام) | 3:52 `عیسیٰؑ`, 4:54 `ابراہیم ؑ` (detached), 6:154 `موسیؑ` | 26 marks / 25 ayahs | Same: keep on screen; TTS reads "علیہ السلام" or skips — pilot. A detached `ؑ` (4:54) must not count as its own word in timings. |
| NBSP / zero-width space | 9:52, 27:7 | 2 | Replace with a normal space. |
| Arabic yeh/kaf (ي U+064A) instead of Urdu ی | 2:214 `آيا`, 36:32 `کيے` | 2 | Normalise to ی. |
| Editorial parentheses | 1:2 `(سزاوار)`, 1:5 `(اے پروردگار)` | 3,531 ayahs | Read as plain words. |
| Harakat (zer of izafat etc.) | 2:2 `کلامِ`, 2:8 `روزِ` | 896 ayahs | Keep (helps pronunciation). |

## RTL / Nastaliq display concerns (word highlight)
- Highlight runs right-to-left; per-word spans must not break Nastaliq joining inside a word (split only at spaces) — check that
  the gold highlight colour on one span does not change the shaping/kerning of its neighbours.
- Nastaliq is tall with deep descenders; highlight box / line-height must not clip or overlap lines (check 2:282 and a 3-line ayah).
- Check Noto Nastaliq Urdu renders ﷺ (U+FDFA) and ؑ (U+0611) — if not, they fall back to another font mid-word.
- Parentheses must mirror correctly in RTL (`(اے محمدﷺ)`), also in the highlight spans.
- Urdu UI copy for the "not yet" note already exists in the 10 UI languages? (Urdu is a translation language, not necessarily a UI language — check.)

## In scope
0. **Pilot:** Cruz clips for 1:1–1:7, 108:1–108:3 + Isti'adhah (11 clips), word timings, preview link; owner listens.
1. After pilot OK: 6,236 ayahs + Isti'adhah = 6,237 clips, Batch API, `--split=200` for long ayahs.
2. Text normalisation above (NBSP, ي → ی) in the source build step; ﷺ / ؑ handling for TTS decided in the pilot.
3. Urdu Isti'adhah line in canonical texts (proposed: "میں شیطان مردود سے اللہ کی پناہ مانگتا ہوں") — owner hears it in the pilot.
4. Add `ur` to generator (`charsPerSecond` from pilot), manifest, upload, `MeaningLang`, word timings + RTL highlight.
5. "Read the meaning aloud" enabled for Urdu (Surah + Juz, both modes, PR #156 tap rules).
6. `docs/TODO.md` + cost ledger.

## Out of scope
- Female voice; changing the edition (Jalandhry); Surah-name announcement (exists); meaning stops; other languages (Pashto, Sindhi … later).

## Constraints
Same as REQ-002: Batch only, pilot OK first, shared ₹4,000 cap, before 2027-01-01, `mediaPath()`, upload before merge, branch from `main`.

## Cost (Cruz only, Batch API, GST-incl., language-order table)
- Full Quran ≈ **₹739** (+10% ≈ ₹815). Pilot (489 chars) < ₹3. After 2027-01-01 ≈ double.

## Risks
- **Word timings (highest risk of the four):** espeak-ng here has voice `ur`, but aeneas 1.7.3 was built on classic espeak and
  `urd` is likely **not** in its language table; aeneas is not installed on this Mac to confirm. Fallback: Whisper/CTC alignment.
  Must be proven on the pilot before the full run.
- Gemini Urdu voice quality / accent (Urdu vs Hindi-style pronunciation, Arabic words like خدا, اللہ) — owner listens.
- ﷺ / ؑ read aloud or silently — owner decides by ear in the pilot.
