# HuDa Web Quran — Full-app QA pass (2026-11-30)

**Scope:** read-and-test only. Nothing was fixed. `src/contexts/AudioPlayerContext.tsx` and the playback handoff were not touched, because another session is rewriting background playback and call handling there.
**Build tested:** `main` @ `9362aa36`, dev server `quran-qa` (port 3011), `?debug=audio` on.
**Tools:** the built-in browser (Chromium) at desktop, 812×375, 375×812, 360×740, 768×1024 and 1024×768; the iOS Simulator (iPhone 17, Safari, portrait); a read-only static code pass over `src/`.
**Screenshots:** `docs/qa/screens_2026_11_30/`.

Severity: **High**: a user-visible bug or a broken owner rule. **Medium**: wrong behaviour that has a workaround. **Low**: polish, copy or a11y.

---

## Top findings (most serious first)

| # | Severity | Finding | Section |
|---|---|---|---|
| 1 | High | **The saved reciter is ignored on a fresh page load.** After picking Sudais (`localStorage["huda-selected-reciter"] = "sudais"`), opening `/surah/2` or `/juz/30` plays **Mishari** and the header says "Current: Mishari Al-Afasy". | 1, 2 |
| 2 | High | **Lock-screen progress runs backwards in a Juz.** The `mediaSession.setPositionState` calls during Juz 30 sent position 1478 → 1475 → 1466 → 1462 s while playback moved forward one ayah at a time. The duration changed on every call (2791 → 2766 → 2748 → 2785 s). The on-page total also changes: 15:00 before play, then 55:00, then 52:00. | 2 |
| 3 | High (owner rule) | **Eight-point star / khatam motifs are still in the app.** (a) The **Ya-Sin Surah artwork** (`media…/assets/images/surah/036-ya-sin.webp`, used for the player card and the background behind the splash) is a large glowing 8-point khatam. See `10-surah36-artwork.png` and `11-deeplink-36-3-splash.jpg`. The other 113 Surah artworks were **not** reviewed; worth a sweep. (b) `src/components/support/SupportGift.tsx:64-72` (the `Stamp`, commented "HuDa's eight-point star") is drawn twice at lines 127-128. (c) Softer: the tour card corner has an 8+8-petal rosette (`FirstVisitTour.tsx:1037-1062`). | 1, 6 |
| 3b | Medium | **Two tabs play two recitations at once.** With Al-Baqarah playing in one tab, opening `/surah/36/3` in a second tab started Ya-Sin, and the first tab kept going (2:47 meaning). There is no cross-tab "only one player" rule. | 5 |
| 4 | High (privacy copy) | **The location prompt's privacy text is wrong.** It says the place name "is looked up once (OpenStreetMap). Nothing is sent to HuDa." In fact `TimeLocationWidget.tsx:126` sends lat/lon to HuDa's own `/api/place`, which asks **Google** first (`api/place/route.ts:47`), and it runs again on every visit (`TimeLocationWidget.tsx:164`). | 6 |
| 5 | Medium | **No CORS header on `media.hudaguidance.com`.** Chrome blocked a `fetch()` of `audio/prelude/names/en/088.mp3` and `089.mp3` from localhost. `curl -H "Origin: https://www.hudaguidance.com"` gets no `Access-Control-Allow-Origin` either, on name clips, `quran-cbr` or the Bismillah prelude. Plain `<audio>` playback still works. Any `fetch()` of R2 audio (blob prefetch, Record-video mixing) will fail. | 8 |
| 6 | Medium | **Search does not find Tamil words or the modern Arabic spelling.** `பொறுமை` gives "No verses found". `زكاة` returns 18:74 (*nafsan zakiyyah*) rather than the zakat verses, which appear only for the Uthmani spelling `الزكوة`. | 5 |
| 7 | Medium | **A phone-number UPI ID could go live.** `support.ts:32` `upiConfigured()` accepts any `x@y`, so a `98xxxxxxxx@ybl` ID would be shown, copied and put in the QR. Today's env value is not phone-shaped (only the shape was checked; the value was not printed). | 6 |
| 8 | Medium | **The screen-reader H1 is stale after auto-advance.** After Al-Fatihah → Al-Baqarah, `<h1 class="sr-only">` still reads "Surah Al-Fatihah (الفاتحة) · The Opening". `document.title` does update. | 1 |
| 9 | Medium | **IndoPak / script choice is ignored in two places.** The static `/surah/[n]/read` page always renders plain Uthmani with no Tajweed. The Bookmarks preview always uses `font-arabic` (`BookmarksPanel.tsx:125-131`). | 1 |
| 10 | Medium | **Floating buttons cover content in phone landscape.** At 812×375, the feedback lantern and mic buttons sit on top of the topic chips in the Surah/Juz browser. | 7 |

**Long listening (section 4): PASS in the desktop browser.** Al-Baqarah with Arabic + Tamil meaning audio ran for 25.6 min (2:1 → 2:46). There were no stalls, never two audios at once, no JS errors, memory stayed between 98 and 199 MB, and the DOM stayed at 450–616 nodes. This does **not** cover phone lock or background tabs on iOS/Android; that is the other session's bug.

---

## 1. Surah module

**Checked:** open, play, pause, seek, next/previous ayah, auto-advance to the next Surah, reciter switch, prelude (name → Isti'adhah / Bismillah), word highlight, reading mode, Uthmani+Tajweed / IndoPak, Arabic direction.
**How:** `/surah/1?debug=audio` and `/surah/2`. I read the state of every `<audio>` element (src, paused, currentTime) with JS between actions.

| Check | Result | Notes |
|---|---|---|
| Open `/surah/1`: plays by itself | PASS | Order: `names/001.mp3` (Surah name) → `istiadhah-only-prelude.mp3` (6.6 s) → `quran-cbr/alafasy/1.mp3`. Only one audio plays at a time. |
| Pause / Play | PASS | Main paused at 42.63 s and resumed. No other audio was playing during the pause. |
| Auto-advance Al-Fatihah → Al-Baqarah | PASS | `names/en/002.mp3` → `bismillah-prelude.mp3` → `qdc/mishari_al_afasy/murattal/2.mp3`. URL and title moved to `/surah/2`. |
| Seek (progress slider to 30:00) | PASS | Landed at 1801 s, the label showed "Ayat 89/286", URL `/surah/2/89`, mediaSession "playing". |
| Next / Previous ayah | PASS | 89 → 90 → 89 → 88; audio time and URL followed. |
| Reciter switch mid-Surah (Mishari → Sudais) | PASS | Kept the same ayah (2:90, Sudais at 1525 s). The mediaSession artist updated. |
| **Reciter remembered on the next load** | **FAIL, High** | See top finding #1. Steps: pick Sudais → open `/surah/2` or `/juz/30` in the same browser → it plays Mishari. Likely cause, not proven: the player's last track (`huda-player:last`, a Mishari Juz track) wins over the saved id in `resolveActiveReciter` (`quranReciters.ts` ~860-890). The sync effect at `ImmersiveHomeClient.tsx:225-239` then sticks with it. |
| Word highlight (Arabic) | PASS | Words light up in step and the rest are dimmed. `screens_2026_11_30/01-baqarah-word-highlight.jpg` |
| Script: IndoPak | PASS | The immersive ayah switches to `quran-indopak` with the IndoPak font, and the waqf legend shows. Switching back to Uthmani restored Tajweed colours. |
| Reading mode | PASS | Opens at the current page (Page 14, ayah 2:91). Arabic is right-aligned and justified, with Tajweed. `03-reading-mode-baqarah.jpg` |
| Arabic direction | PASS / note | Every Arabic block has `dir="rtl" lang="ar"`. The big immersive ayah is **centred**, not right-aligned. That looks deliberate, but the owner rule says "right-aligned everywhere", so the owner should decide. |
| Screen-reader H1 after auto-advance | FAIL, Medium | Top finding #8. Steps: open `/surah/1`, let it finish → Al-Baqarah → `document.querySelector('h1').textContent` still says Al-Fatihah. |
| Script choice in other views | FAIL, Medium | Top finding #9 (from the static pass). |
| Name announcement with translation **off** | Low (decide) | With translation off, the Surah name clip still uses the English meaning version (`names/en/00N.mp3`), because `announcementLang` defaults to `"en"` (`surahTrimming.ts:101`). Arabic-only may be what a translation-off listener expects. |

## 2. Juz module

**Checked:** Juz list, playing a Juz, the ¼ ½ ¾ starts, the Surah-name announcement between Surahs, and mediaSession position values.
**How:** `/juz/30?debug=audio`, the Content Browser → Juz tab, and a wrapper on `navigator.mediaSession.setPositionState` that logged every call.

| Check | Result | Notes |
|---|---|---|
| Juz list (30 rows, page ranges, quarter chips) | PASS | The quarter boundaries match the Madinah rubʿ (Juz 1: 2:44 / 2:75 / 2:106; Juz 2: 2:177 / 2:203 / 2:233; Juz 30: 82:1 / 87:1 / 94:1). |
| Play Juz 30 | PASS (with #1) | `names/en/078.mp3` → Bismillah (`everyayah …/001001.mp3`) → per-ayah clips, played as blob URLs. Only one audio at a time. **But it played Mishari although Sudais was saved** (top finding #1). |
| ½ start (87:1) | PASS | Starts with `names/en/087.mp3`, then the Bismillah, then 87:1. |
| Natural Surah change inside the Juz (88:26 → 89:1) | PASS | `names/en/089.mp3` (3.3 s) → Bismillah → 89:1. The "Ayat n/564" label is hidden during the preludes. |
| Manual "Next ayah" across a Surah boundary | Note | Skipping with Next from 87:19 to 88:1 jumps straight to 88:1, with no name or Bismillah. Probably fine; say if not. |
| Total duration label | FAIL, Medium | 15:00 before play, 55:00 after play, 52:00 a few ayahs later. It is an estimate that keeps being recalculated. |
| mediaSession position (lock screen) | FAIL, High | Top finding #2. Repro: on `/juz/30`, wrap `setPositionState` to log, play, press Next a few times or let it run. The position goes down while playback goes forward. A phone's lock-screen bar would jump back and forth. (This code is probably inside the playback layer being rewritten; reported only.) |
| Juz audio source | Note | Juz audio comes ayah by ayah from **everyayah.com** (a third party), not R2. There are many short clips, so many handoffs. That matters for the background-playback work in the other session. |

## 3. Meaning (translation text + meaning audio)

**Checked:** meaning text in several languages, meaning audio in Ayah + meaning and Meaning only, the highlight on the meaning text.
**How:** Juz 30, Translation sheet, the `?debug=audio` log and the audio element sources.

| Check | Result | Notes |
|---|---|---|
| Text: Tamil (Jan Trust), Hindi, English | PASS | Two-column layout (meaning left, Arabic right) on desktop and stacked on iPhone. `02-juz30-tamil-meaning.jpg`, `04-iphone17-portrait.png` |
| Ayah + meaning, Tamil | PASS | Arabic ayah → `meaning/v1/cruz/ta/0890NN.mp3` → next ayah, alternating with one audio at a time. Ayah label matches. |
| Meaning only, Tamil | PASS | Only `ta/0890NN.mp3` clips play, with about 0.6–1 s between them. |
| English meaning audio | PASS | Switching language mid-Juz moves to `en/` at the next ayah. |
| Hindi meaning audio | Not available (by design) | Choosing Hindi turns "Read the meaning aloud" off with the note "English and Tamil only, for now." Arabic keeps playing. Matches the pending VoiceStudio work. |
| Mode remembered across a language change | FAIL, Low | Repro: pick Meaning only → choose Hindi (read-aloud switches off) → choose Tamil again → read-aloud comes back, but the mode is **Ayah + meaning**, not Meaning only. |
| Highlight on meaning text | PASS | While the Tamil clip plays, the words being spoken are gold and the rest are dimmed, moving with the clip. |
| Mode buttons a11y | Low | The "Ayah + meaning / Meaning only" toggle buttons have no `aria-pressed`, so screen readers can't tell which is on. |

## 4. Long listening

**Checked:** stalls, two audios at once, memory and console errors, UI drift during a long session.
**How:** `/surah/2?debug=audio` with Mishari (see #1), **Ayah + Tamil meaning** on, in the built-in browser tab, foreground. A JS sampler recorded every 10 s: the playing `<audio>` count, src@time, `readyState`, `mediaSession.playbackState`, JS heap and DOM size. It also logged `error` and `unhandledrejection` events. In the meantime I used other sizes and pages in a second tab without playing audio there.

| Measure | Result |
|---|---|
| Duration | 1536 s (25.6 min), 153 samples, no sampling gaps > 15 s |
| Progress | 2:1 → 2:46, with Arabic and Tamil meaning alternating throughout |
| Two audios at once | Never (max 1 playing element in every sample) |
| Silent / stalled samples | 0 (every sample had one element playing, `readyState` 4) |
| mediaSession state | "playing" in all 153 samples |
| JS heap | 98–199 MB, no upward trend (last 5 samples: 116, 123, 103, 130, 125 MB) |
| DOM nodes | 453 → 486 at the end (max 616), no leak |
| JS errors / unhandled rejections | 0 (only 6 harmless `ResizeObserver loop` warnings while resizing the other tab) |
| UI drift | None seen. The ayah label, URL (`/surah/2/46`) and highlighted meaning word match the audio at 25 min. `09-long-listen-25min-baqarah-46.jpg` |

**Result: PASS (desktop Chromium, tab in the foreground).** Not covered: iPhone/Android with the screen locked or the app in the background, and phone calls. A browser can't reproduce those, and the main session is working on them. The test also used Surah mode only; Juz mode, with its per-ayah everyayah clips, was not run for 20+ min.

## 5. Search, deep links, share / record video

| Check | Result | Notes |
|---|---|---|
| Search `2:255` | PASS | "Al-Baqarah · Ayah 255 · Go to 2:255". |
| Search `yusuf` | PASS | Surah 12. |
| Search `mercy`, `patience` (English) | PASS | Verse hits (2:64, 2:105, 2:157 … / 2:45, 2:153 …). |
| Search `الزكوة` (Uthmani) | PASS | 2:43, 2:83, 2:110 … |
| Search `زكاة` (everyday spelling) | FAIL, Medium | Returns 18:74 (زَكِيَّةً), not the zakat verses. The Arabic search does not normalise ة/وٰة and alif spellings. |
| Search `பொறுமை` (Tamil) | FAIL, Medium | "No verses found". The Tamil meaning text is not in the search index, which matters because Tamil is the main audience. |
| Search `salah` | Low | Hits are about Prophet Ṣāliḥ (7:73, 11:61), not prayer. Transliteration is ambiguous; a synonym ("salah → prayer/الصلوة") would help. |
| Unknown word `xyzqq` | PASS | Clear "No verses found. Try another word or spelling." |
| Deep link `/surah/36/3?tour-invite` plays by itself | PASS (desktop) | Starts at 36:3 (`murattal/36.mp3` at about 10.7 s), then the Tamil meaning, then 36:4, and the URL follows. It played **Mishari**, not the saved Sudais (finding #1). The splash stayed over the page for about 15 s while the audio was already playing (Low). |
| Deep link while another tab is playing | FAIL, Medium | Top finding #3b: both tabs played at the same time. |
| Tour crescent invite (`?tour-invite`) | Not confirmed | I found no visible invite or crescent button in about 20 s at the desktop pane size. The rule (`FirstVisitTour.tsx:282-340`) shows it "when the home screen says it's due" and only in a free spot. It may need longer, or a phone size. Owner to check on the preview. |
| Deep link in iPhone Safari (Simulator) | Not tested | The Simulator stopped responding after the rotate tries (the home screen froze at 2:42), so I detached it. |
| Bad routes | PASS | `/surah/0`, `/surah/115`, `/surah/2/287`, `/juz/31` and `/nope` return 404. `/surah/2/read` returns 200 (288 `dir="rtl"` blocks). `/privacy` returns 200. `/api/place` with no parameters returns `{"name":null}`. |
| Share → Share link | PASS / Low | Copies `http://localhost:3011/surah/1` and shows the toast "Link copied · Al-Fatihah…". The row says "A link that opens this ayah", but at ayah 1 the link is Surah-level (`/surah/1`, not `/surah/1/1`). Fine if intended. |
| Share → Record video (sheet) | PASS (sheet only) | Range, size (9:16 / 1:1 / 16:9), quality and time estimate all render. **I did not start a recording**, because it would play audio over the long-listening test. Note: given finding #5 (no CORS on R2), recording audio that is mixed through `fetch()` should be checked on the preview. |

## 6. Settings, profile menu, login (guest), reminders, Support, What's new, About

| Check | Result | Notes |
|---|---|---|
| Profile menu (guest) | PASS | "Not signed in · Settings" opens the profile sheet: sign in with Google or Email, the privacy line, Settings, About. **The login UI is visible in this dev build**, so `NEXT_PUBLIC_LOGIN` is on locally. Check that the preview or production flag is what you expect. I did not sign in. |
| Settings list | PASS | App language, Translation, Text size, Quran script, Reciter, Prayer times & location, Reminders, Background (video/image, dim), App tour, Send feedback, Support HuDa. |
| Quran script sheet | PASS | Uthmani / IndoPak, with the waqf legend under IndoPak. A short copy of the note about the page count also showed as a toast behind the sheet (low, cosmetic). |
| Reminders | PASS (view only) | Opens "Add a reminder". I did not add one, because that asks for notification permission and a push subscription. The time-zone label shows **"Asia/Calcutta"**, the old IANA name; "India (Asia/Kolkata)" reads better (Low). From the static pass: `RemindersPage.tsx:97-118` `commit()` has no `catch`, so a failed save is an unhandled rejection with no message to the user (Medium). |
| Support sheet: phone number | PASS | No phone number, `+91` or `tel:` anywhere in the sheet, src/ or public/. UPI shows **"Not set up yet"** in this dev server (the Copy button is disabled). Ko-fi has no link yet (Ko-fi URL is still pending). |
| Support: phone-shaped UPI guard | Medium | Top finding #7. |
| Support gift star motif | High (owner rule) | Top finding #3. |
| What's new | Not in this app | There is no `/whats-new` route or component in `huda-web-quran` `main`. It lives with the website work (`feat/website`). Reminder: at launch, empty the What's new DAYS together with the Supabase reset. |
| About | PASS / Low | No phone number. The email `huda.sarf@gmail.com` is shown on purpose. Copy: "The HuDa experience is coming to your pocket" is a future promise without "in shā’ Allāh" (house rule: future promises get it; the "Coming soon" badges don't). |
| Location prompt copy | High | Top finding #4. |
| Account sign-out | Medium (static) | `AccountPage.tsx:265-270`: if `flushBeforeSignOut()` or `signOut()` throws, `busy` stays true and the buttons stay locked. |
| Location name fallback | Medium (static) | `TimeLocationWidget.tsx:131-134`: if the Nominatim fetch fails, the outer `catch` runs before `await googleName`, so a good Google name is thrown away and the place shows as unnamed. |
| `/api/place` quota | Medium (static) | There is no rate limit or origin check, so anyone can use up the 300/day Google quota. |

## 7. Responsive

**How:** the built-in browser at each size (`resize_window`), checking horizontal overflow (`scrollWidth` vs `innerWidth`), off-screen buttons and touch-target size, plus the iOS Simulator (iPhone 17 Safari).

| Size | Result | Notes |
|---|---|---|
| iPhone 17 Safari (Simulator), portrait | PASS | Header, ayah, Tamil meaning and player all fit. `04-iphone17-portrait.png` |
| iPhone landscape (Simulator) | Not tested | The Simulator's rotate did nothing (orientation lock on the device), so the browser was used at 812×375 instead. |
| iPad Safari (Simulator) | Not tested | No iPad simulator was booted. Covered with browser sizes 768×1024 and 1024×768. |
| 812×375 (phone landscape) | FAIL, Medium | No horizontal overflow, and the player moves to a left side rail. In the Surah/Juz browser the **feedback lantern and mic buttons cover the topic chips** (Gratitude and the next chip). `05-812x375-browser-fab-overlap.jpg`. On first load in a new tab the Surah browser opened by itself and closed again after a few seconds (Low; may be the tour's demo). The Support sheet scrolls fine (`08-812x375-support-sheet.jpg`). |
| 375×812 | PASS / Low | No overflow. `06-375x812-home.jpg`. Several icon buttons are **28×28 px** (Favourites, Bookmark, Share, Reading mode, Show only the text, Previous/Next ayah, Add to Home Screen) and the Mute buttons are 27×27, below the ~44 px touch guideline (Low). The "Now playing" card shows Al-Fatihah 0:42 while the chip says "Continue · Al-Baqarah 0:27" (two different "last" states, Low). |
| 360×740 (small Android) | PASS | No overflow. The "Live" word drops to just the dot and count. `07-360x740-home.jpg` |
| 768×1024 (iPad portrait) | PASS | The player card looks cut on the right for about 0.5 s while its padding animates after a resize, then settles. |
| 1024×768 (iPad landscape) | PASS | No overflow. |
| Desktop (pane ~1024 px and 1440×900) | PASS | |
| Tooltips | Mostly PASS | The app uses `data-tooltip` (not `data-tip`, which is only in `FirstVisitTour.tsx:838,868`). On the immersive screen every visible icon button has one **except** the time pill, "Open feedback" and "Support HuDa". The static pass found more icon-only buttons with no tooltip: `CompactBayanPlayer.tsx:468, 487, 836, 1159, 1296, 1328` and `ImmersiveHeader.tsx:524` (title only), `ImmersiveHeader.tsx:274`, `ReadingView.tsx:1177`, `QuranEngagement.tsx:849, 877, 904, 997`, `ReciterPickerModal.tsx:143, 195`, `TopicPickerModal.tsx:870, 920, 1027`, `BookmarksPanel.tsx:186`, `RemindersPage.tsx:207`, `SupportSheet.tsx:138`, `FeedbackSheet.tsx:119, 173, 184`, `InstallGuide.tsx:520`, `ThemeToggle.tsx:9`, `ShareMenu.tsx:79` and `RecordStudio.tsx` (8 buttons). The Share sheet's Close button has none either. |
| `?debug=audio` bar | Note (debug only) | The bar sits over the header, so header buttons can't be clicked while it is shown (I used JS clicks). It stays on after leaving the page, which is by design. |

## 8. Console errors / network failures

| Seen | Severity | Notes |
|---|---|---|
| `Access to fetch at 'https://media.hudaguidance.com/audio/prelude/names/en/088.mp3' … blocked by CORS policy` (also `089.mp3`), then `net::ERR_FAILED` | Medium | Top finding #5. The R2 bucket returns no `Access-Control-Allow-Origin` header, even for the production origin (checked with curl). |
| `ResizeObserver loop completed with undelivered notifications` (6×) | Low | Only while the window was resized. Harmless. |
| `Blocked call to navigator.vibrate …` (≈50×) | Not a bug | Caused by my scripted clicks, which carry no user tap. `haptic()` runs only from click handlers. |
| `net::ERR_NETWORK_CHANGED` (1×) | Not a bug | The test machine's network. |
| Server (Next dev) errors | None | `preview_logs`, error level: no errors. |
| Static-pass extras | Low | `TopicPickerModal.tsx:59` `.then()` with no rejection handler (safe today). `SupportSheet.tsx:114` `setTimeout` not cleared on unmount. Untranslated strings: `AccountPage.tsx:279` error text, and the aria-labels at `ThemeToggle.tsx:16` and `BookmarksPanel.tsx:190`. |

---

### Not covered in this pass
- Real phone lock screen and phone calls: a browser can't simulate them, and the main session is working on that.
- Signing in, and adding a reminder (push permission).
- Starting a video recording.
- iPad and landscape in the iOS Simulator (see section 7).
