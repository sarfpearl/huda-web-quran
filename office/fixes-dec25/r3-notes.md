# R3 Notes — Audio Player Fixes (`fixes-dec25`)

Files touched:
- `public/sw.js` (Part 0; `VERSION` kept at `"v7"`, already bumped)
- `src/lib/data/quranVerses.ts` (Part 1: in-flight promise deduplication into `memoryCache`)
- `src/contexts/AudioPlayerContext.tsx` (Parts 1, 2, 3)

Unchecked constraint: `node` / `npm` / typecheck / runtime could not be run in this environment. Reviewer should run typecheck and test on `http://localhost:3125`.

---

## Part 0 — `public/sw.js` non-aborting timeout race

- **Problem:** `fetchWithTimeout()` passed an `AbortController` signal to `fetch()`, aborting slow-but-working requests after `NAV_TIMEOUT_MS` (8 s) or `DATA_TIMEOUT_MS` (6 s). When no cached copy existed, online visitors saw the `"You're offline"` page or failed `/data/*` fetches.
- **Fix:** Replaced `fetchWithTimeout()` with `startNetworkFetch()` + `networkWithCacheRace()`:
  - Never passes an `AbortSignal` to `fetch()`.
  - Calls `event.waitUntil(saveDone)` while the fetch event is active so a late 200 response still refreshes the cache even after the timeout served cache.
  - On timeout: if a cached copy exists, returns cache immediately while the live request continues in background; if NO cached copy exists, keeps waiting for the real network response.
  - For `navigate`, timeout lookup matches **only the exact pathname** (`cache.match(url.pathname, { ignoreSearch: true })`), never `/app`, so a slow first visit to `/surah/36` waits for `/surah/36` instead of swapping in `/app`.
  - Real network rejections still fall back to cache / `offlinePage(request)`.
  - Debounced trim (`scheduleTrim` / `trim`, `TRIM_EVERY = 20`, `TRIM_DELAY_MS = 3000`) left unchanged.

---

## Part 1 — Silence when Al-Fatihah ends and Al-Baqarah starts

### Ordered trace (auto-advance in Surah mode)

1. Main `<audio>` finishes Al-Fatihah (Surah 1) → fires `ended` → `mainAudioEvents.onEnded` (`AudioPlayerContext.tsx:3337`).
2. `onEnded()` (`AudioPlayerContext.tsx:2956`):
   - If meaning audio is on and last ayah's meaning (`1:7`) has not been played yet, calls `startMeaning(m.url, m.key, "advance")`. After it ends, `finishMeaning()` calls `onEndedRef.current()` again.
   - Calls `writePosition(current.id, 0)` (sync `localStorage`).
   - Checks `endMode === "next"` and `num < 114`, then calls `next()` (`AudioPlayerContext.tsx:1627`).
3. `next()` pauses/clears `preludeAudioRef`, sets `isPreludeRef.current = false`, resolves `activeReciter`, computes `nextNum = stepAvailableSurah(activeReciter, 1, 1)` (`2`), looks up `nextTrack`, calls `playBayan(nextTrack, surahTracks)`.
4. `playBayan()` updates `queue` / `currentIndex`, clears `userPausedRef`, calls `startHold()` (keeps iOS hold element playing), calls `unlockMeaning()`, calls `loadCurrent(nextQueue[index], true)` (`AudioPlayerContext.tsx:845`).
5. `loadCurrent()` clears `meaningCuesRef`, `cancelMeaning()`, `clearStandby()`, then:
   - **Word Sync reciter (with prelude — e.g. Sudais, Alafasy on Surah 2):**
     - Builds prelude stages: `nameUrl = getSurahNameClip(2, reciter)` + `bismillah = getSurahPreludeConfig(2, reciter)?.url`.
     - Sets `pel.src = stages[0].url; pel.load(); pel.play()`.
     - Simultaneously sets `el.preload = "auto"; el.src = localAudioUrl; el.load();` on the main `<audio>` element (no muted `el.play()` on auto-advance because `navigator.userActivation.isActive` is false).
     - Wait until first sound: DNS/TLS + MP3 fetch of `nameUrl` (previously warmed by `db050bbc` via `fetch(u)`), then `bismillah` (~6 s clip), then handoff to `localAudioUrl` (Al-Baqarah full Surah MP3).
   - **No prelude (Audio Only reciters, Surah 9, Dosari 2–78):**
     - Sets `el.preload = "auto"; el.src = localAudioUrl; el.load(); el.play()`.
     - Wait until first sound: full cold DNS/TLS + first MP3 frames of Al-Baqarah.
6. **React effects & JSON fetches triggered after `player.current` changes to Surah 2:**
   - `useQuranVerseSync` (`src/lib/data/quranVerses.ts:2126`) calls `fetchSurahVerses(2, reciter.id)`:
     - `loadBaseVerses(2)` → `/data/quran-verses/2.json` (**463 KB** raw JSON).
     - `applyReciterTimings()` → `/data/quran-timings/<reciter>/2.json` (**357 KB** Sudais, **369 KB** Alafasy).
     - `fetchGlyphWordTexts(2)` → `fetchSurahGlyphs(2)` → `/data/quran-glyphs/2.json` (**190 KB**).
     - Audio Only with ayah timings → external `mp3quran.net/api/v3/ayat_timing?surah=2&read=<id>`.
   - `useExtraMeaning` (`src/lib/data/translations.ts:288`) already warms `surah + 1`.
   - `useMeaningTimings` (`src/lib/data/meaningTimings.ts:122`) already warms `surah + 1` (**262 KB** EN, **407 KB** TA for Surah 2) once Surah 1's timings finish.

### What was NOT warmed before this fix
- `/data/quran-verses/2.json` (463 KB) — **NOT warmed**.
- `/data/quran-timings/<reciter>/2.json` (357–369 KB) — **NOT warmed**.
- `/data/quran-glyphs/2.json` (190 KB) — **NOT warmed**.
- External `fetchAyahTimings(reciterId, 2)` for Audio Only reciters — **NOT warmed**.
- Next recitation MP3 (`nextTrack.audioUrl`) metadata / first bytes — **NOT warmed**.
- `warmedNextRef` warm-up did **NOT** check `navigator.onLine === false`, did **NOT** check `navigator.connection?.saveData`, did **NOT** use `stepAvailableSurah()`, and did **NOT** run in Meaning Only mode (where the main `<audio>` never runs near `el.duration - 25`).
- `fetchSurahVerses()` / `loadBaseVerses()` cached resolved arrays only, NOT in-flight promises — calling warm-up while the switch raced it would trigger a duplicate 463 KB + 369 KB download.

### Data-saver check
- No `always | wifi | off` video-setting helper exists yet in this branch's `src/` (only mentioned in `office/principles.md` for REQ-006). We guard `warmNextSurah()` with `navigator.onLine !== false` and `!navigator.connection?.saveData`.

### Why hidden `<audio preload="metadata" muted>` instead of `<link rel="preload" as="audio">`
- Safari / WebKit does **not** support `<link rel="preload" as="audio">` (and Chrome warns on unused preload links).
- A single hidden muted `<audio ref={warmAudioRef} data-warm="" preload="metadata" muted aria-hidden="true" />` (never calling `.play()`, never attached to player events) warms DNS/TLS + HTTP metadata + initial audio bytes into the same media cache the real `<audio>` uses, without starting a second audible element and without downloading all ~100 MB of Al-Baqarah on mobile data. It is released once `mainAudioEvents.onPlaying` plays that URL, or on unmount.

---

## Part 2 — Loader / spinner on Slow 3G (400 kbps, 2 s latency)

| Path | Before R3 | Why missing / broken | After R3 |
| --- | --- | --- | --- |
| First play of a cued Surah (`resume()` main) | ❌ No spinner | `resume()` called `el.play()` with no `showLoadingIfStalled`; `waiting` may not fire before first bytes arrive | ✅ `showLoadingIfStalled(() => audioRef.current)` (400 ms); clears on `playing` / `settleIfMoving` / `canplaythrough` |
| `cueBayan()` (preload without playing) | ⚠️ Spun on non-prelude tracks | `loadCurrent()` called `setIsLoading(true)` unconditionally even when `autoplay === false` | ✅ Only spins when `autoplay && !meaningOnlyStart` |
| Non-prelude Surah start (`loadCurrent()`) | ❌ Disappeared early | `onLoaded` cleared `setIsLoading(false)` at `readyState === 1` before audio bytes could play | ✅ Keeps spinner until `!el.paused && el.readyState >= 3` or `playing` / `settleIfMoving` |
| Prelude Surah start (`loadCurrent()` / `resume()` prelude) | ⚠️ Flashed immediately / cleared early | Used immediate `setIsLoading(true)` and prelude `onCanPlay` cleared unconditionally even at `t = 0` | ✅ Uses `showLoadingIfStalled(() => preludeAudioRef.current)`; `onCanPlay` checks `readyState >= 4 \|\| movedPastWait` |
| Surah switch (`settleIfMoving` baseline bug) | ❌ Spinner stuck on Surah 2 | `lastMovedRef` kept `{ el, t: 45.2 }` from Surah 1; Surah 2 at `0..45 s` never passed `prev.t + 0.05` | ✅ Resets baseline when `el.currentTime < prev.t` or in `showLoadingIfStalled` |
| Seek (`seek()`) | ❌ Flashed ~20 ms then vanished | `el.play().then(() => setIsLoading(false))` ran before the seeked byte range arrived | ✅ Uses `showLoadingIfStalled`; removed `setIsLoading(false)` from `.then()` |
| Reciter change mid-Surah (`ImmersiveHomeClient.tsx:631`) | ❌ No spinner during `fetchSurahVerses` | Fetches timings before calling `playBayan` (noted; avoiding flashing old ayah / new API surface here) | ⚠️ Still open (only JSON wait before `playBayan`; audio wait after `playBayan` is covered) |
| Meaning clip load (`startMeaning()` / `resume()` meaning) | ❌ No spinner | Neither called `showLoadingIfStalled` | ✅ `showLoadingIfStalled(() => meaningAudioRef.current)`; clears on `playing` / `settleIfMoving` / `.catch()` |
| Juz per-ayah clip load / jump (`playClip()`) | ❌ No spinner | Neither standby swap nor fresh load called `showLoadingIfStalled` | ✅ `showLoadingIfStalled(() => audioRef.current)` |
| `stalled` event on main / prelude / meaning | ❌ Unhandled | No `onStalled` handler on any `<audio>` element | ✅ All three wire `onStalled` to `showLoadingIfStalled` when playing |
| `CompactBayanPlayer` (compact strip & expanded big player) | ✅ Wired | Both buttons (lines 819, 1146) already render `<HudaLoader>` when `isCurrentTrack && player.isLoading` | ✅ Unchanged |
| `ImmersiveHomeClient` | ✅ Offline notice only | Spinner lives in `CompactBayanPlayer`; `waitingOffline = !online && player.isLoading` | ✅ Unchanged |
| Site demo players (`src/components/site/useRecitation.ts`, `AyahDemo`, `ReadingDemo`, `WebPreview`) | ❌ No loader | Standalone marketing demos; do not use `AudioPlayerContext` or track `waiting`/`stalled` | ⚠️ Out of `AudioPlayerContext` scope (documented) |
| Pause during pending 400 ms timer | ⚠️ Could pop spinner while paused | `pause()` did not clear `waitingTimerRef` | ✅ `pause()` clears timer & sets `isLoading(false)` |

---

## Part 3 — Lock screen shows `0:00`

### Root causes found in `src/contexts/AudioPlayerContext.tsx`
1. **Stale React `duration` state (`timelineNow()` line ~2158):** read React `duration` instead of `el.duration`. During `loadedmetadata` / `durationchange` / `onPlaying` on a Surah switch, `duration` was still `0` or the previous Surah's length.
2. **Missing event calls to `pushLockPositionRef.current()`:** only called on `onPlaying` and every 15 s (`positionTick = Math.floor(currentTime / 15)`), plus a couple of effects. Missing on `loadedmetadata`, `durationchange`, `play`, `pause`, `seeked`, `ratechange`, `onPreludeEnded` handoff, `finishMeaning`, and `playClip`.
3. **Aggressive `sounding()` check (`readyState >= 3`):** whenever `readyState` was `2` (or transiently lower on play/handoff), `rate` dropped to `0.01`, freezing the lock-screen clock at `0:00` for up to 15 s.
4. **No `Number.isFinite` / clamp guard on `total` / `position` / `rate`:** `Math.max(NaN, 0)` stayed `NaN`; `setPositionState` threw `TypeError` which was swallowed and never retried.
5. **Opening prelude:** forced `position = 0` and `rate = 0.01` with `held: false` (ambiguous).

### Fix applied
- `timelineNow()` prefers `el.duration - currentTrimOffsetRef.current` when `el.readyState >= 1 && Number.isFinite(el.duration) && el.duration > 0`.
- `running` checks `!el.paused && !el.ended` (not strictly `readyState >= 3`).
- Validates `Number.isFinite(total) && total > 0`, clamps `0 <= position <= total`, and keeps `rate` finite & `> 0`.
- When duration is unknown: never calls `setPositionState` with zeros (clears with `setPositionState()` only when `!currentRef.current`; otherwise preserves the previous valid state until metadata arrives).
- Wired `pushLockPositionRef.current()` to `onLoadedMetadata`, `onDurationChange`, `onPlay`, `onPlaying`, `onPause`, `onSeeked`, `onRateChange`, `onPreludeEnded`, `finishMeaning`, and `playClip`.

### What the lock screen shows during a held gap
- During the opening prelude (Surah name + Bismillah) or a meaning-only gap between clips, `tl.held` is `true`: `playbackRate` is sent as `0.01` (WebKit-safe near-zero value — older iOS Safari rejects `0`) and `position` is `0:00` (prelude) or the cumulative meaning duration completed so far.
- The lock-screen bar stays practically frozen during the gap while `holdAudioRef` keeps iOS's background audio session alive. As soon as the recitation (or next meaning clip) starts, `onPlay` / `onPlaying` / `onLoadedMetadata` immediately pushes the real `playbackRate` (e.g. `1`) and the clock advances normally.

---

## Manual verification checklist (`http://localhost:3125`, Chrome DevTools)

### Part 0 — Service worker slow network
1. Open DevTools → Application → Service Workers → confirm active SW is `v7`.
2. Network tab → Slow 3G (400 kbps, 2 s latency).
3. Load an uncached Surah page (e.g. `/surah/36`). Confirm it waits and renders the real page instead of `"You're offline"` or `/app`.
4. Reload a cached page on Slow 3G → after 8 s (or 6 s for `/data`), cache responds while the live request continues in Network tab and finishes with 200.

### Part 1 — Al-Fatihah → Al-Baqarah auto-advance
1. Open `/app` (or `/surah/1`), Network tab open, Clear cache.
2. Play Al-Fatihah with a Word Sync reciter (e.g. Sudais or Alafasy).
3. Scrub to ~0:20 (last 25 s) of Al-Fatihah. In Network tab verify requests fire **before** Al-Fatihah ends:
   - `/audio/prelude/names/<lang>/002.mp3` & Bismillah clip
   - `/data/quran-verses/2.json`
   - `/data/quran-timings/<reciter>/2.json`
   - `/data/quran-glyphs/2.json`
   - Al-Baqarah MP3 metadata/range request (from hidden `<audio data-warm>`)
4. Confirm there are NO duplicate fetches of `quran-verses/2.json` or `quran-timings/.../2.json` when Al-Baqarah starts.
5. Confirm only one audible stream plays (the `<audio data-warm>` element stays `muted` and `paused`).
6. Turn on Chrome Data Saver / throttle or go offline before last 25 s → confirm warm-up skips.

### Part 2 — Loader on Slow 3G
1. Set Network tab to **Slow 3G**.
2. Test each path and confirm `<HudaLoader>` appears after ~400 ms and disappears as soon as sound advances:
   - First play of a cued Surah (expanded & compact pill)
   - Surah switch (Al-Fatihah → Al-Baqarah)
   - Seek far forward in Al-Baqarah
   - Meaning audio clip load (with Ayah + Meaning on)
   - Juz per-ayah jump
3. Switch back to fast network / cached clip → confirm the spinner does NOT flash during normal playback or ayah transitions.
4. Pause while spinner timer is pending → confirm spinner clears and doesn't pop back up.

### Part 3 — Lock screen / Media Session
1. In Chrome DevTools Console, spy on `navigator.mediaSession.setPositionState` to log every call `{ duration, playbackRate, position }`.
2. Play Al-Fatihah → let it advance to Al-Baqarah → seek → pause → resume → change speed to `1.25×`.
3. Confirm:
   - Never called with `duration <= 0`, `NaN`, `Infinity`, or `position > duration`.
   - Called immediately on `loadedmetadata`, `durationchange`, `play`, `playing`, `pause`, `seeked`, `ratechange`, and prelude/meaning handoffs.
   - `playbackRate` reflects `1` (or `1.25`) as soon as recitation plays, and `0.01` only during held prelude/gap.

### Real iPhone checks (cannot be verified in desktop Chrome)
1. Background / lock-screen transition between Al-Fatihah and Al-Baqarah (verifies `holdAudioRef` keeps iOS audio session alive without silence stopping playback).
2. Lock-screen scrubber during the Surah-name + Bismillah prelude and immediately after Ayah 1 starts (confirm it leaves `0:00` and counts forward).
3. Safari `<audio data-warm preload="metadata">` cache reuse across the real `<audio>` element.
4. iPhone Safari `timeupdate` clearing a stall spinner when `playing` does not fire again.
