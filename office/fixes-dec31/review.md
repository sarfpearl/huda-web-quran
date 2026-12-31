# Review: fixes-dec31

- Part 1 (VoiceBars, splash logo): **APPROVED**, one Minor.
- Part 2 (repair-meaning-times.py): **CHANGES REQUESTED**, one Major. Do not ship repaired files before it is fixed.
- align-meaning-whisper.py (GPU cache limit): no problem found by reading; not run.

## Your four questions
| Question | Answer |
|---|---|
| Can it make a healthy ayah worse? | **Yes, in step B** (Major 1). Step A only touches ayahs already judged stuck. |
| Lose or reorder words? | No. Both steps raise an error if the word list changes. |
| Drop the "0" key? | No. It is never a target; keys are copied in input order. |
| Write a damaged file? | No. Temp file, fsync, then rename. A crash leaves the surah unwritten and it is redone. |

## Major
**1. Step B has no acceptance check** — `scripts/generation/repair-meaning-times.py:372-400` and `:702-713`
- Step A keeps the old times unless match >= 0.7 and the ayah is no longer stuck. Step B writes whatever it gets: no stuck check, no limit on the move. It also throws away the heard times (`:373`), so it cannot see that Whisper missed the opening words.
- Trigger: a pause with no word start within 0.15 s of its end, and Whisper misses the first 1-3 words after it (or hears a similar word within 4 words). The later word is put at the pause end, and the words before it are squeezed in before the pause.
- Reproduced with a made-up ayah: pauses 1.2-1.5 and 2.5-3.0, words starting 0, 1.0, 3.3, 3.6, 4.0, 4.4, heard "sixth". Before: not stuck. After: "sixth" runs 1.5 -> 5.0 and the result **is stuck**, and it is still written.
- Simulated on shipped times (surahs from the first 30 files, one artificial 0.3 s silence put inside a long word, first 3 following words not heard): hi 174 ayahs, 3 newly stuck, 44 gained words of almost no length; bn 377 ayahs, 7 newly stuck, 4 gained such words. This shows the mechanism, not the real rate.
- With perfect hearing and pauses taken from the shipped times, 2 of 19,612 ayahs moved and none became stuck. The risk is bad hearing, not the arithmetic.
- Fix: after step B, keep the old times (and report it) if the ayah is newly stuck or gains words of almost no length. Also reject an anchor when the first heard word starts clearly later than the pause end (the clip has 0.36 s before it), and report large moves.
- Whisper results are cached, so after the fix a `--force` run over the full set reuses them. The running job need not be stopped, but its output needs that second pass.

## Minor
**2. `--ayahs` with `--force` undoes earlier repairs** — `repair-meaning-times.py:538-547`, `:715-720`
The surah is rebuilt from `--in`, so every ayah not listed goes back to its old times. Reproduced with `--ayahs 1:2 --force`: the repaired 1:1 was reverted. Also, `--ayahs` into an empty `--out` writes the whole surah, and a later full run skips it as finished. Fix: start from the existing `--out` file, and do not let a partial run count as finished.

**3. `--check-all-pauses` also moves words** — `repair-meaning-times.py:386-400`
The brief describes it as a measurement. A pause that already looks right is changed on one disagreeing hearing (a cost up to 0.5 is accepted, so a 2-letter word passes with one letter wrong). Reproduced: "us" heard, correct "in" moved from 2.0 to 2.2. Fix: report only, or put it behind the check in Major 1.

**4. Bars draw at about 20 a second on a 60 Hz screen, not 30** — `src/components/player/VoiceBars.tsx:131`
The 33.3 ms timer ends just after the second frame, so the draw waits for the third (50 ms); at 120 Hz about 24 a second. By calculation, not measured. No fault in CPU use, but motion is coarser than the brief asks. Fix: wait about 28 ms.

## Before commit
- `tsconfig.json` changed during the review (a `.next-fix` line, from the running build) and `.next-fix/` is untracked. Keep both out of the commit.
- The repair script and its test are ignored by `.gitignore:17` (`*.py`); add them with `git add -f` if they should be kept.

## Test gaps
- No test for a wrong or partial hearing in step B, or for `--ayahs` with `--force`.
- The VoiceBars test covers the smoothing only, not the timer, pause, hidden tab or unmount. I read those paths and found no double loop and no loop left after unmount.

## Checked
Both Python test files ran without a failure shown; player tests 35 of 35; `tsc --noEmit` clean. The one Hindi file the job had written (surah 1) has the same words, key order and "0" as its input.

## Not checked
Whisper or real hearing, the real rate of Major 1, any audio, the look or CPU use in a browser, the splash fade, the build.

---

# Round 2

**APPROVED.** No Blocker or Major left in the code. One check before repaired files are installed: listen to, or look over, every word in the report's `moved` list that moved more than 1 s (see A).

## Round 1 findings
| Finding | Now |
|---|---|
| Major 1, step B has no acceptance check | Fixed, with the leftover in A. My made-up ayah now keeps its old times (both anchors undone). |
| Minor 2, `--ayahs --force` reverts others | Fixed, has a test. Still open: `--ayahs` into an empty `--out` makes a later full run skip that surah. Use `--force` for the full run. |
| Minor 3, `--check-all-pauses` moves words | Partly. The same word is left alone; a disagreeing hearing still moves a correct word ("in" 2.0 -> 2.2 as before). Do not use this option for files to be installed. |
| Minor 4, bars at 20 a second | Fixed: a 28 ms wait gives about 30 at 60 and 120 Hz (calculated). |

## Partial-hearing case, rerun (hi 174 and bn 377 ayahs, simulated)
| First words missed | Whisper's first heard time is right | Whisper wrongly puts the first heard word at the pause end |
|---|---|---|
| 1 | all refused | hi 146, bn 266 still moved |
| 2 | all refused | hi 35, bn 84 still moved |
| 3 | all refused | hi 9, bn 37 still moved |

No ayah became stuck in any run. Correct hearing of a word shown 0.3 s early or late: 503 of 504 repaired.

## _rushed_runs
- Threshold 0.4: good. It refused none of the 504 correct anchors, and it catches the squeezed long words.
- Silence: handled correctly, both in the run and in the ayah's pace.
- "--" tokens: no fault in this function (they count as zero letters).
- Last word: a gap, see B.

## Minor, none blocks
**A. One missed word can still get through** — `repair-meaning-times.py:426-439`, `:371-381`
If Whisper misses a word but times the next one at the pause end, the late guard sees nothing, and one or two squeezed words can be too few to trip a three-word run. Largest accepted move in the simulation: 3.8 s. How often Whisper does this is unknown. Hence the check on moves over 1 s.

**B. The last three words are never checked for rushing** — `:378`
`range(len(ws) - 3)` needs a fourth word. Reproduced: the last three long words put into the final 0.6 s were accepted, though they are under the 0.4 share. Fix: use the clip end `d` as the end of the last run.

**C. A "--" can undo a good anchor** — `:363-368`
`_tiny_gaps` counts tokens with no letters. Reproduced: "below -- heaven", pause 0.9-1.2, "heaven" shown at 1.5 and heard correctly, was undone because the dash then starts with "heaven". The one refusal in the 504 (bn 2:108) is the same kind. It only loses a repair. Fix: compare spoken words only.

## State of the Hindi job
No repair process was running when I looked. Its folder holds surah 1 only, and the cache is empty, so there are no saved hearings to reuse: my round 1 note about a cheap second pass does not apply. I did not stop it.

## Checked / not checked
62 Python tests pass. Player tests were not rerun this round. Not checked: real Whisper hearing, audio, browser, build.

# Fast-tap zoom guard (iPhone Safari): review 2026-12-31
**Verdict: CHANGES REQUESTED** (1 Major). Scope: `src/lib/tapZoomGuard.ts`, `MainLayout.tsx`, `tests/player/tap-zoom-guard.test.mjs`.

## Major
**1. A repeat tap is lost when the icon changes under the finger** — `src/lib/tapZoomGuard.ts:114`, `:153`
The held click depends on the exact node touched. If React replaces that node while the finger is down, its `touchend` no longer reaches the document, so the guard sends no click, and the browser sends none because `touchstart` was cancelled. Both play controls swap loader / pause / play icons (`CompactBayanPlayer.tsx:858`, `:1185`); bookmark and mute swap too (`:492`, `:1440`).
Example: tap Play, then tap again to pause just as loading ends: nothing happens.
Reproduced in headless Chromium with real touch input, icon swapped during tap 2: 2 clicks without the guard, 1 with it.
Fix: when a tap is held, also listen for `touchend` on the touched node itself (once; `current = null` already stops a double), and remember its ancestors at `touchstart`. Dispatch on the first one still connected. `closest("button")` alone is not enough: the small player's cover is a plain div. Add a test for it, and check it in the iOS Simulator.

## Minor
**2. Repeat taps on a disabled button now send a click** — `:153`
Reproduced: 3 taps on a disabled button with an icon gave 0 clicks before, 2 now (seen by document listeners). React skips the disabled button's own handler, and I found no parent handler in the player that would act, so no visible fault today. Fix: no dispatch when `target.closest("button")?.disabled`.

**3. A flick right after a tap on the same button does not scroll** — `:97`
Reproduced: tap, then flick from the same tall button within 0.5 s: 39 px scroll before, 0 now. One gesture is lost, the next works. It comes with cancelling `touchstart`; it affects tall list rows and the player on scrolling pages. Acceptable; limiting the guard to iOS would spare Android, which does not need it.

**4. A long hold on a repeat tap still clicks on release** — `:114`. No time limit. No long-press control was found in the app, so low effect.

## Checked, no fault found
- Seek range and volume range: inputs are never held. Ring scrub uses pointer events, which a cancelled `touchstart` does not stop (read, not run); its click suppression still works.
- No doubled click: 4 fast taps gave 4 clicks with the guard. The `ev.cancelable` condition on `held` is right.
- Pinch blocker: a second finger resets the guard, then the blocker cancels it. No conflict.
- Haptic and audio: both still run inside `touchend`, which counts as a user action (by reading; not tried on a phone).
- 11 of 11 guard tests pass; `tsc --noEmit` is clean. The tests use a fake document, so they cannot show finding 1.

## Not checked
Real iPhone, iOS Simulator, WebKit, a real Android phone, the build.

# Fast-tap zoom guard, round 2: review 2026-12-31
**Verdict: CHANGES REQUESTED** (1 Major, in the new near-miss rule). Round 1 findings 1, 2 and 3 are settled.

## Major
**5. The near-miss rule clicks the wrong thing when another click target lies beside or over the previous control** — `src/lib/tapZoomGuard.ts:244-254` (`dispatchTarget` choice)
It only checks that the touched element is not in `button, a, [role=button]` and that the old control's box is within 20 px. It does not check what the touched element does, or whether the old control is still visible. Both cases reproduced in headless Chromium with real touch input, second tap within 0.5 s:
- **Cover beside Next / Previous track (small player).** The cover is a plain div in a `role="slider"` ring (`CompactBayanPlayer.tsx:803-829`), 8 px or a little more from the buttons. Next, then a tap on the cover's near edge: without the guard Next + cover, with it Next + Next, so the track skips again instead of play / pause. On the ring band the pointer events also seek, so one tap does both.
- **Backdrop over the button that opened the sheet** (`ActionSheet.tsx:292-301`). Without the guard: button, then backdrop. With it: the covered button twice, so the sheet does not close. The tour's blocking layer (`FirstVisitTour.tsx:2131`) is open to the same (by reading).

Fix, both parts needed:
1. No near miss when the touched element is inside `[role=slider], [role=dialog], [aria-modal], .huda-tour-block`; click the touched element.
2. The old control must be on top: clamp the touch point into its box (1-2 px inside; for a round button use the centre), and require `doc.elementFromPoint()` there to be inside that control. This also covers hidden views.
Add a test for each case.

## Minor
**6. A sideways swipe is lost after a tap on a neighbouring pill** — `canScrollPage`, `:113`. Only vertical scrolling is checked. In a row that scrolls sideways on a fixed screen (`TopicPickerModal.tsx:1196`, `WaqfLegend.tsx:100`), tap one pill, swipe from the next within 0.5 s: 27 px scroll before, 0 now. Fix: also count `overflow-x` auto / scroll with `scrollWidth > clientWidth`.

**7. If the first tap of a run lands beside the button, the next near misses are not sent to it** — `:228-238`. Safari sends the first one to the button, but the guard stores no control for it, so later near misses click the background until one hits the button. Fix: take the control from the real `click` event (a capture listener) after an unheld tap.

## Round 1 findings
- 1 icon replaced: fixed; 2 taps gave 2 clicks, no double.
- 2 disabled: fixed; 0 clicks.
- 3 flick after a tap: Android is now left alone. On iPhone the same-button case remains, as accepted. 4 (long hold) unchanged, low effect.

## Checked / not checked
17 of 17 guard tests pass, `tsc --noEmit` clean, the shared iOS test in `haptics.ts` is the same logic as before. Not checked: WebKit, iOS Simulator, real phones, the build.

# Fast-tap zoom guard, round 3: review 2026-12-31
**Verdict: APPROVED.** No Blocker or Major left. Finding 8 is a small fix worth making before release.

## Earlier findings, rerun in headless Chromium with real touch input
- 5 (wrong clicks): fixed. Next then cover edge gives Next + cover; opener then backdrop gives opener + backdrop. Same as without the guard.
- 6 (sideways swipe): fixed, the row scrolls again.
- 7 (run starting beside the button): fixed by reading and by the new test.
- Replaced icon and disabled button: still right.

## Minor
**8. For 0.7 s after a held tap, `onClick` can drop a wanted click on another control** — `src/lib/tapZoomGuard.ts`, `onClick`, the `now - heldAt < LATE_CLICK_MS` branch
It drops every trusted click that no ordinary tap is "owed", wherever it lands. Each case below: two fast taps on one button, then at once another button far away. Clicked without the guard, lost with it:
- the finger slides 12 px (more than our 10 px, so nothing is owed, but the browser still clicks; Safari's own limit was not measured);
- the icon is replaced under the finger (its `touchend` never reaches the document, so nothing is owed);
- Enter on a keyboard, or a mouse / trackpad click.
VoiceOver could be hit the same way if it clicks without touch events (not tested). Rated Minor: it needs a fast run on one control and another control within 0.7 s, and the next tap works.
Fix: save the held tap's point and drop a click only when it lies within 80 px of it (`REPEAT_TAP_DISTANCE_PX`). Also set `nativeDue` at `touchstart` of a tap that is not held, which covers the first two cases near the held point too. Add a test: a trusted click far from the held tap goes through.

**9. The tour still sees a dropped click** — `FirstVisitTour.tsx:1025`. It listens on `window` in the capture phase, before the guard's listener on `document`. In its Play step an extra Safari click would start and stop the greeting clip. By reading, rare. Fix: put the guard's click listener on `window` (capture), installed before the tour's.

## Other clicks looked at
- Label and checkbox / switch: go through (run). The haptic's own `label.click()` is not a trusted click, and its input is excluded.
- Links: an ordinary tap goes through; only an unowed click is dropped, as in 8.
- An ordinary tap whose click comes over 0.7 s late, with a held tap in between, would be lost. Rare, by reading.

## Checked / not checked
Player tests 57 of 57, `tsc --noEmit` clean. Not checked by me: WebKit, the Simulator runs (reported by the main session), real phones, VoiceOver, the build.

After round 3 (main session): Minor 8 fixed (only a click within 80 px of the held tap is dropped, `nativeDue` also set at touchstart; new test). Minor 9 (tour's window listener) left open: rare. Player tests 58/58, `tsc` clean, build OK, Simulator: 80 off-target taps, no zoom, 79 clicks, one ayah each.
