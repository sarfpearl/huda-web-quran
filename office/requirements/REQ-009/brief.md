# Brief (REQ-009): new app screens on /mobile-app

Goal: the hero of /mobile-app becomes a tap-through demo of the new app, and the 4 lower screenshots become the new ones.

Files
- NEW `src/app/(site)/mobile-app/AppDemo.tsx` ("use client", typed, no new dependencies): `export default function AppDemo({ ta }: { ta: boolean })`.
- `src/app/(site)/mobile-app/AppClient.tsx`: remove `FLOW`, `AppFlow` and CSS only they use; render `<AppDemo ta={v.lang === "ta"} />` where `<AppFlow>` was. Keep the "prototype" note (`ProtoNote`) under the demo. Replace `INSIDE` with, in order: schedule, masjid, tasbih, qada (`/app/v2/<name>.webp`, 590x1278, aspect 393/852; fix `.inside-phone` ratio and img width/height). Keep the existing schedule and qada texts; write short en+ta titles and one-line texts for masjid ("When to leave" for the masjid) and tasbih (count dhikr; a heart that comes alive).
- Images are ready in `public/app/v2/`. Do not edit or regenerate them. Do not delete old images.

Demo (design size 393x852; position everything in % of it so it scales; phone frame like `.flow-phone`, 270px wide, 300px on desktop, never wider than the screen)
- Screen "launcher": CSS-drawn phone home screen (soft wallpaper, clock 4:14, a few plain grey-tint app squares without names), Huda icon `/app/v2/huda-icon.webp` with label "HuDa", gently pulsing, hint "Tap the HuDa icon". Tap → app with a zoom-in.
- Screen "app": `base.webp` full, over it `<prayer>-<state>.webp` at top 140/852, height 612/852. Prayers in order asr, dhuhr, fajr, tahajjud; start at asr. Swiping the card to the RIGHT (finger moves right) goes to the next one in that order (earlier prayer), left goes back; slide animation; vertical page scroll must still work (touch-action: pan-y). Also visible previous/next arrow buttons beside the phone, ArrowLeft/ArrowRight keys, and 4 dots with prayer names.
- states per prayer: ask, done-home, done-masjid, missed (dhuhr, fajr, tahajjud), reminded (asr). Each prayer keeps its state.
- Transparent buttons with aria-label, coordinates x,y,w,h:
  - ✓ 113,554,64,64 and ✗ 217,554,64,64 (in ask; ✓ also works in missed and reminded).
  - ✓ asr/dhuhr/fajr → sheet `<prayer>-where.webp`, pinned to the bottom, dim scrim behind, slides up. tahajjud ✓ → done-home directly.
  - where sheet, asr and fajr (top 514, h 338): close 24,530,44,44; Home 121,590,64,92; Masjid 209,590,64,92. dhuhr (top 465, h 387): close 24,482; Home 121,542; Masjid 209,542. Home → done-home, Masjid → done-masjid.
  - ✗ asr → sheet `still.webp` (top 552, h 300): close 24,568,44,44; confirm 325,568,44,44 → reminded. In ask, "Set the time" 120,678,153,40 opens the same sheet.
  - ✗ dhuhr/fajr/tahajjud → missed.
  - Pulse hint ring on ✓ and ✗ the first time.
- Below the phone: one short caption line (aria-live="polite") that says what to do or what happened, and a "Start again" button (back to launcher, states reset). Never say Qada for tahajjud (it is voluntary). All captions/labels in en and ta.
- Preload the images once the demo is near the screen. Respect prefers-reduced-motion (no slide, no pulse).
- Every icon-only button has aria-label AND `data-tip` (site tooltip). Icons: use Hugeicons paths the way AppClient's `I` map does. No star/khatam decorations. Colours: hero background #081b16, gold #d9b871.

Done means: `npm run build` passes (run `npx tsc --noEmit` too), no `/app/app-` or `/app/real-` reference remains in src, nothing outside these two files changes. Do not start a dev server, do not commit.
