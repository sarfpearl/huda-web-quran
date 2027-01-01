# Brief: silent app-walkthrough video (REQ-009)

Goal: a ~35 s looping phone-screen video that shows the app running by itself.

Write ONE file: `office/requirements/REQ-009/video/make.py` (Python 3 + Pillow, already installed; pipe raw frames to `ffmpeg`, already installed). Run it: `nice -n 10 python3 office/requirements/REQ-009/video/make.py`. No new dependencies, no network, change nothing else.

Input: `video/stills/*.png` (786x1704 = design 393x852 at 2x). All coordinates below are design px; multiply by 2. Open every still you use and read tap positions off it.

Output:
- `video/out/huda-app.mp4`: 590x1278, 30 fps, H.264 yuv420p, `+faststart`, no audio, under 4 MB
- `video/out/poster.webp`: the Asr screen
Screen content only: no phone frame, no captions, no added text except the home screen's "4:14" and "HuDa".

Home screen (draw it): dark green gradient (#0f3a2e to #07201a), status "4:14", big clock 4:14, 4 columns of blank rounded tiles, dock, and `stills/huda-icon.webp` as one app icon labelled HuDa. No real app names or logos.

Motion:
- Tap: a soft round touch mark (semi-transparent, ring expands ~0.4 s) on the control, then the change.
- App open: icon grows into the app screen (0.4 s, ease in-out).
- Prayer card swipe: the finger mark drags RIGHT; only the card band (y 90 to 760) slides, the next (earlier) card enters from the LEFT. Header and tab bar stay still.
- Bottom sheet: slides up from the bottom while the screen behind crossfades to dimmed.
- Tab change (Tasbih, Prayers, Quran): tap the tab bar item on the current screen, then 0.3 s crossfade. Tasbih has no tab bar: its back button (top left) leads back before tapping Prayers.

Timeline (hold each screen long enough to read, ~1.6 s):
1. home, tap HuDa icon → `asr-ask` (hold 2 s)
2. swipe → `dhuhr-ask` → swipe → `fajr-ask` → swipe → `tahajjud-ask`
3. swipe back (finger LEFT, three quick ones or one fast run) → `asr-ask`
4. tap "Set the time" → `asr-leave-soon` (alarm on) 
5. tap the time pill "04:19 PM" → `leave-time` sheet (hold 2.5 s)
6. tap the sheet's ✓ (top right) → `asr-leave-soon`, then `asr-ask`, tap ✓ → `asr-where` sheet; tap Masjid → `asr-done-masjid` (hold 2 s)
7. tap Tasbih tab → `tasbih-1`; three taps on the heart → `tasbih-2`, `tasbih-3`, then quick run `tasbih-11`, `-22`, `-33`
8. Prayers → `schedule` (2 s)
9. Quran tab → `quran` (2.5 s)
10. back to the home screen so the loop joins cleanly.

Done means: the script runs without error; `ffprobe` shows 590x1278, 30 fps, no audio, 28 to 45 s; size under 4 MB. Report the duration and size.
