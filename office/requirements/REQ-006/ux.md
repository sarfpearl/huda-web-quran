# REQ-006 UX — Use less mobile data

Reuse only: Settings list in `src/components/home/SettingsPages.tsx` (`GROUP`, `TAB_TRACK`, `TAB`, `SELECTED_TAB`, `UNSELECTED_TAB`, radiogroup pattern as in "Background" Video/Image), `t(lang, ...)` copy, `data-tip` tooltips, icons from `src/components/ui/Icon.tsx`. No new component, no new icon, no star motifs. Dark glass look as the rest of Settings.

## 1. Settings: "Background video" (S4)
Placement: a new `GROUP` card directly under the existing "Background" card (Video/Image + Dim), above "App tour". Reached only via profile menu > Settings, as today.

Layout (top to bottom inside the card):
- Heading row: `VideoCameraIcon` (h-5 w-5, text-emerald-300, like "Send feedback" row) + label "Background video" (text-sm font-semibold text-white).
- Radiogroup (`TAB_TRACK`, 3 segments, `TAB` each, min-height 44px): "Always" / "Wi-Fi only" / "Off". Selected = `SELECTED_TAB`. `role="radiogroup"` aria-label "Background video"; each `role="radio"` with `aria-checked`; arrow keys move, Space/Enter select. Applies at once, no Save button, no toast.
- Helper line (text-xs text-sand-200/80, changes with the selected option, `aria-live="polite"`):
  - Always: EN "Video plays on every connection, even on mobile data." / TA "எல்லா இணைப்பிலும் வீடியோ ஓடும்; மொபைல் டேட்டாவிலும்."
  - Wi-Fi only (default): EN "Saves mobile data: video plays on Wi-Fi, a still picture shows otherwise." / TA "மொபைல் டேட்டாவைச் சேமிக்கும்: Wi-Fi-யில் வீடியோ, மற்றவற்றில் நிலைப் படம்."
  - Off: EN "A still picture always, no video data used." / TA "எப்போதும் நிலைப் படம்; வீடியோவுக்கு டேட்டா செலவாகாது."
- Second helper line (always shown, text-xs text-sand-200/60), audio saved (S5): EN "Recitation you have heard is kept on this device, so replaying uses no data." / TA "கேட்ட ஓதல் இந்தச் சாதனத்திலேயே சேமிக்கப்படும்; மீண்டும் கேட்க டேட்டா தேவையில்லை."
- iPhone / no-detection note (shown only when the connection API is missing, under "Wi-Fi only" only), text-xs text-amber-300/90: EN "This browser cannot tell Wi-Fi from mobile data, so a still picture shows. Tap Play video on the picture, or choose Always." / TA "இந்த உலாவி Wi-Fi-யையும் மொபைல் டேட்டாவையும் பிரித்தறிய முடியாது; அதனால் நிலைப் படம் தெரியும். படத்தில் “வீடியோவை ஓட்டு” அழுத்தவும், அல்லது “எப்போதும்” தேர்வு செய்யவும்."
- No "Clear saved audio" control (out of scope; answers architect's open item: not added).

States: first run = Wi-Fi only selected; corrupt/missing value = Wi-Fi only (no message); storage unavailable = row still works for the session, no error shown. Long Tamil text wraps (no truncation); segments use text-xs with `leading-tight`, may wrap to 2 lines at 320px width, height grows, never overflows. Largest text size: card grows, scrolls with the list. RTL (Arabic UI): segments order mirrors via logical flex; icon sits at start. Contrast: white / sand-200/80 on the dark card >= 4.5:1; sand-200/60 helper is 12px secondary, keep >= 4.5:1 or raise to /70 if the check fails.
Taps: 2 from Settings open (find row, tap option).

Segment labels TA: "எப்போதும்" / "Wi-Fi மட்டும்" / "நிறுத்து".

## 2. Still artwork and "Play video" (S2, S3, S6)
Where: Surah and Juz pages (SurahCinematicBackground, JuzCinematicBackground, ImmersiveBackground when video).
- Still = the existing image-mode artwork for that page (same poster the video starts with, so no jump; same dim value as the video setting; same size and crop, so layout, text legibility and scroll are unchanged). Swap video to still is an instant cross-fade 200ms ease-out; with Reduce Motion, no fade (instant). No spinner, no video bytes, `preload="none"`.
- Affordance "Play video" shown only when the still is due to unknown connection (iPhone/no API) under Wi-Fi only. Not shown for Off, cellular, Save-Data or reduced-motion (there the choice is deliberate; user changes it in Settings).
  - Pill button, bottom-end of the background, above the player strip, clear of verse text and the player controls: `PlayIcon` (h-4 w-4) + text "Play video"; min 44x44px target; glass pill (bg-black/45, border-white/15, text-white 12px semibold, backdrop blur). `data-tip` "Play video" (EN) / "வீடியோவை ஓட்டு" (TA); `aria-label` same.
  - Tap: that page's video loads and plays; button changes to loading (`DotLoader` small in place of icon, text "Loading video", disabled) until first frame, then fades out (200ms). Choice not saved; next page shows the still again.
  - Error (video fails/offline): back to the still, button returns, no alert; tooltip/aria "Video could not load. Try again." / "வீடியோ ஏற்றப்படவில்லை. மீண்டும் முயலுங்கள்." shown as a 3s inline text beside the pill (`role="status"`).
- Connection switches Wi-Fi to cellular while open (S2.5): video pauses, still fades in, no button (connection is known), nothing announced visually; screen reader `role="status"` hidden text "Video paused to save mobile data." / "மொபைல் டேட்டாவைச் சேமிக்க வீடியோ நிறுத்தப்பட்டது."
- Reading order: page content first, then the "Play video" button last (decorative background is `aria-hidden`; the still has no alt).
- Offline: still shows from cache if available; button hidden when offline.

## 3. Audio cache (S5)
No screen of its own. Silent behaviour; failures show nothing. Offline with a never-heard ayah keeps the existing failed/offline message (no new copy). Only the single Settings line above tells the user.

## 4. Counts and checks
Main task (watch video on mobile data once): 1 tap on the pill. Always-on: 2 taps in Settings. All new tap targets >= 44px; all icon-only controls have `data-tip` plus aria-label (the pill has visible text, tooltip kept). New copy strings must be added to the `t()` tables in both Tamil and English.

## Notes for others
- Frontend: segment/helper copy above is final; the keys "Background video", "Always", "Wi-Fi only", "Off" (existing key), "Play video" are new except "Off".
- Visual-designer not needed.
