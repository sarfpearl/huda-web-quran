# REQ-007 — UX: Tap-to-try tour

Reuses FirstVisitTour card (amber text on dark, `LanternArt`, tasbih beads, Skip / Back / Next pill buttons, `aria-live="polite"` body). Nothing new in the visual style. Icons: Hugeicons only (via `components/ui/Icon.tsx`); no star/khatam shapes (the existing 8-petal watermark behind the card is not touched; add nothing like it).

## 1. What changes on the card (TRY steps only)
Card = beads counter, title, **body line**, beads, button row. Only the body line and a small status row change; read-only cards stay exactly as today.

States of a TRY step (one at a time, same slot, no layout jump: slot min-height = 2 lines of 13.5px text):
| State | Body shows | Status row | Primary button |
|---|---|---|---|
| A. Waiting | step's existing text (1-2 lines) | "Tap it" prompt chip: pill, amber-300 text on amber/15% bg, Hugeicons `TouchInteraction01Icon` (fallback `Cursor01Icon`) 14px + text 12.5px/600 | Next (enabled, normal) |
| B. Done | the one-line confirmation, replacing the text, with `Tick02Icon` 14px in amber-300 before it | chip hidden | Next (same) |
| C. Offline / failed (S11.1) | the app's own message is shown by the real control; confirmation NOT shown, chip stays | chip stays | Next |
Swap A->B: 150 ms cross-fade, ease-out; Reduce Motion: instant. Chip has a soft 1.6 s pulse of the halo only (existing halo), static under Reduce Motion. Second tap on the control (S1.5): confirmation stays; if the control toggled back, line stays the same (no flicker). Next stays the amber primary; it never becomes disabled and never changes label (one primary action, 1 extra tap per TRY step, zero if user skips trying).
Screen reader: status row text "Tap the highlighted button to try it" (aria-label of chip); on B the live region announces the confirmation. Chip is not a button (control being tried is the target) - no tab stop.

## 2. Per-step flow (EN / TA)
Title and existing text unchanged (i18n/tour.ts). New keys: prompt, confirmation. Prompt text for all TRY steps: **EN "Tap it" / TA "தட்டிப் பாருங்கள்"**.

| # | Step | Mode | After the tap the user sees | Confirmation EN | Confirmation TA |
|---|---|---|---|---|---|
| 1 | intro | read | - | - | - |
| 2 | prayer | TRY | Prayer sheet opens with the day's times | That's it - here are today's prayer times. | அவ்வளவுதான் - இன்றைய தொழுகை நேரங்கள் இதோ. |
| 3 | translation | TRY | Meaning appears under the ayah | That's it - the meaning is now under each ayah. | அவ்வளவுதான் - ஒவ்வொரு ஆயத்தின் கீழும் பொருள் வந்துவிட்டது. |
| 4 | tajweed | TRY | panel opens, or colours on the ayah (architect decides) | That's it - tajweed colours the letters by their rules. (panel: "That's it - pick tajweed or the script here.") | அவ்வளவுதான் - தஜ்வீத் விதிப்படி எழுத்துகள் நிறம் பெறும். (panel: "அவ்வளவுதான் - தஜ்வீத் அல்லது எழுத்து வடிவத்தை இங்கே தேர்ந்தெடுக்கலாம்.") |
| 5 | reciter | TRY | Reciter picker opens | That's it - choose any voice here. Nothing is changed for now. | அவ்வளவுதான் - விரும்பிய குரலை இங்கே தேர்ந்தெடுக்கலாம். இப்போது எதுவும் மாறாது. |
| 6 | text-only | TRY | all buttons hide; only the ayah and the show-controls control remain | That's it - the buttons are hidden. Tap Next and they come back. | அவ்வளவுதான் - பட்டன்கள் மறைந்துவிட்டன. அடுத்து தட்டினால் திரும்ப வரும். |
| 7 | reading | read | - | - | - |
| 8 | browse | TRY | Surahs / Juz / search sheet opens | That's it - find any Surah, Juz or ayah here. | அவ்வளவுதான் - எந்த சூரா, ஜுஸ், ஆயத்தையும் இங்கே தேடலாம். |
| 9 | account | TRY | Settings / profile sheet opens | That's it - your settings live here. | அவ்வளவுதான் - உங்கள் அமைப்புகள் இங்கே இருக்கின்றன. |
| 10-15 | feedback, install, favourites, bookmark, share, community | read | tapping the control does nothing (taps absorbed; no ripple) | - | - |
| 16 | play | TRY | recitation starts, play icon becomes pause | That's it - the recitation is playing. Next will pause it. | அவ்வளவுதான் - ஓதல் தொடங்கிவிட்டது. அடுத்து தட்டினால் நிறுத்தப்படும். |
| 17 | ready | read | - | - | - |
Offline (play/prayer): no confirmation; chip stays; app's own offline message shows.
Copy rules: "That's it -" with a plain hyphen as the owner's wording (no em dash). Other app languages: fall back to English (as today).

Read-only cards: add a tiny muted line under the body? No - keep today's card. The only cue that it is read-only is the absence of the "Tap it" chip; the halo on the control has no pulse on read-only steps. Tapping the highlighted control: nothing (no feedback) - acceptable, the card says nothing, avoids extra copy.

## 3. Skip and Back
- Skip: visible on every step including the last-but-one; today it is hidden on the last card (that card's OK ends the tour, which is fine). Keep today's "Skip" text button, start of row, hit area 44 x 44 (pad to `min-h-11 min-w-11`; today ~36 px high, raise it). Label "Skip the tour" (exists).
- Back stays as today. Back from a TRY step to a step already tried: the state restores per architect; the earlier step shows state A again (not B).
- Skip / Next / Back are inside the card; card always above sheets (z above the sheet, below nothing).
- Skip while a sheet is open: sheet closes, 200 ms, then tour fades (existing close animation).

## 4. Layout on a 360 x 640 px phone
Existing rule kept: control in the top half -> lantern + card BELOW it; bottom half -> ABOVE it; card width = min(340, 360-32 = 328), margin 16. Card height now ~196 px (title, 2-line body, chip row folded into the body slot so height does not grow; beads; buttons).
- The card never overlays the control: gap = lantern 58 + 10 px each side. Rule for architect: after clamping to the screen edge, if the card rect still intersects the control rect (+ 8 px halo pad), flip to the other side; if neither side fits (control mid-screen on a short 568 px screen), use the side with more room and compact the card (body max 2 lines, beads row hidden) - never overlap.
- Controls at the bottom (play, bookmark, share, text-only if bottom): card goes above; verify play row on 360 x 640 leaves >= 214 px above it. Account/browse/prayer/translation/tajweed at top: card below.
- Safe areas: card Y clamp uses `env(safe-area-inset-top/bottom)` + 16.
- Largest text size (200%): body may reach 5 lines; card max-height = 70 dvh with the body scrolling; buttons stay pinned, never clipped. Tamil runs ~25% longer than English: confirmation lines are written to <= 2 lines at 328 px; test at 360.

### Sheet steps (prayer, reciter, browse, account) - the sheet opens under the user's tap
The sheet fills the lower ~60-90% of a phone, which would hide a card placed below/above the control. Rule: while a sheet is open the card docks to the TOP of the screen (below safe-area), lantern hung above its top-left (inline-start) corner at reduced size is not needed - keep the lantern on the control's chip row: lantern sits at the card's top edge centre, 10 px gap. Card in compact form: confirmation line (state B), buttons; title and beads hidden (title stays in the aria-label). Height <= ~120 px. The sheet must not be taller than `100 dvh - 140 px - safe-area` while the tour is up (architect: tour-mode max-height) so its header and first rows remain visible; the sheet's own backdrop does not close it while the tour is up (tapping outside: nothing, S1.4). If the sheet is its own full-screen page on 360 px, the compact card overlays its top bar only; Next still closes it.
After Next: sheet slides down 200 ms ease-in, then the lantern glides to the next control (existing glide); do not start the glide before the sheet is gone.

### Hit-testing (what the user can tap)
Only the control's rect (+ 4 px) passes taps through; everything else outside the card is inert, with no feedback. Control's real focus ring stays. The pool of light stays on the control. On desktop (>= 1024) same rules, card width 340, position beside/below per existing rule; the big player is folded (existing).

## 5. Text-only step detail
After the tap the whole UI hides. The card stays (it is the tour's own UI), plus the show-controls control (`data-tour="show-controls"`) remains visible; the lantern stays on the card's own tried control position (where the button was) - do not move to show-controls and do not show the one-time tip card. Next restores the controls first (150 ms fade-in), then the lantern glides on. Tapping show-controls yourself: controls return, confirmation stays.

## 6. Last card and start
- Intro card: text unchanged; button "Begin"; add under it a muted line (12.5px sand-200/70): EN "You'll tap the real buttons. Nothing you try is kept." / TA "நீங்கள் உண்மையான பட்டன்களைத் தட்டிப் பார்ப்பீர்கள். நீங்கள் முயல்வது எதுவும் சேமிக்கப்படாது." Sets expectation of restoration, answers "will it change my settings?".
- Ready card text unchanged, "OK" ends; audio paused silently, no extra toast. If anything was restored at end: no message (silent), the app is just as before.
- From Settings > App tour > Show again: sheet slides down 200 ms, then intro card.

## 7. Accessibility
- Contrast: amber-300 (#fcd34d) on card dark > 10:1; chip text amber-200 on amber/15% over card bg ~ 8:1; muted line sand-200/70 on card >= 4.5:1 (verify; raise to /80 if not).
- Targets >= 44 x 44: Skip, Back, Next (raise padding to py-2.5 / min-h-11); the controls themselves are the app's own.
- Focus: on opening a step focus goes to the card title (existing); the real control is reachable with Tab immediately after the card's buttons; Escape = Skip.
- Reading order: step counter, title, body/confirmation (live), Skip, Back, Next. Chip text is part of the body region and read once.
- RTL: card and lantern mirror as today; chip icon on the inline-start; `Tick02Icon` before text in reading order. Hand/touch icon is not mirrored.
- Reduce Motion: no pulse, no cross-fade, lantern jumps (existing behaviour), sheets still close without slide.
- Dark mode only (tour is always dark); no light variant needed.

## 8. States per TRY step
First run: A. Loading: control disabled/not yet drawn -> step left out (as today). Empty: n/a. Error/offline: C. Success: B. Long text/large numbers: wrap, card scrolls internally as in section 4. Quick double tap: no mixed state, B shows once.

## 9. New i18n keys (src/lib/i18n/tour.ts; EN key -> Tamil, others fall back)
"Tap it" ; the 9 confirmations above ; "Tap the highlighted button to try it" (aria) ; intro note. Frontend should name them by their English text like the rest.

## Needs from other roles
- Architect: tour-mode sheet max-height + inert backdrop; pass-through hole for the control; side-flip rule in 4; confirm tajweed panel vs colours (copy for both is ready).
- Frontend: raise Skip/Back/Next to 44 px; verify Hugeicons names (`TouchInteraction01Icon`, `Tick02Icon`) exist in the copied set, else nearest equivalents.
