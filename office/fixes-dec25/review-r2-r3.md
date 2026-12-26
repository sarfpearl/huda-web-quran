# Review: R2 (hidden tabs) and R3 (audio player, service worker)

**Verdict: CHANGES REQUESTED** (0 blockers, 5 should fix, 8 notes)

Scope: the uncommitted diff of the R2/R3 files on `fix/known-bugs-dec25`. Method: read the code; `npm run typecheck` passes; `npm run lint` gives warnings only (one new, note 3). Not run in a browser or on an iPhone. The scenarios below come from reading the code and were not reproduced.

## Should fix

### 1. Spinner can stay on a player that is not playing
`src/contexts/AudioPlayerContext.tsx:628-633` (timer), `:3460-3465` (`onWaiting`), `:3391-3402` (main `onPause`), `:2880` (`finishMeaning`)
- The old main `onWaiting` timer required `!el.paused`. The new one goes through `showLoadingIfStalled`, which calls `setIsLoading(true)` when the element is paused or ended.
- Scenario A: `waiting` / `stalled` fires in the last 400 ms of Surah 114, or of the last item in a queue. `onEnded` stops playback but clears neither the timer nor `isLoading`. The timer then finds an ended element and shows the spinner, and nothing clears it until the listener acts. In the recorder `busy` (`RecordStudio.tsx:212`) also stays true, so its "player stopped by itself" finish never fires.
- Scenario B: slow network, spinner showing (or its timer pending), then a call or unplugged headphones pause the element. `userPausedRef` is false and `onPause` only sets `isPlaying` false, so the spinner stays over a paused player.
- Scenario C: a meaning clip stalls and fails, and the recitation's `play()` in `finishMeaning` is refused. Its catch leaves `isLoading` true.
- Ask for: in the timer, return if `el.paused || el.ended`, except for the one caller that waits without playing (`resume()`, meaning only, cued ayah, `:1587`). Clear the timer and `isLoading` at every final stop in `onEnded`, in the system-pause branch of the main / prelude / meaning `onPause`, and in the `finishMeaning` catch.

### 2. Lock-screen clock runs while nothing is sounding, then steps back
`src/contexts/AudioPlayerContext.tsx:2195-2200`, `:3384-3390`, `:3460`
- `running` is now `!paused && !ended`, without `readyState >= 3`. `play` fires before any data, so rate 1 is sent while the stream is still loading. `onWaiting` does not push.
- Scenario: locked phone, slow network, a reciter without preludes. Al-Baqarah's `play` fires, the clock counts for the 5 s of loading, then `playing` puts it back to 0:00. A 30 s stall mid-Surah puts it up to 15 s ahead before the next tick corrects it. This breaks the "one timeline ... never steps back" rule written above `timelineNow`.
- In the same window `readyState` is 0, so the length sent is the React `duration`: still the previous Surah's on the no-prelude path.
- Ask for: put `readyState >= 3` back in `running`; push in `onWaiting` / `onStalled` (held) and when `settleIfMoving` sees movement after a wait (running). That also covers the original "frozen for up to 15 s" bug. Do not push a new Surah's position with the old length: wait for its metadata, or use the track's nominal `durationSeconds`.

### 3. Warm-up downloads data that Repeat and Shuffle never use
`src/contexts/AudioPlayerContext.tsx:2677-2710`
- `warmNextSurah` ignores `endMode`. It used to fetch two small clips; it now also fetches verses, timings and glyph JSON (about 1 MB raw for Surah 2, per r3-notes) and opens the next MP3.
- Scenario: Al-Fatihah on Repeat, or any Surah on Shuffle: the next Surah in order is downloaded on mobile data and not played. Real users have already raised data use.
- Ask for: warm only when `endMode === "next"` (through a ref, so a change in the last 25 s counts). Do not set `warmedNextRef` when skipped.

### 4. Hidden-tab video pause makes a recording's background jerk
`src/components/home/SurahCinematicBackground.tsx:203-216`, `JuzCinematicBackground.tsx:43-52`, with `src/lib/record/frameComposer.ts` (drift block in `layers()`)
- The recorder keeps drawing in a hidden tab (`recorder.ts:86` backup timer) and treats the page's video as its clock: once a second it sets its own copy to `src.currentTime` if they differ by more than 0.6 s.
- Scenario: start a recording, switch tabs. The page video is now paused, so the copy is pulled back to the same frame every second and the saved video repeats about one second of background. Audio is not affected.
- Ask for: skip the drift correction while `src.paused`. (One condition in `frameComposer.ts`; the pause itself is fine.)

### 5. Spinner baseline is taken from the previous Surah
`src/contexts/AudioPlayerContext.tsx:1025`
- `showLoadingIfStalled` is called before `el.src = localAudioUrl`, so `t0` is the old Surah's time (say 45 s). At 400 ms a clip already playing at 0.3 s fails `currentTime > 45.05`, and the spinner shows over it.
- Limited by `playing` clearing the timer, but the code itself notes that iPhone Safari does not always fire it. Then it flashes until the second `timeupdate`.
- Ask for: move the call to just after `el.load()`.

## Notes
1. **Rejected `play()` from a replaced clip** (`:975`, `:1046`, `:1378`, `:1391`, `:2530`): its `AbortError` arrives after the new clip armed its timer and cancels it. The new clip's `waiting` event should re-arm it. Safer: ignore `AbortError` in these catches.
2. **Recorder taps the warm element** (`src/lib/record/audioTap.ts:88`): `querySelectorAll("audio")` includes it, so it is reloaded with CORS and wired into the recording graph. It is muted and never played, so nothing is heard. Skip `data-warm` as `data-hold` is skipped.
3. **Unmount release does nothing** (`:651-659`): React has already set `warmAudioRef.current` to null when this cleanup runs (the new lint warning). Copy the node inside the effect; clear `waitingTimerRef` there too.
4. **Warm element in meaning-only mode**: it is released only on the main element's `playing`, which meaning-only may never reach. It is replaced at the next warm-up, so one small buffer is held, not a growing leak.
5. **`public/sw.js` `networkWithCacheRace`**: if `caches.open` rejects (storage blocked), the timeout branch fails a request the network would have answered. Make `lookupCache` resolve to undefined on error.
6. **`public/sw.js` `scheduleTrim`**: the 3 s timer is lost if the browser stops the worker first, so a cache can sit a little over its limit until a later trim. Acceptable.
7. **`src/lib/data/quranVerses.ts`**: `task.finally(...)` makes a second promise; if `task` ever rejects, that one is unhandled. Use `task.then(clear, clear)`.
8. **Surah switch**: `loadCurrent` no longer sets `isLoading` at once, so the button can show Play for up to 400 ms between Surahs. Watch for it in QA.

## Checked, no problem found
- **iOS hold**: the diff does not change `startHold`, `stopHold`, `HOLD_SRC` or their conditions, and adds no pause or src change on the elements that sound. No audio call is skipped on `document.hidden`; those checks are only in visual components.
- **Background video**: the Juz clip is `muted`, and the hidden-tab handlers touch only their own video refs, never an `<audio>`.
- **VoiceBars**: used only in `CompactBayanPlayer`; the recorder does not read it. It restarts on return to the tab and on play.
- **Warm element**: no code calls `play()` on it, it is `muted`, and it has no player or media-session handlers. `preload="metadata"` asks for metadata, not the whole file.
- **`setPositionState`**: length finite and above 0, position clamped to 0..length, rate above 0, call wrapped in try/catch. The opening is held at 0; the gap before a meaning or handoff is held at its place.
- **`sw.js` race**: the response is cloned before it is returned, so no body is read twice; `waitUntil` is called synchronously in the event; network errors are turned into values, so no unhandled rejection; the network is never aborted; pages are still keyed by pathname; navigation preload is not used.
- **Other R2 files** (SceneVideo, FirstVisitTour, SupportGift, FeedbackLantern, TimeLocationWidget): listeners are removed on unmount and each measures again on return.
- **Principles**: no new dependency in the reviewed files, no layout change that affects RTL, `VERSION` bumped once (v6 to v7).

## Must be checked on a real iPhone
1. Locked phone, Al-Fatihah into Al-Baqarah, with and without preludes: no stop and no long silence. Also confirm the recitation does not stop about 25 s before the end: on iOS without `audioSession.state`, a `statechange` while sounding is treated as a call (`onState`), and loading the warm element at that point is new. The existing meaning prefetch also loads an element mid-recitation, so I expect it to be fine, but it is unproven.
2. The lock-screen card, artwork and time stay on the playing Surah while the warm element loads and when it is released.
3. Whether Safari reuses the warmed MP3 bytes at all. If it does not, the warm element only saves connection setup.
