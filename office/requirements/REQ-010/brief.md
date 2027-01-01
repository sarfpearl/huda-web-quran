Goal: the web Quran player moves from the address /app to /web-quran.

Do:
- git mv src/app/app src/app/web-quran; canonical in its page.tsx -> /web-quran.
- Replace the route "/app" with "/web-quran" everywhere it means the player: src/app/sitemap.ts, src/app/(site)/** (href="/app", TO_APP script in page.tsx), src/components/** (hrefs incl. /app?reciter=, pathname checks and comments in MainLayout, ImmersiveHomeClient, deepLink.ts), src/lib/auth/account.ts, src/lib/reminders/messages.ts, public/manifest.webmanifest start_url, public/sw.js (all uses; also bump VERSION by one), scripts/learn-media/clips.js and shots.js.
- next.config.mjs redirects(): add { source: "/app", destination: "/web-quran", permanent: false }.

Do not touch: image paths "/app/*.webp" in mobile-app/AppClient.tsx, public/app/, the words "app" used as ids/tabs (SiteNav active="app", DeviceTabs, faq ids), office/ files. No other edits, no commit, no push.

Done means: `grep -rnE "['\"\`(]/app([?'\"\`)]|$)" src public/sw.js public/manifest.webmanifest scripts/learn-media` shows nothing, and `npx tsc --noEmit` and `NEXT_DIST_DIR=.next-prod npx next build` pass.
