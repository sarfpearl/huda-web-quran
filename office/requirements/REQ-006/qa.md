# REQ-006 QA — Use less mobile data

Date 2026-12-13 · qa-engineer · Desktop part only (real iPhone / Android: see the Tamil checklist at the end).

## Verdict: **QA PASSED** (desktop part, re-test 2026-12-13 on PR #320 `ce04b5a3` + PR #321 `ba10a4b5`)

First round was QA FAILED (DEF-001, DEF-002, DEF-003, text kept below as history). All three are fixed and re-tested. Still open for the owner's real phones: lock screen, call, gapless, "Play video", and the new streaming check (checklist C6).

## Re-test summary (round 2)
Combined build updated to `ce04b5a3` (merged on top of main + #321); automated tests **118/118**, `tsc` clean, production build.
| Defect | Result | Evidence |
|---|---|---|
| DEF-001 default / Word Sync reciter saved | **FIXED** | After 90 s of /surah/2 on the www origin, `huda-audio` holds the Mishari recitation as 1 MiB pieces (`__huda-audio-seg/...`) plus meaning clips. Offline reload: the recitation plays from the SW (pieces 0, 1 MiB, 2 MiB, 3 MiB all answered by the SW), no media error. Replay in the S1 session adds 0 MB of recitation (quranicaudio 6.0 MB first listen, 6.0 MB after replay, 3 of 3 runs) |
| DEF-002 start of 2:282 at 50 KB/s | **FIXED** | first sound **2.17 s** (before the change: 2.17 s on main, 48 s in round 1); second listen 0.38 s (`qa/fix_slow.txt`) |
| DEF-003 Settings line "kept on this device" | **TRUE now** on the live www origin for the default reciter and meaning clips (confirmed by the two checks above). On the vercel.app preview links meaning clips are still not saved (R2 CORS allows only the www hosts), so on a preview only the recitation is kept |
| m2 offline mid-Surah, back online, seek (default reciter, now through the SW pieces) | PASS | playback continued from buffer offline; a meaning clip never heard before shows its normal failed state (media error 4, no crash); online again it resumed; seek +600 s played at 637 s |
| S5.1 / S5.2 / S5.5 | **PASS** now | see DEF-001 |

### S1 re-measured (3 runs, middle value; same method as round 1; "before" = the 3 main runs from round 1, same machine, main unchanged)
| Build | Run 1 | Run 2 | Run 3 | Middle (first listen / whole session incl. replay) |
|---|---|---|---|---|
| Before (origin/main) | 44.1 / 50.2 | 42.9 / 49.0 | 44.3 / 50.4 | **44.1 MB / 50.2 MB** |
| After (combined with `ce04b5a3`, www origin) | 18.9 / 19.4 | 19.4 / 19.9 | 18.7 / 19.1 | **18.9 MB / 19.4 MB** |
**Whole session: 50.2 → 19.4 MB = 61% less** (target 50%: met, stable: runs 19.1–19.9 MB). First listen alone: 44.1 → 18.9 MB (57% less). Video accounts for the largest part (about 25 MB); recitation 9.0 → 6.0 MB; replay of the 10 ayahs costs about 0.4 MB. For release-notes: "about 60% less data for the same listening session on mobile data".

## Round 1 (history)

## What was tested
- Branches: `origin/req-006/sw-audio-cache` (#320, commit 2237d9f2, `R2_CORS = true`; the small commit was re-read: flag + docs + tests only), `origin/feat/req-006-background-video-data-saver` (#321, ba10a4b5), `origin/main` (75ce1332).
- Combined locally (not pushed): branch `qa/req-006-combined` = main + #320 + #321, production build (`next build` + `next start`), real Google Chrome (Pixel 7 emulation for the phone cases), SW active.
- Automated: `node --test 'tests/*/*.test.mjs'` — #321: 97/97, #320: 109/109, main: 90/90, **combined: 116/116**. `tsc --noEmit` clean on the combined tree. (`next lint` cannot run in a worktree: pre-existing duplicate eslint-config conflict, not caused by this change.)
- Measurement: every byte (page, service worker, media, all hosts) counted through a local counting proxy (HTTPS tunnels, both directions). Fresh browser profile per run. Scripts and raw JSON in `office/requirements/REQ-006/qa/`.

## S1 — Reference session, MB transferred (before vs after)
Session: cold open home → Al-Fatihah → Al-Baqarah → play ayahs 1–10 with English meaning audio on (default reciter Mishari Al-Afasy, voice Cruz) → replay the same 10 ayahs (new page load, same browser). Phone emulation (Pixel 7); "after" runs use `huda:debug-net=cellular`. 3 runs each, middle value (first listen / whole session incl. replay):

| Build | Run 1 | Run 2 | Run 3 | Middle |
|---|---|---|---|---|
| **Before** (origin/main) | 44.1 / 50.2 | 42.9 / 49.0 | 44.3 / 50.4 | **44.1 MB / 50.2 MB** |
| **After A** (combined, served from localhost; R2 audio not saved because R2 CORS only allows the www origins) | 22.4 / 28.5 | 24.8 / 24.8 | 21.4 / 21.5 | 22.4 MB / **24.8 MB** (-50.6%) |
| **After B** (combined, served as `https://www.hudaguidance.com`, so R2 CORS applies like production) | 22.9 / 23.3 | 24.3 / 24.7 | 24.8 / 31.3 | 24.3 MB / **24.7 MB** (-50.8%) |

- S1.1 and S1.2 are met on the middle value (about 51% lower; target 50%), but the margin is thin and noisy (whole-session range 21.5–31.3 MB).
- Where the saving comes from: almost all of it is the **background video** (media.hudaguidance.com 30.7 MB before → 6–11 MB after, which is images + meaning clips). The recitation stream (quranicaudio.com) did **not** go down: before 9.0 MB first listen and +6.1 MB on replay; after 9.2–11.3 MB first listen (1–2 MB more, see DEF-001) and +6 MB on replay in 2 of 6 runs.
- Saved audio works for meaning clips and preludes (R2): with the www origin the SW cache held names/prelude/cruz clips and replayed them offline (S5). In the "before" build the browser's own cache already reused those small clips on replay (R2 bytes unchanged on replay in both builds), so on a warm browser the SW adds little for them; its gain is offline and when the browser cache is evicted.
- S1.3 (numbers in release-notes.md in plain words): release-engineer; say "about half", and that the saving is mainly from not loading the video on mobile data.

## Acceptance criteria (desktop part)
| ID | Result | Evidence |
|---|---|---|
| S2.1 cellular, wifi-only: still, 0 video requests | PASS | `qa/s2.out`: debug cellular and mocked `type=cellular`, /surah/1 and /juz/30, 0 video requests |
| S2.2 saveData | PASS | mocked saveData=true: 0 video requests |
| S2.3 wifi / ethernet: video plays | PASS | mocked wifi, ethernet and debug wifi: video requested and playing |
| S2.4 2g | PASS | effectiveType 2g: 0 video requests |
| S2.5 wifi → cellular while open | PASS | video element removed, 0 new video requests during the next 12 s (`qa/s25.png`) |
| S2.6 no layout jump | PASS (visual, desktop + phone emulation) | screenshots line up; not pixel-diffed |
| S3.1 / S3.2 no Network API → still + "Play video" | PASS (simulated; **real iPhone pending**) | API removed: 0 video requests, pill shown |
| S3.3 tap "Play video" plays, choice not saved | PASS (simulated) | 1 video request, playing at 8 s, `huda:bg-video` stays unset, pill back after reload |
| S3.4 iPhone + Always plays | PASS (simulated) | API absent + always: video requested |
| S3.5 no API, no console error | PASS | 0 page errors in every case |
| S4.1 default "Wi-Fi only" | PASS | Settings radio group: Wi-Fi only selected |
| S4.2 Always: video on cellular and Save-Data, at once and after reload | PASS | 5 video requests right after choosing, no reload; also with cellular/saveData overrides |
| S4.3 Off: never video, even Wi-Fi | PASS | Off + wifi: 0 requests |
| S4.4 persists | PASS | stored `off` after reload |
| S4.5 corrupt stored value → Wi-Fi only, no crash | PASS | `{{garbage` → Wi-Fi only selected, 0 errors |
| S4.6 Tamil + English labels | PASS | Tamil: பின்னணி வீடியோ: எப்போதும் / Wi-Fi மட்டும் / இல்லை |
| S4.7 keyboard + radio semantics | PASS | `radiogroup` "Background video", `aria-checked`, arrow keys move the choice; VoiceOver not run (needs device) |
| S5.1 played audio is stored | PARTIAL in round 1, **PASS in round 2** | Stored: R2 meaning clips, preludes, short mp3quran Surahs (Fatihah 330 KB). **Not stored: the Surah recitation of every "Word Sync" reciter incl. the default (quranicaudio.com)**: 0 recitation entries after 90 s (DEF-001) |
| S5.2 replay uses no network | PARTIAL | meaning clips and preludes served by SW; default reciter stream re-downloaded in 2 of 6 runs (+6 MB) |
| S5.3 150 MB LRU, playing never removed | PASS (unit tests only) | tests/sw 19/19; not filled in a browser |
| S5.4 Range, seek, gapless | PASS (Chrome) | 206 with Content-Range from SW; seek +600 s lands correctly (default reciter went through pass-through). Real iPhone pending |
| S5.5 offline replay | PARTIAL | meanings/preludes play offline; default reciter's Surah stream shows media error 4 offline (nothing saved; no crash) |
| S5.6 storage full | PASS (unit tests only) | not run with a 20 MB quota in DevTools |
| S5.7 VERSION bump drops audio cache | PASS (unit test: audio cache is in CACHES) | |
| S5.8 video never stored | PASS | cache dump had no .mp4; unit test |
| S6.1 no regression on Wi-Fi | PASS (desktop smoke) | autoplay, meaning audio, one timeline, all 116 automated tests; background audio on real iPhone pending |
| S6.2 reduced motion → still | PASS | `reducedMotion: reduce` + wifi + Always: 0 video requests |

## Reviewer's QA items
- **Slow-network start of a long everyayah ayah (2:282, 2.3 MB), 50 KB/s link:** before = first sound after **2.2 s**; after = **48 s** (second listen 0.4 s in both). → DEF-002.
- **Offline mid-Surah, back online, seek (Ya-Sin, default reciter):** playback continued from buffer while offline, resumed online, seek +600 s played at 635 s, no error. The default reciter bypasses the SW cache, so the opaque/non-opaque mixing risk (m2) was **not exercised**; it needs a reciter whose stream the SW saves (the reciter switch did not take effect on the Surah page in my automated run), so repeat on a real device with an "Audio Only" reciter.
- iPhone lock-screen gate (m1): needs the owner's device (checklist below).

## Defects
**DEF-001 — Major — owner: frontend-developer (PR #320, `public/sw.js`)**
The default reciter and every Word Sync reciter stream from `download.quranicaudio.com`, which does not expose `Content-Range`. For these hosts `audioFromNetwork` reads the first 1 MiB, cannot place it, re-requests the whole file, sees it is larger than `WHOLE_MAX` (8 MB) and passes through. Result: nothing is saved (0 recitation entries after 90 s), airplane-mode replay of the Surah fails, replay re-downloads, and each first request wastes 1–2 MB (first-listen recitation 9.2–11.3 MB vs 9.0 MB before).
Steps: production build, www origin, Pixel 7, default reciter, open /surah/2 with meaning audio on, play 90 s; DevTools > Cache Storage `huda-audio-v4` has no recitation entry; go offline, reload, play: stream error.
Expected: S5.1/S5.2/S5.5 for the default reciter (the one most users have). Actual: only R2 clips and short Surahs are saved. Reproduced 3 times.
Suggestion: learn the total with a `HEAD` (Content-Length is exposed) and then use ranged pieces; and stop the 1 MiB probe for hosts already known to hide Content-Range.

**DEF-002 — Major on slow networks — owner: frontend-developer (PR #320)**
On hosts without `Content-Range` (everyayah) the first request for a clip waits until the whole clip has arrived. 2:282 (2.3 MB) on a 50 KB/s link: first sound after 48 s instead of 2.2 s (reviewer's concern confirmed). Juz playback of long ayahs on 3G would feel broken.
Steps: build with SW, throttle everyayah.com to 50 KB/s, play `https://everyayah.com/data/Alafasy_128kbps/002282.mp3` in an `<audio>` on a page the SW controls; time to first sound.
Suggestion: stream the first response to the player and store a copy (tee) when complete, as the reviewer proposed.

**DEF-003 — Minor — owner: frontend-developer (copy in `SettingsPages.tsx`, PR #321)**
The helper line "Recitation you have heard is kept on this device, so replaying uses no data." is not true today for the default reciter, nor on the PR preview links (R2 CORS allows only the www hosts). Fix DEF-001 first or soften the wording (English and Tamil).

## Other notes
- R2 CORS allows only `www.hudaguidance.com` and `hudaguidance.com`; the two PR preview links (vercel.app) save no meaning audio. Repeat the saved-audio phone check after release on the live site.
- My local runs used the production Supabase keys from `.env.local`; they added a few view/presence counts (about 10) on Al-Fatihah/Al-Baqarah. The tests wrote nothing else.
- `R2_CORS = true` verified end to end through the www-origin runs (names, preludes and meaning clips saved, replayed offline from the SW).

## Next
Back to frontend-developer for DEF-001, DEF-002, DEF-003 (small SW change + one copy line), then code-reviewer on the SW diff, then QA re-runs: S1 measurement (default reciter), slow 3G 2:282, airplane replay. PR #321 can merge on its own once the owner's phone check below is done.

---

## உரிமையாளருக்கான தொலைபேசிச் சோதனைப் பட்டியல் (தமிழில்)

முன்னோட்ட (preview) இணைப்புகள் — இரண்டையும் தனித்தனியாகப் பாருங்கள்:
- வீடியோ சேமிப்பு (#321): https://huda-web-quran-git-feat-req-006-bac-d3a498-hu-da-right-guidance.vercel.app
- ஆடியோ சேமிப்பு (#320): https://huda-web-quran-git-req-006-sw-audio-cache-hu-da-right-guidance.vercel.app

குறிப்பு: முன்னோட்ட இணைப்புகளில் "பொருள் ஆடியோ" சேமிக்கப்படாது (அது உண்மையான தளத்தில் மட்டுமே சேமிக்கப்படும்). எனவே ஆடியோ சேமிப்பை தளம் வெளியான பிறகு ஒருமுறை மீண்டும் பார்ப்போம். இப்போது முக்கியமாக "ஒலி நிற்கிறதா, தாவுகிறதா" என்பதைப் பாருங்கள்.

**A. iPhone (Safari) — வீடியோ இணைப்பில் (#321)**
1. Wi-Fi ஐ அணைத்து, மொபைல் டேட்டாவில் இணைப்பைத் திறந்து, Al-Fatihah ஐத் திறவுங்கள்.
2. வீடியோ ஓடாமல் நிலைப் படம் மட்டும் தெரிய வேண்டும்; "வீடியோவை ஓட்டு" பொத்தான் தெரிய வேண்டும்.
3. அந்தப் பொத்தானைத் தட்டுங்கள் → அந்தப் பக்கத்தில் மட்டும் வீடியோ ஓட வேண்டும். வேறு Surah-க்குப் போனால் மீண்டும் நிலைப் படம் வர வேண்டும்.
4. சுயவிவரம் (profile) → அமைப்புகள் → "பின்னணி வீடியோ" → "எப்போதும்" தேர்ந்தெடுங்கள்; வீடியோ ஓடுகிறதா, பக்கத்தை மீண்டும் ஏற்றினாலும் அப்படியே இருக்கிறதா பாருங்கள். பிறகு "Wi-Fi மட்டும்" க்குத் திருப்புங்கள்.
5. முகப்புத் திரையில் சேர்த்த ஆப்பிலும் (home-screen app) 1–3 ஐ மீண்டும் செய்யுங்கள்.

**B. Android (Chrome) — வீடியோ இணைப்பில் (#321)**
1. மொபைல் டேட்டாவில் Al-Fatihah → நிலைப் படம் மட்டும். பிறகு Wi-Fi க்கு மாறுங்கள் → வீடியோ ஓட வேண்டும் (அல்லது பக்கத்தைப் புதுப்பியுங்கள்).
2. Wi-Fi இல் வீடியோ ஓடும்போது Wi-Fi ஐ அணைத்து டேட்டாவுக்கு மாறுங்கள் → வீடியோ நிற்க வேண்டும்.
3. Chrome இல் Data Saver (அல்லது "Lite mode") இயக்கி மீண்டும் பாருங்கள் → நிலைப் படம்.

**C. iPhone — ஆடியோ இணைப்பில் (#320), இதுவே மிக முக்கியம்** (இப்போது இயல்புநிலை ஓதுநரின் சூரா ஆடியோவும் சாதனத்தில் சேமிக்கப்படுகிறது)
1. Juz ஒன்றைத் திறந்து, "பொருளை ஒலிக்கச் செய்" (meaning aloud) இயக்கி ஓடவிடுங்கள். 10–15 வசனங்கள் இடைவெளியின்றி (gapless) தொடர்ந்து ஓடுகின்றனவா, நடுவே நிற்கிறதா கவனியுங்கள்.
2. ஓடும்போது தொலைபேசியைப் பூட்டுங்கள் (lock). 10 நிமிடம் விடுங்கள். பூட்டுத் திரையில் ஓதல் + பொருள் தொடர்ந்து ஓடுகிறதா, இடையில் நிற்கிறதா என்று சொல்லுங்கள். (பழைய பிரச்சினை இதுதான் — மிக முக்கியம்.)
3. ஒரு Surah ஐ (எ.கா. Al-Baqarah) ஓடவிடுங்கள்; நடுவே phone call வந்து முடிந்தபின் ஓதல் மீண்டும் தொடங்குகிறதா பாருங்கள்.
4. ஓடும் Surah-இல் ஸ்லைடரை முன்னும் பின்னும் இழுங்கள் (seek) → சரியான இடத்தில் ஓட வேண்டும்.
5. Juz இல் நீண்ட வசனம் (எ.கா. Al-Baqarah 2:282) ஐத் தேர்ந்தெடுங்கள்; மெதுவான இணையத்தில் ஒலி தொடங்க எத்தனை விநாடி ஆகிறது என்று சொல்லுங்கள் (கணினியில் சோதித்தபோது இப்போது சுமார் 2 விநாடியில் தொடங்குகிறது).
6. **புதிய சோதனை — முதல்முறை ஸ்ட்ரீமிங்:** இதுவரை கேட்காத ஒரு Surah ஐ (எ.கா. Ya-Sin) மொபைல் டேட்டாவில் முதல் முறையாக ஓடவிடுங்கள். ஓடும்போதே தொலைபேசியைப் பூட்டுங்கள் (lock). பூட்டுத் திரையில் ஒலி 5 நிமிடம் நிற்காமல் தொடர்ந்து ஓடுகிறதா, இடையில் நிற்கிறதா என்று சொல்லுங்கள். பிறகு அதே Surah ஐ இன்னொரு முறை (இம்முறை பூட்டியபடி) ஓடவிட்டுப் பாருங்கள்.

**D. Android — ஆடியோ (#320)**
1. ஒரு Surah ஐ ஒருமுறை கேளுங்கள்; அதே பகுதியை மீண்டும் மொபைல் டேட்டாவில் கேளுங்கள்.
2. Chrome → Settings → Data usage இல் முன்/பின் எத்தனை MB என்று குறித்துக்கொள்ளுங்கள்.
3. Airplane mode இல் மீண்டும் ஓடவிடுங்கள்: கேட்டவை ஓடுகின்றனவா, கேட்காதவை பிழைச் செய்தியுடன் நிற்கின்றனவா (ஆப் உடையக்கூடாது).

ஒவ்வொரு படிக்கும் "சரி / சரியில்லை + என்ன நடந்தது" என்று மட்டும் சொன்னால் போதும்.
