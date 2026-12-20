# REQ-006 design: Use less mobile data

Author: solution-architect, 2026-12-13. Inputs: requirement.md, stories.md, ux.md. ADR: `docs/adr/0001-audio-range-cache-in-service-worker.md`.

## 0. What the code really does today (facts that shape the design)
- **Surah playback is one long MP3 per Surah** (mp3quran / R2 CBR), streamed by the `<audio>` element with `Range` requests. Only **Juz** playback is per-ayah (everyayah.com), and only those clips are pre-fetched with `fetch()` into blob URLs (`prefetchAyahsAround`, AudioPlayerContext.tsx ~L980). The requirement's "audio is fetched ayah by ayah" is true only for Juz. So a cache of whole files alone would not help the reference session (Al-Baqarah file is tens of MB). Design: cache **byte segments** of long files and **whole files** for short clips.
- **R2 (`media.hudaguidance.com`) sends no CORS header** (checked with curl 2026-12-13; everyayah and mp3quran send `Access-Control-Allow-Origin: *`). A service worker cannot read or store a no-CORS (opaque) audio response (no status, no length, no range slicing; Chrome also counts each opaque entry as ~7 MB of quota). Meaning audio, preludes and CBR streams all live on R2. **Dependency D1: add a CORS rule on the R2 bucket** (free, reversible, Cloudflare dashboard) or R2 audio simply stays uncached (see §6).
- `visualMode` ("video" | "image") already exists in `ImmersiveHomeClient` and the Image branch of `ImmersiveBackground` already renders the exact Surah/Juz artwork the video sits on. The "still" = that branch. No new artwork, no new component.
- Video requests never pass through the SW (`destination === "video"` early return) and must stay that way.
- Next.config has a history of a **poisoned range cache** (Vercel stored Safari's `bytes=0-1` probe and served it for every range). The SW range code must never store a range under the whole-file key. This is the main correctness rule of §3.

## 1. Data model
| Item | Where | Shape | Rules |
|---|---|---|---|
| Background video choice | `localStorage["huda:bg-video"]` | `"always" \| "wifi" \| "off"` | Missing / anything else reads as `"wifi"`. Per device: **must NOT be added to `SYNCED_SETTINGS`** in `src/lib/auth/sync.ts`. Storage blocked: in-memory value for the session, no error. |
| One-page "Play video" override | React state in `ImmersiveHomeClient` | `{ pageKey: string } \| null` (`"s:2"`, `"j:5"`) | Never stored. Cleared when the page key changes. |
| Dev/QA connection override | `localStorage["huda:debug-net"]` | `"cellular" \| "wifi" \| "unknown"` | Read only by `connectionClass()`. Lets DevTools emulate cellular (DevTools cannot set `connection.type`). Harmless in production. |
| Audio cache | CacheStorage `huda-audio-${VERSION}` | entries below | Added to `CACHES` in sw.js, so a VERSION bump drops it (S5.7). VERSION stays `v3` in this change (bumping would make every user re-download pages/data once, i.e. more data). |

Audio cache entries (all keys are full URLs incl. `?v=N`, so a re-uploaded file is a new key):
- **Whole**: key `<url>`; a full 200 body. Only for files with known length <= `WHOLE_MAX` (8 MB) whose body length equals the `Content-Length` / Content-Range total.
- **Segment**: key `<url>#huda-seg=<start>-<end>`; body = exactly bytes start..end of the file; header `x-huda-total: <file length>`, `content-type` copied.
- **Index**: key `/__huda-audio-index` (same-origin fake URL, never fetched): JSON `{ v:1, items: { [key]: { url, start, end, bytes, at } } }`. `at` = last use (ms). Kept in SW memory, written back debounced (2 s) and on `waitUntil` of each store. Missing/corrupt index → rebuilt from `cache.keys()` (bytes from body size / key, `at` = key order). Index is a hint: a segment listed but missing from the cache is dropped from the index on read.

Invariants: total `bytes` <= `AUDIO_MAX_BYTES` (150 MB) after every store; a stored body length always equals `end - start + 1`; no partial body ever stored under a whole-file key; video never stored.

## 2. Background video (S2, S3, S4, S6)
### 2.1 New `src/lib/dataSaver.ts` (frontend)
```ts
export type BgVideoPref = "always" | "wifi" | "off";
export const BG_VIDEO_KEY = "huda:bg-video";
export const BG_VIDEO_EVENT = "huda:bg-video-change";      // same-tab updates
export function readBgVideoPref(): BgVideoPref;            // never throws, default "wifi"
export function writeBgVideoPref(p: BgVideoPref): void;    // try/catch + dispatch BG_VIDEO_EVENT
export type NetClass = "wifi" | "metered" | "unknown";
export function hasConnectionApi(): boolean;              // !!navigator.connection
export function connectionClass(): NetClass;              // rules below, never throws
export type BgVideoState = { allowed: boolean; reason: "always" | "wifi" | "off" | "metered" | "unknown" | "reduced-motion" };
export function useBackgroundVideo(): BgVideoState;       // SSR/first render: { allowed:false, reason:"unknown" }
export function useBgVideoPref(): [BgVideoPref, (p: BgVideoPref) => void];
```
`connectionClass()` order: debug override → no `navigator.connection` → **unknown** → `saveData === true` → metered → `type === "cellular"` → metered → `effectiveType` in `slow-2g|2g` → metered → `type` in `wifi|ethernet` → wifi → otherwise unknown.

`useBackgroundVideo()` decision: reduced motion (`matchMedia("(prefers-reduced-motion: reduce)")`) → still, reason `reduced-motion` (S6.2; wins over every choice) · pref `off` → still · pref `always` → video · pref `wifi`: `wifi` → video, `metered` → still, `unknown` → still with reason `unknown` (only this reason shows the pill). Listens to `navigator.connection` `change` (S2.5), `storage` (other tab), `BG_VIDEO_EVENT`, and the reduced-motion media query; all listeners removed on unmount; feature-detect every API (S3.5 no console error).

**Open item OQ1 (owner-proxy):** Desktop Chrome/Edge expose `navigator.connection` but no `type` on desktop, and Mac Safari/Firefox have no API, so per the requirement desktop users also get the still + pill under the default. Recommended: a constant `DESKTOP_UNKNOWN_IS_WIFI = true` in dataSaver.ts: when class is `unknown` and `navigator.maxTouchPoints === 0` (no touch screen: desktop/laptop; iPad and phones report touch points) treat as `wifi`. One-line flip if the owner-proxy keeps the strict rule.

### 2.2 Wiring (no video bytes when not allowed)
- `ImmersiveHomeClient.tsx`: `const bg = useBackgroundVideo();` `const sceneMode = visualMode === "video" && (bg.allowed || override matches page) ? "video" : "image";` pass `visualMode={sceneMode}` to `ImmersiveBackground` (both call sites, ~L2034 and ~L2094 if it is the same scene). **Overlay keeps the user's mode**: `sceneDim[visualMode]` (UX: same dim as the video setting, so no brightness jump). Because the video components are then not mounted at all, no `<video>` element exists and no src is fetched (S2.1, S4.3). Switching Wi-Fi → cellular unmounts them, the browser aborts the download (S2.5).
- Pill "Play video" (UX §2): rendered by ImmersiveHomeClient when `bg.reason === "unknown"`, `visualMode === "video"`, a Surah or Juz page is open, `useOnline()` is true, and the page has a clip (`resolveSurahClip(...)` non-null, or Juz 1). Tap → set override for the page key → scene becomes video. Loading state until `onFirstFrame`; error or 20 s timeout → clear override, show the 3 s `role="status"` text. Hidden-text status "Video paused to save mobile data." when `bg` flips from allowed to `metered` while a page is open.
- `ImmersiveBackground.tsx`: pass-through optional props `onFirstFrame?: () => void; onVideoError?: () => void` to both cinematic components. A 200 ms opacity cross-fade on the image branch when it replaces video (`motion-reduce:transition-none`).
- `SurahCinematicBackground.tsx`: call `onFirstFrame` from `handleSlotCanPlay` of the active slot (first time); add `onError={() => onVideoError?.()}` on both slots (today a failed clip silently stays hidden). No other change; it already uses `preload="metadata"` while paused.
- `JuzCinematicBackground.tsx`: same two callbacks; change `preload="auto"` to `preload={isPlaying ? "auto" : "metadata"}` (same rule as Surah; saves ~MBs on Wi-Fi too).
- Rejected: changing `preload="none"` inside the components while keeping them mounted. Trade-off: unmounting is simpler and provably fetches nothing; keeping them mounted would allow a slightly smoother swap but some browsers still fetch metadata/poster.

### 2.3 Settings row (S4)
`SettingsPages.tsx`: new `GROUP` card under "Background", exactly per ux.md §1 (radiogroup with arrow keys, helper lines, iPhone note when `!hasConnectionApi()` and pref is `wifi`). Uses `useBgVideoPref()` directly; no new props through `s`. Copy keys added to the `t()` tables in `src/lib/i18n/home.ts` (or the file that holds the existing "Background"/"Video"/"Image" keys) in EN + TA (+ other UI languages fall back to EN as the existing `t()` does).

## 3. Audio cache in `public/sw.js` (S5)
### 3.1 Which requests
`isAudioUrl(url)`: GET, path ends `.mp3` (optionally with `?v=`), host in `AUDIO_HOSTS`: `everyayah.com`, `*.mp3quran.net`, `*.quranicaudio.com`, and `media.hudaguidance.com` / the `pub-*.r2.dev` host **only when `R2_CORS = true`** (set after D1 is verified). Never: `destination === "video"`, non-audio paths, `/media-cors/` (Record studio stays untouched), multi-range (`bytes=a-b,c-d`), non-GET.
Kill switch: `const AUDIO_CACHE = true;` at the top of sw.js. `false` = exactly today's behaviour (all audio passes to the browser).

The current early return `if (request.destination === "audio" || request.destination === "video" || request.headers.has("range")) return;` becomes: video → return; `AUDIO_CACHE && isAudioUrl(url)` → `event.respondWith(serveAudio(event))`; otherwise audio/range → return (as today).

### 3.2 `serveAudio(event)` algorithm
1. Parse `Range`: none → want whole (`a=0`, `b=undefined`); `bytes=a-` / `bytes=a-b`; suffix `bytes=-n` or unparsable → `return fetch(event.request)` (today's behaviour).
2. **Whole hit** (`cache.match(url)`): build response from its `arrayBuffer` / blob: no Range → 200 with body; Range → `206`, `Content-Range: bytes a-e/total`, `Content-Length`, `Accept-Ranges: bytes`, `Content-Type`; `a >= total` → `416` with `Content-Range: bytes */total`. `e = min(b ?? total-1, total-1)`. Update `at`.
3. **Segment hit**: index segment of this url with `start <= a <= end` → reply bytes `a..min(b ?? end, end)` from it, status 206 with the file total. A short reply to an open-ended range is valid HTTP; the media element asks for the rest next.
4. **Miss**: dedupe in-flight by `url#a` (Map). Network fetch `new Request(url, { mode: "cors", credentials: "omit", headers: { Range: "bytes=a-" + (a + SEG - 1) } })` with `SEG = 1 MiB`.
   - `status 206` with `Content-Range: bytes s-e/total` and `s === a`: tee the body; reply to the page immediately with the first branch (status 206, headers rebuilt as in step 2 so the requested `b` is respected: if `b < e`, read and slice instead of streaming; this is the 2-byte Safari probe case, cost = one 1 MiB segment once per file); the second branch is read to an ArrayBuffer in `event.waitUntil` and stored as a segment **only if `byteLength === e - s + 1`**. If `s === 0 && e === total - 1 && total <= WHOLE_MAX` store as Whole instead.
   - `status 200` (host ignored Range): if `Content-Length` known and <= `WHOLE_MAX` → read fully, store Whole if length matches, reply as in step 2. Else reply `fetch(event.request)` without storing.
   - `type === "opaque"`, any other status, CORS / network error → `return fetch(event.request)` (exactly today's network path; offline → the element errors and the existing offline/failed message shows, S5.5).
5. Store = `put` then `trimAudio()`; whole store in try/catch: `QuotaExceededError` → trim to 50% and set `audioStoreOff = true` for this SW life (S5.6, playback continues from the network response already returned).

`trimAudio()`: sum `bytes`; while > `AUDIO_MAX_BYTES`, delete the least-recently-used item (`at` oldest) **except** items whose url is in `recentUrls` (last 3 distinct audio URLs requested; covers the recitation file, its meaning clip and the next clip; S5.3 "never remove what is playing"). No page message needed, so AudioPlayerContext stays untouched.

Fetch path for Juz blobs: `fetch(url)` from AudioPlayerContext arrives without `Range` and with `destination === ""` → step 2 (Whole hit) or step 4 with "no range" handled as: fetch full (no Range header), store Whole if length <= `WHOLE_MAX` and matches. Their element playback uses blob URLs, so the SW is not in that playback path at all.

### 3.3 iOS background-audio hold / single timeline (no regression rule)
- **No change to `src/contexts/AudioPlayerContext.tsx`.** The standby element, silent-unlock clip, blob prefetch, `kickIfStuck` reload, and the recitation+meaning single timeline keep working with unchanged URLs; only the bytes may come from the SW.
- What changes for them: element range requests on allow-listed hosts are answered by the SW. Risks: (a) WebKit SW media responses: replies must be exact 206 with `Content-Range`/`Content-Length`/`Accept-Ranges` (step 2); (b) first byte latency on a miss: streaming tee adds only header time, except the bounded probe case (1 MiB once per file; on 3G ~3 s once at first play of a file). If QA sees a start delay on iPhone, set `SEG = 256 KiB` (constant). (c) After D1, R2 prelude/name clips in the Juz prefetch now succeed as blobs (today they fail CORS and stream): same path everyayah already uses, but QA must re-run the iPhone lock-screen Juz check.
- Rollback: `AUDIO_CACHE = false` (one line, deploy) restores today's exact behaviour; caches are harmless leftovers dropped at next VERSION bump.

### 3.4 Not built (explicit)
"Download Surah" / offline packs; "Clear saved audio" button (UX declined); caching video; caching `/media-cors/`; re-encoding; IndexedDB; any server or Supabase change; a page→SW message channel for "now playing".

## 4. Security and privacy
- Trust boundary: the SW only stores responses from an allow-list of hosts over HTTPS, with `credentials: "omit"`; no user data, no cookies, no auth headers in cached audio. Keys are public URLs. Supabase, `/api`, location and navigation rules are unchanged.
- D1 CORS rule must be **read-only and narrow**: AllowedOrigins `https://www.hudaguidance.com`, `https://hudaguidance.com`, the Vercel preview pattern if needed (Cloudflare R2 allows exact origins; list previews used by QA), AllowedMethods `GET, HEAD`, AllowedHeaders `Range`, ExposeHeaders `Content-Length, Content-Range, Accept-Ranges, Content-Type`, MaxAge 86400. No write methods.
- localStorage keys hold no personal data. Setting is not synced to the account.

## 5. Performance numbers
- Video: today 2-4 MB per Juz/Surah video open, Al-Fatihah master clip ~20 MB of which ~3 MB fetched while paused; under default on mobile/iPhone → **0 bytes**.
- Audio cache: 150 MB = about 160 Juz ayah clips at ~150 KB each plus ~100 MB of segments (~1.5 h of 128 kbps Surah audio). Index JSON ~150 entries/MB worth → < 60 KB. Each SW hit reads at most one 1 MiB segment into memory.
- Calls per screen: unchanged count of audio requests; video requests drop to 0 under stills.

## 6. Failure modes
| Case | Behaviour |
|---|---|
| Network lost mid-segment | Tee branch errors → nothing stored; element sees the same error it would today and the player's retry/offline message runs. |
| Partial write / quota | Length check before put; quota → trim + stop storing; playback unaffected. |
| SW restarted mid-play | Index re-read from cache (lazy, first request awaits it, < 50 ms); in-flight map lost → at worst one duplicate segment download. |
| Two tabs | Index is last-writer-wins; worst case a few MB over the limit until the next trim. Acceptable. |
| D1 not done | R2 audio (meanings, preludes, CBR streams) passes through uncached (today's behaviour); mp3quran/everyayah recitation still cached. QA reports the smaller saving. |
| Safari evicts storage (7-day no-use rule for Safari tabs; installed home-screen app exempt) | Cache rebuilt as users listen. |
| Range beyond end | 416 from cache path; network path forwards the host's answer. |
| Connection API missing / throws | Treated as unknown; no console error. |

## 7. Data-measurement method (S1; QA owns the numbers)
- Tool: Chrome DevTools on desktop (device toolbar Pixel 7), Network tab, "Preserve log", throttling "Fast 4G", **"Disable cache" off** (the SW must work). Requests the SW itself makes are listed with a gear icon and are included; SW-served ones show "(ServiceWorker)" and transfer 0.
- Mobile-data emulation: set `localStorage["huda:debug-net"] = "cellular"` (after build) — for "before" the setting does not exist, so before = today's behaviour on any connection.
- Reference session (stories S1): DevTools "Clear site data" → open home (cold) → open Al-Fatihah → open Al-Baqarah → play 10 ayahs with meanings on → replay the same 10 ayahs → stop. Then reload and repeat the replay only (shows cross-session cache).
- Record: total "transferred" from the status bar plus per-type sums (Media, Img, JS, Fetch, Other) via filter; export HAR for both runs into `office/requirements/REQ-006/` (not committed if > 5 MB; QA keeps the numbers in qa.md).
- "Before" = production `main` today; "After" = the PR preview with defaults. Same reciter (default), same ayahs, same machine, three runs each, report the median.
- Real-device sanity: Android Chrome on mobile data, Settings > Network > Data usage for Chrome before/after the session; iPhone Safari via Mac Web Inspector Network tab (stills, no video requests; replay shows SW).

## 8. Test plan
Automated (Vitest, existing setup if present; else plain node tests next to the file):
- `src/lib/dataSaver.test.ts`: pref parsing (missing, corrupt, each value); `connectionClass` table (no API, saveData, cellular, 2g, wifi, ethernet, type undefined, debug override, desktop rule); `useBackgroundVideo` decision table incl. reduced motion.
- `public/sw-audio.test` logic: put the pure helpers (`parseRange`, `buildRangeResponse` headers, `pickSegment`, `lruVictims`) in a plain function block at the top of sw.js and test them by evaluating sw.js in a fake `self` (or move them to `public/sw-audio.js` loaded via `importScripts`; developer's choice, keep one approach). Cases: `bytes=0-1`, `bytes=0-`, `bytes=500-`, beyond end (416), suffix range → passthrough, short body never stored, LRU keeps `recentUrls`, total <= 150 MB.
Manual / QA (qa.md): S2.1–S2.6 with debug override and a real Android on mobile data; S3.1–S3.5 on real iPhone Safari and home-screen app; S4 keyboard + VoiceOver; S5.1–S5.8 incl. airplane mode replay, DevTools "(ServiceWorker)" on replay, `Application > Cache Storage` size, quota fill (DevTools "Simulate custom storage quota" 20 MB); **iOS regression set: lock screen mid-Surah, Juz across ayahs with meanings on (single timeline), call interruption, seek, gapless ayah-to-ayah**; S6 REQ-001..005 smoke.

## 9. Implementation plan (numbered, with done checks)
Part A: **frontend-developer** (owns only these files)
1. `src/lib/dataSaver.ts` + `src/lib/dataSaver.test.ts`. Done: tests green, no `window` access at import time (SSR-safe).
2. `src/lib/i18n/home.ts` (or the file holding "Background"): new keys EN+TA from ux.md. Done: both languages render in Settings.
3. `src/components/home/SettingsPages.tsx`: Background video card per ux.md. Done: S4.1–S4.7 by hand; arrow keys; `aria-checked`.
4. `src/components/home/SurahCinematicBackground.tsx`, `JuzCinematicBackground.tsx`: `onFirstFrame`, `onVideoError`, Juz preload rule. Done: Wi-Fi behaviour identical, error callback fires on a bad URL.
5. `src/components/home/ImmersiveBackground.tsx`: pass-through props, image-branch fade. Done: no layout shift when swapping (S2.6).
6. `src/components/home/ImmersiveHomeClient.tsx`: `useBackgroundVideo`, `sceneMode`, overlay keeps `visualMode`, pill + status texts, override per page. Done: with `huda:debug-net=cellular` the Network tab shows 0 media/video requests on Surah and Juz pages; `unknown` shows the pill and one tap plays.
Part B: **backend-developer** (owns only `public/sw.js`, optional `public/sw-audio.js`, the sw test, and the D1 config note)
7. D1: write the exact R2 CORS JSON in the PR description; the owner (or whoever holds the Cloudflare login) applies it in the R2 bucket settings; verify with `curl -sI -H "Origin: https://www.hudaguidance.com" -H "Range: bytes=0-1" <r2 mp3>` shows `access-control-allow-origin` and `content-range`. Then set `R2_CORS = true`.
8. `public/sw.js`: AUDIO cache name in `CACHES`, constants (`AUDIO_CACHE`, `R2_CORS`, `AUDIO_MAX_BYTES = 150*1024*1024`, `WHOLE_MAX = 8 MB`, `SEG = 1 MiB`), `isAudioUrl`, `serveAudio`, index, `trimAudio`, new fetch-handler order, header comment updated ("Audio: cached up to 150 MB, oldest-used out; video: not touched"). VERSION unchanged. Done: helper tests green; DevTools replay shows "(ServiceWorker)" for audio; video still network-only; Record studio `/media-cors/` untouched.
Merge order: A and B are independent; either can merge first. QA runs after both are on one preview.

## 10. Decisions, rejected alternatives
- Stills via existing image mode (unmount video) — rejected: new still layer / `preload="none"` toggling (more code, still risks poster/metadata fetch).
- Segment cache in the SW — rejected: whole-file only (useless for Surah streams), IndexedDB (more code, no benefit over CacheStorage), Workbox (new dependency).
- SW answers only allow-listed CORS hosts and falls back to `fetch(event.request)` on any doubt — rejected: proxying opaque responses (quota blow-up, no range slicing).
- No AudioPlayerContext change — rejected: page→SW "now playing" message (touches the iOS hold code for a small gain; `recentUrls` covers it).
- R2 CORS rule (D1) — rejected: routing audio through `/media-cors` (uses Vercel bandwidth on the free tier and has the known range-cache poisoning history).
- VERSION not bumped — rejected: bump (would cost every user one re-download of pages and data).

## 11. Open questions (for owner-proxy; none block Part A)
- OQ1: desktop with unknown connection counts as Wi-Fi (recommended) or still + pill (strict requirement text)?
- OQ2 (D1): approve adding a read-only CORS rule to the R2 media bucket (free, reversible). The requirement lists "CDN changes" out of scope; this is a header rule, not a CDN change, but it touches Cloudflare settings. Without it, meaning audio is not saved on the device.
