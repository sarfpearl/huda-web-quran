# Round 2: change the timeline in `office/requirements/REQ-009/video/make.py` only

The owner saw the video. Edit make.py (keep its motion code, sizes and output paths). Stills are already rendered in `video/stills/`. Do not run commands; Claude runs it.

New timeline:
1. Home screen, tap HuDa icon -> `asr-ask` (as now).
2. Swipe to earlier cards: `dhuhr-ask` -> `fajr-missed` (hold 2 s, qada reminder already set) -> `tahajjud-missed` (hold 1.6 s, red cross). These replace `fajr-ask` / `tahajjud-ask`.
3. Swipe back to `asr-ask` (quick, as now).
4. Set the time -> `asr-leave-soon` -> `leave-time` sheet -> tick closes it -> `asr-leave-soon` -> `asr-ask-reminded` (as now).
5. Tap the tick on `asr-ask-reminded` -> crossfade straight to `asr-done-masjid` (hold 2 s). No `asr-where` sheet.
6. Swipe to the NEXT card `maghrib-set` (finger LEFT, new card enters from the right), hold 2 s.
7. Tap the Tasbih tab on `maghrib-set` -> `tasbih-0` (dark heart, hold 1 s). Tap the heart 3 times slowly (`tasbih-1`,`-2`,`-3`), then keep counting fast through every still up to `tasbih-33`, about 2.5 s for 4..33, with a soft crossfade between counts so the heart lights up smoothly; a touch mark every few counts. Hold `tasbih-33` 1.5 s.
8. Tasbih back button -> `maghrib-set`, tap Prayers tab -> `schedule` (2.5 s).
9. No Quran screen at all. From `schedule` go back to the home screen so the loop joins.
Poster stays `asr-ask`.
