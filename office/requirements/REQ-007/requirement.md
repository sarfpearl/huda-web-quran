# REQ-007 — Tap-to-try onboarding tour

Source: office/user-feedback.md item #2 (first real user test, 2026-12-13). Owner approved starting.

## The ask (plain words)
Today's tour (`src/components/home/FirstVisitTour.tsx`, steps in `src/lib/tour/steps.ts`, text in `src/lib/i18n/tour.ts`) is text cards: the lantern points at a button and the user reads. A new user would rather tap the real button, see the app do the real thing, read a one-line "That's it — ...", then tap Next.

## Why
Doing teaches faster than reading; a user who has seen text-only hide the buttons or translation appear remembers it. The tester said so directly.

## Per-step decision (tap-to-try vs read-only)
| Step (`data-tour`) | Mode | Real action on tap | On Next / Skip |
|---|---|---|---|
| intro (no target) | read-only | none | - |
| prayer | TRY | opens the prayer-times sheet | sheet closes |
| translation | TRY | meaning appears under the ayah | back to the state before the tour |
| tajweed | TRY | tajweed colours turn on/off (if the control opens a panel: panel opens, script/tajweed not changed) | back to before; panel closes |
| reciter | TRY | opens the reciter picker (no reciter is changed by the tour) | picker closes |
| text-only | TRY | buttons hide | buttons come back (must, or later steps have no controls) |
| reading | read-only | - | - (changes whole layout; too heavy) |
| browse | TRY | opens Surahs/Juz/search sheet | sheet closes |
| account | TRY | opens the settings/profile sheet | sheet closes |
| feedback | read-only | - | would open a form that sends data |
| install | read-only | - | native/OS prompt, not ours |
| favourites | read-only | - | tapping would save the user's data |
| bookmark | read-only | - | tapping would save the user's data |
| share | read-only | - | opens OS share / video record |
| community | read-only | - | network, comments |
| play | TRY | recitation starts | audio pauses, back to the pre-tour ayah/position |
| ready (no target) | read-only | - | - |

Read-only steps keep today's text card with Next. Assumption: the architect may move one step between modes if the control turns out unsafe to drive (e.g. tajweed panel); any such change must be noted in design.md.

## State restoration (rule)
- The tour never leaves changes behind: every setting a try-step changed (translation, tajweed, text-only) returns to its value before the tour; open sheets are closed; audio is paused and the position returns to where it was. Nothing tried in the tour is saved to the user's stored settings. (Assumption; routine, owner-proxy to confirm in decisions.md.)
- Text-only is undone at that step's Next (not only at the end).
- Skip at any step: same restoration, then the tour closes and counts as done.

## In scope
- "Tap it" prompt, real tap handled by the real control, one-line confirmation, Next, on the TRY steps above.
- Skip on every step (tap-to-try and read-only).
- Tour reachable from Settings > App tour (exists: `OPEN_TOUR_EVENT`); must work with the new behaviour, and the Settings sheet it was launched from must not block the steps.
- Tamil and English strings for every new prompt and confirmation (`src/lib/i18n/tour.ts`); other app languages fall back to English like today's tour text (assumption: check how other languages are handled today).
- Website copy/demos that describe the tour kept in step (memory rule "site follows app"), if any mention it - for the release step.

## Out of scope / non-goals
- New tour steps or reorder of existing ones; new visual design of the lantern.
- Making read-only steps tappable; saving user data (bookmarks, favourites) from the tour.
- Tooltips, analytics on tour completion.
- Changes to the first-open order (splash > location > install > tour).

## Constraints
- First-open audio gesture rule (`src/lib/onboarding.ts`): `finishStage("tour")` must still run synchronously in the tap that ends the tour, so the onboarding-done listener (autoplay) starts inside a user gesture. The tour's own Play tap is a real gesture and may start audio; ending the tour must pause that audio before/without breaking the later autoplay-on-done. A tour started from Settings has onboarding already finished.
- Tour state event `TOUR_STATE_EVENT` keeps folding the big player on tablet/desktop; a tapped control must remain clickable while the tour overlay is up (today the overlay may block taps).
- Deep-link arrival: tour is only offered by the chip, as today.
- Phone and desktop layouts; RTL languages; a step whose control is missing is skipped as today.
- Free tier only; no new dependencies.

## Size and roles
M. Roles: ux-designer (the tap prompt, confirmation line, Skip placement, small screens), solution-architect (how the overlay lets taps through and how state is snapshotted/restored), frontend-developer, code-reviewer, qa-engineer (phone + desktop, EN + Tamil). No backend. automation-tester optional (restore-state logic).

## Open questions
No owner-level blockers. Routine (for owner-proxy): restore-everything rule above; read-only list above. Owner may overrule by remark.
