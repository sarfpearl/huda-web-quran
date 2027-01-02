# Page step: replace the hero prototype with the video (REQ-009)

The owner approved the video. It is on R2 already.

1. New `src/app/(site)/mobile-app/AppVideo.tsx` (client component, props `{ ta: boolean }`), replacing `AppDemo.tsx` in `AppClient.tsx` (the hero `.phones` block; keep `<ProtoNote>` right under it).
   - Phone frame like AppDemo's `.huda-demo-phone` / `.huda-demo-screen` (aspect 393/852, same radii, shadow, max widths 270px, 300px at >=1024px, mobile padding).
   - `<video muted loop playsInline preload="metadata">`, src `mediaUrl("/videos/app-demo/v1/huda-app.mp4")`, poster `mediaUrl("/videos/app-demo/v1/poster.webp")` (helper in `src/lib/media.ts`), `aria-label` describing the walkthrough in en / ta.
   - Autoplay from an effect, and not when `prefers-reduced-motion: reduce` (then the poster shows with the play button). Pause while off screen (IntersectionObserver), resume only if the visitor has not paused it.
   - One 44px round pause/play button below the phone (PlayIcon / PauseIcon from `src/components/ui/Icon.tsx`), `aria-label` and `data-tip` in en / ta, styled like AppDemo's `.huda-demo-nav`. Its state follows the video's `play`/`pause` events, so a blocked autoplay shows "play".
   - Handle `video.play()` rejection silently.
2. Delete `AppDemo.tsx`, and in `public/app/v2/` every file except `schedule.webp`, `masjid.webp`, `tasbih.webp`, `qada.webp`.
3. Remove CSS in AppClient.tsx only if it served AppDemo alone. Fix the stale comment above INSIDE that mentions "simulator screenshots from the HuDa Right project" (they are design screens). Check `.phones` still has a sensible height on 1440, 1024, 900 and 375 px so nothing overlaps or leaves a large gap.
4. `public/sw.js` VERSION is already bumped to v9 for this branch: only make its comment say "video" rather than "demo".

Rules: no new dependencies; do not commit; do not touch other pages. Done means `npx tsc --noEmit` passes. Claude runs the build and the browser checks.
