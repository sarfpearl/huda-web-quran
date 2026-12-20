# REQ-005 — Code review (Step 6)
PR #314 · `feat/meaning-voice-cruz-only` · 07f48431 · base origin/main 6bcbeeb0 · 2026-12-11

## Verdict: **APPROVED**

Checks: tsc 0 errors; eslint on the 16 changed files: 0 errors (4 warnings, all in older code this PR does not touch); node --test 90/90 pass. Real-module calls via `scripts/qa/lib/load.cjs`: `effectiveMeaningVoice` returns cruz for lora/undefined/null/junk; `meaningAudioUrl("lora","en",2,255)` returns `/cruz/en/002255.mp3`; `meaningVoicesFor("hi")` returns `["cruz"]`.

## Acceptance criteria
- **S1** (no /lora/ request): Pass. Every URL, has-check and timings helper goes through effectiveMeaningVoice, and ImmersiveHomeClient uses a single `meaningVoice`.
- **S2** (saved prefs): Pass. lora or an unknown voice becomes cruz and on/only are kept; broken JSON gives the defaults.
- **S3**: Pass. The voice picker is removed, "After each ayah." has all 9 translations, and the removed keys are no longer used anywhere.
- **S4**: Pass. All site demos use cruz. The voice-choice copy is removed in en and ta; the reciter-choice copy is unchanged. The What's new entry ("11 Dec", Improved) still needs the owner's OK.
- **S5**: Pass. No public/, scripts/ or R2 changes; the manifest still lists lora and the code ignores it.
- **REQ-001 §3.1**: Pass. The API matches the design.
- **sw.js**: no VERSION bump needed.
- Unrelated changes / secrets: none.

## Findings (Low)
1. `src/lib/readLanguages.ts` ~L69: `PLAYED_VOICES = ["cruz"]` duplicates the list in meaningAudio.ts. Use `meaningVoicesFor` or one shared list.
2. There is no automated migration test. Suggest `tests/meaning/voice.test.mjs` (effectiveMeaningVoice junk → cruz; no `/lora/` in any URL).
3. The `voiceOf` shim in HomeClient.tsx ~L270 could be inlined (cosmetic).

## Info
PR #314 and feat/meaning-timings-new-langs both edit meaningAudio.ts, meaningTimings.ts, MeaningAudioGroup.tsx and ImmersiveHomeClient.tsx. Whichever merges second needs a rebase; keep "always cruz" `meaningVoicesFor` when resolving.
