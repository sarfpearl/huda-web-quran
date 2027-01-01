# REQ-010: Review

**Verdict: APPROVED** (2027-01-01, code-reviewer). Uncommitted diff in worktree `web-quran-path`, 26 files. Blocker 0, Major 0, Minor 1, Nit 1.

## Checked
- Ran `npx tsc --noEmit`, `node --check public/sw.js` and the brief's grep: all clean. I did not rebuild; I ran the existing `.next-prod` build with `next start`.
- `/app?reciter=abc&x=1` gives 307 to `/web-quran?reciter=abc&x=1`; `/web-quran` gives 200 with the full-screen player frame; `/app/app-done.webp` still gives 200.
- Canonical, sitemap, and the installed-app redirect on `/` all use `/web-quran`. Seven site pages served no old `/app` link.
- Segment checks: `MainLayout` `isHome` is updated, and `web-quran` is rightly absent from `SITE_ROOTS` (exact match, so "web" does not catch it). `SiteNav active="app"`, `DeviceTabs` and the faq ids are untouched, as they should be.
- Service worker: precache, offline fallback and both push defaults moved; VERSION v8 to v9.
- Sign-in: the callback path is unchanged; the default return is `/web-quran`; an old saved `/app` return goes through the redirect.
- PWA: `id` stays `/`, so the changed `start_url` does not make a second app.
- Principles: none broken. No automated tests cover routes in this change; the checks above were by hand.

## Findings
- **Minor** `public/sw.js:212`: a home-screen app installed earlier with start address `/app`, opened offline after v9 is active, gets the cached `/web-quran` page while the address stays `/app`. `MainLayout.tsx:17` then sees `/app`, so the player loses its locked full-screen frame (from reading the code, not reproduced). Online it redirects correctly. Only existing testers are affected; reinstalling fixes it. Optional fix: in `offlinePage`, return `Response.redirect("/web-quran" + url.search)` when the path is `/app` and `/web-quran` is cached.
- **Nit** `src/components/home/QuranEngagement.tsx:149`: comment still says `/app → /surah/1`.

## Not checked
Real iPhone or Android install, offline opening, a real push tap, and a real Google sign-in.
