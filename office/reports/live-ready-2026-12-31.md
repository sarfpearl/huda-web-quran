# Live ready build, 31 Dec 2026

## LIVE, 31 Dec 18:21 (newest; replaces the "wait for the full deploy" lines below)
- PR 348 merged as b4601c2a; Vercel production deploy succeeded.
- R2: 1,331 files replaced, 0 wrong by MD5 (one was already right). R2 holds 8.952 GB of the free 10 GB. Old copies stay in `HuDa-Web/huda-media/3-working/r2-backup-2026-12-31/`; not needed so far.
- Before the merge, on the same commit: type check, lint (warnings only), 288 tests, reciter count check, production build.
- Checked on www.hudaguidance.com (desktop app's Chromium pane):
  - 76 of 76 links answer 200; no page says 51 reciters.
  - The 4 new clips are served at the links the player uses; 266 of the 1,328 data files sampled, all new.
  - Lit word against the clip or recitation: en 4:34 179/179 (from 12 s to the end), hi 18:19 286/286 (from 15 s to the end), ta 26:1 49/49, ta 28:1 54/54, Arabic 4:34 (Alafasy) 60/60 over 12 s. This compares with the timing files; nobody listened.
  - Phone size (375x812): the background video is 854x480.
- Not checked: Safari, iPad, a real phone, design-reviewer on the live build, the other 1,062 data files through the public address (their MD5 on R2 is right).
- Service worker v7 is active in a clean headless Chrome.
- Found on live, older than this build: What's new shows "November 2026" above the December entries (`WhatsNewPage.tsx:93` and `:103`, fixed text).
- Still open: sound after an iPhone call, Hindi 18:6/17/50/60, Tamil word times. Testers look again at links 2, 23, 24 and 28.

## Update, 31 Dec evening (newer than everything below)
- **Live now:** 47 reciters, 9 word by word (PR 347, 4155f651). 15 live pages opened: none says 51.
- **Joined since:** `fix/reciter-button-44` (profile button) and `fix/known-bugs-dec31` (meaning moves one line at a time, voice bars, opening logo, repaired word times: 72 Bengali, 69 Hindi, 68 Indonesian, 65 Urdu files). `origin/main` with PR 347 is merged in too.
- **Checks:** type check, lint, 288 tests, production build, 76 links, code review approved (`office/fixes-dec31/review-merge.md`, 2 Minor). Chrome only: not tried on a real phone.
- **R2 step 1 done:** 902 clips uploaded, each checked by MD5. R2 holds 8.943 GB; about 8.95 GB after step 3.
- **R2 steps 2 and 3 wait for the full deploy:** 4 clips and 1,328 data files (69.5 MB). The old copies of all 1,332 are in `HuDa-Web/huda-media/3-working/r2-backup-2026-12-31/`.
- **iPhone call:** the owner tried it, sound still does not come back. No other web fix is known; the "Copy" log from his test is needed.
- **Dropped for now (owner):** small Android phone sideways (740x412).
- **Still running elsewhere:** Tamil word times. Hindi 18:6/17/50/60 wait for Google's spending cap; reminder set for 20:40.

---

Branch `test/ready-build-dec31` (local only), on top of `test/ready-build-dec28` (a749a5a8). Merges into main (62b29ec7) without conflicts.

## Joined today
- `fix/reciter-count-47` (9472989c): 47 reciters, 9 with word-by-word, Tamil and English.
- Tamil 26:1 and 28:1: longer "தா", times, length and revision (f49afb48).
- Owner's test list, 31 Dec (27376fe8, 27cb5aed, e473e491, b5f180bb): quick-tap zoom, play on after a call, text jumping, full screen room, gap between ayahs, haptics, notices.
- Hindi 18:19: times, length, revision 2 (6a8aeca7).
- English 4:34: times, length, revision 2 for the cut clip (f5758b7e). The other English word times (2ef7e998) were already in the 28 Dec build.
- Search sheet: last row clears the mic and logo buttons (64a50d27, code by Antigravity).
- `fix/reciter-button-44` (f3c136f9): 44 px tap area for the reciter button (40 px wide on phones under 360 px). Not tried on a real phone.
- Lists with a search box on phones: title and search box are one solid bar once scrolled, so rows no longer show through (owner's request, code by Antigravity).
- Sideways phones: the About logo sits beside the mic and search result cards are shorter, so the last row or card is fully visible above the buttons (code by Claude).
- Opening animation: at least 2 s instead of 1.7 (owner's request, code by Antigravity). Measured 2.00 s at four screen sizes; no extra wait when the page needs longer.

## Checks on this build
- Type check 0 errors, lint clean, unit tests 177/177, reciter count check, meaning times check for Surah 4 and 18 (en, hi), production build: all pass.
- Browser, port 3430, the two new clips played from local copies: the lit word matched the voice in 106/106 samples (hi 18:19) and 178/178 (en 4:34, up to 29 s).
- The local copies came from a two-line change made only for that build and reverted; it is not in any commit. `public/test-audio/` is git-ignored: delete it before any build meant for live.

## R2, in this order, only after the owner's OK
1. 902 clips from `media-staging/videos-480` to `videos-480/` (0.607 GB). `upload-to-r2.mjs` has no category for it yet. A sample URL answers 404 today, so this must be up before the deploy.
2. Back up, then replace `audio/meaning/v1/cruz/en/004034.mp3` (202,988 bytes) and `audio/meaning/v1/cruz/hi/018019.mp3` (203,276 bytes).
   Also back up, then replace the two Tamil clips with the longer "தா": `audio/meaning/v1/cruz/ta/026001.mp3` and `audio/meaning/v1/cruz/ta/028001.mp3`, from `HuDa-Web/huda-media/1-live-copy/` (24,620 bytes each, md5 `338eebb1a62f958d15a98c4111b994cf`). The old ones (16,508 bytes each, md5 `889e7114c819add0e9e00cdbfbbb26ca`) are kept in `HuDa-Web/huda-media/3-working/ta-26-28-long-taa-2026-12-31/before/`.
3. Right after that, 1,054 changed data files (54.2 MB, mostly replacing old ones): 937 Arabic word times, 114 English, 1 Hindi and 2 Tamil meaning times (`public/data/meaning-timings/cruz/ta/26.json` and `28.json`, changed in f49afb48). Tamil `14.json` is the same as on R2.
4. Deploy straight after 2 and 3.

Storage: 8.34 GB measured on 28 Dec; about 8.95 GB after. Limit 10 GB. Do not upload the local `quran-cbr/abdulbaset/2.mp3`.

## Not joined (not finished on 31 Dec)
- Hindi 18:6, 18:17, 18:50, 18:60: not recorded; Google's monthly spending cap stopped it.
- iPhone resume after a call: the fix is joined (27cb5aed), but not confirmed until the owner tries it on a real iPhone.
- `fix/known-bugs-dec31` (d39538f4): two commits, not joined. Voice bars at 30 draws a second is reviewed, but the owner is still testing the freeze; the Hindi word time repair is still running.

## Changed everywhere it shows (owner's rule, 31 Dec)
- Site text, page titles, FAQ, press, blog, manifest: already 47 / 9 from `reciterCounts.ts`. What's new page: new "31 Dec" entry (set the date to the live day).
- Changed from 51 to 47: product-marketing notes, launch marketing plan and social plan (bios, captions), video storyboard and two work briefs, HANDOFF, the 19 Dec handoff, and `HuDa-Web/docs/HuDa_Website_Test_Checklist.xlsx` (outside git).
- Canva: the three Huda posts give no number; nothing to change.
- Not changed: rendered intro videos and their caption files (the caption must match its video; needs a new render, Grow chat). The videos were not watched; the storyboard has "51" on screen. Live social profiles were not opened. Other published artifacts were not searched. Dated reports stay as they were.
