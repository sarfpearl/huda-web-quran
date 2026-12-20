# REQ-002 — User stories (Indonesian, `id`)

## S1 — Pilot before the whole Quran
1. Given the pilot run, Then Cruz Indonesian clips exist for 1:1–1:7, 108:1–108:3 and the Isti'adhah (11 clips) with word timings, playable on a preview link.
2. Given the owner has not said OK to the Indonesian pilot, Then no Indonesian batch beyond Surah 1 + 108 + Isti'adhah is submitted.
3. Given the pilot, Then the measured Indonesian chars/second is set in the generator (`charsPerSecond`) before the full run.

## S2 — Indonesian listener hears the meaning after each ayah
1. Given translation = Indonesian and "Read the meaning aloud" on, When I play any ready Surah, Then after each ayah the recitation pauses, the Indonesian meaning plays, and recitation resumes.
2. Given translation = Indonesian, Then the "Read the meaning aloud" switch is enabled and the "not yet" note is not shown.
3. Given translation = Indonesian and the Female voice chosen, Then the Cruz clip plays (male only).
4. Given "Meaning only", When I play a Surah, Then only the Indonesian meanings play, one after another.
5. Given any Juz (1–30), Then meanings play after each ayah from the same per-ayah clips.
6. Given I tap a word mid-ayah, Then recitation starts there and that ayah's meaning is read again; tapping an ayah's first word does not replay the previous ayah's meaning (PR #156).

## S3 — Al-Fatihah opening
1. Given translation = Indonesian and meaning on, When Surah 1 starts, Then after the Isti'adhah prelude its Indonesian meaning plays (`001000.mp3`), then the reciter's Bismillah — no double Bismillah.
2. Given translation = Indonesian, Then the Isti'adhah line on screen matches the audio word for word.
3. Given Surah 2–114 begins, Then the existing Indonesian Surah-name announcement still plays (no regression).

## S4 — Words light up
1. Given an Indonesian meaning clip playing, Then the spoken word is highlighted in order, for every ready ayah and the Isti'adhah.
2. Given `public/data/meaning-timings/cruz/id/<s>.json`, Then each ayah's word count equals the displayed text's word count.
3. Given QA spot-checks (≥ 10 ayahs incl. one short, one > 220 chars, one split clip, 2:282), Then the highlight is never more than ~0.3 s off the voice.

## S5 — Clean, complete audio
1. Given the full run is done, Then R2 has 6,237 Indonesian Cruz clips and the manifest lists Surahs 1–114 for `cruz/id`.
2. Given any clip, Then its length fits its text length and it has no long internal silence; failures are re-made (`--split=200`).
3. Given the source text, Then the junk listed in requirement.md is fixed on screen and in audio: 5:73 `orang0orang`; `}` in 10:64, 12:58; `]` for `l` in 7:192, 11:70, 16:49, 20:53; stray `]` in 3:130, 4:102, 18:12, 37:1.

## S6 — Spend stays inside the shared budget
1. Given the full run is planned, Then ≈ ₹1,029 (+ re-takes) plus everything already spent on REQ-001..004 stays ≤ ₹4,000 GST-incl.; otherwise stop and ask the owner.
2. Given the full run, Then `--max-usd` caps it at the remaining shared budget and the real cost is logged in `docs/TODO.md`.
3. Given the 2027-01-01 price rise, Then all batches are submitted and returned before 2026-12-31.

## Open questions (none blocking)
1. Indonesian Isti'adhah wording — proposed "Aku berlindung kepada Allah dari setan yang terkutuk."; owner confirms when listening to the pilot.
