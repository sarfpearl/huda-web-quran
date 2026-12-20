# Design — meaning audio in Hindi, Indonesian, Urdu, Bengali (male voice Cruz only)

Covers REQ-001 (hi), REQ-002 (id), REQ-003 (ur), REQ-004 (bn). Author: solution-architect, 2026-12-11. Baseline: origin/main 6bcbeeb0 + PR #313 (bf09b437, APPROVED). Saved by the office floor (condensed from the architect's report; full text in the session transcript).

**Floor notes (owner decisions override this design):**
- Full-run order is the owner's: **Hindi → Urdu → Indonesian, Bengali last** (the architect proposed id → ur → bn → hi).
- ur 108:1: the ASR check found the old clip already reads ﷺ in full (status: OK). Re-making it is optional. Gemini API key is currently invalid; the owner has been asked.
- UX step 2: not needed (no new screens; 3 copy strings).

## 0. Findings
| # | Finding | Effect |
|---|---|---|
| F1 | aeneas 1.7.3 + espeak-ng installed (.venv) | aeneas route testable at $0 |
| F2 | aligner.py uses classic `tts=espeak`: no urd/ben; the espeak-ng wrapper has all four | new langs use `tts=espeak-ng`; en/ta unchanged |
| F3 | single-pass aeneas collapses the last 2–3 words | compare with Whisper on the pilot |
| F4 | 44 pilot clips local, not on R2 | upload after the owner's OK |
| F5 | screen Isti'adhah (translations.ts ISTIADHAH) ≠ audio wording (ISTIADHAH_MEANING) | one JSON source; default = audio wording |
| F6 | Bismillah meaning always uses clip 1:1 | gate on whether the active Surah has clips |
| F7 | site treats a language as spoken if it is listed at all → blank pane on partial coverage | site: spoken = complete |
| F8 | ur 2:214 آيا, 36:32 کيے (Arabic ي); 4:54 detached ؑ | 3 more Urdu text fixes |
| F9 | R2 clips are cached immutable for 1 year | optional per-language `rev` → `?r=N` |
| F10 | sw.js skips audio; /data/ network-first | no SW change, no VERSION bump |
| F11 | meaningStops are language-independent; Surah-name audio exists | no work |

## 1. Approach
Keep the en/ta architecture: one MP3 per ayah per (voice, lang), per-Surah manifest, per-Surah timing JSON. The app is manifest-driven: a language is available if any voice lists a Surah for it; a Surah is available if it is listed (partial coverage allowed); the voices for a language are the non-empty manifest entries. For hi/id/ur/bn that is Cruz only, so a saved Lora choice falls back to Cruz (the saved choice is kept). Timings: align against `spokenText().text`, then `foldTimings` back to the shown words (same file shape).

## 2. Data
- **Manifest** `src/lib/data/meaningAudioManifest.json`: `surahs.cruz.{hi,id,ur,bn}` = sorted lists (gaps allowed; listed only when every clip exists and is uploaded); `istiadhah.cruz` += langs; optional `rev: {"cruz/ur": 2}`. Timings check must pass before each manifest write.
- **Timings** `public/data/meaning-timings/cruz/<lang>/<s>.json`. Invariants: the words equal the shown text; times monotonic; last end ≤ duration + 0.1 s; collapse ≤ 3% per Surah, ≤ 2 collapsed end-words per ayah.
- **Isti'adhah** `src/lib/data/istiadhahMeanings.json`, read by the screen, the generator and the aligner.
- **Urdu fixes**: 2:214 آیا, 36:32 کیے, 4:54 ابراہیمؑ; test that no word is only combining marks.

## 3. Modules
- `meaningAudio.ts`: MEANING_LANGS (6), meaningVoicesFor, isMeaningLang (manifest-based), effectiveMeaningVoice(pref, lang) used inside every URL/has helper, `?r=`, meaningCoverage, meaningLangsAvailable.
- Frontend: meaningTimings key by effective voice; translations.ts imports the JSON; ImmersiveHomeClient uses the effective voice everywhere, gates the Bismillah, shows a one-time partial-coverage notice; MeaningAudioGroup takes `lang`, hides the voice picker for single-voice languages, note built from the manifest; CenterVerseDisplay RTL: no weight change on the active span, Urdu line-height ≥ 2.2–2.4; site: spoken = complete only; widen "en"|"ta" types. No change to AudioPlayerContext, RecordStudio, sw.js.
- Backend: generator reads the JSON, `--manifest-langs`, `--rev`; aligner.py LANG += hin/ind/urd/ben via espeak-ng, Unicode-aware word length, clause split on । ۔; new align-meaning-whisper.py (mlx-whisper large-v3, shared word_map.py); build-meaning-timings.mjs: list langs, Cruz only for the new langs, spokenText → align → foldTimings, `--engine`, loud fold mismatch; align-istiadhah-meaning.py += 4 langs; new meaning-timings-check.mjs; meaning-clip-check.mjs (branch feat/meaning-audio-asr-check); docs/TODO.md ledger.

## 4. Aligner choice (pilot, $0)
Run both aeneas (F2 fix) and Whisper on the 44 pilot clips; compare collapse %, end gap and engine agreement; watch the highlight (target ≤ ~0.3 s). Pick per language: aeneas if collapse ≤ 3%, else Whisper; CTC/MMS (torchaudio) only if both fail. Isti'adhah "0" always uses Whisper.

## 5. UX copy (3 keys × 10 UI languages)
"Read aloud only in {langs}, for now." (built from the manifest, native labels) · "After each ayah." (single voice) · "Not read aloud in {lang} for this Surah yet — reciting." (one-time notice).

## 6. Plan
B0 merge PR #313 → Backend: B1 Isti'adhah JSON · B2 Urdu fixes · B3 (optional) ur 108:1 re-make · B4 aligners, en/ta byte-identical · B5 check scripts · B6 engine per language + pilot timings · B7 upload the pilot to R2 + preview manifest · B8 full runs (owner order hi → ur → id, bn last; `--max-usd` = remaining shared budget; stop-and-ask above ₹4,000; submit by 12-20, done by 12-31) · B9 TODO/ledger.
Frontend: F1 meaningAudio/meaningTimings · F2 JSON import · F3 ImmersiveHomeClient · F4 MeaningAudioGroup + i18n · F5 RTL highlight · F6 site. Regression gate: WebKit meaning tests, Surah 1 + Juz 30, en/ta, both voices.
Integration: I1 pilot preview + QA · I2 owner OK per language · I3 release PR(s) → live check.

**Owner decision later (not blocking):** if credit runs out mid-language, go live with the finished Surahs or wait for all 114? The architect recommends going live with the partial language.

## 7–10
No new secrets; no user data; spending is Batch only with a validated `--max-usd` and the shared ₹4,000 cap. Risks: aeneas end-collapse (two engines + check), Isti'adhah mismatch (one source), cached re-takes (rev), partial coverage (gate + notice), budget (stop-and-ask), Nastaliq shift (no weight change). No ADR.
