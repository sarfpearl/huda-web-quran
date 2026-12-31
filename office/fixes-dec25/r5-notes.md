# R5 Notes — Keeping Vercel Hobby & Supabase Free Usage Low

Date: 2026-12-25
Scope: Part 1 (`src/components/home/QuranEngagement.tsx`), Part 2 (`src/app/surah/[surah]/read/[lang]/page.tsx`, `src/app/robots.ts`)

---

## Context checked first

- `docs/TODO.md:23-32`: Vercel paused team `hu-da-right-guidance` (Hobby) on 2026-12-16 over free limits. PRs `#340`–`#346` addressed:
  - `#340` / `#346`: skip docs-only production builds and preview builds.
  - `#341`: `prefetch={false}` on internal `<Link>`s (cut ISR reads from viewport prefetches — 1.2M of 1M on Hobby).
  - `#342`: app JSON data served from R2 instead of Vercel deployment.
  - `#343`: `/surah/[surah]/read/[lang]` (114 × 47 = 5,358 pages) switched from build-time prerender (~2.2 GB deploy storage) to on-demand ISR (`dynamicParams = true`, `revalidate = false`).
  - `#344`: recorder loads R2 media directly via CORS (cut Fast Origin Transfer).
  - `#345`: post-resume verification checklist in `docs/TODO.md`.
- `docs/REMINDERS.md:82`: reminders cron is ~43,200 Vercel function calls/month (Hobby limit: 1,000,000).
- `src/middleware.ts`: does not exist (confirmed via `ls src`).
- `public/sw.js`: already bumped `v6 -> v7` in this working tree (debounced SW trim + fetch timeouts), so it was not bumped again.

---

## Part 1 — Comments, Stats, and Likes Polling

### What the calls hit and where they mount

- All three loaders call **Supabase PostgREST directly** from the browser via `getSupabaseRpcClient()` (`src/lib/supabase/rpc.ts`) — **not** a Next.js `/api` route:
  - `loadComments` (`QuranEngagement.tsx:159-169`) → RPC `get_quran_comments` (`p_kind: "general"`, `p_ref: 0`, `p_limit: 50`, `p_viewer`). Heavy query: fetches top 50 top-level comments, all their visible replies, like counts, `liked` flags, and total count (`supabase/migrations/20260926150000_quran_comment_likes_replies.sql:52-79`).
  - `loadStats` (`QuranEngagement.tsx:171-184`) → RPC `get_quran_view_stats` (`p_kind`, `p_ref`). Returns `{ content: { kind, id, seconds, users, live }, site: { seconds, users, top_surah, top_surah_users, live } }` (`supabase/migrations/20260924130000_quran_views_comments.sql:125-158`). **Does NOT include a comments count.**
  - `loadLikes` (`QuranEngagement.tsx:186-194`) → RPC `get_quran_likes` (`p_viewer`, `p_kind`, `p_ref`).
- `useQuranEngagement()` is mounted in **one place**: `src/components/home/ImmersiveHomeClient.tsx:743`, which is rendered on:
  - `src/app/app/page.tsx:18`
  - `src/app/surah/[surah]/page.tsx:38`
  - `src/app/surah/[surah]/[ayah]/page.tsx:39`
  - `src/app/juz/[juz]/page.tsx:34`
- Impact target: Part 1 saves **Supabase RPC requests, database CPU, and Supabase egress** (free tier). It does not change Vercel function invocations directly.

### Changes made in `src/components/home/QuranEngagement.tsx`

- Constants:
  - `COMMENTS_POLL_MS`: `10_000` → `60_000` (60 s while open).
  - `STATS_POLL_MS`: `30_000` → `120_000` (120 s).
  - Added `VISIBLE_STALE_MS = 30_000` (tab-return refresh threshold).
- Generic `usePolling(fn, ms, { enabled?, minVisibleRefreshMs? })`:
  - Skips initial call, interval, and listeners when `enabled` is `false`.
  - Resets `lastRunRef` to `0` when freshly enabled or when `fn` changes (e.g. switching Surah/Juz).
  - Polls only when `document.visibilityState === "visible"` **and** `navigator.onLine !== false`.
  - On `visibilitychange` (becoming visible) and `online`, refreshes only if `lastRunRef.current === 0` or elapsed time `>= minVisibleRefreshMs` (30 s).
- Usage:
  - One-shot `useEffect` calls `loadComments()` once on mount / content change (`[loadComments, kind, ref]`, skipped when offline, no interval) so the badge shows the real count while closed.
  - `usePolling(loadComments, COMMENTS_POLL_MS, { enabled: composerOpen, minVisibleRefreshMs: VISIBLE_STALE_MS })`
  - `usePolling(loadStats, STATS_POLL_MS, { minVisibleRefreshMs: VISIBLE_STALE_MS })`
  - `usePolling(loadLikes, STATS_POLL_MS, { minVisibleRefreshMs: VISIBLE_STALE_MS })`
- Immediate refresh after mutations: `post()` (when not held), `remove()` (on success), and `toggleCommentLike()` (on success) call `loadComments()` immediately. (`remove()` calling `loadComments()` also keeps `commentsTotal` exact when cascading deletes remove replies.)

### Badge count note

- `get_quran_view_stats` does **not** return a comment count, and no other RPC in `supabase/migrations/` does.
- To prevent a regression where the badge showed `0` before opening the sheet, `loadComments()` now runs **once** on mount / content change (`+1` request per page load while closed, with no interval and no visibility refresh until opened).
- Optional future follow-up (SQL migration, owner decision): return `comments_total` inside `get_quran_view_stats` to eliminate even that 1 initial `get_quran_comments` request.

### Before / After Request Counts per Visitor-Hour

**Assumptions:**
- 1 active visitor on an app page where `useQuranEngagement` is mounted.
- Supabase is configured (`getSupabaseRpcClient() !== null`).
- Same Surah/Juz for the full hour (each track switch triggers +1 `loadStats` and +1 `loadLikes`, before and after).
- Steady-state = polling calls during 60 min (initial mount/open call noted in parentheses).
- No post/like/delete mutations during the baseline hour (each successful comment mutation adds +1 `loadComments` after our change).

| Scenario | Before `loadComments` | Before `loadStats` | Before `loadLikes` | **Before total** | After `loadComments` | After `loadStats` | After `loadLikes` | **After total** | Reduction |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **A. Visible, online, comments CLOSED (typical)** | 360 (361) | 120 (121) | 120 (121) | **600 (603)** | 0 (1) | 30 (31) | 30 (31) | **60 (63)** | **-89.6% (incl. mount)** / **-90.0% (steady)** |
| **B. Visible, online, comments open 5 min** | 360 (361) | 120 (121) | 120 (121) | **600 (603)** | 5 (7) | 30 (31) | 30 (31) | **65 (69)** | **-88.6% (incl. mount)** / **-89.2% (steady)** |
| **C. Visible, online, comments OPEN 60 min** | 360 (361) | 120 (121) | 120 (121) | **600 (603)** | 60 (62) | 30 (31) | 30 (31) | **120 (124)** | **-79.4% (incl. mount)** / **-80.0% (steady)** |
| **D. 6 quick tab returns (< 30 s away), closed** | +6 | +6 | +6 | **+18 extra** | 0 | 0 | 0 | **0 extra** | **-100%** |
| **E. Offline (`navigator.onLine === false`), visible** | 360 | 120 | 120 | **600 failed** | 0 | 0 | 0 | **0** | **-100%** |

At 100 concurrent active listeners (Scenario A):
- Before: **60,000 steady-state / 60,300 incl. mount Supabase RPCs / hour** (~1.44M / day if sustained).
- After: **6,000 steady-state / 6,300 incl. mount Supabase RPCs / hour** (~144K / day if sustained) — **~10× lower**.

---

## Part 2 — Bots on `/read/` Pages

### Current routing and sitemap inventory

- `src/middleware.ts`: **does not exist** (and we did NOT add one, because middleware runs on every request and adds edge invocations).
- `src/app/surah/[surah]/read/page.tsx`: `dynamicParams = false`, 114 static pages (Arabic/Tamil/English). Invalid params 404 from CDN without running a function.
- `src/app/juz/[juz]/read/page.tsx`: `dynamicParams = false`, 30 static pages. Invalid params 404 from CDN without running a function.
- `src/app/surah/[surah]/read/[lang]/page.tsx`: `dynamicParams = true`, `revalidate = false`, `generateStaticParams() { return []; }`. Built on first visit using R2 JSON (`src/lib/dataFile.ts`).
- `src/app/sitemap.ts` lists these `/read/` URLs:
  - `/juz/1/read` .. `/juz/30/read`: **30 URLs** (static, priority `0.7`)
  - `/surah/1/read` .. `/surah/114/read`: **114 URLs** (static, priority `0.8`)
  - `/surah/1/read/<lang>` .. `/surah/114/read/<lang>`: **114 × 47 = 5,358 URLs** (on-demand ISR, priority `0.7`)
  - Total `/read/` URLs in sitemap: **5,502 URLs** (plus `/`, static marketing/app pages, `/surah/<n>`, `/juz/<n>`, and 30 `/ayah/<slug>` pages).

### Bot cost analysis

| Hit type | Example | Before | After | Vercel Function / R2 cost |
|---|---|---|---|---|
| **1a. Valid surah + valid lang (first visit after deploy)** | `/surah/36/read/ml` | 1 function run + R2 fetches (`quran-verses/36.json`, `quran-translations/ml/36.json`, `quran-glyphs/36.json`, plus Surah 1 `bismillah`) → cached indefinitely (`revalidate = false`). | Same (unchanged). | **1 function run once per deploy**; max 5,358 runs/deploy for all valid pages. |
| **1b. Valid surah + valid lang (subsequent visits)** | `/surah/36/read/ml` | Served from ISR/CDN cache. | Same. | **0 function runs** (counts as ISR read / edge hit only). |
| **2a. Invalid lang or out-of-range surah** | `/surah/2/read/xx`, `/surah/999/read/ta`, `/surah/2/read/TA` | `resolve()` returned `null` before R2 fetches, calling `notFound()`. However, each **distinct** unknown path on `dynamicParams = true` invokes the serverless function (Next.js dynamic `notFound()` is not statically pre-built for arbitrary URLs). | Same fast fail (<1 ms, 0 R2 fetches), now checked via O(1) `SUPPORTED_READ_LANGS` Set + React `cache()` across `generateMetadata` & page render. | **0 R2 fetches**; still **1 function invocation per unique uncached invalid path** unless blocked at edge/WAF. |
| **2b. Leading-zero non-canonical surah** | `/surah/01/read/ta`, `/surah/0036/read/ml` | **Bug found:** `parseSurahLink()` uses `/^\d+$/`, so `01`, `001`, `0036` passed validation and built **duplicate full ISR entries** with R2 fetches. | Rejected immediately by `isCanonicalSurahParam` (`/^[1-9]\d*$/`) → `notFound()` with 0 R2 fetches and no duplicate ISR page cache entries. | **0 R2 fetches, no duplicate ISR cache storage.** |
| **3a. Query strings on `/read/`** | `/surah/36/read/ml?utm=x` | Page does not read `searchParams`, so Next.js ISR origin cache key ignores ordinary query params (though `_rsc` varies cache, mitigated by PR `#341`). Still wastes crawl budget / edge hits. | Disallowed in `robots.ts` (`/surah/*/read?*`, `/surah/*/read/*?*`, `/juz/*/read?*`, `/juz/*/read/*?*`) for `*`, `Googlebot`, and `Bingbot`. | **0 extra ISR origin entries** for normal query strings; reduced bot edge hits from well-behaved crawlers. |
| **3b. Trailing path junk** | `/surah/36/read/ml/extra` | Does not match `[lang]/page.tsx` route segment; served static `not-found` from CDN. | Same. | **0 function runs** (route miss). |

### Changes made

1. `src/app/surah/[surah]/read/[lang]/page.tsx`:
   - Added `SUPPORTED_READ_LANGS = new Set(READ_LANGUAGES.map((l) => l.id))` (all supported languages from `READ_LANGUAGES` only).
   - Added `isCanonicalSurahParam = (raw: string) => /^[1-9]\d*$/.test(raw)` to reject leading-zero duplicates (`01`, `0036`, etc.) before `parseSurahLink` or any R2 read.
   - Wrapped `resolveByParams(surah, lang)` in React `cache()` so `generateMetadata` and `SurahReadLanguagePage` validate once per request.
   - Kept `dynamicParams = true` and `revalidate = false` (changing to `dynamicParams = false` with `generateStaticParams = []` would 404 all 5,358 valid pages; populating `generateStaticParams` would bring back the ~2.2 GB deploy size from before PR `#343`).
2. `src/app/robots.ts`:
   - Disallowed query-string patterns on `/read/` pages: `/surah/*/read?*`, `/surah/*/read/*?*`, `/juz/*/read?*`, `/juz/*/read/*?*`.
   - Explicitly allowed `Googlebot` and `Bingbot` on canonical `/read/` paths while keeping `/admin`, `/api`, and query-string patterns disallowed.
   - Disallowed `/surah/*/read/` and `/juz/*/read/` (plus `/admin` and `/api` so RFC 9309 group override doesn't accidentally expose them) for: `GPTBot`, `CCBot`, `ClaudeBot`, `anthropic-ai`, `Bytespider`, `Amazonbot`, `AhrefsBot`, `SemrushBot`, `MJ12bot`, `DotBot`, `PetalBot`. Rest of the site remains allowed for them.
   - Note on `/juz/*/read/`: `/juz/1/read` (no trailing slash) does not prefix-match `/juz/*/read/`, so those 30 static pages remain reachable; only subpaths under `/juz/*/read/` match literally.

### Why we did NOT add `src/middleware.ts`

- Middleware runs on **every matched request** (even valid cached ISR pages and static hits if matched broadly), incurring Vercel **Edge Middleware invocations** and latency on legitimate users and cached crawls.
- For the remaining case (`robots.txt`-ignoring bots hammering random invalid paths like `/surah/2/read/rand123`), a **Vercel Firewall / WAF rule** (or Cloudflare rule if proxied, though DNS is currently DNS-only for `@`/`www` per `docs/TODO.md:201-208`) is strictly cheaper because Vercel Firewall denies traffic **before** invoking any Serverless Function or Middleware.

### Recommended Vercel Firewall rule (owner dashboard — not configured)

In Vercel Dashboard → Project → **Firewall → Configure → Custom Rules**:
1. **Block aggressive bots on `/read/` subpaths** (even if they ignore `robots.txt`):
   - If `Request Path` starts with `/surah/` AND contains `/read/` AND `User-Agent` matches any of `GPTBot|CCBot|ClaudeBot|anthropic-ai|Bytespider|Amazonbot|AhrefsBot|SemrushBot|MJ12bot|DotBot|PetalBot` → **Deny** (403).
2. **Optional — Block invalid `/surah/*/read/<lang>` shapes at edge** (prevents random junk 404s from hitting the function):
   - If `Request Path` matches `^/surah/(?!([1-9]|[1-9][0-9]|10[0-9]|11[0-4])/read/([a-z]{2})/?$)[^/]+/read/.+` → **Deny** (404/403).
   - Or simpler: enable **Bot Protection / Attack Challenge Mode** (free tier includes basic WAF custom rules on Hobby — check current Vercel Hobby rule quota before adding).
3. **Optional — Rate limit `/surah/*/read/*` per IP**: if a single IP requests > 30 uncached pages/min, challenge or deny (429).
