# REQ-007 — Stories

Common: "tour open" = on a TRY step. Values below assume English; Tamil shows the Tamil string of the same text.

## S1 — Tap the real control and see the result (core)
1. Given the translation step is shown, When the user taps the real Translation button, Then the app shows the translation under the ayah, and a one-line confirmation "That's it - ..." replaces the hint within 1 second.
2. Given the step shows the prompt "Tap it", When the user has not yet tapped, Then Next is available but no confirmation is shown (user may move on without trying).
3. Given the confirmation is shown, When the user taps Next, Then the tour moves to the following step.
4. Given a TRY step, When the user taps anywhere outside the real control and the card (not Skip/Next), Then nothing in the app changes.
5. Given a tap-to-try step, When the user taps the real control a second time, Then it behaves as the real control would (e.g. toggles back) and the confirmation stays or updates; no error, no stuck state.

## S2 — Text-only try
1. Given the text-only step, When the user taps Text only, Then all buttons except the lantern card and the show-controls control hide and the confirmation reads that the buttons are hidden.
2. Given buttons are hidden by the tour, When the user taps Next, Then the buttons are visible again before the next step is shown, and the next step's control is highlighted.
3. Given the user did not tap Text only, When Next is tapped, Then nothing changes.
4. Given Text only was tried, When the tour has ended, Then the one-time "Show the controls" tip does not appear afterwards (the tour restored the controls itself).

## S3 — Sheet steps (prayer, browse, settings/account, reciter)
1. Given the prayer step, When the user taps the Prayer button, Then the prayer-times sheet opens with the day's times and the confirmation shows.
2. Given the sheet is open, When the user taps Next, Then the sheet closes and the next step is shown with its control highlighted.
3. Given browse (Surahs/Juz/search) and account (settings) steps, When tapped, Then the same open-then-close-on-Next behaviour applies; no setting is changed by opening.
4. Given the reciter step, When the picker is opened and Next is tapped, Then the picker closes and the selected reciter is unchanged.
5. Given a sheet is open, When Skip is tapped, Then the sheet closes and the tour ends.

## S4 — Tajweed
1. Given the tajweed step, When the user taps the control, Then the real effect shows (tajweed colours on the ayah, or the panel opens) and the confirmation shows.
2. Given tajweed was changed during the tour, When Next or Skip is tapped, Then tajweed is back to its pre-tour value and the stored setting is unchanged.

## S5 — Play try and audio
1. Given the play step, When the user taps Play, Then recitation starts (sound within 2 seconds, on first open too: the tap is the gesture) and the confirmation shows.
2. Given audio is playing from the tour, When Next, Skip or the final card's Done is tapped, Then audio is paused and the player is on the ayah it was on before the tour.
3. Given first-open onboarding, When the user ends the tour by a tap, Then `finishStage("tour")` runs inside that tap and the later autoplay-on-done still starts on iPhone Safari (no "tap to play" block) - unless the tour already paused to restore state, in which case autoplay still starts as it does today.
4. Given the tour was opened from Settings (onboarding already finished), When it ends, Then no extra autoplay starts.

## S6 — Restore state after the tour
1. Given translation, tajweed, text-only and audio were all changed during the tour, When the tour ends (finish or Skip), Then each equals its value before the tour: translation on/off, tajweed on/off, controls visible, audio paused, same ayah.
2. Given the user reloads the app after the tour, Then stored settings equal those before the tour (nothing tried was saved).
3. Given a sheet is open when the tour ends by any route (Skip, last card, navigating away, Escape/back), Then no sheet remains open.

## S7 — Skip on every step
1. Given any step (TRY or read-only, first to last), Then a Skip control is visible and tappable on a 360 px-wide phone and on desktop.
2. Given Skip is tapped, Then the tour closes, S6 restoration applies, the tour is marked done (it does not return on next open) and the content browser stage follows as today.

## S8 — Read-only steps
1. Given reading, feedback, install, favourites, bookmark, share, community, When shown, Then the card is today's text with Next and Skip, no "Tap it" prompt, and tapping the highlighted control does not trigger its action.
2. Given a read-only control is highlighted, When the user taps it, Then no bookmark/favourite is saved, no share/feedback/install prompt opens.

## S9 — Reach from Settings
1. Given Settings > App tour > Show again, When tapped, Then the settings sheet closes and the tour starts at the intro card.
2. Given the tour opened from Settings, When it finishes or is skipped, Then restoration applies and the user lands on the home screen, not back in Settings.

## S10 — Languages and layout
1. Given app language Tamil, When the tour runs, Then every prompt, confirmation, Next and Skip appears in Tamil; given English, in English; given another language without tour strings, English (as today).
2. Given an RTL language, Then card and lantern placement mirror as today.
3. Given a step's control is not on screen (e.g. phone vs desktop, no share link), Then the step is left out, as today.
4. Given tablet/desktop, When the tour is open, Then the big player is folded and opens again 2 seconds after the tour (as today) and a tapped Play still works.

## S11 — Unhappy paths
1. Given no network, When the user taps Play or Prayer, Then the app shows its normal offline behaviour, the confirmation does not claim success, and Next still works.
2. Given the user taps the real control twice quickly, Then the app is not left in a mixed state and Next works.
3. Given the page is reloaded mid-tour, Then the tour is not marked done, no tour-made setting persisted, and the tour is offered again as today.
4. Given the user rotates the phone or resizes the window mid-step, Then the lantern re-aims at the control and the step stays usable.
