# REQ-007 — Code review (step 6)

PR #322, branch `feat/req-007-tap-to-try-tour` (bdc22605, base e97b938f). Reviewer: code-reviewer, 2026-12-13.

## Verdict: **APPROVED** (latest: commit c347bc3d, see the end)

First pass (bdc22605) was CHANGES REQUESTED for M1; fixed in 21e538d7. No Blocker or Major remains.

## What I verified myself
- `npx tsc --noEmit` clean. `node --test tests/tour/tour.test.mjs` 13/13 pass. ESLint on the changed files: 0 errors (4 warnings, all pre-existing lines).
- Merge risk: `git merge-tree` of this branch with `origin/main` (75ce1332, one commit ahead) **and** with REQ-006 PR #321 are both clean. The only ImmersiveHomeClient overlap is a one-call hook (`useTourRestore`) plus two 1-line storage guards; no conflict.
- **AudioPlayerContext:** only two early returns (`writePosition`, `persistLast`) behind `shouldPersistPlayback()`. Hold fix (`startHold`/`stopHold`) and the single timeline (`timeline`/`seekTimeline`) are untouched.
- **Taps through holes:** root `pointer-events:none`, blockers `auto`, card `auto`; holes only on TRY steps and never while closing; read-only steps and tips get one full-screen blocker (S8 holds). Real user taps, no synthetic clicks (iPhone gesture kept).
- **Gesture order:** `endTour()` runs `endTourStep → closeAllSheets → clearInert → endTourSession (restore + pause) → markDone → finishStage("tour")` all synchronously in the Skip/OK/Escape handler; `finish()` no longer delays `finishStage` behind `CLOSE_MS` (D7 fixed). T4 covers the pause-before-finishStage order. Last card has no wait in `advance`, so ArrowRight past the end is also synchronous.
- **No persistence during the tour:** meaning/tajweed toggles guarded by `isTourActive()`; positions and "continue listening" guarded unless audio was playing at begin (D6). Sheets inert, so reciter/language/script can't change. Reload mid-tour: `pagehide` bail ends the session without `markDone`.
- Owner decisions honoured: translation = sheet only with the approved EN/TA line (`TRANSLATION_DONE`); tajweed = panel only (`try: "expanded"`).

## Findings

### Major

**M1 — First-open Play try leaves the address, title and play position behind** (`src/lib/tour/useTourRestore.ts:72`, `src/components/home/ImmersiveHomeClient.tsx:1998-2011`)
Scenario (the main first-visit path): before the tour nothing is loaded (`player.current` null, snapshot `trackId` null). On the Play step the user taps Play; `hasPlayed` turns true, so `playingPath` replaces the URL with `/surah/1/<ayah>` and sets `document.title`. At Next/Skip/OK the restore pauses and sets `hasPlayed` back to false, but:
1. the URL and title are never put back (the effect only writes when `playingPath` is non-null). A reload mid-tour (S11.3) now arrives as a **deep link**: the tour is no longer offered automatically, only via the chip, and the landing is Surah 1 at that ayah instead of the greeting. A reload after the tour also opens on the tour's ayah.
2. no seek back happens because the ids differ (`null !== id`), so the player stays loaded on the tour's track, paused mid-way. The next Play resumes mid-ayah (skipping Isti'adhah) instead of starting where the user was before the tour. Fails S5.2 / S6.1 "same ayah as before" for the first-open case.
Fix: snapshot `location.pathname + search` and `document.title` at `begin`; on restore, if they changed, `history.replaceState` back and reset the title. For `trackId === null` at begin, put the player back to the start of the tour's track on the paused player (e.g. `cueBayan(track)` / seek to 0 so Play starts with the prelude again, the path design.md §3 named), and verify it does not start playback (design T9). Confidence: high on the URL part (traced in code), medium on the exact resume point (not run on a device).

### Minor

**m1 — Ayah-sequence tracks seek to the wrong ayah** (`src/lib/tour/useTourRestore.ts:41,72`)
The snapshot keeps only `trackId` and `time`, not the ayah index (design §3 had `index`). For a Juz or a per-ayah reciter the display track id stays the same while the clip changes, so after a tour Play that crosses an ayah, `seek(time)` lands at the old clip's time inside the new ayah. Only reachable from Settings › App tour with paused sequence audio. Fix: snapshot `player.ayahSequence?.index` and use `jumpToAyah(index, () => time)` on the paused player only if it does not start playback; otherwise skip the seek for sequences.

**m2 — Back-forward cache restore after `pagehide`** (`src/components/home/FirstVisitTour.tsx:734`)
`pagehide` ends the session, but if the page comes back from bfcache (`pageshow` with `persisted`) the tour UI is still on screen with no active session: toggles would be stored and step-end restores do nothing. Fix: on `pageshow` persisted, close the tour (or start a new session). Low likelihood.

**m3 — Sheet height cap applies during one-card tips too** (`FirstVisitTour.tsx:1540`)
`TOUR_CSS` (with the global `[data-action-sheet]` cap) is rendered for tips as well. A sheet opened while a tip is up gets 180 px shorter. Fix: render the cap only when `!tipRef.current`, or scope it with a class on `<html>` set while the tour session is active.

**m4 — Mixed-language card for non-Tamil languages** (`src/lib/i18n/tour.ts`)
Existing tour strings have ur/ml/hi/id/bn/tr; the 11 new ones are Tamil only, so an Urdu user sees an Urdu title with an English "Tap it" and confirmation. Allowed by requirement.md (falls back to English), so not blocking; worth a later translation pass.

### Nit
- `useTourRestore.ts` effect deps list `pendingSeek` (a ref): harmless, can be `[]`.
- Tour Play time is counted by the listen counter (`SurahListenCounter`). It is real listening, so acceptable; mention to QA so it is not reported as a leak.

## Developer deviations (decided)
- **Sheet cap 180 px instead of 140 px:** accepted. It keeps the sheet header visible under the docked card; QA to check on 360x640 that the prayer and reciter sheets still show their first rows.
- **Seek-back only on the same track, never during Isti'adhah:** accepted as a safety rule (a seek in the prelude restarts playback), but the null-track case must be handled as in M1.
- **Silent hold track playing after a failed local Play:** **pre-existing**, not introduced here. The PR does not touch hold code; outside the tour the hold already stops on its own after `HOLD_IDLE_MS` (AudioPlayerContext ~1726). The PR's restore now also calls `pause()` when `player.error` is set, which stops the hold in the tour case. No change requested; out of scope for REQ-007.

## Tests
Unit tests are meaningful for geometry and the session's sync order (T1-T4). There is no automated test for `useTourRestore` (snapshot/restore); M1 would have been caught by one. Suggest adding a small test with a fake player once M1 is fixed (optional; QA T9/T11 cover it manually).

## Next
Back to **frontend-developer**: fix M1 (and m1 if cheap), push to the same PR, then re-review of `useTourRestore.ts` only.

## Re-review, commit 21e538d7 (2026-12-13)

Checked: `node --test tests/tour/tour.test.mjs` 17/17 pass (4 new `planAudioRestore` cases), `tsc --noEmit` clean, ESLint clean on the tour files, `git merge-tree` clean against `origin/main` and against REQ-006 PR #321.

- **M1 fixed.** `useTourRestore.ts`: `begin` snapshots `pathname + search` and `document.title`; restore (step-end and end, when audio was not playing before) does `history.replaceState(history.state, "", path)` and resets the title. `playingPath` is null again once `hasPlayed` is false, so nothing writes it back. With no track before the tour, the paused player is re-cued from the start with `cueBayan` (`loadCurrent(..., false)`: no autoplay and no `persistLast`), so the next Play starts with the Isti'adhah again. `useBackToClose` pushes with the same URL, so the replace does not fight the sheets.
- **m1 fixed (safe way).** The snapshot keeps `seqIndex`; a seek only happens on the same clip; another clip is left alone instead of a wrong-ayah seek (`jumpToAyah` would start playback). Accepted.
- **m2 fixed.** `pageshow` with `persisted` and no active session unmounts the tour without marking it done.
- **m3 fixed.** The sheet cap is a separate `<style>` rendered only when `total > 1`, so not under one-card tips.
- **Nit fixed.** Effect deps are `[]` / the four player fields.
- **m4 (other languages show the new lines in English): does not block.** requirement.md and S10.1 say that languages without these strings fall back to English, and the owner approved only the EN/TA copy. Suggest a later translation pass (ur, ml, hi, id, bn, tr) as a separate small task.

New Minor (does not block):
- **m5 — Juz link + chip-started tour + Play with nothing loaded before** (`useTourRestore.ts`, `planAudioRestore` returns `cue`): `cueBayan` on a Juz display track is a normal load that cancels the per-ayah sequence, so the next Play may not resume as a Juz sequence. Rare path (tour only reachable by the chip on a Juz link). Fix: return `none` when `now.seqIndex !== null` and the snapshot had no track. Confidence: medium (not run). QA: try it once on `/juz/N`.

QA notes: T9 (iPhone first-open Play, then OK: paused, greeting back, address back to `/app`, next Play starts with Isti'adhah), T11 (reload mid-tour after Play: tour offered again, not a deep link), plus m5 above.

## Re-review, owner-feedback commits 35ea927b + 54afb77e (2026-12-13)

Verdict for these commits: **APPROVED** (no Blocker or Major). I checked them myself at 54afb77e: tour tests 19/19 pass, `tsc --noEmit` is clean, ESLint has 0 errors on the changed files, and `git merge-tree` is clean against `origin/main` and against REQ-006 PR #321 (ba10a4b5).

What changed and how it checks out:
1. **No location prompt.** The no-location prayer pill now has `data-tour-no-try="location"` (TimeLocationWidget.tsx:495), and it is only rendered when `!coords`. When the tour finds this marker, it cuts no hole and shows no "Tap it". It shows the "After the tour, tap here…" line and marks the card as a modal, so the step works like a read-only step. The geolocation call can no longer be reached from the tour. When location is granted, the pill has no marker and the prayer step stays a try step.
2. **Text only.** The lantern and halo move to the show-controls button while the controls are hidden. The line changes between "hidden" and "back". The reorder tick no longer jumps off a step whose control is hidden for now (FirstVisitTour.tsx ~783).
3. **Docking.** The card docks under the control's row and the lantern is hidden while a panel is open. The sheet cap now comes from `sheetTopFor` (holes.ts:82) instead of a fixed 180 px. `anySheet` also inerts and docks for a sheet that is not the step's own marker.
4. **Separate gradient ids per lantern** (FeedbackLantern.tsx, `useId`). This fixes duplicate SVG ids, which left a hidden first copy without its brass. It changes nothing for the feedback lantern outside the tour.

**URL guard** (ImmersiveHomeClient.tsx:2008, `if (isTourActive()) return;`):
- **Outside the tour: no change.** `isTourActive()` is false unless a session is running. Only the full tour starts a session (one-card tips do not), and every way out ends it: Skip, OK, Escape, unmount, pagehide, and the bfcache close. So the address and title still follow playback exactly as before.
- **Overlap with REQ-006 PR #321:** none. #321's ImmersiveHomeClient hunks are elsewhere (imports and ~2102 onward). It does not touch `playingPath`, `replaceState` or `hasPlayed`, and the merge is clean in both orders.
- It works with the M1 restore. Because the address never changes during the tour, the `/app` → `/surah/...` route change that remounted the home screen and restarted the tour cannot happen. The restore's replaceState is now just a safety net.

New Minor findings (none block the merge):
- **m6 — The address lags after a tour started from Settings while listening** (ImmersiveHomeClient.tsx:2006-2012). The effect depends only on `[playingPath]`. Ayah changes during the tour are skipped, and nothing re-runs the effect when the tour ends. The address stays on the pre-tour ayah until the next ayah begins, and a reload in that window lands a few ayahs back. It fixes itself on the next ayah. Suggested fix: add a `TOUR_SESSION_EVENT` `end` listener that re-applies `playingPathRef.current`, or put a counter bumped on tour end into the effect deps.
- **m7 — The popstate handler is not guarded** (ImmersiveHomeClient.tsx ~2016, `onPop`). When a sheet closes during the tour (useBackToClose → history.back), it can still `replaceState` to `playingPath`. Today this only runs while `hasPlayed` is true. On a first-visit `/app` tour, the restore resets `hasPlayed` before any sheet closes, so I found no path that remounts the home screen (confidence medium). For consistency, add the same `isTourActive()` early return there.
- **m8 — The docked card's top is not limited to the screen** (holes.ts `placeCard` dock branch). `y = r.y + r.h + HALO + 8` has no bottom clamp. If a sheet comes up on a step whose control is in the bottom half, the card can sit too low or off-screen. All sheet steps today have header controls, but `anySheet` can now dock any step, so this can happen in theory. Fix: `y = min(y, vh - cardH - EDGE)`.
- **m9 — No step fallback after a real layout change** (FirstVisitTour.tsx ~783). The early return keeps the tour on the current step even when its control is gone for good. For example, a resize from phone to desktop on the text-only step, whose button is `max-md:hidden`. Before this change the tour moved to the nearest step. Suggested fix: only hold the step when `triedRef.current` is true (text only tried).
- Nit: on desktop, the docked card is centred and can overlap the top of the right-hand browse/account slide-over. That panel cannot be tapped during the tour, so this only affects how it looks.
- m4 is unchanged: the new lines (including the three added here) are English and Tamil only. This does not block, as decided above.

QA, in addition to the earlier list: prayer step with location denied and with location granted (iPhone); text only hide, then show, then Next; each sheet step docks under the header row on 360x640 with the sheet's first rows visible; Settings › App tour while listening, then check the address bar after the tour (m6).

## Re-review, animation commits 02bece9e + e5ab73da (2026-12-13)

Verdict: **APPROVED** (no Blocker or Major). These two commits change only `FirstVisitTour.tsx`. At e5ab73da the tour tests pass 19/19, `tsc --noEmit` and ESLint are clean, and `git merge-tree` against `origin/main` is clean.

- **Correctness.** The ring, its thread and the pool of light are now drawn from the lantern's existing frame loop, using the same `move.t0`/`move.dur` and the same smootherstep curve. They can no longer drift apart. The ring is stored relative to the hook, so a sheet opening or a rect re-measure slides it with `GLIDE_MIN_S` and does not jump. Begin → first control: the old "line draws back" piece is skipped only when the next step has a control (`!hung && !rect && leaving`), so the line turns into the ring. Closing card: the ring returns to line shape, and when it arrives the card's own line takes over (`hangGroupRef` opacity). The holes and blockers still use the measured `rect`, not the animated ring, so taps are unaffected. The tap hand and the pulse are hidden by `[data-ring-moving]` until `u >= 1`. `toggleAttribute` with a force value is a no-op when nothing changes.
- **Reduce Motion.** The lantern (`u = 1`), the ring and the light all jump straight to their place, so they still stay together. `data-ring-moving` is cleared on the first frame, and the CSS reduce block turns off the halo, tap and swap animations. Correct.
- **Timers and frames after the tour.** No new `setTimeout` or `setInterval`. The only loop is the existing `requestAnimationFrame` effect, cancelled in its cleanup when `open` turns false. `unmountTour` empties the steps, so the loop stops at the end. Nothing keeps running.
- **Phone performance.** As before, the loop runs on every frame while the tour is open. Per frame it now also does one `JSON.stringify` of 7 numbers, writes 7 inline styles on the ring and sets 4 `--tx/--ty/--rx/--ry` properties on the root. When values do not change, browsers skip style work for an unchanged inline value, so a resting step costs about the same as before. During a move, the full-screen veil repaints every frame, but the old CSS `--tx` transition did the same. I expect no regression; QA should still watch for jank on a mid-range Android and an older iPhone (confidence medium, not profiled).

New Minor findings (do not block):
- **m10 — Ring and light state is not reset between tours** (`unmountTour`, FirstVisitTour.tsx ~720). `motion.current` is cleared, but `ringNow.current` and `lightNow.current` are not. A second tour in the same visit (Settings › App tour again, or a one-card tip after the tour) starts the ring and the light from where the last tour left them: the ring slides in from the old place and the light glides across the screen, instead of both appearing in place. This is only how it looks. Fix: also set `ringNow.current = null; lightNow.current = null; ringGoal.current = null;` in `unmountTour`.
- **m11 — Small per-frame work that could be skipped** (`stepRing`/`stepLight`/`drawRing`). When `u >= 1` and the key is unchanged, the loop could skip the style writes and the `JSON.stringify`. Optional; only if QA sees jank.

QA, in addition to the earlier list: Begin (the line curls into the ring and travels with the lantern to the clock), each step's glide (the ring stays on the lantern, and the tap hand and pulse only appear after it arrives), the closing card (the ring turns back into the line), Reduce Motion on (everything appears in place with no movement), and Settings › App tour twice in a row (m10).

## Re-review, commit c347bc3d (owner round 3 + design review D1-D7) (2026-12-13)

Verdict: **APPROVED** (no Blocker or Major). At c347bc3d: tour tests 26/26 pass, `tsc --noEmit` is clean, ESLint has 0 errors (2 warnings, both on lines that were already there), and `git merge-tree` is clean against `origin/main` and against REQ-006 PR #321 (ba10a4b5). #321's ImmersiveHomeClient changes are at ~2102 and later and do not touch the new block at ~2019-2045.

- **Bright panels (owner, decisions.md row 27).** The veil now has an evenodd `clip-path` hole over the opened panel (`veilHole`). Blockers are separate elements, so the panel is still untouchable (still inert and covered). `polygon(evenodd, …)` works in current Safari and Chrome.
- **Card never over a sheet.** On phones every bottom sheet docks the card, and the cap now also applies to the browse/account sheet on mobile (`sheetCapCss`, same media query as `useIsMobile`). On desktop, tall panels get the card beside them. The ring and lantern fade while a panel is open. The new tests cover D5-D7.
- **m10 fixed.** `unmountTour` now resets `ringGoal`, `ringNow`, `lightGoal` and `lightNow`.
- **Play = opening only (owner, decisions.md row 26).**
  - *It cannot fire outside the tour.* The auto-pause needs `isTourPlay()`, which means `active && tourPlay`. `markTourPlay()` only sets it while a session is active and audio was not playing at begin. `endTourSession` clears it, and so does the auto-pause itself. One-card tips never start a session. Normal listening is unaffected.
  - *Skip while it plays* (`keepAudio = isTourPlay() && playing`): the restore returns before touching audio. Settings are still put back and sheets still close, as required. `finishStage` is still synchronous in the tap. The address catches up through the new `end` listener (setTimeout 0, after `active` is false). That listener also fixes m6 for this path. After Skip, positions are stored again (`shouldPersistPlayback()` is true once the session ends), which is correct because the user chose to keep listening.
  - *Next / Back / OK after the auto-pause:* `tourPlay` is already cleared, so the full restore runs (pause, cue back, address back).
  - Effect order: `markTourPlay` runs in FirstVisitTour's effect, and as a child component its effect runs before the parent's auto-pause effect in the same commit, so the first playing render is seen.

New Minor findings (do not block):
- **m12 — Instant pause when there is no opening to play** (ImmersiveHomeClient.tsx ~2023, `openingDone`). For any surah other than Al-Fatihah, `openingDone` is true as soon as the prelude is not running. Scenario: Settings › App tour with a paused track already loaded (say Ya-Sin, ayah 5). Play in the tour resumes with no Isti'adhah, then the auto-pause stops it in the same commit. The user hears a blip or nothing, and the confirmation may still say "the recitation is playing". The first-open tour is not affected: it always starts on Al-Fatihah from the cue. Fix: when `markTourPlay` runs and the player is neither in the prelude nor at Al-Fatihah ayah 1, pause at the end of the current ayah instead (or do not auto-pause). Confidence: medium (traced in code, not run).
- **m13 — Al-Fatihah pauses just after ayah 2 has begun.** The rule fires on `currentVerse` changing to 2, so the first moment of ayah 2 can be heard. This only shows if the owner listens closely; if they do, the fix is to use the meaning-cue or ayah-end time of ayah 1.
- Earlier Minors m1-m9 and m11 are unchanged. m4 still does not block.

QA, in addition to the earlier list: on first open, Play in the tour gives the Isti'adhah + Bismillah and then pauses by itself; Skip during that playing keeps it playing with the address following it; Next after the auto-pause leaves the greeting and Al-Fatihah at the start; Settings › App tour with a paused Ya-Sin, then Play (m12); every opened sheet or panel shows at full brightness with the card not covering it (phone and desktop).

## Re-review 6 — commit b217e15f (diff against 5c5000a8)

**Verdict: APPROVED**

இந்த மாற்றம் iPhone-இல் உரிமையாளர் கண்ட மூன்று குறைகளையும் சரிசெய்கிறது. Play படியில் ஓதல் ஒலிக்கும்போது ஆயத் ஒளிர்கிறது. Tajweed panel முழுமையாகத் திறந்த பிறகே அதன் வட்ட மூலைகளுடன் ஒளிர்கிறது, அதனால் கருப்புப் பெட்டி இனி வராது. Reciter sheet-இல் search box இனி Word Sync மேல் ஏறுவதில்லை. Blocker அல்லது Major எதுவும் இல்லை.

Checked:
- `veilHole` now builds an SVG `path(evenodd, …)` with rounded holes. Radii are clamped to half the shortest side, and holes under 1px are skipped. Winding direction does not matter with evenodd. `clip-path: path()` works on iOS Safari 13.1+.
- `settled()` keeps the veil over a panel while it is still animating or carries `huda-corner-out` (the class exists in globals.css:1024). The new `animationstart` listener is added and removed in pairs, so the hole goes as soon as a panel starts to close.
- `verseLit` needs all of these: play step, tried, `playingNow`, `isTourPlay()`, a measured verse and not closing. Pausing turns it off. `setVerse(null)` runs on step reset.
- ActionSheet change: it only adds a `data-sticky-search` attribute, with no new style. The `position: relative` override lives only in `sheetCapCss`, and that is rendered only inside the tour portal when `total > 1`. Normal sheet use (reciter, topic and surah pickers) is unchanged.
- The diff does not touch the iOS audio hold (`keepAudio`/`isTourPlay`), `finishStage` or the no-persist rules.
- `tsc --noEmit` is clean in the PR worktree.

Minor / Nit (not blocking):
- m: FirstVisitTour.tsx `verseRect`. On every measure in the play step (400ms interval plus scroll and transition events), it walks every leaf under `[data-verse-stage]` and calls `getBoundingClientRect` and `checkVisibility` on each. This happens even before Play is tapped. A long tajweed ayah has hundreds of spans, which could make an older iPhone stutter. Fix: measure only when `tried && playingNow`, or measure the word container instead of each leaf.
- m: The panel and the verse share one evenodd path. If they ever overlap (for example a sheet opened during the play step), the overlap is filled dark again. This is unlikely in the current steps. Fix: keep only one hole, or drop the verse when a panel is lit.
- Nit: `cornerRadii` reads `%` radii as px (`"50%"` becomes 50px). No current panel uses % radii.
- Nit: The worktree has an uncommitted `tsconfig.json` change (it adds `.next-req007` types). Do not commit it.

---

## Re-review 7 — commit 39893cf6 (diff against b217e15f)

**Verdict: APPROVED**

சுருக்கம்: "எழுத்து மட்டும்" தட்டியதும் இருட்டு விலகுகிறது; தேடல் / ஓதுபவர் பட்டியல் திறக்கும்போதும் மூடும்போதும் அட்டையும் விளக்கும் மெதுவாக நகர்கின்றன. Blocker, Major எதுவும் இல்லை.

Checked:
- Only `src/components/home/FirstVisitTour.tsx` changed. `tsconfig.json` is modified in the worktree but **not committed** (keep it out of the PR).
- `tsc --noEmit` and `eslint` on the file: clean.
- No new timers, listeners or rAF loops; `dockSeen` is a ref updated during render (idempotent, StrictMode-safe). Existing measure/follow cleanup unchanged.
- iOS audio hold, `finishStage`, no-persist and ring+lantern logic untouched (diff is render classes, CSS and the dock/lit calculation only). The `draw()` loop still sets the outer lantern opacity for hung mode; the new inner `.huda-tour-lantern` opacity multiplies with it, so no conflict.
- Reduced motion: `.huda-tour-card-dock`, `.huda-tour-lantern`, `.huda-tour-veil` added to the `transition: none` list.
- Removed `.huda-tour-veil-lit` has no remaining user.

Findings:
- **Minor** — FirstVisitTour.tsx:1545-1546. If a sheet closes in the same render as a step change (dock flips while `index` changes), `dockSeen.step` gets the new index, so `docking` is true and the card takes the fast 0.28s dock glide, not the 0.7s step glide with 0.25s delay; the card can land before the lantern on that one step move. Fix (optional): only set `docking` when the flip happened on an unchanged step (store the previous index and compare before updating). Low impact.
- **Nit** — FirstVisitTour.tsx:1018-1019. `pinned` treats `bottom: 0px` only; a sheet using `bottom: env(safe-area-inset-bottom)` would fall back to the old geometry test (the earlier behaviour, so no regression).
- **Nit** — no automated test covers the veil-clear or dock-glide; visual-only, accept with a phone check in QA (Text only → picture clear; open/close search and reciter sheet → no jump, lantern fades out/in).

---

## Re-review 8 — commit 212830c7 (against 1405c4b0); clip added in 0b1dc63e

**Verdict: APPROVED**

சுருக்கம்: சுற்றுலாவின் Play படியில் இப்போது ஒரு சிறிய "அஸ்ஸலாமு அலைக்கும்" ஒலி மட்டும் ஒலிக்கிறது, அது ஒலிக்கும்போது வரவேற்பு வாசகம் ஒளிர்கிறது. கடைசி OK-க்குப் பிறகு சிறிய player பெரிய player ஆக விரிகிறது. Blocker, Major எதுவும் இல்லை.

Checked (tsc --noEmit and eslint clean on the branch worktree; no unit-test runner in this repo):
- **Separate element, no fight with the player:** `src/lib/tour/clip.ts` owns one module-level `Audio`; the tap handler (`FirstVisitTour.tsx:~960`) calls `playTourClip()` synchronously inside the capture-phase click, with `preventDefault/stopPropagation`, so `playBayan` is never called and the main player, its prelude, timeline and the iOS hold (`AudioPlayerContext` `startHold/stopHold`) are untouched. The clip only plays when the player is idle (`!isPlaying && !isLoading`), so no overlap with the recitation or hold; the call-interruption code only touches the player's own elements.
- **Cleanup:** the subscriber is removed on unmount (`useEffect(() => onTourClip(setClipOn), [])`); `clipTriedRef` resets in `resetTry` (Back/Next); the lit greeting needs `step.try === "play" && clipOn && !closing`, so it goes dark on Back/Next/Skip/finish. The clip itself plays on to its end (about 1–2 s) on Skip, Back, Next and finish, as asked; the one reused element is not a leak.
- **Missing or broken mp3:** the `error` listener plus `play().catch` both reset `on` to false, so nothing lights and nothing throws. The file is now committed (`public/audio/tour/salam.mp3`, 6 KB, 0b1dc63e).
- **Expand after OK:** `finish` sends `TOUR_EXPAND_PLAYER_EVENT` after `CLOSE_MS` or 150 ms. `CompactBayanPlayer` `onExpand` clears the pending 1 s reopen and `tourCollapsedRef`, so it can't toggle twice whichever of the two events comes first. Phone landscape still refuses (inside `toggleCollapsed`). Escape/Skip use `endTour`, not `finish`, so they don't expand.
- **finishStage still synchronous:** `endTour` is unchanged (`endTourStep → closeAllSheets → endTourSession → markDone → finishStage`, all inside the tap); the expand timer runs only afterwards.
- **Nothing persisted:** clip.ts has no storage; `toggleCollapsed(false)` with `remember=true` only sets in-memory refs (`userExpandedRef`), and the parent `setPlayerCollapsed` is plain React state.
- **Non-tour playback unchanged:** the click handler returns early unless a tour step with `try` is on its target; `isTourPlay()` is now never true (because `markTourPlay` is no longer called), so the opening-pause effect in `ImmersiveHomeClient` and the `keepAudio` branch can't run.

### Minor
1. **`FirstVisitTour.tsx:~849`, `ImmersiveHomeClient.tsx:~2020-2045`, `session.ts:57-70`: dead code.** `markTourPlay` has no callers, so `isTourPlay`, `clearTourPlay`, `openingPause` and `keepAudio` can never be true. Today this is harmless, but a later change could bring it back by mistake. Fix: remove them in a follow-up cleanup.
2. **`FirstVisitTour.tsx:~965`: the tap counts even when the clip fails.** `clipTriedRef = true` is set before `play()` resolves. If the mp3 fails to load (offline first visit, or a 404), the user still sees "That's it - this is how playback starts" with no sound. This is acceptable as a graceful fallback, and the file is cached with the app. Fix if wanted: set the "tried" flag only on the `playing` event.
3. **`FirstVisitTour.tsx:~963`: Play tapped while the player `isLoading`.** The tap goes through to the real recitation. It no longer stops by itself after the opening (because `markTourPlay` was removed), but Next/Skip pause it (`keepAudio` false). This is rare and not harmful.

### Nit
- The `finish` expand timeout isn't cleared on unmount. If the user leaves the page within 3.5 s, the event fires with no listener, which is harmless.
- `verse`/`verseLit`/`setVerse` now describe the greeting box. Renaming them would make the code read better.

---

## Re-review 9 — commits e03bceb6, 7d8f91e3 (diff 0b1dc63e..7d8f91e3)

**Verdict: APPROVED**

சுருக்கம்: மூன்று மாற்றங்களும் சரியாக உள்ளன. பெரிய பிழை (Blocker/Major) எதுவும் இல்லை. கீழே உள்ள Minor குறிப்புகள் அடுத்த முறை சரிசெய்யலாம்.

Checked:
- **Card clear of the lit greeting (D9):** `over()` now tests x and y with a 24 px margin; order below → above → beside (wide screens) → compact card below. `clipCompactRef` resets as soon as the clip stops (`!verseLit`), so the full card returns. `popNow` now includes `verseLit`, so the card fades rather than glides across the greeting.
- **⏸ during the clip:** `CompactBayanPlayer` subscribes through `onTourClip` (returns its unsubscribe, so it cleans up on unmount). It only changes the icon: `isPlaying || tourClipOn`. The player state, `toggle`, audio hold and timeline are untouched. Tapping ⏸ in the tour's capture handler calls `stopTourClip()` (it pauses the tour's own `<audio>` only). `clipTriedRef` stays true, so the step still counts as tried.
- **Re-count at 2 s:** the second `setTimeout(reorder, 2000)` is cleared in the same cleanup as the 900 ms one. `reorder` keeps the current step (`indexOf`) and does nothing if that step is gone or a tip is showing.
- **Session flag:** `endedThisVisit` lives in module memory only. Nothing is written to storage (no-persist holds), so a fresh app open keeps the old rule. It is set only when a real session ends (`active` guard). `finishStage` and the onboarding order are untouched. The 7 s Surah/Juz open is skipped only when the flag is set.
- Tests: `node --test tests/tour/*.test.mjs` gives 28 pass, 0 fail. The new P4 test would fail without the change (the function didn't exist). `tsc --noEmit` and eslint on the touched files are clean.

### Minor
1. **src/components/home/CompactBayanPlayer.tsx:174 / 814, 1141: the ⏸ can outlive the tour.** The clip plays on to its end when the tour is skipped mid-clip (clip.ts design). For those 1–2 s the real Play button still shows ⏸. A tap then reaches the player (the tour's capture handler is gone), so the recitation starts on top of the clip while the user expected "stop". Fix: show ⏸ only while `isTourActive()`, or call `stopTourClip()` from the player's own toggle. Low impact: the window is short.
2. **src/components/home/FirstVisitTour.tsx:1608–1613: the compact fallback is not bounds-checked.** It sets `cardY = under` without checking `under + compactH <= bottomLimit`. On a very short landscape phone the compact card could reach the lantern or the bottom edge. Fix: clamp to `bottomLimit - cardH` after the compact height is measured (the next render already uses the smaller `cardH`). Confidence medium: it needs a short viewport to show.
3. **FirstVisitTour.tsx:1603–1606: beside placement moves `cardX` but not `hook`.** The lantern string may now run sideways to a card beside the greeting. This is visual only; worth a look in design review on a wide screen.
4. **session.ts:57: the flag lasts for the whole page load,** not only "right after" the tour. If the user navigates in the app and comes back to home (the client remounts), the 7 s sheet still stays shut. This fits "later app opens unchanged". Just noting it.

---

## Re-review 10 — commits 0948f435, a4f19f30, fc7da452 (diff 7d8f91e3..fc7da452)

**Verdict: APPROVED**

சுருக்கம்: card இப்போது உண்மையில் நகரும்போது மட்டுமே மங்கி மீண்டும் தோன்றுகிறது; பெரிய திரையிலும் சிறிய card வாழ்த்துக்குக் கீழே, விளக்கு, வளையத்துடன் ஒரே கோட்டில் நிற்கிறது. பழைய விதிகள் எதுவும் உடையவில்லை. Blocker/Major இல்லை.

Checked:
- **0948f435, fc7da452:** only `public/audio/tour/salam.mp3` changes (valid MP3, 24 kHz mono 64 kbps, 9.4 KB). Same path, so no code change is needed.
- **D10 (no beside placement):** the `sides` branch is gone. The order is now below, then above, then the compact card below. `cardX` stays centred, so the card, lantern and ring stay in line (this matches the design-review expectation at 1280: 399 + 142 = 541, under the lantern top at 582). `clipCompactRef` reset on `!verseLit` is unchanged.
- **D11 (fade only on a real move):** the `popSeen`/`hopping` block now runs after placement. On a `popNow` flip it records `moved` (x or y shifted by more than 1 px, or compact changed) against `lastCardAt`, which is written every render. `hopping` needs `moved`. If the card stays put, there is no hop and no flicker, and later shifts glide as before. Tajweed popovers (D8) still fade, because the card moves away from the popover in the same render that `panel` appears (`popNow` comes from `panel`, so the panel rect is known in that render). The `step === index` and 700 ms guards are kept. `docking` is still computed before it is used.
- **No regression:** the diff touches only `FirstVisitTour.tsx` placement. The audio hold, timeline, `finishStage`, onboarding order, `endedThisVisit` (memory only, no storage write), `CompactBayanPlayer` and `ImmersiveHomeClient` are all unchanged since Re-review 9.
- Tests: `node --test tests/tour/*.test.mjs` gives 28 pass, 0 fail. `tsc --noEmit` is clean (apart from a stale `.next-req007` include in the worktree tsconfig, which is unrelated). eslint on the file is clean.

### Minor
1. **FirstVisitTour.tsx:1629-1634: `moved` is judged in the flip render only.** If the Play button's rect changes one render later (for example, the player row reflows once playback starts, which is the 35 px shift at 390 that design review measured), the card glides that distance with no fade. That is what D11 asks for, but it relies on the rect arriving in a later render. If it ever arrives in the same render, the card fades again at 390/768. Confidence medium: design review should re-measure at 390/768.
2. **Re-review 9 Minor 2 still stands:** the compact fallback `cardY = under` is not clamped to `bottomLimit - cardH`. With the beside option gone, more wide-but-short screens now reach this path. Suggested fix: `cardY = Math.min(under, bottomLimit - compactH)`, or accept a small overlap on very short landscape screens.
3. **Re-review 9 Minor 1 (⏸ can outlive a skipped tour) is still open.** It is unchanged and low impact.

---

## Re-review 11 — commit b2d8d305 (diff fc7da452..b2d8d305)

**Verdict: APPROVED**

சுருக்கம்: 1024-இல் ஒலி முடிந்ததும் card இப்போது ஒரேயடியாகத் தாவாமல், புதிய இடத்தில் மீண்டும் மங்கித் தோன்றும். பழைய விதிகள் எதுவும் உடையவில்லை. Blocker/Major இல்லை.

Checked:
- **D12 path:** at the clip end `verseLit` goes false, so `popNow` flips and `compact` goes from true to false. That makes `moved` true and the hop starts. The card's full height is measured one render later, so `p.card.y` moves the card up about 62 px. That render now takes the new `else if` (same step, `moved`, under 700 ms, x/y shift > 1 px). It bumps `n` and resets `at`. The class switches `hop` ↔ `hop2`, and because the animation name changes, the browser restarts the opacity 0→1 fade at the new place. `transition: none` stays, so the card never glides or jumps while it is visible.
- **Timer cleanup:** no new timer, listener or effect. All the state is in the existing `popSeen` ref, which is changed during render like before. Under StrictMode's double render, the second pass sees `lastCardAt` already updated, so it does not restart the fade twice.
- **No regression:** D11 still holds. A flip with no move gives no hop, and the new branch needs `popSeen.moved`, so a card that stays put never fades. D8 (Tajweed popovers) gains the same restart when the panel rect settles late. Reduced motion turns off both `hop` and `hop2`. Placement, `clipCompactRef`, the audio hold, the timeline, `finishStage`, `endedThisVisit` and the player are untouched.
- Tests: `node --test tests/tour/*.test.mjs` gives 28 pass, 0 fail. `tsc --noEmit` and eslint on the file are clean.

### Minor
1. **FirstVisitTour.tsx:1633-1641: a late second move makes the card blink.** The fade lasts 0.24 s, but the window is 700 ms. If the size change lands between 240 and 700 ms, the card is already fully visible, then drops to opacity 0 and fades in again. That is better than a jump, but it is a visible blink. Each restart also resets `at`, so moves that keep coming (a window resize during that time) keep the card faded. Suggested fix: restart the fade only while the first fade is still running (`now - at < 240`); after that, let it glide. Confidence medium. Design review should re-measure 1024 frame by frame and check 390/768 (where the 35 px player reflow arrives a render later).
2. **The Re-review 9/10 Minors are still open:** the compact fallback is not clamped to `bottomLimit - cardH`, and ⏸ can outlive a skipped tour. Both are unchanged and low impact.

---

## Re-review 12 — commits b5a819c6, d9e735be (diff b2d8d305..d9e735be)

**Verdict: CHANGES REQUESTED** (one Major)

சுருக்கம்: பெரிய திரையில் card இப்போது அசையாமல் நின்று 0.3 வினாடியில் அடுத்த இடத்துக்கு நகர்கிறது; 17 படிகளும் இனி தொலையாது; 4 வினாடி மூடல் சுற்றுலாவின் போது மட்டுமே. ஆனால் கணினியில் "Reciter" படியில் பட்டியல் 4 வினாடியில் தானாக மூடிய பிறகு, card "Tap it" நிலைக்குத் திரும்பாமல், மூடிய பட்டியலைப் பற்றியே பேசிக்கொண்டிருக்கும். அதைச் சரிசெய்ய வேண்டும்.

Checked:
- **4 s only during the tour:** `useAutoCloseIdle` reads `isTourActive()` each time it arms. `active` is set only by `beginTourSession` (FirstVisitTour.tsx:534) and cleared by `endTourSession` (875 finish/skip, 908 unmount). Outside the tour, every caller keeps its 16 s. `noAutoClose` sheets (RecordStudio, Feedback) are unaffected. The effect deps and the listener/timer cleanup are unchanged and correct. Each re-arm re-reads the flag, so a panel left open past the tour's end goes back to 16 s on the next activity.
- **Reset on idle close (sheet steps):** `panelSeenRef` is set when a panel is seen, and cleared in `resetTry`. The reset branch is guarded by `!pendingGo.current`. `advance` sets `pendingGo` synchronously after `closeAllSheets()`, before the panel watcher runs, so Next/Back never trip the reset. `endingRef` guards Skip/finish. `clearInert`/`resetTry` are stable callbacks, so adding them to deps does not re-run the effect.
- **Card holds after a panel tap (desktop):** `advance` skips `resetTry` when a panel was open. The step-change layout effect (956) still resets on the new step. The 220 ms wait keeps `pendingGo` set the whole time. `placeCard` on a wide screen with a docked sheet keeps the undocked spot when it clears the sheet plus the gap and is not compact. Otherwise it falls back to the old dock path. Phones (`narrow`) are unchanged in the dock branch. Popover avoidance now pushes the card only when the panel is actually in the way, and `fits` tests ring and panel separately. That is stricter, not looser.
- **0.3 s glide:** the lantern uses `innerWidth >= 768`, and the CSS media query is 768 px too. The reduced-motion block (line 2073) comes later with equal specificity, so it still wins. `-dock`/`-hop`/`-hop2` have higher specificity and keep their own timings.
- **keepSteps:** pure and generic. It keeps the order on screen and puts each step that is out of sight back after the step that came before it. No duplicates (the `includes` guard). The first and last steps are kept. A step that is truly gone is still skipped by `go`. Both reorder paths (800, 931) use it. `start()` still builds from what is on screen, so a second tour starts fresh.
- **No regression:** the audio hold, the clip timeline, `finishStage`, `endedThisVisit` (memory only, no storage write), the onboarding order and the player are untouched in this diff.
- Tests: `node --test tests/tour/*.test.mjs` gives 32 pass, 0 fail (4 new O1 tests for keepSteps). `tsc --noEmit` and eslint on the 4 changed files are clean.

### Major
1. **FirstVisitTour.tsx:1059: the idle-close reset covers only `try === "sheet"`, but the Reciter step (`try: "expanded"`) opens an idle-closing panel too.** On desktop, `ReciterPickerModal` (ReciterPickerModal.tsx:58, `useAutoCloseIdle(isOpen && !isMobile, …)`, `data-tour-sheet="reciter"`) now closes after 4 s during the tour. `triedRef` stays true, so the card keeps saying "That's it - choose any voice here" and the ring stays in the done state, with no panel open. The criterion "when a panel auto-closes, the step resets to Tap it" fails on this step, and the shorter 16→4 s wait makes it 4× more likely. The Tajweed popover (also `expanded`, with its own auto-hide in ImmersiveHeader.tsx:128) has the same gap. **Fix:** widen the condition to `(step.try === "sheet" || step.try === "expanded")`. `panelSeenRef` and the `pendingGo`/`endingRef` guards already make this safe. Add the Reciter case to the design re-check at 1280. Confidence: high for Reciter on desktop.

### Minor
1. **FirstVisitTour.tsx:1056-1062: a close by the user (the panel's own X or a backdrop tap) also resets the step,** not only the idle close. They cannot be told apart here. This is probably fine (the step offers "Tap it" again), but it differs from the old "tried stays" behaviour. Note it for QA.
2. **Earlier Minors are still open** (compact fallback not clamped; ⏸ can outlive a skipped tour; the late-move blink from Re-review 11). They are unchanged.

---

## Re-review 13 — commit f8485731 (diff d9e735be..f8485731)

**Verdict: APPROVED**

சுருக்கம்: கணினியில் Reciter, Tajweed பட்டியல்கள் சுற்றுலாவின் போது 4 வினாடியில் தானாக மூடினால், card இப்போது மீண்டும் "Tap it" நிலைக்குத் திரும்பும். Re-review 12-இன் Major சரியாகிவிட்டது. Blocker/Major இல்லை.

Checked:
- **Fix:** FirstVisitTour.tsx:1058 now uses `restartsOnClose(step.try)` (order.ts:33). It is true for `"sheet"` and `"expanded"` only, so the steps that open a closing panel (prayer, translation, tajweed, reciter, browse, account) all start over. `play` and `text-only` do not, which is correct: they have no panel.
- **Expanded steps reach the branch:** Reciter (`ReciterPickerModal.tsx:370`) and Tajweed (`ImmersiveHeader.tsx:419`) both carry `data-tour-sheet` with their step target. So `openedPanel` finds them, `panelSeenRef` is set while they are open, and the else branch runs once they close. After the close, `aria-expanded` is false and `clickedRef` is cleared by `resetTry`, so `check()` does not set the step back to tried on its own.
- **Guards still hold:** `advance` counts an `expanded` step with `triedRef` as `hadPanel` and sets `pendingGo` before the watcher runs, so Next/Back do not trigger the reset. `endingRef` covers Skip/finish.
- **Test O2:** it checks all four try kinds plus `undefined`. Without the commit it fails, because the export is missing. It tests the helper, not the effect wiring, but the wiring is a one-token change, so that is acceptable.
- `node --test tests/tour/*.test.mjs` gives 33 pass, 0 fail. `tsc --noEmit` and eslint on the changed files are clean.

### Minor
1. Still open from earlier rounds: a close by the user (X or backdrop) also resets the step (Re-review 12 Minor 1, now on Reciter/Tajweed too); the compact fallback is not clamped; ⏸ can outlive a skipped tour; the late-move blink (Re-review 11). All are low impact. Design review should re-check Reciter at 1280 after the 4 s close.

---

## Re-review 14 — commit 8dfc7ace (diff f8485731..8dfc7ace; c409212b adds only the 10 tagline mp3s)

**Verdict: APPROVED** (no Blocker or Major)

சுருக்கம்: கணினி/டேப்லெட்டில் பட்டியல் திறக்கும் இடத்தை முன்பே விலக்கி card வைக்கப்படுகிறது, அதனால் தட்டியதும் அது அசையாது. Next அழுத்தியதும் card உடனே அடுத்த இடத்துக்கு நகரும். Play முடிந்ததும் ஒரே ஒரு மங்கல் மட்டும் வரும். "அஸ்ஸலாமு அலைக்கும்" முடிந்ததும் பயனரின் மொழியில் tagline ஒலிக்கும், அந்த வரி ஒளிரும், ⏸ இரண்டையும் நிறுத்தும்.

Checked:
- **D13:** `expectedPanel` (panels.ts) gives the panel box before the tap. A panel seen once at this size wins, otherwise the measured desktop layout is used (tajweed from 700 px; reciter/browse/account from 1024 px). `placeCard` now tries the no-panel spot first, then beside the panel, and only after that pushes past it. `heldRef` freezes the card at its spot from before the tap while `cardStays` holds. Phones (`narrowNow`) always move. The sheet cap on tablet/desktop starts under the card, so a docked sheet does not cover it. The map is in memory only (no storage).
- **D14:** on wide screens, `advance` waits 0 ms with a panel open, and `go` runs in the same frame. The old step's panel is ignored, because `openPanel.of` must equal `step.target` and `own` needs this step's own click. `dockSeen` gives -1 on a step change, so the normal glide is used. Phones keep the 220 ms wait plus the `pendingGo` hold. The Re-review 13 idle-close reset is still safe: `panelSeenRef` is cleared by the step-change reset, so the new step does not trip it.
- **D15:** a `useLayoutEffect` measures the card before paint when its content changes. The 400 ms measure no longer causes a second move.
- **Tagline:** `ended` with part `salam` chains `playFrom(el, tagline)` on the same element. iOS allows this because the element was already unlocked by the tap, and no new element is created. The spec fires `pause` (with `ended` true) before `ended`, and the `!el.ended` guard skips that pause, so the chain is not cut. ⏸ calls `stopTourClip`, which sets the part to null and then pauses. A pending play promise rejects with AbortError and lands at null, which is harmless. All 10 UI languages have files (they match `UI_LANGS`), and unknown or regional codes map to English. `clipPart` feeds `litBox`: the salam lines are lit, then the tagline line. With no tagline element, the whole greeting is lit.
- **Skip / Back / unmount:** the clip is still not stopped there, as designed in earlier rounds ("plays on to its end"). The sequence is now about 2× longer (see Minor 3). Subscriptions are removed on unmount.
- **Untouched:** the player, its audio hold and timeline, `finishStage`, `endedThisVisit`, normal playback (CompactBayanPlayer only reads `onTourClip`). No storage writes were added.
- `node --test tests/tour/*.test.mjs` gives 46 pass, 0 fail (new: D13 placement per target/size, remember/phone, tagline language, sequence + pause). `tsc --noEmit` is clean. eslint has 0 errors (1 old warning in CenterVerseDisplay.tsx:706, not in this diff).

### Minor
1. **clip.ts:50 (`playFrom`): a stale play-promise rejection can clear the state while the English fallback plays.** Scenario: a tagline file is missing (404). The `error` handler starts English, then the tagline's own `play()` promise rejects (NotSupportedError), and its `.catch` sets the part to null. English keeps playing, but ⏸ and the highlight go away, and a tap restarts the greeting. This cannot happen today because all 10 files exist, but it can after a bad deploy. **Fix:** keep a counter (`const g = ++gen` in `playFrom`) and call `setPart(null)` only when `g === gen`. Confidence: medium (it depends on the browser's event order).
2. **FirstVisitTour.tsx:1644 (`popNow`): popovers no longer trigger the fade (D8).** If the guessed panel place is wrong for an unmeasured size, `cardStays` fails and the card glides across the opened popover (only quickly, through `docking`). It is rare, and the panel is remembered after the first time. QA: check tajweed/reciter at about 1100 and 1440 once.
3. **Carried over:** after Skip/Back, the clip now plays on for both lines (greeting + tagline). That is the earlier "⏸ can outlive a skipped tour" Minor, now longer. Also, `anySheet` is now only checked after this step's own tap, so a sheet open before the tap is not docked. That is intended, but QA should note it. `forgetPanels` is never called (nit: the map is small and in memory only).
