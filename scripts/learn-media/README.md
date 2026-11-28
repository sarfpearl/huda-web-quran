# Learn guide media

Screenshots and short clips for the `/learn/<guide>` steps, recorded from the real
HuDa Web app so the guides match what people see. Re-run after the app's UI changes.

Needs: the dev server on http://localhost:3091 (run it from `main`, the app people use), Google Chrome
(or any Chromium: `CHROME=/path/to/chrome`), `playwright-core` or `playwright`
(not a project dependency — `npm i --no-save playwright-core`), `ffmpeg`, and `sharp`.

The scripts find the Reading mode button by `data-tour=reading` (it moved from the header
into the player row) and open Settings from the Profile button (top right).

```bash
# stills (public/learn/shots/{en,ta}/<guide>-<n>.webp)
node scripts/learn-media/shots.js en && node scripts/learn-media/shots.js ta
SHARP=$PWD/node_modules/sharp DST=$PWD/public/learn/shots node scripts/learn-media/shots-to-webp.js en ta

# clips (public/learn/clips/{en,ta}/<guide>-<n>.mp4 + .webp poster)
SHARP=$PWD/node_modules/sharp DST=$PWD/public/learn/clips node scripts/learn-media/clips.js en
SHARP=$PWD/node_modules/sharp DST=$PWD/public/learn/clips node scripts/learn-media/clips.js ta
# one clip only: add its name, e.g. ... clips.js en bookmarks-2
```

Which steps use a clip instead of a still is listed in `CLIPS` in
`src/app/(site)/learn/[slug]/GuideClient.tsx`.
