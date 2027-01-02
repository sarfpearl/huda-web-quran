# REQ-004 — Bengali meaning audio (pilot first, then whole Quran; male voice only)

Source: owner phone reply 2026-12-11 (`office/activity.jsonl`, PhoneReply) and `office/meaning-audio-language-order.md` (#3, Bengali).
Sibling REQs in the same pilot: REQ-001 Hindi, REQ-002 Indonesian, REQ-003 Urdu. Model: REQ-001.

## The ask, in plain words
When the translation language is **Bengali (বাংলা)**, "Read the meaning aloud" works as for Tamil and English: after each ayah the
recitation pauses, a voice reads the Bengali meaning, and the words light up as they are read. **Male voice (Cruz) only.**
Surah + Juz player, both modes. **Pilot first** (Surah 1 + Surah 108 + Isti'adhah); whole Quran only after the owner's OK.

## Why
~17 crore Muslim Bengali speakers (#3). Bengali text and the Bengali Surah-name announcement already exist; the meaning voice does not.
Gemini TTS price doubles on 2027-01-01.

## Owner decisions (2026-12-11)
1. Pilot first; whole Quran only after the owner's OK. 2. Male voice (Cruz) only.
3. Same translation as the app; clean junk first. 4. Batch API only; up to **₹4,000 GST-incl. shared across REQ-001..004**;
   AI Studio cap ₹8,000; over ₹4,000 → stop and ask; done before 2027-01-01.

## What exists today (checked 2026-12-11)
- Text: `public/data/quran-translations/bn/<s>.json` — edition **`bn.bengali`** (alquran.cloud), shown as
  "Bengali · Muhiuddin Khan"; `dir: "ltr"`, font `var(--font-bengali)`.
- Size: **6,236 ayahs, 796,873 characters**. Longest 2:282 = 1,265 chars. **861 ayahs > 220 chars** → `--split=200` re-run expected.
- Pilot text: Surah 1 + 108 = 10 ayahs, 521 chars (+ Isti'adhah). Pilot ayahs have no junk.
- Surah-name announcement: `public/audio/prelude/names/bn/001–114.mp3` (114 files) exist and are live (R2); `bn` in `SURAH_NAME_MEANING_LANGS`.
- Generator / gating / aligner / canonical Isti'adhah: same en/ta-only gaps as REQ-001; `bn` is added to the shared wiring.

## Text junk found — corrupted characters inside words (must fix; also wrong on screen today)
The alquran.cloud `bn.bengali` text has **broken HTML numeric entities**: a Bengali letter was stored as `&#NNNN;` and the `&`
(sometimes also the `#` and first digit) became a random character. `NNNN` is the decimal code of the missing letter
(2453 = U+0995 ক, 2503 = U+09C7 ে, 2480 = U+09B0 র). **42 occurrences in ≈ 40 ayahs**, e.g.:
| Ayah | Now | Missing letter |
|---|---|---|
| 2:230, 17:59 | `কতৃꦣ2453;` | 2453 → ক |
| 3:97 | `সামর্থ?2480;য়েছে` | 2480 → র |
| 3:125, 51:34 | `চিহিߦ#2468;` | 2468 → ত |
| 5:9, 47:4 | `তা˦#2503;দরকে` | 2503 → ে |
| 5:64 | `প্রজ্জ?482;িত` | (2)482 → ল (lead digit lost) |
| 6:151, 9:28 | `দারিদ্রে?480;` | (2)480 → র |
| 12:76 | `কিু栦#2438;ল্লাহ` | 2438 → আ |
| 22:3, 23:68 | `সম্পꦣ2503;ক` | 2503 → ে |
| 26:211 | `সামর্থ?451;` | (2)451 → ও? (check by hand) |
| 30:18 | `অপরাহেߠও মধ্যাহেߦ#2404;` | 2404 → । ; lone `ߠ` |
Also without digits: 20:59 `পূর্বাহেߠলোকজন` (lone U+07E0), 3:33 `(আঃ)͠ও` (U+0360), 4:11 `দু?জন` (lost apostrophe), 2:138 `পারে?আমরা` (missing space only).
Stray script characters seen: U+A9A3 `ꦣ` (14), U+07E6 `ߦ` (5), U+02E6 `˦` (3), U+07E0 `ߠ` (2), U+07A6, U+6826, U+06E6, U+0360 (1 each).
**Fix:** re-fetch `bn.bengali` (Muhiuddin Khan) from a clean source (Tanzil / quran.com) and diff, or decode `#NNNN;` and hand-fix the
ones with lost digits; then a check that Bengali text contains only Bengali script + punctuation. Same translation, so no owner decision needed.

## In scope
0. **Pilot:** Cruz clips for 1:1–1:7, 108:1–108:3 + Isti'adhah (11 clips), word timings, preview link; owner listens.
1. After pilot OK: 6,236 ayahs + Isti'adhah = 6,237 clips, Batch API, `--split=200` for long ayahs.
2. Repair the corrupted text above (screen + audio) before the full run, with a script check that fails on non-Bengali characters.
3. Bengali Isti'adhah line in canonical texts (proposed: "আমি বিতাড়িত শয়তান থেকে আল্লাহর আশ্রয় চাই।") — owner hears it in the pilot.
4. Add `bn` to generator (`charsPerSecond` from pilot), manifest, upload, `MeaningLang`, word timings + highlight.
5. "Read the meaning aloud" enabled for Bengali (Surah + Juz, both modes, PR #156 tap rules).
6. `docs/TODO.md` + cost ledger.

## Out of scope
Female voice; changing the edition; Surah-name announcement (exists); meaning stops; other languages (Assamese … later).

## Constraints
Same as REQ-002: Batch only, pilot OK first, shared ₹4,000 cap, before 2027-01-01, `mediaPath()`, upload before merge, branch from `main`.

## Cost (Cruz only, Batch API, GST-incl., language-order table)
- Full Quran ≈ **₹734** (+10% ≈ ₹810). Pilot (521 chars) < ₹3. After 2027-01-01 ≈ double.

## Risks
- **Word timings:** espeak-ng here has voice `bn`, but `ben` is likely **not** in aeneas 1.7.3's espeak language table (built for classic
  espeak); aeneas is not installed on this Mac to confirm. Fallback: Whisper/CTC alignment. Prove on the pilot.
- If the text is not repaired first, TTS will read the junk (or skip words) and highlight word counts will be off for ≈ 40 ayahs.
- Gemini Bengali pronunciation of Arabic names (আল্লাহ, ফেরেশতা) and honorifics `(আঃ)`, `(সাঃ)` — owner listens.
