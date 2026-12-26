# UI polish review (branch polish/ui-smoothness)

Method: Playwright (Chrome) on a separate dev server (:3457) and a production build (:3458),
phone 390x844, tablet 834x1112, desktop 1440x900. /app is dark-only (light and dark look the same).
Local limit: surah cover images 404 here (served from R2 in production), so the alt-text blobs in
screenshots are an environment effect, not a defect.

## Fixed
1. Search sheet, phone portrait: the sticky search field had no backing, so list rows ran through it.
   The StickySearch backing now shows whenever the row is stuck (was phone landscape only).
   Before/after: shots/search-overlap-before-after.png
2. Touch targets under 44 px with no hit-area extension: reciter, search, Translation/Tajweed buttons (40 px),
   footer Previous/Next ayah (28 px, 36 px effective). Hit areas extended invisibly; look unchanged.
3. Website pages: 180 ms fade-in on navigation (opacity + 4 px, off under prefers-reduced-motion):
   src/app/(site)/template.tsx

## Smoothness (production build, CPU 4x slow)
All flows hold 60 fps except opening the Surah/Juz search: one stall of 167 ms (phone) / 267 ms (desktop)
and a small layout shift on desktop (CLS 0.006). Scroll, reciter, profile, player minimize/expand: no frame over 50 ms.

## Waiting for owner OK
See the final report in the conversation.
