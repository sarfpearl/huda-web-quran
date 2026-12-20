# REQ-007 QA: QA PASSED (code, tests, build) - browser/phone part pending the owner

Commit tested: 5c5000a8 (PR #322).

## Automated
- `node --test tests/*/*.test.mjs`: 117/117 pass. `tsc --noEmit` clean. `next lint`: 0 errors. `next build`: succeeds.

## Defects re-tested (by code and unit tests; no browser available to QA)
| ID | Result | Evidence |
|---|---|---|
| DEF-001 location prompt in prayer step | Fixed in code (35ea927b: tour tells the prayer widget not to ask for location) | diff of TimeLocationWidget.tsx, steps.ts; needs owner phone check |
| DEF-002 text-only hides lantern/card | Fixed in code (35ea927b: card stays) | FirstVisitTour.tsx diff, session tests; needs owner phone check |

## Criteria
- S1-S8, S10 logic (session order, restore plan, geometry, Play opening-only auto-pause, Skip keeps playing): covered by the tour unit tests, all pass. Visual and sound behaviour: NOT checked in a browser (no browser tool in this environment).
- T9, T10, T11 and m5 (/juz/N): restore logic covered by planAudioRestore tests; real run left to the owner checklist.
- Pending from the owner, not defects: Play step tick line, lantern look in the bottom row.
- Tamil copy is in src/lib/i18n/tour.ts (reviewed by code only).

## Verdict
QA PASSED for everything testable without a device. Final sign-off needs the owner's phone check: office/requirements/REQ-007/owner-phone-check.md.

## Re-test after phone fixes

Commit tested: 1405c4b0 (after b217e15f, 39893cf6, 1405c4b0). Worktree agent-ac9a0dfbcc571f0b8.

**QA PASSED**

| Check | Result | Evidence |
|---|---|---|
| `node --test tests/*/*.test.mjs` | 117/117 pass | run output |
| `tsc --noEmit` | clean | exit 0 |
| `next lint` | 0 errors (2 old exhaustive-deps warnings in AudioPlayerContext, not from this PR) | run output |
| `next build` (NEXT_DIST_DIR=.next-qa7, removed after) | succeeds | run output |
| Tour in real Chrome 390x844 (headless, touch, geolocation granted) on localhost:3047/app | Tour opens; steps 1-14 of 17 walked with Next: Begin/Skip, Prayer times, Translation, Tajweed, Reciter, Surahs, Settings, Feedback, Add to Home Screen, Favourites, Bookmark, Share, Reading mode, Text only. Card, lantern, Tap-it chip, dots, Back/Next all render; no location prompt in the prayer step; no page errors | screenshots in scratchpad (s0-s13) |

Not re-checked here: steps 15-17 and the audio restore/Play behaviour (covered by unit tests, which pass; real sound needs the owner's phone). No new defects. Test count unchanged (117); the three fixes are visual and have no new unit tests.
Note: tsconfig.json and .next-req007/ are modified/untracked in the worktree - do not commit.

## Re-test after owner changes (b2d8d305)

Worktree agent-ac9a0dfbcc571f0b8, commit b2d8d305. **QA PASSED**

| Check | Result | Evidence |
|---|---|---|
| `node --test tests/*/*.test.mjs` | 118/118 pass | run output |
| `tsc --noEmit` | clean | exit 0 |
| `next lint` | 0 errors (3 old exhaustive-deps warnings, not from this PR) | run output |
| `next build` (NEXT_DIST_DIR=.next-qa8, removed after) | succeeds | run output |
| 17 steps at 390x844 (real Chrome, touch, localhost:3047/app) | All 17 cards render in order 1..17 (Begin, Prayer, Translation, Tajweed, Reciter, Surahs, Settings, Feedback, Install, Favourites, Bookmark, Share, Reading, Text only, Listening together, Play, You're ready). Steps 15-17 included. No page errors | scratchpad/walk/*.png |
| Play step | Tap on Play loads /audio/tour/salam.mp3 (HTTP 200 by curl, 206 range in browser), the only media played; at +0.4s it is playing, the greeting (As-salamu alaykum) is lit in a card and the Play button shows the pause icon; clip ends at about 1.5s; card shows the tick line | p_playing.png |
| OK on step 17 | Tour closes (no dialogs, no tour blockers, done=1), the big player is open, no Surah/Juz sheet | ok_after.png |
| Skip during the clip | Tour closes at once, no dialog, done=1, clip plays on to its end (as the owner asked) | skip_after.png |
| Wide-screen card placement | Not walked here (phone size only); covered by design review (6-9) | - |

Notes: a second OK tap while the closing animation runs is blocked by the tour overlay (expected, not a defect). No new defects. tsconfig.json modified and .next-req007/ untracked in the worktree: do not commit.

## Re-test (8dfc7ace)

Worktree agent-ac9a0dfbcc571f0b8, commit 8dfc7ace. **QA PASSED**

| Check | Result | Evidence |
|---|---|---|
| `node --test tests/*/*.test.mjs` | 136/136 pass | run output |
| `tsc --noEmit` | clean | exit 0 |
| `next lint` | 0 errors (3 old exhaustive-deps warnings, not from this PR) | run output |
| `next build` (NEXT_DIST_DIR=.next-qa9, removed after) | succeeds | run output |
| 17 steps, 390x844 TA (real Chrome, touch) | All 17 cards render in order, Tamil text, no page errors; 17 shows Skip/Back/OK | scratchpad/r9/m.log |
| 17 steps, 1440x900 EN | All 17 render (desktop order differs by design), card beside its target, no page errors | scratchpad/r9/d.log |
| Tagline files | tagline-bn/en/fr/hi/id/ml/ms/ta/tr/ur.mp3 and salam.mp3 all HTTP 200 | curl |
| Play step in TA | salam.mp3 plays (about 1.5 s), then tagline-ta.mp3 on its own (about 2.4 s), both end; no recitation audio | in-page play/ended log |
| Skip during salam / during tagline | Tour closes at once (done=1), clip plays on to its end (tagline still follows after salam) | skip1/skip2 logs |
| Prayer 4 s auto-close | Panel open at +0.8 s, closed at about +4.5-5 s; card goes back to its step spot and shows "Tap it" again (step reset), at 390 and 1440 | prayer logs, prayer_after_1440.png |
| Card stays after tap (desktop) | Card position unchanged after tapping Prayer at 1440 | prayer1440 log |
| Tajweed and Reciter at 1100x800 | Tajweed: card 430,83 / panel 780,83 w288; Reciter: card 166,83 / panel 516,78 w384. Card does not move after tap, no overlap with the panel | r9/tajweed_1100_b.png, reciter_1100_b.png |

No defects. Real sound on an iPhone is still the owner's check. tsconfig.json modified and .next-req007/ untracked in the worktree: do not commit.
