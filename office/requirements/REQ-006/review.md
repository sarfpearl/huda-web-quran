# REQ-006 review — Use less mobile data

Reviewer: code-reviewer, 2026-12-13. PRs: #320 (`req-006/sw-audio-cache`, public/sw.js + tests + docs/r2-cors-audio.md) and #321 (`feat/req-006-background-video-data-saver`, dataSaver + Settings + backgrounds). Checked against requirement.md, stories.md, ux.md, design.md, ADR 0001 and decisions.md rows 15-23 (owner: desktop = still + "Play video"; R2 CORS approved, `R2_CORS` stays false until applied and verified).

## Verdict: **APPROVED** (re-review 2026-12-13, see "Re-review" at the end; first pass was CHANGES REQUESTED)

Two Major items (one per PR). Everything else is Minor/Nit. Both PRs are otherwise well built and close to the design.

What I ran:
- `node --test tests/sw/audio-cache.test.mjs` (PR #320): 14/14 pass. `node --check public/sw.js`: ok.
- `node --test tests/data-saver/dataSaver.test.mjs` (PR #321): 7/7 pass. `tsc --noEmit`: clean. eslint on changed files: 0 errors (2 old warnings in ImmersiveHomeClient).
- Live header check (curl, 2026-12-13): `cdn.mp3quran.net` (after a 301 from serverN) answers 206 with `Access-Control-Expose-Headers: Content-Length,Content-Range,...` → full segment path works. `everyayah.com` answers 206 with `Content-Range` present but **not exposed** (expose list: Content-Length, Content-Type, Range, ...) → in the SW `content-range` reads as null.

## Findings

### Major

**M1 (PR #320) — Long everyayah ayahs are downloaded twice and never saved.** `public/sw.js`, `audioFromNetwork`, the "206 but the host does not expose Content-Range" branch (`if (!n || n >= SEG || ...) return { response: passThrough(), ... }`).
- Scenario: Juz playback (per-ayah everyayah) streams the *current* ayah straight through the `<audio>` element (`prefetchAyahsAround` only blob-prefetches the ayahs *ahead*; seek/start/standby clips stream). For any clip larger than 1 MiB (128 kbps folder: ayahs over ~65 s, e.g. 2:282 = 2.3 MB, several in Al-Baqarah) the SW fetches `bytes=a-(a+1MiB-1)`, reads the full 1 MiB, sees `n >= SEG`, throws it away and calls `fetch(event.request)`, which downloads the file again. On iPhone the `bytes=0-1` probe and the following `bytes=0-` each do this, so up to 2 MiB extra per play. Nothing is cached, so every replay repeats it. This is a data *increase* on exactly the path the requirement is meant to shrink.
- Fix (suggested): for a host that does not expose `Content-Range` (everyayah), do not range-fetch at all: fetch the file without `Range` (200 + `Content-Length`, which everyayah exposes), store it Whole when `<= WHOLE_MAX`, and answer the requested range from it with `buildAudioResponse` (the existing 200 branch already does this). A per-host flag (`NO_CR_HOSTS = ["everyayah.com"]`) or "first 206 without Content-Range → remember host, use the 200 path" both work. Add a test: no-Content-Range host, 2.3 MB file, `bytes=0-1` then `bytes=0-` → exactly one network request, then replay offline. Also fix the line in docs/r2-cors-audio.md ("the code copes only for files under 1 MiB") once done.

**M2 (PR #321) — "Play video" tapped while recitation is paused most likely ends in a false "Video could not load".** `src/components/home/ImmersiveHomeClient.tsx` (20 s `failVideo` timer, `onFirstFrame={() => setVideoLoading(false)}`) with `SurahCinematicBackground.tsx` / `JuzCinematicBackground.tsx` (`onFirstFrame` fires only from `canplay`, and `preload={isPlaying ? "auto" : "metadata"}`).
- Scenario: iPhone (the main audience of the pill), user opens Al-Fatihah, recitation not started, taps "Play video". The video mounts with `preload="metadata"` and no play() (the clip only plays when `isPlaying`). WebKit stops at metadata, so `canplay` usually never fires; the pill shows "Loading video" for 20 s, then the still returns with "Video could not load. Try again." Meanwhile the scene is the dark `bg-slate-950` behind an invisible video, i.e. the still is replaced by a dark background. ux.md §2 says the tap makes "that page's video load and play". Confidence: medium (depends on WebKit preload behaviour; Chrome usually reaches canplay with metadata) — QA could confirm on a real iPhone in a minute, but the code path is fragile either way.
- Fix (suggested, pick one): (a) when the override is on, mount the clip with `preload="auto"` and treat `loadeddata` as the first frame; or (b) do not start the 20 s timer while `!player.isPlaying`, and hide the pill / say nothing until playback starts; (c) only offer the pill when it can actually play. Keep the still visible under the video until the first frame (no dark flash).

### Minor

- **m1 (PR #320) iOS background audio is now a QA gate, not provable in review.** `public/sw.js` fetch handler: every Surah stream on mp3quran now goes through the SW in 1 MiB requests (≈65 s of 128 kbps audio each) instead of one long browser stream. If WebKit throttles the SW while the screen is locked, the next segment request can stall. AudioPlayerContext is untouched (good, as design §3.3). QA must run the lock-screen set from design §8 on a real iPhone (Surah > 10 min locked, Juz with meanings, call interruption, seek) *before* merge; rollback is `AUDIO_CACHE = false`. If a start delay shows, `SEG = 256 KiB` as the design says.
- **m2 (PR #320) Opaque/non-opaque mixing on fallbacks.** `passThrough()` returns `fetch(event.request)` (opaque for the no-CORS `<audio>` request) while other ranges of the same file are answered with synthesized (non-opaque) responses. Chrome errors a media resource whose range responses mix tainted and untainted types. Happens only on fallbacks (offline flip, Content-Range start mismatch, 416, M1 path). Confidence low-medium. Fix: on fallback for a file already served from cache in this session, prefer a CORS network fetch built like the miss path instead of `fetch(event.request)`; at least add a QA check "go offline mid-Surah on Chrome, come back, seek".
- **m3 (PR #320) Content-Range with `*` total** (`bytes s-e/*`) falls into the no-Content-Range branch and is stored with `total = a + n` (assumes end of file). Rare; guard with `cr && cr.total === null → passThrough`.
- **m4 (PR #320) Duplicate network pieces.** `audioInflight` is set only after `audioFromNetwork` resolves, so two requests for the same start that arrive together both go to the network. Bounded (1 MiB); set the in-flight promise before the fetch.
- **m5 (PR #321) Copy: "Loading video" TA "வீடியோ ஏறுகிறது"** reads as "the video is climbing". Suggest "வீடியோ ஏற்றப்படுகிறது" (matches the error line "ஏற்றப்படவில்லை"). Owner-proxy can settle.
- **m6 (PR #321) Desktop Chrome users get the still with no explanation in Settings.** Owner chose still + pill for desktop; the amber note shows only when the API is missing (`!hasConnectionApi()`), but desktop Chrome has the API with `type` undefined → reason `unknown`. Show the note when the *class* is `unknown` (or reason is `unknown`), not only when the API is absent. ux.md wording fits both.
- **m7 (PR #321) `readBgVideoPref`** returns the stored value when `getItem` works but `setItem` throws (Safari quota), so a choice made in that state is lost on the next read. Prefer `memoryPref` when it is set and the write failed.

### Nit
- Tamil "Off" = existing key "இல்லை" instead of ux.md "நிறுத்து". ux.md "Notes for others" itself says "Off" is an existing key, so reuse is consistent; accepted. Mention it to the owner with the other copy.
- Pill row order: the 3 s status text sits before (start side of) the pill; ux.md says "beside the pill". Fine.
- `HudaLoader` used in the pill instead of ux.md's `DotLoader`. Fine if it is the current house loader.
- `self.__hudaAudio` test hook is exposed in production SW scope; harmless (no data), could be guarded.
- First render on Wi-Fi shows the still for one frame, then the video (state starts `ready:false`); the still image is fetched once on Wi-Fi too. Acceptable.

## Acceptance criteria check
| Story | Status |
|---|---|
| S1 measure | QA's job; DEBUG key `huda:debug-net` present for emulation. |
| S2.1-2.5 still on cellular / Save-Data / 2G, Wi-Fi video, live switch | Met: video components unmounted when not allowed (`sceneMode`), so no `<video>`, no src fetched. `change` listener present. |
| S2.6 no jump | Met: same image branch; 200 ms fade only video→image, `motion-reduce:transition-none`; overlay keeps the user's dim. |
| S3.1-3.5 iPhone unknown → still + pill, not saved, no console error | Met, except M2 (pill result while paused). |
| S4.1-4.7 Settings | Met: default wifi, corrupt → wifi, persists, radiogroup with arrows + RTL swap, aria-checked, 44 px; EN + TA complete (other UI languages fall back to EN, as design allows). Not in `SYNCED_SETTINGS`. |
| S5.1-5.3 store, replay offline, 150 MB LRU keeping 3 recent | Met for mp3quran; not for long everyayah clips (M1). R2 (meanings) uncached until `R2_CORS = true`, as decided. |
| S5.4 range / no partial as whole | Met: pieces under separate same-origin keys (fragment bug avoided), length checked before put, whole only when bytes = total. iOS regression: m1 gate. |
| S5.5-5.8 offline, quota, VERSION, video never stored | Met: passthrough on error, `QuotaExceededError` → stop storing + trim to 50 %, `AUDIO` in `CACHES`, `destination === "video"` returns first. |
| S6 no regressions | Reduced motion wins (decision table). QA set REQ-001..005 still to run. |

## Security
No secrets. SW stores only allow-listed HTTPS hosts with `credentials: "omit"`; `/media-cors/` and non-GET untouched; R2 CORS rule doc is read-only, exact origins, GET/HEAD only. localStorage keys hold no personal data. OK.

## Back to
- backend-developer: M1 (+ m3, m4, optionally m2) in PR #320.
- frontend-developer: M2 (+ m5, m6, m7) in PR #321.
Then re-review of the two fixes only; after that qa-engineer with the iPhone lock-screen gate (m1).

## Re-review (2026-12-13): **APPROVED**

Commits checked: PR #320 `3f947b9b`, PR #321 `ba10a4b5` (both are the branch heads). Ran: sw tests 18/18, `node --check public/sw.js` ok, dataSaver tests 7/7, `tsc --noEmit` clean.

| Item | Result |
|---|---|
| M1 everyayah double download | **Fixed.** `NO_CONTENT_RANGE_HOSTS` (everyayah) are fetched once without Range → 200 path → stored Whole (<= 8 MB), every range sliced from it. An unlisted host found hiding Content-Range is learnt (one wasted 1 MiB piece once per worker life, then whole). Test proves probe + play + replay = 1 request. |
| m3 `bytes a-b/*` | **Fixed.** Any Content-Range that is unreadable, has `*` total or a wrong start → passthrough, nothing stored. Tested. |
| m4 in-flight dedupe | **Fixed.** Piece claimed before the fetch; whole-only hosts dedupe per file (`url\|*`); gate always released (also on throw). Tested. |
| M2 Play video while paused | **Fixed.** Override passes `eager` → `preload="auto"` and `loadeddata` counts as first frame (Surah both slots, Juz). Cost: after the user's own tap the clip downloads fully while paused; that is the asked-for behaviour. |
| m5 Tamil "Loading video" | **Fixed:** "வீடியோ ஏற்றப்படுகிறது". |
| m6 desktop note | **Fixed:** note shows when `connectionClass() === "unknown"` under Wi-Fi only. |
| m7 failed write | **Fixed:** in-memory choice wins after a failed write. |

Still open (Minor, not blocking, for QA):
- m1 iOS lock-screen background audio through the SW: must pass on a real iPhone before merge (design §8 set). Rollback `AUDIO_CACHE = false`.
- New: whole-only hosts answer the first request only after the whole clip has arrived. Normal clips (100-300 KB) are fine; a 2-3 MB ayah on slow 3G can take several seconds to start the first time. QA: note the start delay of a long ayah (e.g. 2:282) on throttled 3G; if too slow, stream the 200 body to the player and store a copy (tee) instead of buffering first.
- m2 opaque/non-opaque mixing on fallbacks: QA check "offline mid-Surah on Chrome, back online, seek".

Next: qa-engineer (measurement S1, iPhone + Android checks, the gates above).

## Re-review 2 (2026-12-13): QA defect fix, PR #320 commit `ce04b5a3` — **APPROVED**

Scope: only `ce04b5a3` (DEF-001, DEF-002 from qa.md). `2237d9f2` (R2_CORS = true after the rule was applied and verified by QA) noted, matches the owner decision. Ran: `node --check public/sw.js` ok, sw tests 21/21. Live check: HEAD on download.quranicaudio.com (116 MB Surah) and everyayah.com (2:282) both return 200 with `content-length` and `access-control-allow-origin: *`, so learning the size by HEAD works without a preflight.

| Focus | Finding |
|---|---|
| Tee storing a broken/partial piece | Safe. `streamAudioReply` stores the cache branch only when `buf.byteLength === bodyLen`; a cut connection rejects `arrayBuffer()` → caught, nothing stored. Hidden-Content-Range pieces are also checked against the exposed `Content-Length` before replying. Player branch ending early errors (`sliceStream` "ended early") like a cut connection. |
| HEAD vs pieces race | Safe. HEAD runs in parallel with the first GET and is deduped per URL (`audioHeads`); the size is awaited only on the hidden-Content-Range path. HEAD fails → GET cancelled, passthrough (today's behaviour). Requests at or past a known size get a local 416. |
| Memory on long files | Bounded: a tee buffers at most one piece (1 MiB) or a whole file only when `<= WHOLE_MAX` (8 MB); 200 responses over 8 MB stream with no tee. `audioTotals` capped at 300 entries. |
| iOS `bytes=0-1` probe | Good. Closed ranges <= 64 KB are fetched as asked (2 bytes), not stored, not gated, so the probe never waits for a 1 MiB piece; the size comes from Content-Range or the parallel HEAD. |
| DEF-002 start delay | Fixed in code: first play streams as bytes arrive; duplicate request waits at most 1.5 s. Test with a slow fake link proves first bytes before the piece completes. |

Minor (non-blocking):
- r2-m1: an unranged fetch on a hidden-Content-Range host (Juz blob prefetch of everyayah clips) also fires the HEAD although the 200 response already gives the size. One extra tiny request per clip on first fetch. Fix: start the HEAD only when `range.ranged`.
- r2-m2: if a file changes between HEAD and a middle piece, the piece is stored with the old total (Content-Length still matches). URLs carry `?v=`, so practically nil.
- Streamed `ReadableStream` bodies to `<audio>` on WebKit are new here: include in the real-iPhone gate (m1), together with lock-screen playback of the default reciter, which is now cached.

Next: qa-engineer re-tests DEF-001/DEF-002 (Cache Storage has recitation pieces for the default reciter, airplane replay, 2:282 start time on 50 KB/s), then the iPhone gate. DEF-003 copy (PR #321) is now true for the default reciter on the live www site; QA to confirm.
