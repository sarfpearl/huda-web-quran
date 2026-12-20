# REQ-002 — Indonesian meaning audio (pilot first, then whole Quran; male voice only)

Source: owner phone reply 2026-12-11 (`office/activity.jsonl`, PhoneReply) and `office/meaning-audio-language-order.md` (#1, Indonesian).
Sibling REQs in the same pilot: REQ-001 Hindi, REQ-003 Urdu, REQ-004 Bengali. Model: REQ-001.

## The ask, in plain words
When the translation language is **Indonesian (Bahasa Indonesia)**, "Read the meaning aloud" works as it does for Tamil and
English: after each ayah the recitation pauses, a voice reads that ayah's Indonesian meaning, and the words light up as they are read.
**Male voice (Cruz) only** — if the listener picked the female voice, Indonesian still plays Cruz. Surah player and Juz player,
"Ayah + meaning" and "Meaning only". **Pilot first** (Surah 1 + Surah 108 + Isti'adhah); the whole Quran only after the owner listens and says OK.

## Why
Indonesian has the most Muslim speakers of any language (~20 crore; top of the language-order list). The Indonesian text is
already in the app, and its Surah-name announcement already exists, but the meaning voice is English/Tamil only today.
Gemini TTS price doubles on 2027-01-01.

## Owner decisions (2026-12-11)
1. Pilot first: Surah 1 + 108 + Isti'adhah; whole Quran only after the owner's OK on the pilot.
2. Male voice (Cruz) only.
3. Read the same translation the app shows; clean marker junk first (screen and audio use the same cleaned text).
4. Batch API only; budget up to **₹4,000 GST-incl. shared across REQ-001..004**; AI Studio cap ₹8,000; over ₹4,000 → stop and ask;
   all done before 2027-01-01.

## What exists today (checked 2026-12-11)
- Text: `public/data/quran-translations/id/<s>.json` — edition **`id.indonesian`** (alquran.cloud), shown as
  "Indonesian · Ministry of Religious Affairs" (Kemenag) in `src/lib/data/translations.ts`; `dir: "ltr"`, default font.
  Built by `scripts/generation/build-quran-translations.mjs` (alquran.cloud API).
- Size: **6,236 ayahs, 1,116,725 characters** (largest of the four; Hindi 857,113). Longest ayah 2:282 = 1,694 chars.
  **1,775 ayahs > 220 chars** → expect many `OTHER` (no audio) results and a `--split=200` re-run.
- Pilot text: Surah 1 + 108 = 10 ayahs, 625 chars (+ Isti'adhah).
- Style: many editorial parentheses, e.g. 1:7 "(yaitu) Jalan orang-orang …", "(pula jalan)". Read as plain words (no "kurung").
- Surah-name announcement: `public/audio/prelude/names/id/001–114.mp3` exist locally (114 files) and on the live media host
  (`/audio/prelude/names/id/108.mp3` → 308 redirect to R2); `SURAH_NAME_MEANING_LANGS` includes `id`. Nothing new needed.
- Generator / app gating: same gaps as REQ-001 — `LANGS = { en, ta }` in `scripts/generation/build-meaning-audio.mjs`
  (text read from `quran-verses` fields, so new languages must read `quran-translations/<lang>`), `MeaningLang = "en" | "ta"`
  in `src/lib/data/meaningAudio.ts`, aligner `LANG = {"en":"eng","ta":"tam"}`, `CANONICAL_ISTIADHAH` en/ta only.
  The shared wiring is built once (REQ-001 design) and `id` is added to it.

## Text junk found (scan of all 6,236 ayahs) — fix before TTS, same fix on screen
| Ayah | Now | Should be |
|---|---|---|
| 5:73 | `orang0orang` | `orang-orang` |
| 10:64 | `(dalam kehidupan} di akhirat` | `(dalam kehidupan) di akhirat` |
| 12:58 | `(ke Mesir} lalu` | `(ke Mesir) lalu` |
| 7:192 | `berhala-berha]a` | `berhala-berhala` |
| 11:70 | `(malaikat-ma]aikat)` | `(malaikat-malaikat)` |
| 16:49 | `para ma]aikat` | `para malaikat` |
| 20:53 | `jalan-ja]an` | `jalan-jalan` |
| 3:130, 4:102, 18:12, 37:1 | stray `]` (`berlipat ganda]`, `denganmu]`, `golongan itu]`, `benar-benarnya],`) | drop `]` or make it `)` if a `(` opens earlier |

No footnote numbers, HTML, superscripts or `*`. 5:12 "12 orang" is real text (keep; TTS may say "dua belas").

## In scope
0. **Pilot:** Cruz clips for 1:1–1:7, 108:1–108:3 + Isti'adhah (11 clips), word timings, preview link; owner listens.
1. After pilot OK: all 6,236 ayahs + Isti'adhah = 6,237 clips, Batch API, `--split=200` for long ayahs.
2. Clean the text (table above) in the source build step so screen and audio match.
3. Indonesian Isti'adhah line in the canonical texts (proposed: "Aku berlindung kepada Allah dari setan yang terkutuk.") — owner hears it in the pilot.
4. Add `id` to generator (`charsPerSecond` measured in pilot), manifest, upload, `MeaningLang`, word timings + highlight.
5. "Read the meaning aloud" enabled for Indonesian (Surah + Juz, both modes, PR #156 tap rules); "not yet" note updated.
6. `docs/TODO.md` meaning-audio section + cost ledger (per language + running total of REQ-001..004).

## Out of scope
- Female voice; changing the Indonesian edition; Surah-name announcement (exists); meaning stops (reused); other languages.

## Constraints
- Batch API only; full run only after pilot OK; shared ₹4,000 cap (stop and ask if it would be exceeded); finish before 2027-01-01
  (batches can take 24 h — submit the full run by ~2026-12-20).
- Media in `../huda-media` via `mediaPath()`; upload to R2 before merging code that needs it.
- Shared working copy: branch from `main`, no blind `git add -A`; Task → branch + PR → preview → owner OK → merge.

## Cost (Cruz only, Batch API, GST-incl., from the language-order table)
- Full Quran ≈ **₹1,029** (+10% re-takes ≈ ₹1,130). Highest of the four: longest text and the most > 220-char ayahs (more splits).
- Pilot (625 chars) < ₹3. After 2027-01-01 ≈ double.

## Risks
- **Word timings:** espeak-ng on this Mac has voice `id` (Indonesian). aeneas language code would be `ind`; aeneas is not installed
  on this Mac (spike venv was Linux) and its espeak language table must be checked for `ind` — confirm in the pilot.
  Fallback: Whisper/CTC alignment (as Isti'adhah / forced-alignment tooling).
- Speaking rate unknown → measure in pilot, set `charsPerSecond`.
- Longest ayahs (2:282 = 1,694 chars) need several splits; check joins sound natural.
- Pronunciation of Arabic terms in Indonesian spelling ("Allah", "Ar-Rahman", "salat") — owner listens.
