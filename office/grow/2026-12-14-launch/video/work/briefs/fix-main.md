One focused step: fix the `main` take in rec/takes.mjs, then re-record it.

PROBLEM (I measured it from ../work/takes/v4-main/meta.json): the take is wrong. The page autoplayed the whole of Al-Fatiha (Shuraim murattal/001.mp3, from about 2 s to 37 s of the take) BEFORE the script's first mark `s1_istiadhah` (25 s), then the app moved on to Surah 2: from 37 s on the audio log shows `/audio/prelude/names/.../002.mp3`, meaning clips `en/002002.mp3`, `en/002003.mp3` ... `ta/002009.mp3` and Shuraim `murattal/001.mp3` positions up to 80 s... (that is Al-Baqarah content). So scenes 1-5 were recorded in Surah 2, not in Al-Fatiha. The marks and the take length (153 s) are therefore useless.

FIX:
1. Make the `main` sequence start from the real start of playback: begin when the page is loaded and Isti'adhah starts, and drive every tap from the audio log (wait until Shuraim `murattal/001.mp3` currentTime has reached the wanted ayah start from ../data/quran-timings/shuraim/1.json, then tap), not from fixed waits that run long. Isti'adhah, 1:1, 1:2 play with nothing tapped; tap translate when 1:3 starts; etc. exactly as in ../storyboard.md scenes 1-5. Keep the pacing waits (about 2.5 s after each state settles).
2. Never let the take run past Al-Fatiha: pause or stop playback in the page after the last scene-5 clip (the Tamil 1:5 meaning), before 1:6 and before the app can go to Surah 2.
3. Add a guard at the end of the take: scan the audio log; if any src contains `/002` or `002.mp3` or `en/002`/`ta/002`, print `TAKE INVALID: surah 2 audio` and exit with code 1. Also print the list of distinct meaning clips played (they must be Fatiha ones: 001xxx).
4. Run `node rec/takes.mjs main` (one command, wait for it). If the guard fails, fix and run again, at most 2 more times. If a command is denied, skip it and continue with what you can.

ANSWER in at most 10 lines: what caused the early start, what you changed, the guard result, the marks with seconds, the order of audio clips played (name and time), total take length.
