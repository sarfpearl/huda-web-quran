Goal: the site takes much less GPU/CPU while it plays, and looks the same.
Measured (4 Chrome windows, 120 Hz screen): VoiceBars writes 4 heights on every screen frame, so every blurred button over the background video is painted again 120 times a second. At about 30 a second total CPU halves.

Change only these files:
1. src/components/player/VoiceBars.tsx
   - Draw at most ~30 times a second on any screen. Between draws request NO animation frame: wait with setTimeout (~33 ms minus the time spent), then one requestAnimationFrame to draw.
   - Smoothing is now per frame (0.35 rise, 0.18 fall at 60 Hz). Make it time-based so the motion keeps its 60 Hz look: k = 1 - (1 - base) ** (dt * 60), dt in seconds, capped at 0.1.
   - Write style.height only when the rounded text differs from the last one written to that bar.
   - stop(), document.hidden, unmount and kick() must clear/know both the timer and the frame: never two loops, never a loop left after unmount, and a kick while waiting changes nothing. A fresh start (after pause or hidden) must not use a huge dt.
   - Put the pure maths (smoothing step) in an exported function so it can be tested.
2. src/app/globals.css: once `.huda-ready` is set, `.huda-splash-logo` gets `animation-play-state: paused` (it runs for ever behind the hidden splash today). Paused, not none: the logo must not jump during the 0.5 s fade.
3. A small test beside the existing ones in tests/player/ (*.test.mjs, same style and way of importing): the smoothing gives the same height after 0.5 s at 30, 60 and 120 steps a second (within 2%).

Do not touch AudioPlayerContext.tsx or anything else. No new packages. No commit.
Run: the new test, and npx tsc --noEmit.
