# REQ-006 stories

## S1 — Measure one session (before and after)
Reference session: cold open of the app on a throttled mobile profile, open Surah Al-Fatihah then Al-Baqarah, play 10 ayahs with meanings on, replay the same 10 ayahs.
1. Given the unchanged app, When the reference session runs, Then total transferred MB (video, audio, images, JS, other) is recorded in qa.md as the "before" number.
2. Given the finished build, When the same session runs with defaults on mobile data, Then the "after" number is recorded and is at least 50% lower than "before" (target; if not met QA reports the actual figure and why).
3. Given the numbers exist, Then they appear in release-notes.md in plain words.

## S2 — Still artwork instead of video on mobile data
1. Given setting "Wi-Fi only" and `navigator.connection.type === "cellular"`, When a Surah or Juz page opens, Then the still artwork shows and zero video bytes are requested (network panel shows no video request).
2. Given "Wi-Fi only" and `saveData === true`, When a page opens, Then the still shows and no video is requested.
3. Given "Wi-Fi only" and `type === "wifi"` (or `ethernet`) with saveData false, When a page opens, Then the video plays as today.
4. Given "Wi-Fi only" and `effectiveType` is `2g` or `slow-2g`, Then the still shows.
5. Given the connection changes from Wi-Fi to cellular while a page is open, When the change event fires, Then the video pauses and the still shows; no further video bytes load.
6. Given the still is shown, Then layout, text legibility and scroll are unchanged versus the video version (no jump when swapping).

## S3 — iPhone Safari / home-screen app (no Network Information API)
1. Given iPhone Safari, setting "Wi-Fi only" (default), Then the still shows and no video is requested (connection treated as unknown).
2. Given the same on the installed home-screen app, Then the same result.
3. Given the still is shown because the connection is unknown, When the user taps "Play video", Then that page's video loads and plays, and the choice is not saved.
4. Given iPhone and setting "Always", Then the video plays as today.
5. Given the Network Information API is absent, Then no console error is thrown.

## S4 — Settings choice: Background video
1. Given a user who never changed it, When Settings opens, Then "Wi-Fi only" is selected.
2. Given Settings, When the user picks "Always", Then video loads on every connection, including cellular and Save-Data, immediately and after reload.
3. Given "Off", Then still artwork shows on every connection and no video is ever requested, even on Wi-Fi.
4. Given any choice, When the app is closed and reopened, Then the choice persists on that device.
5. Given a corrupt stored value, Then the app behaves as "Wi-Fi only" and does not crash.
6. Given Tamil UI and English UI, Then the label, three options and helper line are translated in both.
7. Given the existing Settings layout, Then the row is reachable only through the profile menu as today and is keyboard and screen-reader operable (label, selected state).

## S5 — Played audio stays on the device
1. Given online, When ayah audio (recitation or meaning) plays fully, Then it is stored in the audio cache.
2. Given audio already cached, When the user replays it on mobile data, Then no network request for that audio is made.
3. Given the cache is over 150 MB, When new audio is stored, Then the oldest entries are removed until under the limit; the audio currently playing is never removed.
4. Given a range request (iPhone Safari sends `Range`), Then playback works from cache or network, a partial response is never stored as the whole file, and seeking and gapless ayah-to-ayah playback still work (no regression of the iOS background-audio fix).
5. Given airplane mode and a Surah heard once earlier, Then those ayahs play; ayahs never heard show the existing offline/failed message without crashing the player.
6. Given storage is full or the browser refuses caching, Then playback continues from network and no error is shown to the user.
7. Given a new app version with a bumped service-worker VERSION, Then the old audio cache is dropped and rebuilt as users listen.
8. Given video files, Then they are still never stored by the service worker.

## S6 — No regressions
1. Given Wi-Fi and defaults, Then autoplay, meanings audio, tajweed, follow-scroll and background audio behave as before (existing QA checks of REQ-001..005 areas pass).
2. Given the reduced-motion preference is on, Then still artwork shows as before.
