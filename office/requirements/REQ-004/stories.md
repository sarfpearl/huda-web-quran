# REQ-004 — User stories (Bengali, `bn`)

## S1 — Pilot before the whole Quran
1. Given the pilot run, Then Cruz Bengali clips exist for 1:1–1:7, 108:1–108:3 and the Isti'adhah (11 clips) with word timings, on a preview link.
2. Given the owner has not said OK to the Bengali pilot, Then no Bengali batch beyond Surah 1 + 108 + Isti'adhah is submitted.
3. Given the pilot, Then Bengali `charsPerSecond` is measured and set before the full run.

## S2 — Bengali listener hears the meaning after each ayah
1. Given translation = Bengali and "Read the meaning aloud" on, When I play any ready Surah, Then after each ayah the recitation pauses, the Bengali meaning plays, and recitation resumes.
2. Given translation = Bengali, Then the switch is enabled and the "not yet" note is hidden.
3. Given the Female voice chosen, Then the Cruz clip plays.
4. Given "Meaning only", Then only the Bengali meanings play, one after another.
5. Given any Juz (1–30), Then meanings play after each ayah from the same per-ayah clips.
6. Given I tap a word mid-ayah, Then recitation starts there and that ayah's meaning is read again; tapping an ayah's first word does not replay the previous meaning (PR #156).

## S3 — Al-Fatihah opening
1. Given translation = Bengali and meaning on, When Surah 1 starts, Then after the Isti'adhah prelude its Bengali meaning plays (`001000.mp3`), then the reciter's Bismillah — no double.
2. Given translation = Bengali, Then the Isti'adhah line on screen matches the audio word for word.
3. Given Surah 2–114 begins, Then the existing Bengali Surah-name announcement still plays.

## S4 — Words light up
1. Given a Bengali meaning clip playing, Then the spoken word is highlighted in order for every ready ayah and the Isti'adhah.
2. Given `public/data/meaning-timings/cruz/bn/<s>.json`, Then each ayah's word count equals the displayed text's word count.
3. Given QA spot-checks (≥ 10 ayahs incl. one short, one > 220 chars, one split clip, and repaired ayahs 2:230, 3:125, 30:18), Then the highlight is never more than ~0.3 s off the voice.

## S5 — Clean text, complete audio
1. Given the Bengali source text, When a check scans all 6,236 ayahs, Then no character outside Bengali script, spaces and normal punctuation remains (no `#NNNN;`, `ꦣ`, `ߦ`, `˦`, `ߠ`, `͠`), and it runs in the build so the junk cannot return.
2. Given repaired ayahs (e.g. 2:230 `কতৃꦣ2453;` → `কতৃক`, 5:9 `তা˦#2503;দরকে` → `তাদেরকে`, 12:76 `কিু栦#2438;ল্লাহ` → `কিন্তু আল্লাহ`-style fix checked against a clean source), Then the screen and the audio show/read the same corrected words.
3. Given the full run is done, Then R2 has 6,237 Bengali Cruz clips and the manifest lists Surahs 1–114 for `cruz/bn`.
4. Given any clip, Then its length fits its text and it has no long internal silence; failures are re-made (`--split=200`).

## S6 — Spend stays inside the shared budget
1. Given the full run is planned, Then ≈ ₹734 (+ re-takes) plus everything already spent on REQ-001..004 stays ≤ ₹4,000 GST-incl.; otherwise stop and ask.
2. Given the full run, Then `--max-usd` caps it at the remaining shared budget; real cost logged in `docs/TODO.md`.
3. All batches submitted and returned before 2026-12-31.

## Open questions (none blocking)
1. Bengali Isti'adhah wording — proposed "আমি বিতাড়িত শয়তান থেকে আল্লাহর আশ্রয় চাই।"; owner confirms in the pilot.
2. Honorifics `(আঃ)` / `(সাঃ)` — read in full or as written; decided by ear in the pilot.
