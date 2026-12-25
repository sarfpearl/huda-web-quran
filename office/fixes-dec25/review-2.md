# Review 2: R2/R3 fixes, R4, R5, R1 data

**Verdict: CHANGES REQUESTED** (0 blockers, 3 should fix, 10 notes)

Scope: the uncommitted diff on `fixes-dec25`. Method: read the code; typecheck passes; lint has warnings only; read-only requests to the dev server on 3125 (robots, read pages, the inline script); ran the QA scripts' functions on the three timing files. Nothing was tested in a browser UI or on an iPhone: player and layout scenarios come from reading the code.

## Part 1: the five earlier items

| Item | Result |
|---|---|
| 1. Spinner on a stopped player | Fixed. The timer ignores a paused / ended element, and the final stops, system pauses and the `finishMeaning` catch clear it. |
| 2. Lock-screen clock runs while silent | Fixed for the lock screen. The new metadata rule breaks the in-app bar: **should fix 1**. |
| 3. Warm-up on Repeat / Shuffle | Fixed: `endModeRef` is checked before `warmedNextRef` is set. |
| 4. Recording background jerk | Fixed: drift correction is skipped while the page video is paused. |
| 5. Spinner baseline from the old Surah | Fixed: armed after `load()`; `settleIfMoving` also resets when time goes back. |
| `sw.js` note | Fixed: a rejected cache lookup counts as "no copy". |

**`onPause` clearing `isLoading`:** no conflict with the iOS hold found. The handlers never touch the hold element, `startHold` or `stopHold`. Planned pauses are filtered out: main paused for a meaning (`meaningRef`), Juz ayah handoff (`fromActive`, `ended`), main waiting under a prelude (`isPreludeRef`), prelude moving to its next clip (`el.paused`). At a Surah's end `pause` comes before `ended`, so the next Surah's timer is armed afterwards.

**`lockHeldRef`:** correct. It is set only when a position is really sent, and the first movement after a wait sends "running". See note 1.

## Should fix

### 1. The in-app bar loses the meanings' length until the MP3's metadata is in
`src/contexts/AudioPlayerContext.tsx`, `timelineNow()` (`recDur`, about line 2229), used by `timelineHere` (line 2412) and `CompactBayanPlayer.tsx:448-451`
- `timelineNow()` now returns null while the main element has `readyState` 0. It feeds the in-app bar as well as the lock screen. With null, the bar falls back to the recitation's own clock. Before this change it used the `duration` state, which already held the new Surah's nominal length on the prelude path.
- Scenario A, meaning audio on, slow network, a new Surah's announcement playing: the bar shows 0:40, then jumps to 1:20 when the metadata arrives.
- Scenario B, meaning audio on, the stream drops mid-Surah and `onError` reloads it: the bar jumps from, say, 5:00 of 10:00 to 2:30 of 5:00 and back. A drag in that moment lands on the wrong scale.
- The lock screen has a milder form: during the announcement it keeps the previous Surah's last time and length.
- Wanted: when the element has no metadata, use a length that belongs to the current track (`currentRef.current.durationSeconds` minus the trim, or the last real length kept with its track id). Return null only when neither exists. Never use the previous track's length.

### 2. The next run of `repair-timings.cjs` hides the cleared ayahs again
`scripts/qa/repair-timings.cjs:176-181`
- It skips only ayahs that still have `v.misaligned`; it does not know `misaligned-cleared`. I ran its detector on the changed files: it still flags Shatri 10:42, 10:43 and 17:48, 17:49, 17:50 (not Shuraim 57:7).
- Scenario: someone reruns the script for any reciter. Those five ayahs silently lose their word highlight again, with a second repairs entry beside the cleared one.
- Wanted: skip an ayah when `has("misaligned-cleared", m.ayah)` (the helper is already there, line 62).
- Other readers are fine: `sync-suite.cjs` only counts kinds, `fix-word-lead.cjs` skips these ayahs as before, and `verify-ayah-repairs.cjs` and `align-ayah-timings.py` match other kinds.

### 3. Urdu: the prayer list stays left to right inside a right-to-left sheet
`src/components/navigation/PrayerTimesSheet.tsx`, the `<ul className="px-3 pb-2">`
- The header and the settings below got `dir`; the list between them did not, and `ActionSheet` sets none.
- Scenario: app in Urdu, open Prayer times. Title and settings start on the right; prayer names sit on the left with times on the right.
- Wanted: the same `dir={isRtl(lang) ? "rtl" : undefined}` on the `<ul>`. Its rows use only flex and even padding, and the time already has `dir="ltr"`.

## Notes
1. **Lock-screen calls during a prelude:** the opening is always "held", so `settleIfMoving` sends the same position on every `timeupdate` (about 4 a second). Harmless as far as I know; push only when the state is no longer held.
2. **Main `onPause` has no `el.paused` check** (the prelude's has). The after-call kick does `pause()` then `play()`, so the late event clears a spinner and flashes Play. The flash is older than this change.
3. **Warm element on unmount** (`AudioPlayerContext.tsx`, lint warning): still not released, as in review 1.
4. **Comments load on every Surah change** (`QuranEngagement.tsx`, effect deps `[loadComments, kind, ref]`): the stream is the same for all Surahs and this is the heaviest query. It also runs in a hidden tab on auto-advance. Drop `kind, ref`. If the page opens offline, nothing loads the badge when the connection returns.
5. **View count offline:** a Surah change while offline shows "…" until the connection returns, because the call that set "Not available right now." no longer runs.
6. **`robots.ts`, blocked bots:** `/juz/*/read/` matches nothing, since Juz pages are `/juz/<n>/read` with no trailing slash. `/surah/<n>/read` also stays open to these bots, as the comment says. Remove the Juz line or drop its last slash.
7. **`robots.ts`, query strings:** shared links with `?utm_…` or `?fbclid=…` can no longer be crawled, so Google cannot see their canonical. Acceptable for the cost goal.
8. **Owner decision:** blocking GPTBot, ClaudeBot and CCBot from the per-language pages lowers how often AI tools learn from or cite them. The owner should know.
9. **Invalid read URLs:** the check stops the data reads, but a 404 on an ISR route may still be stored per path (not measured), so "never build duplicate ISR entries" in the comment may claim too much.
10. **`<html lang>` now takes all ten values:** with `tr`, CSS `uppercase` turns "i" into "İ", also in English names. On the website an Urdu user has `<html lang="ur">` over English text; `SiteShell` sets its own `lang`, but the toast sits outside it.

## Checked, no problem found
- **Inline script:** built only from constants, and the stored value is compared with a fixed list and never written as HTML, so no XSS path. Blocked `localStorage` is caught and the page stays `en`. `<html>` already has `suppressHydrationWarning`.
- **Code that reads `<html lang>`:** only `lib/site/notify.ts` (`=== "ta"`), plus `:lang(ta)` / `[lang="ta"]` CSS. No code expects only en / ta. English and Tamil get the same values as before, and `dir` is undefined for them.
- **`text-left` to `text-start`:** identical in left-to-right languages.
- **`usePolling`:** listeners and interval are removed on cleanup; closing the sheet stops comment polling; a Surah change or a return to the tab refreshes correctly.
- **Read page:** `/surah/1/read/ta` 200; `01`, `115`, `yaseen` and an unknown language 404. The sitemap and internal links use plain numbers. `/surah/01/read/ta` used to work, so an outside link in that form now gives 404; none exists in the repo. React `cache()` only shares work within one render and does not change `revalidate` or ISR.
- **Robots output:** valid; every group carries `/admin` and `/api`; Googlebot and Bingbot may read canonical read pages, and the longer query-string rule wins over the allow.
- **R1 data:** compared field by field with `main`: only the six `misaligned` fields removed and their six repairs entries renamed, with `detail` and `onsetSec` added. A re-run of the onset check on three of the six ayahs gave offsets within 0.04 s. The script writes only to `--json=FILE`.
- **Principles:** no new dependency, `VERSION` bumped once (v7), and the meaning-audio check is untouched. RTL is met once should fix 3 is done.

## Still to check on a real iPhone
The three checks in `review-r2-r3.md` stand. Add: meaning audio on, locked phone, one Surah into the next: the length shown during the announcement.
