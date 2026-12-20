# REQ-001 — User stories

## S1 — Hindi listener hears the meaning after each ayah
As a Hindi-speaking listener, I want each ayah's Hindi meaning read aloud after it is recited, so I understand what I hear.

1. Given translation = Hindi and "Read the meaning aloud" on, When I play any Surah (1–114), Then after each ayah the recitation pauses, the Hindi meaning of that ayah plays, and recitation resumes with the next ayah.
2. Given translation = Hindi, When I open Settings › Translation or the header translation sheet, Then the "Read the meaning aloud" switch is enabled (not greyed) and the "English and Tamil only, for now." note is not shown.
3. Given translation = Hindi and the Male voice chosen, Then the Cruz clip plays; Given Female, Then the Cruz clip plays too (Hindi has the male voice only).
4. Given translation = Hindi and "Meaning only", When I play a Surah, Then only the Hindi meanings play one after another (Bismillah prelude behaviour as for en/ta).
5. Given translation = Hindi, When I play any Juz (1–30), Then meanings play after each ayah using the same per-ayah clips (no per-Juz files exist).
6. Given translation = Hindi, When I tap a word mid-ayah, Then recitation starts there and that ayah's Hindi meaning is read again; When I tap an ayah's first word, Then the previous ayah's meaning is not replayed (PR #156 rules).
7. Given a translation language that still has no meaning audio (e.g. Persian), Then the switch stays disabled and the note names the languages that do have it (built from the manifest, so Indonesian / Urdu / Bengali appear when they ship) in all 10 UI languages.

## S2 — Al-Fatihah opening in Hindi
1. Given translation = Hindi and meaning on, When Surah 1 starts, Then after the Isti'adhah prelude its Hindi meaning plays (clip `001000.mp3`), then the reciter's Bismillah — no double Bismillah.
2. Given translation = Hindi, Then the Isti'adhah line shown on screen is the agreed Hindi text and matches the audio word for word.
3. Given translation = Hindi, When Surah 2–114 begins, Then the existing Hindi Surah-name announcement still plays as today (no regression).

## S3 — Hindi words light up as they are read
1. Given a Hindi meaning clip playing, Then the Hindi word being spoken is highlighted, in order, for every ayah of all 114 Surahs and the Isti'adhah (male voice).
2. Given timings file `public/data/meaning-timings/<voice>/hi/<s>.json` exists for every Surah and voice, Then each ayah's word count equals the displayed Hindi text's word count.
3. Given QA spot-checks (at least 10 ayahs incl. one short, one > 220 chars, one split clip), Then the highlight is never more than ~0.3 s ahead of or behind the voice.

## S4 — Clean, complete Hindi audio set
1. Given generation is done, Then R2 has 6,237 Hindi clips (6,236 ayahs + Isti'adhah, male voice) and the manifest lists Surahs 1–114 for `cruz/hi`.
2. Given any clip, Then its length is within the expected range for its text length and it has no long internal silence; failures are re-made (`--split=200` for long meanings).
3. Given the Hindi source text, Then stray footnote markers (e.g. 16:57 `[2!]`, 26:61 `[12)`) are removed before TTS and in the displayed text.

## S5 — Owner controls the spend
1. Given the pilot is approved, When the full run is planned, Then the Hindi estimate (≈ ₹790 + re-takes) plus everything already spent on REQ-001..004 stays ≤ ₹4,000 GST-incl.; otherwise stop and ask the owner.
2. Given the full run, Then `--max-usd` caps it at the remaining shared budget, and the real cost is written to `docs/TODO.md` (per language and running total).
3. Given the 2027-01-01 price rise, Then all batches are submitted and returned before 2026-12-31.

## S6 — Pilot before the whole Quran
1. Given the pilot run, Then Cruz Hindi clips exist for 1:1–1:7, 108:1–108:3 and the Isti'adhah (11 clips), with word timings, on a preview link.
2. Given the owner has not said OK to the Hindi pilot, Then no Hindi batch beyond Surah 1 + 108 + Isti'adhah is submitted.
3. Given the pilot, Then the measured Hindi chars/second is written into the generator (`charsPerSecond`) before the full run.

## Open questions — closed (owner, 2026-12-11)
1. Pilot first? **Yes** — pilot for id, ur, bn, hi (Surah 1 + 108 + Isti'adhah each); whole Quran only after the owner's OK.
2. Voices? **Male (Cruz) only**, also when the listener picked female.
3. Hindi text? **Same as the app** (Azizul Haque al-Umari, `qurancom:122`), footnote junk cleaned first.
4. Budget? **Batch API only, up to ₹4,000 GST-incl. shared by REQ-001..004**; AI Studio cap ₹8,000; over ₹4,000 → stop and ask; finish before 2027-01-01.
