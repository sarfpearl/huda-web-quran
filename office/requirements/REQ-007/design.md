# REQ-007 — Design: Tap-to-try onboarding tour

Step 3, solution-architect, 2026-12-13. Inputs: requirement.md, stories.md, ux.md; code read on local `main` (9362aa36).
**Base the branch on `origin/main` (e97b938f)**: local main is behind; upstream changed the tour card transition and the tajweed popover (`useLingering`, `setCornerOrigin`). This design fits both.

## 1. Approach in one paragraph
The tour stays one component (`FirstVisitTour`). For a TRY step it cuts a **real hole** in its tap-blocking layer over the control, so the user's finger hits the real button (a real gesture; iPhone audio works). It never re-sends or fakes clicks. It watches for the **result** (a marked sheet in the page, `aria-expanded`, the show-controls button, the player playing) and swaps to the confirmation line. A small **tour session** module (plain TS, no React) announces begin, step-end and end **synchronously**. The home screen listens: it takes a snapshot at begin and puts everything back at every step-end and at the end. Sheets opened in the tour are **look-only** (made `inert`). So the only things the tour can change are the ones it restores: sheets open, text-only, play/pause. No new dependency, no data change, no server.

## 2. Key decisions (trade-off · rejected alternative)
| # | Decision | Trade-off | Rejected |
|---|---|---|---|
| D1 | Pass taps through with **blocker rectangles around holes** (the root is `pointer-events:none`; up to 4 blocker divs per hole are `pointer-events:auto`; the card is `auto`). | A few divs, re-measured on the existing 400 ms tick. Works in every browser, multiple holes, no clip-path support risk. | `elementFromPoint` + re-dispatched click: a **synthetic click is not a user gesture**, so iPhone would block Play. Also rejected: `clip-path: path(evenodd)`, because hit-testing support on older Safari is uncertain. |
| D2 | **Sheets are look-only** in the tour: once open they get `inert` (no taps, no focus); the blockers already cover them. | The user sees the sheet but can't pick inside it. The confirmation says "here" rather than "done". | Interactive sheets: the tour would have to snapshot and restore translation language, meaning voice, reciter, script and queue. That is a much bigger restore surface and the risk of leaving changes behind. |
| D3 | **Tajweed step = panel** (tap opens the Tajweed & script panel; colours are not changed). Uses ux.md's "panel" copy. | The user doesn't see colours flip. | Colours: the real control opens a panel, it does not toggle. Toggling colours from the tour would be a fake action. |
| D4 | **Translation step = sheet** (tap opens the translation sheet; the meaning does NOT appear, because the switch inside is look-only per D2). **Deviation from requirement.md** (it said "meaning appears"). New confirmation copy is needed (see §11, owner-proxy). | Less "wow" than the meaning appearing. | Forcing the meaning on from the tour: again a fake action, plus a stored-setting risk. |
| D5 | Restore = **idempotent `restoreAll()` at every step-end** (Next, Back, Skip, OK, Escape, unmount), comparing against the snapshot. | Cheap repeated comparisons. | Per-step restore logic: more branches, easy to miss one. |
| D6 | **No writes to storage while the tour is active** (meaning/tajweed toggles, playback position, "continue listening"), unless audio was already playing before the tour. | A Settings-launched tour while listening still saves positions (correct). | Restore-by-rewrite only: a reload mid-tour (S11.3) would leave tour-made values stored. |
| D7 | Split `close()` into **`endTour()` (synchronous, inside the tap)** and **`unmountTour()` (after the 3.5 s closing animation)**. | The content browser's 7 s timer now starts at the OK tap, not 3.5 s later. Same visual. | Today `finish()` delays `close()`, and with it `finishStage("tour")`, by `CLOSE_MS` in a `setTimeout`. That is **already outside the gesture** on the hung last card. This design fixes it. |
| D8 | Sheet height cap lives in **`TOUR_CSS`** (the `<style>` the tour renders only while open). | Only bottom sheets (`[data-action-sheet]`) are capped; the right slide-over (browse/account) stays full height and the compact card overlays its top bar (as ux.md allows). | Prop-drilling a `tourMode` prop into every sheet. |

Nothing here is irreversible: no ADR. Rollback = revert the PR (no stored data format changes).

## 3. Data / state model (client only)
No server, schema or storage-key changes. In-memory only:

```ts
// src/lib/tour/session.ts  (new, no React)
export const TOUR_SESSION_EVENT = "huda:tour-session";
export type TourPhase = "begin" | "step-end" | "end";
export interface TourSessionDetail { phase: TourPhase; step: string | null } // step = data-tour name or null
export function isTourActive(): boolean;
/** wasPlaying: audio state at begin; decides whether playback may be stored (D6). */
export function beginTourSession(wasPlaying: boolean): void;   // active=true, then dispatch begin (sync)
export function endTourStep(step: string | null): void;        // dispatch step-end (sync); no-op if not active
export function endTourSession(): void;                        // dispatch end (sync), then active=false; idempotent
export function shouldPersistPlayback(): boolean;              // !active || wasPlayingAtBegin
```
`window.dispatchEvent` runs listeners synchronously, so state setters and `player.pause()` run inside the user's tap.

Snapshot (owned by `ImmersiveHomeClient`, a `useRef`, taken on `begin`):
```ts
{ showTranslation: boolean; showTajweed: boolean; landFocus: boolean; readerFocus: boolean;
  hasPlayed: boolean;
  audio: { wasPlaying: boolean; trackId: string | null; index: number; time: number; surah: number | null; ayah: number | null } }
```
`restoreAll()` (on `step-end` and `end`): for each field, if current ≠ snapshot, set it back **without** writing storage.
- Focus: `setLandFocus(snap)`, `setReaderFocus(snap)`.
- Audio, when it was **not** playing at begin: `player.pause()` first. Then, if the track/ayah moved, seek back to the snapshot ayah/time on the paused player: same track and same index means `player.seek(time)`; otherwise use the existing paused ayah-seek path (`openSurahAt(surah, ayah, true)` cue / `handleReadSeek`). The developer must check that this path **does not start playback** while paused (test T9). Then `setHasPlayed(snap.hasPlayed)`, so the greeting (the anchor for the hung last card) and the content-browser auto-open behave as today.
- Audio, when it **was** playing at begin (Settings launch while listening): ensure playing (`resume()` inside the tap, if the user paused it in the Play step); no rewind.
- Translation/tajweed: compared and restored too (defensive, cheap), although D2 makes them unreachable.

## 4. Contracts per TRY step (in `steps.ts`)
```ts
export type TryKind = "sheet" | "expanded" | "text-only" | "play";
export interface TourStep { target?: string; title: string; text: string;
  /** Tap-to-try: how "it happened" is detected. Absent = read-only step. */
  try?: TryKind;
  /** English confirmation (i18n key). Required when `try` is set. */
  done?: string; }
```
| Step | try | Detected when (checked on click +1 frame, and on the 400 ms tick; result within 1 s) | Hole(s) |
|---|---|---|---|
| prayer | sheet | `[data-tour-sheet~="prayer"]` in DOM (PrayerTimesSheet). Offline/no location: the sheet doesn't open (LocationAskSheet has no marker), so no confirmation (S11.1) | control |
| translation | sheet | `[data-tour-sheet~="translation"]` (header's translation ActionSheet) | control |
| tajweed | expanded | target `aria-expanded="true"` | control |
| reciter | expanded | target `aria-expanded="true"` (button already has it; mobile ActionSheet and desktop modal both follow `activePopover`) | control |
| text-only | text-only | `findTarget("show-controls")` present | control (last-known rect, see §5) + show-controls |
| browse | sheet | `[data-tour-sheet~="browse"]` (TopicPickerModal panel) | control |
| account | sheet | `[data-tour-sheet~="account"]` (same panel, opened by OPEN_ACCOUNT_EVENT) | control |
| play | play | `player.isPlaying && !player.isLoading && !player.error` (FirstVisitTour calls `useAudioPlayer()`; it is inside the provider) | control |

`tried` is sticky for the current visit of a step (S1.5: a second tap that toggles back keeps the line). It resets to state A when the step is left (Next/Back), so Back to a tried step shows A again (ux §3). The marker is a plain attribute: `data-tour-sheet="browse account"` on the TopicPicker panel; `ActionSheet` gets an optional `tourSheet?: string` prop rendered as `data-tour-sheet`.

Read-only steps (reading, feedback, install, favourites, bookmark, share, community, intro, ready): **no hole**, so taps on the control land on a blocker and do nothing (S8). The halo has no pulse.

## 5. Overlay mechanics (FirstVisitTour)
- Root `.huda-tour`: add `pointer-events:none`. Veil, halo and lantern stay `pointer-events:none`. New `<div aria-hidden>` blockers are `pointer-events:auto`, transparent, `touch-action:none`; the card is `auto`.
- `blockerRects(view, holes, pad=4): Rect[]` is a pure function in **`src/lib/tour/holes.ts`**. It cuts the viewport into horizontal bands around the padded holes (holes clamped to the viewport, overlapping holes merged). With 0 holes it returns one full rect (read-only steps, closing animation). Max ~9 rects for 2 holes.
- **Sticky rect:** while `tried` is true on a step, if `findTarget` returns null (text-only hid the header), keep the last measured rect. Otherwise the layout falls into "hung/centre" mode and the lantern would jump.
- **Opened panel:** when the step's marker element (or the `[role=dialog][data-tour-sheet]` popover) is present:
  - If it is a bottom sheet (`[data-action-sheet]`) or taller than 50% of the viewport → **dock mode**: the card goes compact at the top (`safe-area-top + 8`), title and beads hidden (the title stays as `aria-label`), lantern at the card's top-centre edge, and the veil gets class `huda-tour-veil-lit` (overall opacity ~0.35) so the sheet is readable.
  - Else (tajweed popover, desktop reciter popover) → the card avoids `union(controlRect, panelRect)` with the flip rule below.
- **Flip rule (ux §4):** after clamping, if the card rect intersects the avoided rect (+8 px), flip to the other side. If neither side fits, take the side with more room, use the compact card, and never overlap. Put the existing placement code plus the flip into a pure **`placeCard()`** in `src/lib/tour/holes.ts` so it can be unit tested.
- **Inert:** when a marker element appears, set `inert` on every `[role="dialog"]` / `[data-action-sheet]` / `[data-tour-sheet]` outside the tour root, then move focus back to the tour's primary button. Remove the attribute on step-end and end. (`findTarget` already skips `[inert]`; no step target lives inside a sheet.)
- **Sheet cap:** add to `TOUR_CSS`: `[data-action-sheet]{max-height:calc(100dvh - 140px - env(safe-area-inset-top)) !important}`. The ActionSheet scrim (z 70) and the sheet's drag-to-close sit under the blockers (z 300), so tapping outside does nothing (S1.4).
- **Accessibility:** `aria-modal` is `true` only on read-only steps (a modal hides the real control from VoiceOver). On TRY steps, a capture `keydown` listener sends Tab from the last card button to the target and Tab/Shift-Tab from the target back to the card. Escape = Skip (already). The chip and confirmation sit inside the existing `aria-live="polite"` region.
- **Second / quick taps (S1.5, S11.2):** nothing to guard. The real control handles its own toggling, and `tried` only goes false→true once per visit.
- **Resize/rotate (S11.4):** the existing measure tick plus the reorder already run; holes and blockers come from the same measured rect.

## 6. Step transitions and ending (gesture-safe)
```
advance(dir):                       // Next / Back tap, sync part
  endTourStep(step.target)          // home restores; header closes tajweed popover + translation sheet
  closeAllSheets()                  // useOnlyOneSheet: closes prayer, reciter, browse/account
  clear inert; tried=false
  wait = text-only restored ? 160ms : sheet was open ? 220ms : 0
  setTimeout(() => go(dir), wait)   // controls/sheets gone first, then glide (present() check needs the header back)

endTour():                          // Skip / OK / Escape, ALL sync in the tap, in this order
  endTourStep(step.target); closeAllSheets(); clear inert
  endTourSession()                  // final restore incl. player.pause(); active=false
  markDone(); finishStage("tour")   // still inside the gesture: onOnboardingDone listeners may start audio after the pause
  endTourInvite() if from chip
  then visual: closing animation (hung last card) or immediate unmountTour()

unmount cleanup / pagehide while active: endTourStep + closeAllSheets + endTourSession, but NOT markDone/finishStage (S11.3)
```
- Order matters: pause **before** `finishStage`, so a deep-link autoplay listener that fires inside `finishStage` is not paused by our restore.
- Tour from Settings: `finishStage` is a no-op (already finished): no extra autoplay (S5.4).
- `beginTourSession(player.isPlaying)` is called in `start()` before `setSteps`. The existing `useOnlyOneSheet(open, noop)` already closes the Settings sheet (S9.1).
- `showTourTip` / the tip listener return early when `isTourActive()` (checked when the event arrives **and** inside its 350 ms timer, without `markTipSeen`). So the show-controls tip never shows over or right after the tour (S2.4).
- `TOUR_STATE_EVENT` stays as is (folding the big player on tablet/desktop; Play target is the pill).

## 7. Files (two developer parts, no file shared)
**Part A — Tour engine (frontend-developer A)**
| File | Change |
|---|---|
| `src/lib/tour/session.ts` (new) | §3 contract. **Write first and push; Part B codes against it.** |
| `src/lib/tour/holes.ts` (new) | `blockerRects()`, `placeCard()` (pure). |
| `src/lib/tour/steps.ts` | `TryKind`, `try`, `done` on the 8 TRY steps. |
| `src/lib/i18n/tour.ts` | "Tap it", "Tap the highlighted button to try it", the intro note, 8 confirmations (tajweed = panel copy; translation = new copy §11). EN key → TA; other languages fall back as today (`tourT`). |
| `src/components/ui/Icon.tsx` | Add `TouchInteraction01Icon`. It is in `@hugeicons/core-free-icons` (checked); copy the two paths (stroke 1.5, round caps) like the others. `Tick02Icon` = the existing **`CheckIcon`** (same path `M5 14L8.5 17.5L19 6.5`): reuse it, don't add a duplicate. |
| `src/components/home/FirstVisitTour.tsx` | §4–6: holes/blockers, tried detection, states A/B/C, compact dock, flip, inert, focus/Tab, `advance`, `endTour`/`unmountTour` split, Skip on every step incl. last (`min-h-11 min-w-11`, Back/Next `py-2.5 min-h-11`), intro note, sheet cap in `TOUR_CSS`, tip guard. |

**Part B — App hosts (frontend-developer B)**
| File | Change |
|---|---|
| `src/lib/useOnlyOneSheet.ts` | `export function closeAllSheets()` dispatches the event with detail `"tour-close"`. |
| `src/components/ui/ActionSheet.tsx` | Optional `tourSheet?: string` prop rendered as `data-tour-sheet`. |
| `src/components/navigation/PrayerTimesSheet.tsx` | `tourSheet="prayer"`. |
| `src/components/home/ReciterPickerModal.tsx` | `tourSheet="reciter"` (mobile) and `data-tour-sheet="reciter"` on the desktop panel. |
| `src/components/home/TopicPickerModal.tsx` | `data-tour-sheet="browse account"` on the slide-over panel. |
| `src/components/home/ImmersiveHeader.tsx` | `tourSheet="translation"` on the translation ActionSheet; `data-tour-sheet="tajweed"` on the tajweed popover; listen to `TOUR_SESSION_EVENT` (step-end/end): `setActivePopover(null)` + `setTranslationSheetOpen(false)`. |
| `src/components/home/ImmersiveHomeClient.tsx` | Snapshot on begin, `restoreAll()` on step-end/end (§3); skip the `localStorage` writes in `handleToggleMeaning`/`handleToggleTajweed` when `isTourActive()`. |
| `src/contexts/AudioPlayerContext.tsx` | `writePosition` and `persistLast`: return early when `!shouldPersistPlayback()`. |

**Part C — Website copy (release step, after merge; "site follows app")** on `origin/main`:
- `src/app/(site)/learn/[slug]/content.ts` line ~108 (EN) and ~514 (TA), "A little lantern then visits each button and says what it does…": add that you tap the real buttons to try them, and nothing you try is kept. Keep "Begin"/"Skip" wording.
- `src/app/(site)/whats-new/WhatsNewPage.tsx`: new dated row "Tap-to-try tour" (EN+TA). `/web` "A quick tour" and Press `tour-*.webp` are screen showcases, not the app tour: no change.

## 8. Failure modes
- **Offline:** Play → player error/loading, so no confirmation, chip stays, Next works. Prayer with no location → LocationAskSheet (unmarked) → no confirmation, and it is closed by `closeAllSheets` on Next (it uses ActionSheet). (Checked: LocationAskSheet is ActionSheet-based.)
- **Reload mid-tour:** nothing stored (D6), not marked done, offered again (S11.3).
- **Unmount/route change:** cleanup restore (§6).
- **Double Next tap during the 160/220 ms wait:** ignore Next while `pendingGo` is set.
- **Glide vs sheet exit:** go() runs after the wait, so the glide starts after the sheet has left (ux §4).
- **Tajweed popover auto-hide** (`TAJWEED_AUTO_HIDE_MS`): if it hides itself, `tried` stays true; the line stays.
- **Keyboard users:** Enter on Next makes no pointerdown, so the tajweed popover is closed by the header's session listener, not by its outside-press rule.
- **RTL:** blockers/holes are physical coordinates (unaffected); the card mirror is unchanged.

## 9. Security / privacy
Client-only; no network calls added, no new stored data. The tour can't trigger data-writing actions: read-only steps have no hole, and sheets are inert (bookmark/favourite/feedback/share unreachable).

## 10. Performance
At most ~10 extra absolutely-positioned divs; re-measured on the existing 400 ms interval, plus one `querySelector` for the marker per tick. No new renders per frame (the lantern loop is untouched). Bundle: one icon (~1 KB).

## 11. Open questions (routine → owner-proxy, not owner)
1. **Translation confirmation copy (D4).** Proposed EN "That's it - turn on the meaning and pick its language here." / TA "அவ்வளவுதான் - பொருளை இயக்கி, அதன் மொழியை இங்கே தேர்ந்தெடுக்கலாம்." Needs a UX/owner-proxy OK; the dev uses it until told otherwise.
2. Tajweed = panel (D3) and translation = sheet-only (D4): note in decisions.md as an architect change allowed by requirement.md ("may move a step… note in design.md").

## 12. Test plan
Unit (`node --test tests/tour/tour.test.mjs`, same loader as `tests/support`):
- T1 `blockerRects`: 0 holes → 1 full rect; 1 hole → union of blockers + hole = viewport, no overlap, hole not covered; 2 holes (text-only) → both uncovered; hole partly off-screen clamped.
- T2 `placeCard`: top control → below; bottom control → above; intersect after clamp → flipped; neither fits (568 px) → compact, no overlap; dock mode → top.
- T3 session: `endTourSession` dispatches `end` **synchronously** (the listener has run before the call returns), `isTourActive()` false after, idempotent; `shouldPersistPlayback()` per wasPlaying.
- T4 order: a fake `onOnboardingDone` listener registered before `endTour` sees `isTourActive()===false` and the restore already done (pause-before-finishStage).

Manual / QA (phone 360×640 iPhone Safari + desktop Chrome; EN + Tamil; one RTL language):
- T5 each TRY step: real tap → real effect → confirmation ≤ 1 s; Next closes the sheet before the glide; second tap toggles cleanly.
- T6 read-only steps: tapping the highlighted control does nothing (no bookmark saved, no share sheet).
- T7 text-only: buttons hide, show-controls is tappable, Next brings them back before the next step; no show-controls tip later.
- T8 Skip at every step, including with a sheet open → everything restored; tour marked done; content browser auto-opens ~7 s later as today (first visit, nothing played before).
- T9 Play on first open (iPhone): sound within 2 s; OK → paused, same ayah as before, greeting back, reload shows no "continue listening" entry from the tour.
- T10 Settings > App tour while listening: audio keeps playing through; at the end still playing, no rewind, no extra autoplay.
- T11 reload mid-tour after trying text-only/play: nothing stored, tour offered again.
- T12 VoiceOver/keyboard: Tab reaches the control from the card and back; Escape skips; the confirmation is announced.
- T13 200% text, Tamil: confirmation ≤ 2 lines at 328 px; buttons never clipped.
- `npm run typecheck`, `npm run lint`, `npm run build` clean.

## 13. Implementation plan (numbered, each with its done check)
1. (A) `session.ts` + T3. Done: test passes; pushed first.
2. (B) `closeAllSheets`, `tourSheet` markers on 5 sheets/popovers. Done: in devtools, each opened sheet shows `data-tour-sheet`.
3. (B) ImmersiveHeader session listener; ImmersiveHomeClient snapshot/restore + storage guard; AudioPlayerContext guard. Done: T4 passes; manual: tajweed toggle in the console during an active session isn't stored.
4. (A) `holes.ts` + T1/T2. Done: tests pass.
5. (A) steps.ts + i18n + Icon. Done: typecheck.
6. (A) FirstVisitTour: blockers/holes, detection, states, dock/flip, inert, a11y, advance/endTour split, Skip/targets 44 px. Done: T5–T13 on the preview.
7. (C, release) website copy. Done: /learn page shows the new sentence in EN+TA.

## What NOT to build
No synthetic clicks; no interactive sheets in the tour; no changes to step order or lantern art; no analytics; no new storage keys; no backend.
