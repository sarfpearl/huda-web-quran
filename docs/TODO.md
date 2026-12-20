# TODO

## Open items (updated 2026-10-25)

Start here in a new conversation. Details for each are further down or in `HANDOFF.md` §4.

**Owner's phone check (2026-10-24):** lock screen artwork + controls,
headphone / Bluetooth buttons, home-screen app, Android Back, zoom — fine.
Not fine: (1) after a call the recitation didn't resume; (2) unmuting an
Instagram feed video didn't pause the Surah; (3) Juz on the lock screen showed
each ayah's few seconds, not the Juz. (1) and (3) fixed in PR #138 —
owner checked calls on the phone, merged and live 2026-10-31. iOS 18.7
reports a call as the lock-screen "pause" action plus a statechange a few ms
later; that pair marks a call and the player retries every 2 s until the
recitation moves again. (`?debug=audio` shows the on-phone log.)
**Still open: (2)** unmuting an Instagram feed video doesn't pause the Surah.

- [x] **Phase 8B — private R2 archive upload: dropped (owner, 2026-11-06).**
      R2 stays inside the 10 GB free tier, so the 2,364 duplicate videos
      (~50 GB) stay only on the Mac in `../huda-media/4-unused/unused-items/`.
      Don't upload them to R2; don't delete them without the owner's OK.

### Added 2026-12-16 (Vercel paused until 2027-01-15 — check after it resumes)
Vercel paused team hu-da-right-guidance (Hobby) on 2026-12-16 over free limits. PRs #340–#344 fix it. Once the site is back:
- [ ] Open a language reading page (e.g. /surah/36/read/ml): first visit builds it (~2 s), next visit is instant (#343).
- [ ] Record a short video on the live site: scene, audio and meaning audio come through (R2 direct, #344).
- [ ] App on the live site: meaning timings, word highlight and translation switching work (data from R2, #342).
- [ ] Vercel Usage after a few days: Fast Origin Transfer, ISR Reads and Deployment Storage well under the limits.
- [ ] A docs-only push builds nothing (#340).
- [ ] Before previews are used again: add their origin in Cloudflare → R2 → CORS (owner's dashboard; the R2 token can't).
- Rule: a PR that changes public/data runs `node scripts/tools/upload-to-r2.mjs --category=data --execute` before merge.

### Added 2026-11-20 (Support HuDa — after Ko-fi verification)
- [ ] Ko-fi live: once the PayPal behind ko-fi.com/sarfpearl is verified and the page shows a Donate box, set `NEXT_PUBLIC_SUPPORT_KOFI_URL=https://ko-fi.com/sarfpearl` in Vercel (Production + Preview) and redeploy — the India / Other countries switch then appears with no code change.
- [x] Ko-fi gifts on the admin dashboard (done 2026-11-21, PR #279 — webhook live, test tip showed on the card): Ko-fi webhook → a small `/api/kofi` route (checks Ko-fi's verification token, kept only in Vercel env) → Supabase table → list of real gifts (name given, amount, time, message) on /admin/dashboard. UPI stays tries-only (support_taps); UPI payments themselves are only in GPay / the bank app.

### Added 2026-11-18 (Google Search — plan in `docs/SEO_PLAN.md`)

- [x] **HuDa logo in Google results and notifications** (PR #258, live
      2026-11-18). Search Console: Domain property `hudaguidance.com`
      verified (DNS TXT on Cloudflare, keep it), home page "Request
      indexing" done, sitemap submitted.
- [x] **Check Search Console on 2026-11-20** (done: sitemap resubmitted, Success, 259 pages; logo re-check reminder 2026-12-04). Sitemaps → `sitemap.xml`
      should read **Success** with 259 discovered pages (it read "Couldn't
      fetch" right after submitting — normal at first). Also search
      `hudaguidance` on Google: the result should show the HuDa logo, not a
      globe. Still "Couldn't fetch" or a globe → check again with Claude.
- [x] **Search titles, descriptions and an `<h1>` for every Surah / Juz page**
      (PR #264, live 2026-11-18): "Surah Ya-Sin (يس) · Tamil & English
      Translation, Audio", Tamil name and meaning in the description.
- [x] **Readable Surah pages for Google** (owner chose option A,
      2026-11-18): `/surah/<n>/read` — Arabic, Tamil and English text, a
      "Listen" link per ayah into the app, in the sitemap (259 URLs). Same PR
      as the titles (PR #264, live 2026-11-18).
- [x] ~~**Later: a visible "Read · படிக்க" button inside the app**~~ —
      dropped 2026-11-20 (owner): the app already shows Arabic beside any
      chosen meaning language; `/read` (Tamil + English only) is for Google
      and its "Listen" links bring visitors into the app.
- [ ] **Owner, outside the code:** Bing Webmaster Tools (import from Search
      Console), Google Business-style profiles (Instagram / YouTube / X with
      the site link), and listings on Islamic app directories — see
      `docs/SEO_PLAN.md` step 4.

### Added 2026-11-09

- [x] **Surah name announcement should include the name's meaning.** When a
      Surah starts, the spoken "Surah …" announcement (PR #180, #181) says only
      the name. Each Surah name has a meaning — e.g. Surah Al-Fatihah = "The
      Opening" — and the announcement should say the name **with its meaning,
      in the listener's language** (Tamil: "சூரா அல்-ஃபாத்திஹா — தொடக்கம்",
      English: "Surah Al-Fatihah — The Opening", and likewise per language).
      Applies wherever the announcement plays: Surah start and Surah changes
      inside a Juz, including with the screen locked.
- [x] **Background videos with black bars at top / bottom (letterbox).** Some
      Surah background videos show black bars above and below the picture
      (owner saw it but has no screenshot of which one). Check **every** clip
      in `videoManifest.ts` (e.g. ffmpeg `cropdetect` on each R2 / live-copy
      clip), list the ones with bars, crop the bars off and scale the rest to
      fill the frame, re-encode, upload to R2 and bump their `?v=` in
      `videoVersions.ts`. Known one: Surah 3 set 2 (see Next tasks #3).
      Owner reviews the list / before-after before upload.
      **Done 2026-11-11:** all 902 clips scanned on R2; 62 thematic set clips
      had bars (80–140 px top/bottom, or a frame on all sides; the whole-Surah
      clips cropdetect flagged are only dark scenes). List in
      `scripts/tools/letterbox-crops.json`; cropped from the masters, filled,
      re-encoded with `reencode-videos.mjs --crops=…` (VMAF ≥ 88), uploaded,
      `?v=2`. R2: 283.6 → 268.6 MB. Old R2 copies backed up to
      `.media-work/r2-replaced-2026-11-11/`.
- [x] **Fake "NATIONAL GEOGRAPHIC" / "8K" / "16:K" watermarks in clips.** AI
      rendering burned fake logos into some thematic set clips.
      **Done 2026-11-11:** all 902 clips scanned on R2 for overlays that stay
      put while the scene moves, flagged ones checked by eye. 34 set keys
      (6 masters) had them; each is cropped clear of the marks and filled,
      re-encoded (VMAF ≥ 88), uploaded, `?v=` bumped. List in
      `scripts/tools/watermark-crops.json`. surah_6/set_21's logo was already
      cut off by its letterbox crop. R2: 107.3 → 106.0 MB. Old R2 copies
      backed up to `.media-work/r2-replaced-2026-11-11-watermarks/`.
- [x] **Background videos still letterboxed:** 7 sets sharing one palm-valley
      master (surah_6/set_15, 18/set_06, 20/set_06, 21/set_09, 23/set_03,
      26/set_01, 95/set_01) still show black bars on R2 — not in
      `letterbox-crops.json`. Owner OK before upload.
      **Done 2026-11-14:** the bars are dark grey (luma 26–27), above the
      scan's limit=24, so cropdetect missed them; limit=32 gives 108 px top and
      bottom (picture 1920:864:0:108). Added to `letterbox-crops.json`,
      re-encoded (VMAF 92, 6.3 MB each), uploaded with the owner's OK and
      bumped to `?v=2`. R2: 43.7 → 44.3 MB. Old copies backed up to
      `.media-work/r2-replaced-2026-11-13-palm/`.
- [x] **Bismillah: the Tamil translation doesn't highlight.** When
      "Bismillahir Rahmanir Raheem" is recited, its Tamil (translation) words
      should highlight along with it, like the ayah translations do — today
      they show but never highlight.
- [x] **Al-Fatihah: the Isti'adhah meaning is shown but not read aloud.**
      For Surah Al-Fatihah, the meaning of "A'udhu billahi minash shaitanir
      rajeem" appears on screen, but the meaning audio doesn't read it. It
      should be read aloud too (Tamil / English, both voices), like every
      ayah's meaning.
      Done 2026-11-10: `build-meaning-audio.mjs --istiadhah` made the 4
      clips (`001000.mp3`, "ayah 0" of Surah 1, $0.004), read after the
      Isti'adhah prelude in Surah mode and in the Juz 1 sequence.
- [x] **Investigate: audio sometimes plays in the background from an
      unknown place.** During quick random testing (tapping around fast),
      something sometimes keeps playing in the background, and there is no
      way to tell which Surah / ayah / audio it is. Reproduce it (rapid
      Surah / ayah / reciter / Juz switches, meaning audio on, prelude), find
      which audio element or source is playing (`?debug=audio` log), and fix
      it so only one audio plays and the screen always shows what is playing.

### Added 2026-11-11 (playback QA — `docs/PLAYBACK_QA_REPORT_2026_11_11.md`)

- [x] **Word highlight for the 273 ayahs without usable word timing** —
      266 fixed (2026-11-15). Their words were re-measured on the streamed
      audio by CTC forced alignment, neighbour ayahs as anchors
      (`scripts/generation/align-ayah-timings.py`, kind
      `forced-alignment-ayah` in `repairs`); Shatri 10, whose QDC timings
      drift 0 → 3.5 s over the Surah, was re-aligned whole
      (`align-reciter-timings.py`). Verified by measurement
      (`scripts/qa/verify-ayah-repairs.cjs`): every re-measured ayah's first
      word starts within 0.3 s of the voice coming back after its pause
      (median 0.02 s; the old QDC starts: median 0.56 s, 66/251 within
      0.3 s). sync-suite: ayahs without word timing 273 → 9. Left without
      highlight (not guessed):
      - Shatri 17:48–50, 10:42–43 — re-measured starts sit on the voice,
        but repair-timings' block dip test still finds −1.4 s; the two
        methods disagree.
      - Shatri 37:66–67 — the model's transcript matches the text only
        0.34 / 0.59 (66 has no QDC segments at all).
      - Shuraim 57:7, Tunaiji 34:50 — the measured first word sits 0.4 s
        before / 1.2 s after the voice onset.
- [x] **QDC timings off on ayahs the app still highlights.** The anchor
      check of the repair above measured "good" neighbour ayahs 1–7.5 s off
      the voice in Abdul Basit 4, 30, 32, 33, 35, 36; Alafasy 13; Shatri 2,
      5, 7, 34, 35, 37; Tunaiji 34 (drifting recordings the stream verdict
      rates match/inconclusive). Candidates for a whole-Surah
      `align-reciter-timings.py` run, as done for Shatri 10.
      **Done 2026-11-21:** all 14 re-aligned whole (CTC forced alignment on
      the streamed audio, $0). Ayahs whose first word starts within 0.3 s of
      the voice onset: Abdul Basit 4 81/172 → 176/176, 30 9/60 → 60/60,
      36 19/77 → 83/83; Shatri 2 202/278 → 284/285; Tunaiji 34 8/54 → 54/54
      (34:48–50 were 7–15 s off, now highlighted); every Surah's median
      onset error 0.02–0.04 s. The model's transcript of each new ayah
      window matches its text as well as or better than the old one. Also
      gives Shatri 37:66–67 and Tunaiji 34:50 a highlight (repeats kept).
      **Meaning stops rebuilt** (`build-meaning-stops.mjs`) for these 14 and
      Shatri 10, Alafasy 60: they were measured on the old timings (before
      #239), so in Shatri 10 the recitation stopped up to 6 s inside the
      next ayah — a second of the next ayah, then the meaning, then the
      rest. `meaning-stops-qa.mjs`: Shatri 10 108/108 stops in a pause.
- [x] **Alafasy word timings run ~0.5 s ahead of the voice** in places
      (93:3, 93:4 …): the highlight leads the recitation inside the ayah.
      **Done 2026-11-15:** measured, not guessed — every Alafasy word's onset
      by CTC forced alignment on the streamed audio (`scripts/qa/word-lead.py`,
      73,880 words), vs its QDC start (convention: ~0.08 s before the voice;
      the median word reads 0.105 s). Not uniform, so no whole-reciter shift:
      713 of 6,184 ayahs led by ≥ 0.15 s, clustered (Surah 20: 75, 19: 45,
      53: 42, 4 and 18: 28 each; 93:3–5, 8: 0.43–0.53 s). In each such ayah
      the words lead together, so `scripts/qa/fix-word-lead.cjs` shifts that
      ayah's segments rigidly onto the voice (`repairs` kind `lead-shift`,
      with evidence): **613 ayahs, median shift 0.395 s (0.23–0.57 s
      p10–p90, 21 over 1 s)**. Their words' lead: median 0.495 → 0.08 s,
      p90 1.065 → 0.26 s; ayahs leading ≥ 0.15 s on main (after #239): 668 → 55. Results in `scripts/qa/results/word-lead/`. Left
      alone: 56 ayahs with an earlier repair (incl. the 273 item's), 44 whose
      words don't share one offset, 8 that lag 0.15–0.35 s (e.g. 92:5, 99:4),
      and single words mid-ayah that still light 0.3–1 s early (~10% of
      words — QDC word-boundary precision; fixing those needs per-word
      re-timing, not a shift).
- [x] **Meaning word-timings for Surahs 21–66** — done (2026-11-14). Tamil
      (PR #228) and English (PR #230) are on main for both voices: all 2,758
      ayahs × 4 sets, word counts match the text, last word ends with the
      clip. Checked on the live site: 36 Tamil/Cruz and 55 English/Lora light
      word by word.
- [x] **Meaning word-timings for Surahs 2–20** — done (2026-11-15). Both
      voices × Tamil/English: all 2,476 ayahs × 4 sets (9,904 clips, local
      aeneas, $0). Every ayah has words, word counts match the text, start
      times run in order, last word ends with the clip.
- [x] **Serve media from a custom R2 domain, not `pub-….r2.dev`** (rate
      limited; a stream stalled 155 s during testing). Done 2026-11-15,
      `feat/media-custom-domain`: `hudaguidance.com` moved to Cloudflare
      (Free plan, nameservers `elmo` / `lauryn.ns.cloudflare.com`, set at
      GoDaddy; the registration stays at GoDaddy). Its Vercel records (`@` A,
      `www` CNAME) are **DNS only** — never proxy them. The bucket is
      connected as `https://media.hudaguidance.com` (Cloudflare edge cache;
      objects keep `Cache-Control: public, max-age=31536000, immutable`; no
      CORS policy, as before). Vercel `NEXT_PUBLIC_MEDIA_BASE_URL` points
      there; `next.config.mjs` / `sw.js` / scripts too. The r2.dev public URL
      is disabled (owner, 2026-11-15; the site wasn't public yet) and the
      fallbacks for it removed.

### Meaning audio — where it stands (updated 2026-11-12)

After each ayah the recitation stops and its meaning is read aloud (Gemini
3.8 Flash TTS, voices **Cruz** male / **Lora** female, **Tamil + English**).
One MP3 per ayah (`<SSS><AAA>.mp3`) serves both the Surah and the Juz player —
never generate anything per Juz.

- **Live:** Surah 1 (PR #154–#156). The player logic is the reference for
  every Surah: stop where each reciter's ayah really ends
  (`src/lib/data/meaningStops.json`, measured on the audio), a tapped word
  recites from there and reads that ayah's meaning again, a tapped first word
  never replays the previous ayah's meaning (PR #156).
- **Generation = Batch API only (half price, PR #157):**
  ```bash
  node --env-file=.env scripts/generation/build-meaning-audio.mjs --estimate --batch --surah=67-114
  node --env-file=.env scripts/generation/build-meaning-audio.mjs --surah=67-114 --batch --batch-size=50 --max-usd=3
  node scripts/tools/upload-to-r2.mjs --category=audio-meaning --execute
  node scripts/generation/build-meaning-audio.mjs --manifest
  node scripts/generation/build-meaning-stops.mjs        # all 9 Word Sync reciters
  ```
  A stopped run resumes with the same command (pending jobs in
  `../huda-media/1-live-copy/audio/meaning/v1/batches.json`).
- **Real costs:** Surah 108 pilot (12 clips) cost $0.006. Measured speeds:
  Tamil 12.2, English 12.7 chars/s. All 4 combos (2 voices × 2 languages):
  Juz 30 ≈ ₹111, Juz 29 + 30 ≈ ₹235, whole Quran ≈ ₹3,600. Google's price
  doubles on 2027-01-01.
- **Live (2026-10-28, PR #158 merged):** Juz 29 + 30 (Surahs
  67–114). 3,980 clips cost $2.38 ≈ ₹202 and are on R2. Stops are measured
  for all 9 reciters. WebKit tests pass on all 48 Surahs and on the Juz 30
  player. Owner tested the preview and approved.
- Long ayahs (e.g. 73:20, 1,158 Tamil chars) can come back from a batch
  without audio: re-run that Surah without `--batch`. Re-make any clip
  with a long internal gap, or whose length is far from its text's.
- **2026-11-05/06: Surahs 21–66 — all 11,032 clips** (owner added ₹1,500;
  $13.1 ≈ ₹1,115) on R2, stops measured for all 9 reciters. The last 159
  clips were meanings over ~220 characters, which Gemini answers without
  audio (`OTHER`) in batch and direct mode alike. `--split=200` reads them
  in sentence/clause pieces joined by a 0.35 s pause (batch, $0.52, 6 min).
  Use `--split=200` for whatever a run can't make; direct mode only allows
  ~100 requests a day.
- **Quota gotchas:** Tier 1 allows 100k *active* batch tokens at once (the
  script now waits on 429 and sends more as jobs finish). The AI Studio
  spend cap counts the price **before** the Batch discount (₹1,057 shown for
  ≈ ₹470 real spend), so set the cap about twice the real budget.
- **2026-11-12: Surahs 2–20 — all 9,904 clips** (owner added ₹2,000 + ₹270).
  4–20 in batch with no failures; 2–3 in batch, and the rest with
  `--split=200`. Cost: $16.96. **The whole Quran (1–114) is now done in all
  4 voice/language combos.**
- **Real cost = token price × ≈ ₹97/$ + 18% GST** (≈ ₹115 per $ in the
  ledger). The script's estimate runs ≈ 18% above the real token use.
  Quote the owner the GST-inclusive figure up front.
- **Previews:** if a Vercel preview shows a black background or the meaning
  stays silent, check that the NEXT_PUBLIC_* env vars cover Preview, before
  you blame the code.

### Unfinished after the 2026-10-28 → 10-31 session (start a new chat from here)

- [x] **PR #170 merged** (pipeline finds clips in `Unused Items/archive/Inbox`).
- [x] **Old remote branches deleted 2026-10-31:** `feat/imran-clips`,
      `feat/surah-003-real-footage-pipeline`, `docs/handoff-cleanup`,
      `chore/surah3-clips-archive`.
- [x] **Instagram unmute not pausing the Surah — dropped** (owner, 2026-10-31:
      not wanted).
- [x] **Call resume (PR #138) — verified by the owner on the phone,
      2026-10-31: works correctly. Closed.**
- [x] **Surah 3 thematic sets (2026-10-31)** — built from the existing
      per-ayah clips, no Veo spend: 29 sets of 7 ayahs, each the clip nearest
      the set's middle ayah (6 sets with no clip of their own — 57–63, 71–77,
      85–91, 127–133, 141–147, 197–200 — borrow a neighbouring ayah's clip).
      Encoded ~3 Mbps (≈2.5–3.2 MB each), uploaded to R2, registered, status
      `DEPLOYED`.
      - **2026-11-04 update:** The 6 borrowed sets replaced with fresh independent
        thematic clips matched from `Unused Items/` (scores 95–98, Rule 5 verified),
        re-encoded, uploaded to R2, and bumped to `v=2` in `videoVersions.ts`. Done.
- [x] **Surah 3 sets verified live (2026-10-31):** ayah 30 → `set_05_ayah_29-35`.
      Ayahs 1–25 keep their curated chapter clips (ayah-level registry in
      `surahVerseVideos.ts` wins over sets, as in Surah 2); sets cover 26–200.

### Added 2026-11-04

- [x] **Background videos for the remaining 84 Surahs (18, 20–22, 24, 27, 29,
      33–114) from clips we already have** — **Batch 1 live 2026-11-04**
      (Surahs 18, 20–22, 24, 27, 29, 33, 34; owner approved; merged as
      `41ff6c0`). Batches 2–5 (35–114) live too (`93cec2e`, `882bee7`).
      **Checked 2026-11-05:** 112 Surahs (3–114), 711 set clips — every
      Surah covered from ayah 1 to its last with no gap, every clip in
      `videoManifest.ts` and on R2 (HEAD 200). Running in Antigravity with
      `docs/antigravity-surah-video-matching-prompt.md`: thematic sets per
      Surah, matched from `Unused Items/` (Inbox catalogue, `duplicates/`,
      Surah 3 Inbox), frames checked, Rule 5. No Veo / paid API. Sets with no
      match (score < 75) come back as content briefs for the owner to pick a
      video. Owner approves each batch on a review board before encode /
      upload / registry; one PR per batch (5 batches).
- [x] **Player UI redesign (compact dock):** smaller player buttons in compact
      dock mode; a small window view under the player controls; an
      expand / collapse toggle that shows and hides the detailed player
      controls. **Done 2026-11-05 (owner's call):** on phones the dock is as
      wide as the full card with the full card's button sizes (PR #192); every
      screen opens on the full player, playback shrinks it, a manual expand
      stays full (PR #194). The extra small window view was not wanted.
- [x] **Surah 114 Video 3 (ayahs 5–6)** — the animated `03a`–`03c` clips
      (earth from space, ocean sunset, green valley) were rejected; replace
      with real footage via the matching task (seamless loop, no crossfade
      ghosting), then owner review.
      **Closed 2026-11-05 (owner):** Batch 5 gave Surah 114 one real-footage
      set for ayahs 1–6 (`surah_114/set_01_ayah_1-6`, mountains above a sea of
      clouds); the animated clips are not used anywhere.

### Next tasks — in this order (noted 2026-10-25)

1. [x] **Folder re-arrangement / unused media (2026-10-25, PR #150).** Local:
       206 unused files (~1.41 GB) removed — Juz 1 playlist clips + 4K masters,
       Surah 2 `-4k` copies + generation JSON, Surah 4 leftover `ayah_*` clips,
       JPEG thumbnails, 14 Bayan covers, 431 empty folders; 5 unused SVGs in
       `public/`. R2: 158 unused images (~18 MB, `assets/images/bayan/*` except
       `quran.jpg`, `assets/images/{surah,quran}/thumbs/*.jpg`) deleted after a
       backup to `.media-work/r2-deleted-2026-10-25/` → 1,031 objects, 4.14 GB.
       Rule: R2 holds what the app serves (videos = `videoManifest.ts`); local
       keeps only masters and unfinished pipeline work (Surah 3). Kept on
       purpose: scene JPEGs on R2 (`webp-images.mjs` source), Maher's full-Juz
       MP3s (`QURAN_TRACKS` fallback), `assets/video-masters/`.
2. [x] **Production check of the thematic sets (PR #145):** play Surah 19 —
       the clip should change from set 1 to set 2 at ayah 11 → 12; play Juz 5 —
       Surah 4's sets should show. **Checked live 2026-11-05:** 19:12 switches
       `set_01_ayah_1-11` → `set_02_ayah_12-15`; Juz 5 opens on
       `surah_4/set_04_ayah_22-28` (Surah 50 has sets now too).
3. [x] **Surah 3 (Aal-Imran): the remaining 83 ayahs.** 117 per-ayah files
       exist only on the Mac (moved 2026-10-29 to
       `Unused Items/archive/Inbox/surah_3/`, 2.94 GB, not on R2 — the pipeline
       still counts them as done). 2026-10-31: the rest of Surah 3's non-live
       videos (`scratch/surah3_*`, `scratch/staging/003`, the pre-encode
       `.media-work/originals/…/003-aal-e-imran`; 186 files, 1.1 GB) moved
       there too with `scripts/tools/archive-surah3-unused.mjs`; only
       `.media-work/encoded/…/003-aal-e-imran` (what is live) stays;
       the app shows its 20 chapter clips. Decide with the owner: thematic sets
       like the other Surahs (then register them, step 5), or keep the chapters.
       **Done 2026-11-05 (owner, PR #199):** thematic sets for the whole
       Surah — ayahs 1–25 dropped their chapter clips for sets 1–4 too.
       Follow-up if wanted: set 2 has letterbox bars, set 4 is a space scene.
4. [x] **New Surahs: 18, 20–22, 24, 27, 29, 33–114** (all live, see Added 2026-11-04) with the pipeline
       (`HANDOFF.md` §2a; Antigravity skill `surah-video-production`). Check
       `docs/VIDEO_BUDGET_LEDGER.json` first (₹600 floor). Owner approves each
       Surah's sets on an approval board (Approve / Redo per set) before upload.
5. [x] **After each approved Surah** (all 112 set Surahs registered and live, 2026-11-05) (`HANDOFF.md` §2b) — without the registry
       the app never shows the sets:
       ```bash
       node scripts/tools/reencode-videos.mjs --new --encode
       node scripts/tools/reencode-videos.mjs --new --upload --execute
       node scripts/tools/surah-set-registry.mjs   # refuses a Surah with a gap
       node scripts/tools/video-manifest.mjs
       ```
       then commit `surahSetVideos.ts` + `videoManifest.ts`, set the Surah to
       `DEPLOYED` in `data/progress.json`, PR. Budget: ~3.1 MB a set, ~1.2 GB
       for the rest of the Quran; R2 is at 4.14 GB of 10 GB.
6. [x] **Mac clean-up, after a few days of normal playback (done 2026-11-05, ~3 GB freed):** delete
       `~/huda-r2-backup/2026-10-25/` (395 MB, the 17 deleted objects) and
       `../huda-media/1-live-copy/media-work/originals/` (R2 copies before
       re-encoding; was `.media-work/originals/`).
8. [x] Before January 2027: Node 22 on the Mac (done 2026-11-05: nvm default 22.23.4; tsc, build, R2 scripts pass, AWS SDK warning gone) — the AWS SDK used by the R2
       scripts warns that later versions need Node ≥ 22 (now v20.20.0).
9. [x] **Real-phone checks (2026-11-04) — all 4 fine (owner, on the phone, 2026-11-04).** — everything else from
       the Launch QA phone list was checked by the owner (2026-10-24, calls
       2026-10-31). On the phone (iPhone Safari + home-screen app):
       1. **Juz with the screen locked:** Surah / Juz list → Juz 30 → play →
          lock. It goes on to the next Surah; the lock-screen progress covers
          the whole Juz (PR #138).
       2. **Meaning audio with the screen locked:** Juz 30, meaning audio on →
          play → lock. After each ayah its Tamil / English meaning plays, then
          the recitation goes on (iOS may block starting audio in background).
       3. **Surah name announcement with the screen locked:** in Juz 30, the
          spoken "Surah …" plays when the next Surah starts (PR #180, #181).
       4. **Offline:** open a Surah once, airplane mode on, open the site again
          → it opens, ayahs and reading mode work.
10. [ ] **Before the final app publish (owner's call, last step):** clear the
       Supabase test data again, as on 2026-10-07 — views, live, likes and
       comments from testing must not show on launch day. In the SQL editor:
       ```sql
       truncate public.quran_listens, public.quran_presence,
         public.quran_ip_viewers, public.quran_likes,
         public.quran_comments, public.quran_comment_likes;
       ```
       Keep `public.admins`. Check live after: view counts `{}`, comments
       `total: 0`.
11. [x] **Folder re-organisation — done 2026-11-05; `assets/audio` moved**
       **2026-11-06** (media in `../huda-media/`, see `docs/FOLDER_MAP.md`). Notes from
       2026-10-31 below. Problem: on the
       owner's Mac the code and the media sit mixed in one folder, so it is not
       clear what is where. Where things really live:
       - **GitHub** = code only (`src`, `scripts`, `docs`, `supabase`, `tests`,
         `.github`, `.agents`, config; `data/progress.json`).
       - **R2** (Cloudflare) = the videos, images and audio the app plays
         (`NEXT_PUBLIC_MEDIA_BASE_URL`, `src/lib/media.ts`); **Vercel** = the
         site (auto-deploys `main`); **Supabase** = views / likes / comments.
       - **Mac only, not in git** (`.gitignore`): `public/videos/`, `scratch/`,
         `.media-work/`, `assets/`, `Unused Items/`, `user_candidates/`,
         `public/assets/images/`, `public/audio/prelude/`. Nothing there reaches
         GitHub or the live site.
       Plan (agree with the owner before moving anything):
       1. Read-only map first: size of every top-level folder + what uses it
          (a `du` command on the Mac, then grep the scripts for each path).
       2. Proposed layout — the repo folder = code only; next to it a media
          folder, e.g. `huda-media/{1-live-copy, 2-working, 3-masters,
          4-unused}`: live-copy = local copy of what is on R2
          (`.media-work/encoded`), working = pipeline / scratch, masters = raw
          and 4K masters (`assets/video-masters`, Surah 3 raw masters),
          unused = what is now in `Unused Items/`.
       3. Moving media breaks paths: check and update `PIPELINE_CONFIG`
          (`scripts/pipeline/automated-quran-video-pipeline.mjs`),
          `scripts/tools/reencode-videos.mjs` (`.media-work/originals` is the
          re-encode backup — moved for Surah 3 on 2026-10-31, so a re-run would
          re-download R2's already re-encoded copy), `upload-to-r2.mjs`,
          `r2-unused-videos.mjs`, `archive-surah3-unused.mjs`.
       4. Do the same check as for Surah 3 for every other Surah (4–32): which
          local videos does the app use (`videoManifest.ts`), which not → the
          unused ones go to the unused folder. Move, never delete; one Surah /
          one folder at a time, a list first (like `archive-surah3-unused.mjs`).
       5. Then a short `docs/FOLDER_MAP.md`: "GitHub / R2 / Mac-only / unused".

**2026-10-25:** R2 re-encoded and cleaned (9.20 → 4.16 GB, 0 unused videos) and the thematic sets of 22 Surahs are now shown in Surahs and Juz (PR #143, #145, #147) — `HANDOFF.md` §2b. For each new Surah's sets: encode + upload, then `surah-set-registry.mjs` + `video-manifest.mjs`.

**Still open (2026-10-24):** the rest of the real-phone checks (below) and
the automated video pipeline (`HANDOFF.md` §2a). Everything else is merged
and live (#26 … #136), including the IndoPak font and its
`text_indopak_nastaleeq` text with a weekly change check (#118, #119),
comment spam guard, the background video clips, and 12.58 GB video storage
consolidation. **IndoPak Tajweed colours: not now** — the glyph-by-glyph
prototype (#115) was closed after QuranWBW's review; waiting on their
IndoPak Tajweed font (*IndoPak script* below).

- [x] **Owner's phone feedback, round 2** (2026-10-07, `fix/phone-feedback-2`):
      (1) tab icon showed the white app tile → favicon.ico / favicon.png /
      favicon-192.png are now the logo alone on a clear background, from
      `assets/brand/Logo_icon.png` (the 404 page already used the logo; the
      moon was an old local build); (2) location: a sheet first says what it's
      for (prayer times + the place name in the time pill), then the browser
      asks; "Not now" doesn't ask again on its own — tapping the time pill
      asks, and says where to turn it on if the browser has it blocked;
      (3) the strip / card cut "ஆலு இம்ரான்" to "ஆலு …" → when both don't
      fit, the Arabic name steps aside and the name shows whole; (4) reading
      mode starts at 125% on phones / tablets (100% desktop; sizes 80–180%,
      new key `huda:reader-scale-v2`); (5) zoom: pinch blocked in the capture
      phase, and a page that still ends up zoomed is re-fitted to 1×;
      (6) lock screen was blank → Media Session metadata set again on each
      "playing" (iOS resets it per src) — checked in the iOS 26 simulator:
      title + reciter + progress show; artwork falls back to the logo;
      (7) reading-mode button: the line book turns gold (no filled icon);
      (8) bottom sheets float with all four corners round; (9) audio session
      "playback" so another app's sound (Instagram) pauses the recitation,
      and the play button follows. **Check on the phone:** lock-screen
      artwork + controls, Instagram interrupting, the zoom.
      **Update (2026-10-08, `fix/lockscreen-artwork`):** the home-screen app
      still showed no photo / names → artwork now goes through same-origin
      `/_next/image?w=512` instead of the cross-origin R2 WebP (guess: iOS
      standalone drops the cross-origin image and blanks the card). Unverified
      on a phone — owner to re-check after deploy.
      **Closed 2026-11-04:** owner's 2026-10-24 check — lock-screen artwork +
      controls and zoom fine; Instagram interrupting dropped (2026-10-31).
- [x] **QA PR stack merged** (2026-10-07) — #26 … #45 into `main` (merge
      commits, in order); Vercel production deploy of `dd935e4` succeeded.
- [x] **Checked live after deploy** (2026-10-07): `node scripts/qa/seo-share.cjs
      https://huda-web-quran.vercel.app` → 0 failures; all 19 scene / thumbnail
      requests are `.webp` (no `.jpg`); Al-Fatihah → An-Nisa shows An-Nisa's
      image with no clip left on screen; the service worker is active and
      controls the page.
- [x] **WhatsApp preview** (owner, 2026-10-07) — a Surah link shows the card
      with the image, title and description.
- [x] **Real phones (Launch QA item 4)** — owner's first pass (2026-10-07):
      **Fixed** (`fix/offline-feedback`): (a) offline, the next Surah just
      spun with no message — now a notice "No internet connection… continues
      once you're back online" (and "Back online"), plus the same line in the
      expanded player; (b) the site didn't open offline — on a first visit the
      service worker started after the page's JS / data had loaded, so none of
      it was cached; the page now hands those URLs to the worker (checked:
      fresh profile, one visit to /surah/36, server stopped → it opens, ayahs
      and reading mode work); (c) dotted circles on 38:6 — when the glyph
      data (QPC text) hadn't loaded, the Tanzil fallback text was drawn in the
      Hafs font; that fallback now uses Amiri (`.quran-tanzil`). Merged as #48,
      checked live. **Still to check on phones:** lock screen /
      background playback and controls, headphone / Bluetooth buttons, a call
      interrupting, a Juz with the screen locked (pick the Juz first: Surah /
      Juz list → Juz → Juz 30 → play, then lock), home-screen app, Android Back.
      **Closed 2026-11-04:** checked by the owner 2026-10-24 (calls 2026-10-31,
      PR #138); the Juz lock-screen check and offline moved to Next tasks #9.
- [x] **Small code follow-ups** (2026-10-07, `fix/back-closes-dialogs`) —
      Back (Android button, browser back, iOS swipe) now closes the open
      sheet / content browser / reciter picker / install guide instead of
      leaving the site (`src/lib/useBackToClose.ts`: a same-URL history entry
      per open dialog; the address keeps following the playing ayah);
      header fits at 320px (round buttons 36px and tighter gaps below 360px —
      search was 23px off-screen); Juz share checked in the browser
      (`/juz/30`, share sheet + copied link); an install prompt arriving after
      the sheet opened no longer swaps the steps — the bottom button becomes
      "Install app" (same height, 0 layout shift). 404 page polish: see
      item 7. Local dev beside another `next dev`:
      the "dev-alt" launch config (`NEXT_DIST_DIR=.next-dev-alt`) — two dev
      servers on one `.next` turn pages into 404s.
- [x] **Surah clips** (2026-10-07) — 104 rendered Surah clips + 8 Al-Baqarah
      ayah clips were sitting only in the unmerged 2026-09-11 branch
      `feat/multi-reciter-word-sync` (never uploaded). Encoded with
      `reencode-videos.mjs --new` (VMAF ≥ 88, one ayah clip 87.7; 763 → 376 MB)
      and uploaded (118/118 verified by size); 9 of them replaced the blue
      placeholders on R2 (Ya-Sin, Ar-Rahman, Al-Mulk, Al-Buruj, Ash-Shams,
      Al-Asr, Al-Ikhlas, Al-Falaq, An-Nas — backups in
      `.media-work/originals/`). Manifest 62 → 171 clips: every Surah now has
      a clip; still missing only 16 of Aal-Imran's 20 chapter clips (they show
      the image). Masters in `public/videos/` (git-ignored). Merged as #51;
      the 9 replaced clips are versioned (`?v=2`, `src/lib/data/videoVersions.ts`,
      #52) because R2 serves clips immutable for a year — checked live (Al-Mulk
      loads `067-al-mulk.mp4?v=2`, neighbours unversioned). The old branch was
      deleted after the recovery (was `e575c56`); its generation scripts and
      `docs/REAL_FOOTAGE_LICENSES.md` (Mixkit sources for the ayah clips) are
      in `main`.
      **2026-10-14:** all 16 Aal-Imran chapter clips (03a–10b) rendered,
      verified on R2 (HTTP 200), and added to `src/lib/data/videoManifest.ts`
      (all 187 candidate clips now active, 0 missing).
- [x] **Video storage consolidation** (2026-10-14) — 12.58 GB freed across
      `.media-work`, `public/videos`, and `assets/video-masters`; single
      high-quality master format (UHD 4K where available, 1080p for others).
- [x] **Offline** (2026-10-07, `feat/offline`, PR #45) —
      `public/sw.js`, registered in production only
      (`src/components/layout/ServiceWorker.tsx`): pages network-first →
      offline the same page, else the cached home, else a small "You're
      offline" page; `/_next/static` + `/fonts` cache-first; `/data`
      network-first (a fix reaches everyone at once); scenes / thumbnails /
      icons cache-first (newest 80; R2 has no CORS, so they're opaque
      entries). Audio, video, Supabase, `/admin` untouched. Checked on the
      prod build: server stopped → `/surah/36/4` opens, 36:5 shows in
      Tajweed glyphs with its scene; a changed sw.js updates in place;
      `/admin/comments` not cached. Only Surahs opened before work offline,
      and recitation needs the connection. Bump `VERSION` in sw.js to drop
      all caches.

- [x] **Remove unused R2 keys from Vercel** (done 2026-10-06) — `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` are in Vercel (Project → Settings → Environments → Production) but only the local `scripts/tools/upload-to-r2.mjs` uses them; the app never reads them. Delete both there; keep them in `.env.local`. Owner does this in the Vercel dashboard.
- [x] **IndoPak font licence (QuranWBW permission)** — granted 2026-10-11 (free, no ads / paywall, unmodified, credits shown); IndoPak is live — see *IndoPak script* below.
- [x] **Supabase test data cleared** (owner, 2026-10-07) — `quran_listens`, `quran_presence`, `quran_ip_viewers`, `quran_likes`, `quran_comments`, `quran_comment_likes` truncated (all 0); checked live: view counts `{}`, comments `total: 0`.
- [x] **Admin login turned on (2026-10-06)** — migration `20261006120000_admin_login_moderation.sql` run, sign-ups off, URL Configuration set, admin added; verified live (signed in, comments load). Admin = `sarf.pearl@gmail.com`. Supabase's built-in email only sends to the org's team members and ~2 emails/hour; add custom SMTP (e.g. Resend) before adding other admins. If a link lands on `localhost:3000`, the Site URL / Redirect URLs in Auth → URL Configuration are wrong.
- [x] **Old Bayan DB tables dropped** (owner, 2026-10-07) — `bayan`, `bayan_plays`, `speakers`, `categories` were empty and are gone (anon REST → PGRST205). `public.admins` / `public.is_admin()` kept.
- [x] **Old Bayan storage buckets** — none left: Supabase → Storage shows no buckets (owner, 2026-10-07). R2 still holds unused `assets/images/bayan/*.jpg` (keep `bayan/quran.jpg`, the Quran fallback cover).

## Launch QA (2026-10-06) — work top to bottom, one at a time

Order = priority. P0 are launch blockers; P1 must be fixed before the public
launch. Each item: check it on the live site + locally, fix what fails, tick it.

### 🔴 P0 — launch blockers
- [x] **1. Quran content correctness** (2026-10-06) — `node scripts/qa/quran-content.cjs`
      checks everything against Quran.com's API: 114 Surahs (number, name,
      Arabic name, verse count, Meccan / Medinan), all 6,236 ayahs' Arabic
      text, 77,430 Tajweed glyph words + pages, the 604 Mushaf page starts,
      30 Juz ranges, one translation line per ayah in all 10 languages —
      0 failures. Known, allowed differences: Juz uses the Indo-Pak division
      (Juz 4, 7, 11, 20, 21, 23 start a few ayahs off Madani — on purpose);
      12:39 / 12:41 text view spells «يَٰصَىٰحِبَىِ» (Tanzil rasm); 37:130 is
      two timed words. Fixed: surahChapters.ts "Aal-e-Imran" → "Aal-Imran";
      Surah search now finds "yasin", "taha" (was Al-Mumtahanah only),
      "ali imran", "alfatiha", English meaning ("the cow"), Tamil
      (யாஸீன்) and Arabic with vowel marks; a typed number lists that Surah
      first (`src/lib/data/surahSearch.ts`). Hizb isn't shown anywhere in the
      app (not a feature today).
- [x] **2. Translation mapping** (2026-10-06) — `node scripts/qa/translations.cjs`:
      all 10 languages × 6,236 ayahs = their source edition verbatim, and
      each meaning closer to Quran.com's same ayah than to its neighbours
      (0 failures; 15 refrains / short oaths checked by hand, listed in the
      script). Fixed: **Hindi** switched to Quran.com's Azizul Haque al-Umari
      — the old hi.hindi (Suhel Farooq Khan) ran ayahs into each other
      (69:34 showed 69:35's meaning, 26:107 showed 26:108's, ~37 places);
      **Turkish 3:177–178** (tr.diyanet had 3:178's first half in 3:177)
      patched from Quran.com's Diyanet. A language file that can't load
      (offline) now shows English instead of an empty meaning. Surah 1
      English / Tamil stay hand-tuned (1:3, 1:5, 1:7 Tamil differ on purpose).
- [x] **3. Word / audio sync + Arabic highlight accuracy** (2026-10-06) —
      data: `sync-suite.cjs` 9 reciters × 114 Surahs × 77,430 words, 0
      failures; `audio-sources.cjs` 1,026 Word Sync streams + 30 Maher Juz
      files reachable, recording lengths unchanged since the 2026-09-30
      voice-match (so its audio-only list still holds). Live, in the browser
      (`highlight-probe.js` → `highlight-lag.cjs`, recordings in
      `scripts/qa/results/highlight/`): every lit word was the word being
      recited (245 word changes, 100%) — Surah start, long ayah (3:7),
      pause / resume, next / previous ayah, word tap, after the Isti'adhah
      prelude, reciter change (Alafasy, Sudais, Dosari), mobile 390px, Juz
      per-ayah clips. **Fixed:** the highlight came up to 257ms late (median
      135ms) — the player clock only moved on `timeupdate` (~4×/s). The player
      now also updates on the animation frame the voice crosses the next word
      boundary (`setTimeBoundary` / `nextTimelineBoundary`): median 13ms, p95
      18ms, one re-render per word. `word-boundaries.cjs` checks no word
      change falls between two boundaries (45 reciter × Surah runs, 0).
- [x] **4. Audio reliability** (2026-10-06) — checked in the browser (local
      dev): play, pause, seek (progress bar → right ayah/word, keeps playing),
      volume, mute, speed, previous / next ayah, next Surah (with Bismillah
      prelude), reciter change, loading spinner on a stall. **Fixed:**
      (1) a stream error swapped in *another reciter's* mp3quran file from
      0:00 (Mishary → Sudais) while the screen still said Mishary and lit his
      timings — now the same file is retried from where it stopped (3×, 1–3s
      apart; offline: waits for the connection), then "Couldn't load… press
      play to try again", and play reloads it at that position;
      (2) speed reset to 1× on every new Surah / prelude while the button
      still said 1.25× (`load()` resets `playbackRate` — `defaultPlaybackRate`
      is set too); (3) no lock-screen / notification controls — Media Session
      added (Surah · reciter · cover, play / pause / previous / next / seek).
      **Still to do on real phones** (no iOS Simulator on this Mac — Xcode has
      no Simulator.app): background + lock-screen playback and controls on
      iPhone Safari and Android Chrome, headphones / Bluetooth buttons, a call
      interrupting playback, Juz playing on with the screen locked.
      **Closed 2026-11-04:** phone checks done (2026-10-24 / 10-31); the Juz
      lock-screen check is in Next tasks #9.
- [x] **5. Surah navigation** (2026-10-06) — checked in the browser: Surah
      search (item 1), previous / next ayah and Surah (114 → 1 and 1 → 114
      wrap), bookmark (player 🔖 → "Bookmark · Ya-Sin 36:3" pill after a
      reload → opens it in reading mode), reading mode's "Continue reading ·
      Ya-Sin 36:4" after a reload → page 440. **Added (owner's choice):** a
      "Continue · Ya-Sin 0:17" pill beside the bookmark pill — the Surah last
      listened to, where it was left, in that reciter's voice; the app still
      opens on Al-Fatihah. Fixed with it: cueing Al-Fatihah on open overwrote
      the saved last-listened Surah (`cueBayan` no longer saves or clears it).

### 🔴 P1 — before public launch
- [x] **6. Reading mode** (2026-10-06) — `scripts/qa/reading-follow-probe.js`
      (browser) samples every 200ms whether the recited word is on screen:
      desktop Al-Baqarah at 2× across pages 2→3 200/200; mobile 390px 149/150
      (the word always 164–362px into a 584px pane — never in the faded
      edges or under the player); Juz 30 across Surah 78 → 79 (only the
      Bismillah prelude has no word) and the saved probe 60/60. Manual
      scroll: follow pauses 7s, then glides back (visible again at 9.0s).
      No horizontal scroll, no word past the edge at 390px. Reading mode
      is the Madinah page view only (no separate "continuous" mode). Noted,
      not changed: the « Bookmark » pill sits over the pane's faded top edge
      while reading (by design — it stays until its ayah is on screen).
- [x] **7. Navigation** (2026-10-06) — checked: 404 page, Back to Home,
      browser back / forward, refresh. **Added (owner's choice): deep links**
      (`src/lib/deepLink.ts`): `/surah/36`, `/surah/36/3` (an ayah) cue that
      Surah at that ayah (play is the visitor's tap — browsers block
      autoplay); `/juz/30` shows a « ▶ Juz 30 » pill; each has its own title,
      description and canonical (an ayah link → its Surah); sitemap lists 114
      Surahs + 30 Juz; bad numbers → 404. While playing, the address and
      title follow the Surah / ayah or Juz (`replaceState`), so refresh or
      sharing comes back to it; "/" still opens on Al-Fatihah and stays "/"
      until something plays; a link visit skips the auto-opening content
      browser. **Closed 2026-11-04:** nothing left open. **404 polish (2026-10-07, `fix/404-polish`):**
      title "Page not found · HuDa" (also under /surah/… and /juz/… — their
      generateMetadata returned {} and the client swapped the title back to
      the site's; now `notFoundMetadata` in `src/lib/site.ts`), no opening
      splash (`html:has([data-not-found])`), the HuDa logo, a Tamil line,
      its own theme colours — a bad /surah/… number rendered inside the
      home's black wrapper, so light-theme text was dark on black; and
      under /surah/… and /juz/… the 404 lost the `dark` class (ThemeProvider
      now re-applies it on mount). Checked light + dark on /nope,
      /surah/999, /surah/2/999, /juz/31.
- [x] **8. Responsive** (2026-10-06) — `scripts/qa/responsive-check.js` at
      1440 / 1280 / 1024 / 820 / 768 / 430 / 412 / 393 / 390 px, on the home
      screen with an ayah on screen, the content browser, the reciter picker
      and the translation picker: no horizontal scroll, nothing past the
      screen edge, no Arabic word overflowing, player inside the screen —
      at every width. **Fixed: small tap targets** — a `.tap-44` utility
      (globals.css: an invisible ≥44×44 hit area, looks unchanged) on the
      translation and Tajweed buttons, their on/off switch and close, the
      reciter picker's close, the content browser's close, previous / next
      ayah, like, shuffle, speed, mute and the live / views / comments
      counts (17px tall). Left as they are: the header's round buttons are
      40×40 below 400px (44 above; they'd no longer fit the row, and the
      reciter avatar clips a hit area), the ayah pill's « » are 36px (its
      pill clips), the progress bar is 20px tall; all pass WCAG 2.2 AA's
      24px minimum. Dense icon rows overlap each other's hit areas a little.
- [x] **9. Waqt (prayer) time in the header widget** (2026-10-07) — the
      header pill shows the **current prayer and its waqt, start – end**
      (owner's choice): "Isha 7:07 PM – 4:49 AM" + the place (md+), or
      "Isha / 7:07 – 4:49" on phones (fits 390 / 640 px with the longest
      "Maghrib 12:59 – 12:59"); between sunrise and Dhuhr, "Dhuhr from
      11:59". Tap → today's six times, method, Asr. Computed on the device
      with adhan-js (`src/lib/prayerTimes.ts`) from the saved location
      (coordinates now kept in `huda-place`; older saves ask once more).
      Method and Asr **by region** (owner's choice): India / Pakistan /
      Bangladesh / Sri Lanka → Karachi, Saudi → Umm al-Qura, Gulf, Egypt,
      Malaysia / Indonesia / Singapore, Turkey, Iran, US / Canada (ISNA),
      UK (Moonsighting), else Muslim World League; Asr Hanafi in Pakistan,
      Bangladesh, Turkey, Central Asia and India outside Kerala / Tamil Nadu
      / Puducherry / Lakshadweep, else Shafi'i. Changeable in the sheet
      (`huda:prayer-prefs`). High latitudes: twilight-angle rule; no sunrise
      / sunset (polar) → the old clock. No location → the old clock + place.
      `scripts/qa/prayer-times.cjs`: 12 cities vs AlAdhan's API on 3 dates
      (Oct, June and December solstices) — within 2 min (5 for Dubai /
      Moonsighting, whose own precaution minutes adhan applies).

### 🟠 P1
- [x] **10. Tajweed colours** (2026-10-07) — `scripts/qa/tajweed-colours.py`
      (needs fonttools + brotli): the dark Tajweed palette is identical in
      all 604 page fonts, and the header legend's 8 colours are exactly the
      font's rule colours. On the dark scene every colour passes WCAG large
      text (3:1); the weakest are red "Necessary madd" 3.88 and blue
      "Tafkhim" 4.96. Light theme: not applicable — the Quran view is always
      over the dark scene (ThemeToggle isn't rendered anywhere). **Fixed:**
      long ayahs went below their readable floor — 2:282 on a 390px phone
      shrank to 18px (and still scrolled); the 22px floor now holds, the
      recited word stays on screen (60/60 samples). **Added (owner's choice):**
      over bright scenes (sunlit sky, Surah 94; leaves, Surah 95) the
      colours lose contrast — 10% of the verse area is brighter than mid-grey
      in half the scene images; on iPhone the glyphs get no text shadow
      (WebKit GPU-crash workaround), so it's weaker there — now a soft dark
      oval scrim sits behind the ayah (`.quran-verse-scrim`, 55% at the
      centre fading to 0 at the text block's edge), in both Tajweed and plain.
      **Changed (owner, 2026-10-07):** the oval scrim is gone; instead an even
      40% black over the whole scene (was a 35–55% radial).
- [x] **11. Light / dark mode** (2026-10-07) — the Quran home is always the
      dark scene (no theme toggle is rendered); only the 404 / error and
      admin pages follow the system theme (404 checked light + dark).
      Text-contrast audit (browser, every visible UI string, colour × opacity
      composited over a dark #1a1a1a and a bright #4a4a4a scene) on the home
      screen and in the content browser (Surah / Juz / About), reciter,
      translation, Tajweed, prayer-times, favourites and comments panels.
      **Fixed:** below AA 4.5:1 — the content browser's list numbers (3.2),
      view counts (4.3), the favourites hint (4.3) and the player's "Now
      playing" label (3.7) — brightened, all pass now. **Fixed, regression
      from the deep links (item 7):** the immersive screen lock (and iOS 26
      Safari bleed) was set only on "/", so on /surah/… and /juz/… — and on
      "/" as soon as playback rewrote the address to /surah/1 — the page lost
      its lock and the whole home tree would remount (MainLayout swaps its
      wrapper). Now locked on all three. The home also forces
      `color-scheme: dark` on <body>, so native controls (the prayer sheet's
      method list) don't open white-on-white under a light system theme.
      Disabled controls (opacity 30%) are exempt from contrast. Skip link:
      see item 14.
- [x] **12. SEO / share** (2026-10-07) — `node scripts/qa/seo-share.cjs
      [base-url]` (production build, `next start`): home, Surah, ayah link
      and Juz pages each have their own title / description / canonical
      (ayah → its Surah), the full Open Graph + X large card
      (`opengraph-image.jpg` 1200×675, 218 KB — under WhatsApp's ~300 KB),
      favicon / apple-touch-icon / manifest / robots (admin disallowed) /
      sitemap (145 URLs) served; bad links are 404 + noindex. **Fixed:**
      shared Surah / Juz / ayah links had **no image** and a small X card —
      a page setting `openGraph` / `twitter` replaces the layout's whole
      object (no deep merge), losing image, site name, type and
      `summary_large_image`; now every page builds both via `shareMetadata()`
      (`src/lib/site.ts`). `og:locale` was `ta_IN` on English pages →
      `en_US`. `/favicon.ico` was a 404 → `src/app/favicon.ico` (16/32/48).
      **Added:** JSON-LD — `WebSite` on home (site name in search results),
      `BreadcrumbList` on Surah / Juz (`src/lib/structuredData.ts`).
      **After deploy:** re-run against the live site, and check a link in
      Facebook's Sharing Debugger / a WhatsApp chat (WhatsApp caches a
      preview per URL — the old image-less ones may linger).
- [x] **13. Performance** (2026-10-07) — production build (`NEXT_DIST_DIR=.next-prod`,
      "prod" launch config), Lighthouse 12 mobile + `scripts/qa/perf-slow.mjs`
      (real Chrome, slow 4G + 4× CPU). Mobile score 57 → 85, desktop 99;
      FCP 2.9 → 0.9 s; CLS 0.30 → 0.01; page weight on open 17 MB → 6.4 MB
      (home), 25.7 → 7.0 MB (/surah/36); home JS 354 → 294 kB. Slow 4G probe:
      FCP 0.75 s, LCP 1.5 s (splash logo). Lighthouse's simulated LCP (4.1 s)
      counts the splash's parallel scene image — not what the phone paints.
      **Fixed:** (1) the paused open screen buffered ~15 MB of Al-Fatihah's
      20 MB clip — `preload="metadata"` until playing (same first frame,
      ~3 MB); (2) /surah/N first rendered — and downloaded — Al-Fatihah's
      scene and clip before switching (the landing track is now the link's
      Surah); (3) two random Surah images (~1 MB each) preloaded on every
      Surah change — only next / previous now; (4) Google Fonts via four
      render-blocking CSS `@import`s → self-hosted `next/font`
      (`src/app/fonts.ts`), metric-matched fallbacks, no italics (unused),
      only Poppins latin preloaded; (5) CLS 0.30 on hydration — the player
      shell rendered 0 tall until measured, and the verse stage's fallback
      paddings (192 / 64px) were far from the measured 343 / 77px; (6) the
      install sheet grew / shrank between steps (all steps' text now share
      one grid cell), and on Android Chrome it waits up to 6 s for the
      browser's install prompt before opening; (7) public pages used the full
      Supabase client (auth + realtime) for `.rpc()` only → PostgREST client
      (`src/lib/supabase/rpc.ts`, −60 kB); admin keeps the full one. Splash
      logo 512 → 384px (68 → 43 KB). Thumbnails are lazy (next/image).
      **Not done / owner:** (a) R2 media — videos: `scripts/tools/reencode-videos.mjs`
      (2026-10-07; inventory → `--encode` → `--upload --execute`): each clip
      climbs a bitrate ladder until VMAF ≥ 88 vs its source, audio stripped,
      faststart, same R2 keys. The 69 clips on R2 are 1,368 MB; Al-Baqarah /
      Juz 1 clips are 8 s of 1080p at 7–58 Mbps. **Done 2026-10-07:** 57
      clips re-encoded and uploaded, 1,365 → 386 MB (−72%; Al-Baqarah 1,088
      → 310 MB), VMAF min 88.1 / median 91.2, each verified on R2 by size and
      played in the browser (Al-Fatihah 20.5 → 7.0 MB, Baqarah 08e 57.9 →
      17.2 MB); 12 light clips (≤0.4 MB) left as they were. Backup of the
      R2-only original (Al-Fatihah): `.media-work/originals/`; the rest are
      the local masters in `public/videos/`. **Missing clips fixed 2026-10-07:** the registries named 187
      clips, 125 never existed (103 Surahs got a guessed
      `/videos/surah/NNN-slug.mp4`; Aal-Imran listed 20 chapter clips, 3
      exist; 8 Al-Baqarah ayah clips) — each a 404, and the scene kept
      showing the PREVIOUS Surah's clip over the new image (seen: An-Nisa
      under Al-Fatihah's stream). Now `src/lib/data/videoManifest.ts`
      (generated by `scripts/tools/video-manifest.mjs`; re-run after
      uploading clips, `--check` to verify) lists the 62 clips on R2, the
      resolvers only return those, and a Surah without one shows its image.
      Aal-Imran 02a–02c point at their real files. Scene images: `scripts/tools/webp-images.mjs`
      (2026-10-07) makes a .webp beside each of the 288 JPEGs (114 Surah + 30
      Juz scenes + thumbnails), SSIM ≥ 0.97 each: scenes 164.8 → 49.8 MB
      (Al-Fatihah 798 → 159 KB), thumbs 3.4 → 2.2 MB; the app now asks for
      .webp (`quranImageUrl` / `quranThumbUrl`). **Uploaded 2026-10-07:** all
      288 on R2 (`image/webp`, verified by size; every URL the app builds
      returns 200), scene + cover + list thumbnails checked in the browser; Ya-Sin's clip is a 175 KB blue placeholder;
      (b) ~~on a very slow line the install prompt could arrive after the
      sheet opened and swap the steps~~ fixed 2026-10-07 (the bottom button
      becomes Install instead); (c) offline: service worker added
      2026-10-07 (see Open items); (d) a Surah
      link preloads its recitation (~3 MB) before play — kept, so play is
      instant for someone who followed a link.
      **Re-checked 2026-11-04 (live site, Lighthouse 12):** mobile home **72**
      (was 85), /surah/36 89; desktop 98 / 97. FCP 1.2 / 1.0 s, TBT 10–20 ms,
      weight 2.1 / 5.4 MB. LCP 4.4 s on home = the splash logo (as before).
      **Regression:** CLS 0.168 home / 0.128 /surah/36 (was 0.01) — 0.12 of it
      is the player frame (`#player [data-player-frame]`) moving after
      hydration, 0.04 the verse stage block. **Fixed 2026-11-04** (`913aadc`:
      a head script marks `<html data-player-collapsed>` so phones paint the
      compact pill before hydration). **Re-checked 2026-11-06** (local prod
      build, Lighthouse 12 mobile): home 86 / /surah/36 83, CLS 0.001 both,
      FCP 0.9 s, TBT 40–80 ms; LCP 4.0 s = the splash logo (as before).
      **Closed 2026-11-10:** nothing left to fix. The splash logo is already
      preloaded with `fetchpriority="high"` (44 KB); the real slow-4G probe
      paints it at 1.5 s, Lighthouse's simulated 4.0 s counts the splash's
      parallel scene image. Re-run Lighthouse after big UI changes.
- [x] **14. Accessibility** (2026-10-07) — axe-core 4.10 (browser) on the
      home screen, a Surah link, the 404 page and with each panel open
      (content browser, reciter, translation, Tajweed, favourites, views,
      comments): 0 violations except `meta-viewport` (below). Keyboard: every
      control reachable, all 26+ have a visible focus outline. **Fixed:**
      (1) the "Skip to content" link had no target on the home screen — now
      "Skip to player" (focus moves to the player region; 404 / error pages:
      "Skip to content" → `#main`), and the home is a `<main>` landmark;
      (2) dialogs: focus didn't move into them, Tab escaped to the page behind,
      and closing lost focus — `useDialogFocus` (`src/lib/useDialogFocus.ts`)
      on the content browser / favourites, every ActionSheet, the reciter
      popover and the install sheet: focus in, Tab trapped, Escape closes,
      focus back to the opener; the content browser had no dialog role / name
      (now `role="dialog"`, titled), its search box no label; (3) the Tajweed
      glyph words read as one long word to screen readers (no spaces between
      the hidden-glyph words' real text); (4) the progress bar announced raw
      seconds ("1056.34") — now "0:07 of 0:46" / "Ayah 3 of 7"; the speed
      button didn't say the speed ("Playback speed 1.25×"); (5) the compact
      player's cover was a button inside the seek slider (nested control) —
      the slider itself plays / pauses on Space; (6) Reduce Motion: framer
      animations ignored it (`MotionConfig reducedMotion="user"`; CSS ones
      already honoured it). Contrast: item 11 (the scene is darker now, 40%).
      Touch targets: item 8. **Known exception (owner's choice, 2026-10-07):**
      `user-scalable=no` / `maximum-scale=1` (layout.tsx) and the pinch
      blocking (MainLayout) stay — the app-like, no-zoom screen; WCAG 1.4.4
      fails on purpose (axe `meta-viewport`, critical). Not changed: the Tajweed
      popover is non-modal (focus stays on its button); the background video
      still plays with Reduce Motion on (image mode is one tap away).
      **Re-checked 2026-11-04 (Lighthouse 12, score 91):** besides
      `meta-viewport`, two new failures — (1) `color-contrast`: white text on
      `bg-emerald-500` (2.53:1) on an `h-11` sheet button (12px text);
      (2) `label-content-name-mismatch`: the "Listening now" button
      (`aria-label="Listening now: 1"`) and a `role="button"` title row whose
      visible text isn't in their accessible names. **Fixed 2026-11-04**
      (`913aadc`). **Re-checked 2026-11-06 (score 95):** one more
      `label-content-name-mismatch` — the speed button shows "1x" but was
      named "Playback speed 1×"; now "1x, Playback speed". Only
      `meta-viewport` (owner's choice above) is left.
      **Closed 2026-11-10:** that exception is the owner's choice, so nothing
      is left to fix.

## IndoPak script

Live from `feat/indopak-font`: QuranWBW gave written permission on 2026-10-11
for the "AlQuran IndoPak by QuranWBW" font and its Quran text — **on condition
the app stays free, with no ads and no Quran text behind a paywall, the font
and text are used unmodified, and the credits are shown** (About → credits).

- [x] IndoPak word text at the glyph data's word positions —
      `public/data/quran-indopak/` (`scripts/generation/fetch-indopak-words.mjs`,
      Quran.com `text_indopak` until 2026-10-19, now `text_indopak_nastaleeq` —
      next item); word sync, highlight and tap-to-seek unchanged.
- [x] **Text → `text_indopak_nastaleeq` (2026-10-19, QuranWBW's request:
      `text_indopak` is the older, deprecated IndoPak).** The API has it per
      verse only, so the script places it on the words by its letters against
      the glyph data's Uthmani words (6230 verses word by word, 6 letter by
      letter; 2 words are one font glyph: 18:19 وَلْيَتَلَطَّفْ, 73:20 ثُلُثَيِ).
      Its sukun is U+0652 (the jazm), so PR #116's U+06E1 → U+0652 swap is gone —
      the text is drawn as it comes. It also fixes a few verses whose words the
      old text had shifted (56:45, 74:46, 93:7, 103:3). The verse text as
      fetched: `scripts/generation/fixtures/indopak-nastaleeq/` (offline re-run).
- [x] **Weekly check (2026-10-19):** `.github/workflows/indopak-text-check.yml`
      (Mondays, or Actions → Run workflow) compares Quran.com's text with that
      copy (`scripts/qa/check-indopak-nastaleeq.mjs`) and opens an issue —
      "IndoPak text changed on Quran.com" — listing the changed verses. It
      never changes the data: re-fetch and review by hand.
- [x] "Uthmani | IndoPak" picker in the Tajweed panel (default Uthmani; a
      pick is remembered in `huda:script`); Tajweed colours are Uthmani-only.
- [x] Reading mode keeps the Madani 604-page layout and page numbers.
- [x] Font self-hosted unmodified: `public/fonts/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2`
      (`'IndoPak'` in `globals.css`); credits on the About page.

## Quran views · live · comments · likes (Supabase)

- [x] **Clear test data before launch** — done 2026-10-07 (see Open items).
- [x] **Per-IP limits** (`supabase/migrations/20261006150000_quran_ip_limits.sql`) —
      one IP can bring in at most 30 new browser ids a day (over that, a new id
      gets no view / live / like row) and post at most 20 comments an hour.
      Only a salted hash of the IP is kept, for 2 days. Tune in
      `public.quran_ip_limit()`. Shared IPs (mobile CGNAT, offices) share the
      cap — raise it if real listeners stop being counted.
      Live since 2026-10-06 (run together with the 2026-09-26 comment
      likes/replies migration, which had never been applied — replies and
      comment likes were broken on the live site until then). Checked live: IP
      comes from `cf-connecting-ip`; forged `X-Forwarded-For` / `X-Real-IP`
      don't change it, a forged `CF-Connecting-IP` is refused by Cloudflare.
- [x] **Drop the temporary probe** — gone on the live DB (anon RPC → PGRST202,
      checked 2026-10-07).
- [x] **Comment spam guard** (2026-10-11, `fix/comment-spam-guard`,
      `supabase/migrations/20261011120000_quran_comment_spam_guard.sql`) —
      a comment or name with a link (http(s)://, www., t.me/, wa.me/, a bare
      domain) is saved hidden and shows once an admin unhides it in
      /admin/comments (filter "Hidden"); the poster sees "comments with a link
      show after review". The same text again within 24 h is refused
      ("You've already posted this") — same browser id, or same IP when 20+
      characters. Tested on a local Postgres 16 with all migrations.
      **Owner:** run the migration in the Supabase SQL editor, then post a
      comment with a link on the live site and check it lands under Hidden.
      Live: the migration is applied (2026-10-14 anon probe of
      `quran_has_link` → permission denied, i.e. present) and the owner checked
      a link comment lands under Hidden.
- [x] **Admin login** — `/admin/comments` signs in with an email magic link
      (Supabase Auth); only users in `public.admins` can moderate. The
      moderator key is gone
      (`supabase/migrations/20261006120000_admin_login_moderation.sql`).
- [x] **Supabase pause** (2026-10-11, `fix/supabase-keepalive`) — the Free
      plan pauses after ~7 days without activity. Vercel Cron (`vercel.json`)
      calls `/api/keepalive` daily at 03:17 UTC; it runs the read-only
      `get_quran_view_counts` RPC. Optional `CRON_SECRET` in Vercel keeps
      others from calling it. Check after deploy: Vercel → Project → Cron Jobs
      shows the job and its last run is 200.
