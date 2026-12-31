Fix the findings in office/fixes-dec31/review.md. Only these files: scripts/generation/repair-meaning-times.py, scripts/generation/test_repair_meaning_times.py, src/components/player/VoiceBars.tsx.
1. MAJOR, step B can make a healthy ayah worse when Whisper misses the first words after a pause. Two guards:
   a. Refuse an anchor whose first heard word starts late in the clip cut at the pause end (more than 0.35 s after the voice begins). Record it in the report as "late".
   b. After each accepted anchor compare with the times before it: if the ayah is now stuck by a reason it did not have before, or any word start-to-start gap is newly under 0.05 s, undo that anchor and record it as "undone". Other anchors of the ayah still count.
   Keep word order and count, as today. Healthy anchors must behave exactly as before.
2. `--ayahs s:a --force`: start from the surah's existing --out file when there is one, so its other repaired ayahs stay. A full `--force` run without --ayahs still starts from --in.
3. `--check-all-pauses`: do not move a word that already starts within 0.15 s of the pause end when the heard word is that same word.
4. VoiceBars.tsx: wait 28 ms instead of 1000/30 before asking for the frame (at 60 Hz the timer plus the frame gave 20 draws a second).
Tests: partial hearing (first 2 words after the pause missed: old times kept), a good anchor still accepted, item 2, item 3.
Do not run Whisper and do not touch running processes. No commit.
Run: cd scripts/generation && python3 -m unittest test_repair_meaning_times ; node --test tests/player/voice-bars.test.mjs
