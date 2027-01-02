# User feedback log

What real users tell the owner, in order. Each item gets a status and, once
work starts, its requirement id (office/requirements/<REQ-ID>/).

| # | Date | From | What they said | Status | REQ |
|---|---|---|---|---|---|
| 1 | 2026-12-13 | First user test (new user, never used the app) | **Uses a lot of mobile data.** | Requirements written (step 1) | REQ-006 |
| 2 | 2026-12-13 | Same user | **Onboarding tour is text only.** A new user would rather tap the real button and see what happens ("I tapped it, this happened, OK — what's next?") than read about it. Example: Text-only — tap it, see the buttons hide, then the next step. | Plan proposed, waiting for owner OK | REQ-007 |

## Notes from the code (2026-12-13)

### 1. Data use
- Every Surah/Juz has a looping background video, 2–4 MB each, `preload="auto"`
  (JuzCinematicBackground, SurahCinematicBackground). Opening a few Surahs = 10–20 MB
  before any recitation.
- Recitation and meaning audio are fetched ayah by ayah (3 ahead). The service worker
  (`public/sw.js`) never stores audio or video, so replaying a Surah fetches it again
  unless the browser's own cache kept it (iPhone often does not for ranged media).
- Not yet measured: total MB for one real session (open app → one Surah with meanings).
  Measure first, then fix, then measure again.

Proposed fix:
1. Measure one session (before).
2. "Data saver": on mobile data / Save-Data / low-data mode, show the still artwork
   instead of the video (`preload="none"`); a Settings switch "Background video:
   Always / Wi-Fi only / Off", default Wi-Fi only.
3. Keep played audio on the phone (service-worker audio cache with a size limit), so
   a Surah heard once plays again without data.
4. Later, optional: "Download this Surah for offline".
5. Measure again (after) and tell the user the numbers.

### 2. Try-it tour
- The tour (`src/components/home/FirstVisitTour.tsx`, steps in `src/lib/tour/steps.ts`)
  points the lantern at each button and shows a text card; the user only reads.

Proposed fix: make the safe steps "tap to try": the card says "Tap it", the user taps the
real button, the app does the real thing (text-only hides the buttons, translation shows
the meaning, tajweed colours appear, play starts), a one-line "That's it — …" shows, then
"Next". Steps that open a big sheet (prayer times, browse, settings) open it and close it
again on Next. A "Just tell me" / Skip stays on every step.
