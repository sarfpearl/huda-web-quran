# REQ-003 — User stories (Urdu, `ur`)

## S1 — Pilot before the whole Quran
1. Given the pilot run, Then Cruz Urdu clips exist for 1:1–1:7, 108:1–108:3 and the Isti'adhah (11 clips) with word timings, on a preview link.
2. Given the owner has not said OK to the Urdu pilot, Then no Urdu batch beyond Surah 1 + 108 + Isti'adhah is submitted.
3. Given the pilot, Then Urdu `charsPerSecond` is measured and set before the full run.
4. Given 108:1 `(اے محمدﷺ) …` in the pilot, Then the owner hears how ﷺ is read and decides: read in full, or silent.

## S2 — Urdu listener hears the meaning after each ayah
1. Given translation = Urdu and "Read the meaning aloud" on, When I play any ready Surah, Then after each ayah the recitation pauses, the Urdu meaning plays, and recitation resumes.
2. Given translation = Urdu, Then the switch is enabled and the "not yet" note is hidden.
3. Given the Female voice chosen, Then the Cruz clip plays.
4. Given "Meaning only", Then only the Urdu meanings play, one after another.
5. Given any Juz (1–30), Then meanings play after each ayah from the same per-ayah clips.
6. Given I tap a word mid-ayah, Then recitation starts there and that ayah's meaning is read again; tapping an ayah's first word does not replay the previous meaning (PR #156).

## S3 — Al-Fatihah opening
1. Given translation = Urdu and meaning on, When Surah 1 starts, Then after the Isti'adhah prelude its Urdu meaning plays (`001000.mp3`), then the reciter's Bismillah — no double.
2. Given translation = Urdu, Then the Isti'adhah line on screen (RTL, Nastaliq) matches the audio word for word.
3. Given Surah 2–114 begins, Then the existing Urdu Surah-name announcement still plays.

## S4 — Urdu words light up, right to left
1. Given an Urdu meaning clip playing, Then the spoken word is highlighted in order from right to left, for every ready ayah and the Isti'adhah.
2. Given a highlighted word, Then Nastaliq joining inside the word and in its neighbours looks the same as when not highlighted (no broken letters, no shift).
3. Given a long ayah (2:282) wrapping over several lines, Then the highlight never clips descenders or overlaps the next line, on iPhone and desktop.
4. Given words with ﷺ (e.g. 2:4) or ؑ (e.g. 3:52, 4:54 detached), Then they render in the Urdu font and count as part of the word they belong to (word count in timings = displayed word count).
5. Given QA spot-checks (≥ 10 ayahs incl. one short, one > 220 chars, one split clip, one with ﷺ), Then the highlight is never more than ~0.3 s off the voice.

## S5 — Clean, complete audio
1. Given the full run is done, Then R2 has 6,237 Urdu Cruz clips and the manifest lists Surahs 1–114 for `cruz/ur`.
2. Given any clip, Then its length fits its text and it has no long internal silence; failures are re-made (`--split=200`).
3. Given the source text, Then NBSP/ZWSP (9:52, 27:7) become normal spaces and Arabic ي in 2:214, 36:32 becomes Urdu ی, on screen and in audio.

## S6 — Spend stays inside the shared budget
1. Given the full run is planned, Then ≈ ₹739 (+ re-takes) plus everything already spent on REQ-001..004 stays ≤ ₹4,000 GST-incl.; otherwise stop and ask.
2. Given the full run, Then `--max-usd` caps it at the remaining shared budget; real cost logged in `docs/TODO.md`.
3. All batches submitted and returned before 2026-12-31.

## Open questions (none blocking; answered by ear in the pilot)
1. ﷺ / ؑ: read aloud in full ("صلی اللہ علیہ وسلم" / "علیہ السلام") or skipped in audio?
2. Urdu Isti'adhah wording — proposed "میں شیطان مردود سے اللہ کی پناہ مانگتا ہوں".
