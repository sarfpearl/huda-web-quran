# Brief: repair meaning word times (ta, hi, ur, id, bn)

Goal: in every meaning language the lit word is the word being said. It must not stick on one word and then race, and must not light during a pause.

## Proven causes
1. Whisper drops most of a long clip (bn 2:233 heard 28 of 125 words). The missing words get squeezed. Hearing the clip in pieces cut at pauses fixes it (132 heard, longest word 7.9 s -> 1.1 s).
2. A word after a pause is lit too early or too late.

## Write ONE new file + its test. Python 3
`scripts/generation/repair-meaning-times.py` and `scripts/generation/test_repair_meaning_times.py`.
Do NOT edit align-meaning-whisper.py, word_map.py, refine-en-meaning-times.py, build-meaning-timings.mjs or anything under public/ (a long job is using them). Import from them by path (importlib; the file names have dashes). Load mlx_whisper / align-meaning-whisper.py lazily, so tests run on plain python3 without it.

Reuse: `silences`, `dur`, `snap_pauses` (align-meaning-whisper.py); `map_by_letters`, `monotonic`, `respread_collapsed`, `widen_short` (scripts/lib/word_map.py; use them in the same order as the worker does); `inner_pauses`, `first_word_after`, `apply_anchor`, `_clamp_monotonic`, `_cut_pause_clip`, `_atomic_write_json` (refine-en-meaning-times.py).
Shown text: public/data/quran-translations/<lang>/<s>.json (hi ur id bn), textTamil in public/data/quran-verses/<s>.json (ta). The timing words must stay exactly the words already in the timing file, same count and order.

Per ayah, two steps, only when needed:
A. Stuck: one word lasts > 3.0 s from its start to the next word's start (ignore ayahs of 1-3 words), or 7 successive starts within 0.6 s. Cut the clip at pauses (>= 0.2 s, middle of the pause, pieces of at least 6 s, last piece merged if < 2 s), hear each piece, add the offset, join, map_by_letters onto the words, then the worker's cleanup. Use the result only if match >= 0.7 AND it is no longer stuck; otherwise keep the old times and report it.
B. Pauses: for each inner pause (>= 0.25 s) where no word starts within 0.15 s of the pause end, hear the 3 s after the pause, find the word with first_word_after, move it with apply_anchor. Not heard: leave as is, report it. Never call delay_unanchored.
`--check-all-pauses`: step B also hears pauses that already look right (to measure wrong words); report how many disagree.

CLI: --lang (one) --in DIR (…/<lang>/<s>.json) --out DIR --audio DIR (<sss><aaa>.mp3) --report FILE --cache FILE (heard words, keyed by lang:surah:ayah:start-end:clip size+mtime, saved after each surah) [--surah 1,3-5] [--ayahs s:a,...] [--dry-run = only list what needs work, no Whisper] [--force]. Resume by skipping surahs already in --out. Ayah "0" and untouched ayahs are copied unchanged. Keep the JSON compact as in the input. ffprobe/ffmpeg in 4 threads; Whisper one at a time.

## Tests (unittest, fake hearer, no audio)
stuck detection, piece cutting, offsets joined, low match keeps old times, untouched ayah and "0" are identical, word list unchanged, times never go back, resume, dry-run never hears.

Done means: `python3 -m unittest scripts/generation/test_repair_meaning_times.py` and `python3 -m unittest scripts/generation/test_refine_en_meaning_times.py` pass. No commit, no upload, no network.
