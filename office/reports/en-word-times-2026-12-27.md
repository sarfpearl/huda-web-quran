# English meaning word times, all 6,236 ayahs (2026-12-27)

Data: `public/data/meaning-timings/cruz/en` (114 files). Same as `huda-media/3-working/en-word-times-2026-12-26/final-v2/times`. First-night version: `final/` there; times before this work: git and `old-times/`.

- Method: Whisper large-v3 word times, then anchored to pauses with the macOS speech engine. Code by Antigravity, reviewed by Claude (`refine-en-meaning-times.py`, its test, `mac-listen.swift`). The `.py` files are gitignored, added with `git add -f`.
- Second pass (same day): the owner heard 3:104 run ahead during a pause. Cause: the engine heard "and joining" for "enjoining", "a law" for "Allah", and the word match slipped by one or more words. The match now compares joined letters. All 22,160 pauses were heard again; 175 ayahs changed.
- `meaning-timings-check --strict`: 114 files, 0 failing. Unit tests: 37 pass.
- Unsure ayahs (script's own flag): 341, was 470. Not fixed.
- 7 ayahs keep their first-night times by hand, because the new match was worse there: 14:35, 17:32, 20:87, 22:50, 39:8, 39:9, 40:28. Running the script again changes them.
- The cut-and-hear figures of the first night (95% of 455 words) were not measured again after the second pass.
- Heard by the owner on the 3401 test build: 2:255, 36:12, 55:13, 38:31, 83:20 (unchanged since), and 3:104, 4:34, 4:35, 24:36 after the second pass.

## 4:34 before going live

The live 4:34 clip says its opening twice. A cut copy with one opening was approved on the test build, but it is NOT on R2. The times committed here fit the clip that is live now. To ship the cut clip, do both together:
1. upload `final-v2/004034-cut-test.mp3` as the 4:34 clip and add its revision mark (`meaningAudioRevisions.json`);
2. put `final-v2/004034-cut-times.json` in as ayah 34 of `4.json`.
