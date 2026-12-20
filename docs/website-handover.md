# Website (feat/website) — handover, 2026-11-28

All work from the website chats is committed on `feat/website` and pushed for a Vercel preview.
Those chats are archived; start fresh chats from this note.

## Rules that still apply
- Reply to the owner only in Tamil; short replies.
- Free tier only. Never show the owner's phone number or location. Logo only `public/Huda_Logo_Master.png`. No star or khatam patterns.
- Icons: Hugeicons (`SiteIcon`) or `src/components/ui/Icon.tsx`. Every icon-only button gets a `data-tip`.
- Site Arabic: Uthmani + Tajweed (QPC v4 glyphs), or IndoPak everywhere when chosen; right-aligned.
- Future promises carry "in shā’ Allāh" / "இன் ஷா அல்லாஹ்".
- Dev server: `preview_start {name:"site-dev"}` → http://localhost:3091 (LAN: http://192.168.1.5:3091). The app stops it now and then; restart it the same way.
- Test sheet: Google Sheet `1eowPI9NRQb7_1y8jGbQKXQTqzeOKg7g0j-EWdm2XMT0`. Claude has read-only access. Cell C4 of "எப்படி சோதிப்பது" still says `:3092`; the owner changes it.

## State per sheet tab
- **முக்கிய பக்கங்கள் (rows 1–21)**: done and approved: Support, Credits, Press, What's new, Legal, HuDa Web app pages.
- **சூராக்கள் (114)**: `/surah/N/read`. Crawl of 114 × en/ta × 390/1280 passed. The anchor fix (`scroll-mt-[124px]`) is in SurahReader, JuzReader and MushafReader. Still to do: re-crawl after the famous-ayah session's reader changes (ayah-area toolbar, ScrollJump, AsideToggle, text size). Crawl script: `playwright-core`; see the old session's notes.
- **ஜுஸ்உ (30)**: done. It touched the same shared reader files, so check Surah and Juz together once more.
- **பிரபல ஆயத்கள் (30)**: done and approved. Owner-requested reader changes: toolbar and scroll buttons stay within `#ayah-area`; `ScrollJump` row in the `ReaderAside` slot on desktop and a left-edge strip on phones; `AsideToggle` (localStorage `huda-site-aside-hidden`).
- **மொழிப் பக்கங்கள் (47)**: headings, tab titles and descriptions now in each of the 37 languages. The translation language is one setting across reader, header and app (`reading.tsx`). Open question for the owner: write Surah names in each language's own script? (There is no data for them yet.)
- **கற்க + வலைப்பதிவு (17)**:
  - 8 guides now have 22 short clips with a box zoom lens (en + ta); the other steps are real screenshots. Re-runnable scripts are in `scripts/learn-media/` (output in `.learn-media/`, gitignored).
  - Blog author is "Afreen Parveen".
  - Two clips the owner should still look at: bookmark-remove (shortened) and reading-mode bookmark-added (is the toast inside the lens?).
- **App notice icons**: each player notice has its own icon. Wi-Fi icon added to `Icon.tsx`.

## App files changed on this branch (watch for merge conflicts)
- `src/components/home/ImmersiveHomeClient.tsx`: bookmark added/removed notices, notice icons, listen-link autoplay. `main` has since merged PR #298/#302 (deep link plays first, tour invite chip), which also changed this file. Resolve carefully when merging to `main`.
- `src/lib/i18n/home.ts`: "Bookmark added/removed" strings.

## Merge to main
Owner merges everything together at the end, after testing the Vercel preview. Squash, and keep big media in mind (push proxy limits).
