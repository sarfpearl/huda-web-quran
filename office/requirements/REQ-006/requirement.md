# REQ-006 — Use less mobile data

Source: office/user-feedback.md item #1 (first real user test, 2026-12-13: "uses a lot of mobile data"). Owner approved starting.

## The ask (plain words)
A new user on mobile data felt the app ate their data. Make a normal session use clearly less data, and prove it with numbers (before / after).

## Why
Most listeners are on phones, many on limited plans. Surprise data use makes people uninstall or avoid opening the app. Today every Surah/Juz loads a looping background video (2-4 MB, `preload="auto"`) before any recitation, so a few Surahs = 10-20 MB. Audio is fetched ayah by ayah and never stored (`public/sw.js` skips audio/video), so replaying costs data again.

## In scope
1. **Measure** one reference session before and after (numbers go in the QA report and release notes).
2. **Background video data saver**: still artwork instead of video when the connection is mobile data, Save-Data is on, or the connection is unknown-but-risky (see fallback). Settings choice "Background video: Always / Wi-Fi only / Off", default **Wi-Fi only**. Video must not download (`preload="none"`, no src fetched) when it is not allowed.
3. **Keep played audio on the device**: service-worker cache for recitation and meaning audio with a size limit (oldest removed first), so a Surah heard once replays without data.
4. Tell the user the result (a short Tamil/English line in Settings next to the choice; exact copy by UX).

## Out of scope (non-goals)
- "Download Surah for offline" button (later requirement).
- Re-encoding/shrinking the videos or audio files, CDN changes, any paid service (free tier only).
- Changing text, Mushaf images, fonts or API caching rules, except as needed for audio.
- Server-side or account-synced setting (setting is per device).

## Detecting "Wi-Fi" (constraint and fallback)
- Chrome/Android/desktop Chromium: Network Information API (`navigator.connection`: `type === "cellular"`, `saveData`, `effectiveType` 2g/3g).
- **iPhone Safari and home-screen (PWA) app: the API does not exist.** The browser cannot tell Wi-Fi from cellular. Fallback (assumption, owner may overrule): treat the connection as **unknown**, and under "Wi-Fi only" show **still artwork** (safe for data) with a one-tap "Play video" on the background; users who want video everywhere pick "Always". Same rule for any browser where the API is missing or `type` is undefined. Desktop Chromium reporting `ethernet`/`wifi` counts as Wi-Fi.
- Save-Data on (where reported) always forces stills under "Wi-Fi only".

## Data rules
- Setting key stored in localStorage on the device; values `always | wifi | off`; default `wifi`; invalid/missing value reads as `wifi`.
- Audio cache limit (assumption): 150 MB total across recitation + meaning audio; oldest entries removed first; cache only completed responses (HTTP 200/206 handled so a partial range never plays back as full audio).
- Cache is cleared when the service-worker VERSION is bumped, and a "Clear saved audio" control is out of scope unless UX adds it cheaply (open item for architect).

## Replaces / breaks
- Replaces the current always-on video preload in SurahCinematicBackground, JuzCinematicBackground (and ImmersiveBackground if it loads video).
- Changes sw.js rule "never stores audio or video": audio becomes stored (video stays unstored).
- Adds a row to Settings (settings is reached via the profile menu).

## Open questions
None block work. Assumptions above (iPhone fallback, 150 MB, default Wi-Fi only) are listed for the owner to overrule at review. No money or new-product decision needed.

## Size and roles
**M.** Roles: ux-designer (Settings row, still/"Play video" affordance, copy), solution-architect (detection, SW audio caching incl. range requests on iOS), frontend-developer, code-reviewer, qa-engineer (measurement, real iPhone + Android check), release-engineer. No backend change expected.
