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
