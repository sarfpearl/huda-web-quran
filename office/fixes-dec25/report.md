# தெரிந்த பிழைகள் திருத்தம் — report (2026-12-25)

**Branch:** `fix/known-bugs-dec25` (`main` `62b29ec7` இலிருந்து), worktree `.claude/worktrees/fixes-dec25`
**Localhost:** http://localhost:3125
**நிலை:** எதுவும் commit, push, deploy, R2 upload செய்யப்படவில்லை; எதுவும் அழிக்கப்படவில்லை. 31 file மாறியுள்ளன, 4 புதியவை. Owner localhost-ல் பார்த்து OK சொன்ன பிறகுதான் live.

**யார் செய்தது:** code-ஐ Antigravity எழுதியது. Claude: காரணம் கண்டுபிடித்தல், அளவீடுகளை ஓட்டுதல், code review (2 சுற்று), design review (3 சுற்று), QA. ஒரு விதிவிலக்கு: R1-ல் 3 data file-களிலிருந்து `misaligned` குறியை நீக்கிய சிறு script-ஐ Claude ஓட்டியது (Antigravity-யின் runner `node` command-ஐ அனுமதிக்காது).

**சோதனை முடிவுகள்:** typecheck pass · lint 0 error · code review 2 சுற்று, கேட்ட திருத்தங்கள் அனைத்தும் செய்யப்பட்டன (கடைசி திருத்தங்களுக்கு மூன்றாவது code review ஓடவில்லை) · QA PASSED (localhost, desktop Chromium மட்டும்) · design: 3 சுற்றுக்குப் பின் DESIGN OK · கடைசி இரண்டு திருத்தச் சுற்றுகளுக்குப் பின் முழு QA மறுபடி ஓடவில்லை (typecheck, lint, design மறு சோதனை மட்டும்).

---

## ஒவ்வொரு item-உம்

| # | கேட்டது | நிலை | சுருக்கம் |
|---|---|---|---|
| R1a | Highlight வராத 6 ayah | **சரியானது (localhost)** — live-க்கு R2 upload தேவை | 6 ayah-லும் word highlight ஓடுகிறது |
| R1b | English, Bangla meaning word நேரங்கள் | **திறந்திருக்கிறது** | எது தவறு என்று சொல்ல audio clip-கள் தேவை; அவை இந்த Mac-ல் இல்லை |
| R2 | 4 browser freeze | **காரணம் நிரூபிக்கப்படவில்லை** | Freeze-ஐ மீண்டும் உருவாக்க முடியவில்லை; சுமை குறைக்கும் மாற்றங்கள் செய்யப்பட்டன |
| R3a | Al-Fatihah → Al-Baqarah silence | **சரியானது (localhost)** | இடைவெளி 0.09 வினாடி |
| R3b | Slow network-ல் loader | **சரியானது (localhost)** | Play அழுத்தி சுமார் 0.5 வினாடியில் loader |
| R3c | Lock screen 0:00 | **code திருத்தப்பட்டது; iPhone-ல் சரிபார்க்கவில்லை** | Desktop-ல் அனுப்பப்படும் மதிப்புகள் சரி |
| R4 | Urdu `html lang`, `dir` | **`lang` சரியானது; `dir` — owner முடிவு தேவை** | `<html lang="ur">`; `dir="rtl"` உரைப் பகுதிகளில் மட்டும் |
| R5 | Free plan செலவு | **சரியானது (localhost)** | ஒரு visitor-க்கு மணிக்கு 600 → 60 request |
| R6 | எல்லா screen QA | **QA PASSED** (வரம்புகளுடன்) | `qa.md` |

### R1a — highlight வராத 6 ayah
- **காரணம்:** shuraim 57:7; shatri 10:42, 10:43, 17:48, 17:49, 17:50 — ஆறுக்கும் word நேரங்கள் data-வில் இருந்தன. பழைய சோதனை ஒன்று (`repair-timings.cjs`) அவற்றை `misaligned` என்று குறித்ததால் app highlight-ஐ மறைத்தது.
- **அளவீடு:** புது script `scripts/qa/onset-check-ayahs.cjs` (cache-ல் இருந்த audio envelope மட்டும்; download இல்லை). ஆறிலும் முதல் word, குரல் தொடங்கும் இடத்திலிருந்து 0.01–0.04 வினாடிக்குள்; பக்கத்து (ஏற்கெனவே highlight ஆகும்) ayah-களும் அதே அளவு. முடிவுகள்: `scripts/qa/results/onset-check-dec25.json`.
- **மாற்றம்:** `public/data/quran-timings/shatri/10.json`, `shatri/17.json`, `shuraim/57.json` — அந்த 6 ayah-ல் `misaligned` நீக்கம், `repairs`-ல் `misaligned-cleared` + சான்று. வேறு எந்த ayah-உம் மாறவில்லை (field வாரியாக ஒப்பிட்டு சரிபார்க்கப்பட்டது). `repair-timings.cjs` இனி இவற்றை மறுபடி மறைக்காது.
- **QA:** 6 ayah-லும் ஒளிரும் word, ayah முழுவதும் நகர்ந்தது.
- **கவனம்:** அளவீடு உறுதிப்படுத்துவது ஒவ்வொரு ayah-ன் **முதல் word** மட்டும். Shuraim 57:7-ன் நேரங்கள் Quran.com-ன் பழையவை (மறுபடி அளக்கப்படவில்லை). காதால் கேட்டு ஒத்துப்போகிறதா என்று owner ஒரு தடவை பார்க்க வேண்டும்.
- **Live-க்கு:** இந்த 3 file-களை R2-ல் upload செய்ய வேண்டும் (`scripts/tools/upload-to-r2.mjs --category=data`); இல்லையெனில் live-ல் மாற்றம் தெரியாது. செய்யவில்லை.

### R1b — English, Bangla meaning word நேரங்கள் (திறந்திருக்கிறது)
- `scripts/qa/meaning-timings-check.mjs` இரண்டு மொழிக்கும் ஓடியது: 114 file, 0 தோல்வி.
- **Bangla:** அமைப்புப் பிழை எதுவும் இல்லை (word எண்ணிக்கை, வரிசை சரி; 132,636 word-ல் 234 மிகக் குறுகியவை). நேரங்கள் 12-19 அன்று, clip-கள் மறுபடி வெட்டப்பட்ட பிறகே கட்டப்பட்டன, எனவே "பழைய clip-க்கான நேரம்" என்ற சந்தேகம் தவறு.
- **English:** 157 ayah-ல் கடைசி சில word-கள் ஒரே நொடியில் ஒளிர்கின்றன (பட்டியல்: `en-collapsed-ayahs.txt`); 5 ayah-ல் கடைசி word, clip முடிந்த பிறகு முடிகிறது. 4,775 "order" குறிப்புகள் highlight-ஐ பாதிக்காது (app ஒவ்வொரு word-ன் தொடக்க நேரத்தை மட்டும் பார்க்கிறது).
- **ஏன் திருத்தவில்லை:** உண்மையான நேரத்தை அறிய clip-ஐ மறுபடி align செய்ய வேண்டும். Clip-கள் R2-ல் மட்டும் உள்ளன (download தேவை), புது நேரங்கள் R2 upload ஆக வேண்டும். ஊகித்து நேரம் போடவில்லை.
- **Owner-இடமிருந்து தேவை:** Bangla-வில் தவறாகத் தெரிந்த ஒன்றிரண்டு ayah எண்கள்; மற்றும் clip-களை download செய்து மறுபடி align செய்ய அனுமதி.

### R2 — 4 browser freeze (காரணம் நிரூபிக்கப்படவில்லை)
- Localhost-ல் 4 tab மற்றும் 4 தனி browser context-ல் திறந்து play செய்தும் freeze வரவில்லை (Claude, QA இரண்டும்). `main` code-உடன் ஒப்பிடவில்லை. உண்மையான 4 browser-ன் GPU சுமை அளக்கப்படவில்லை.
- Code படித்ததில் நிராகரிக்கப்பட்டவை: tab-களுக்கிடையே lock (`navigator.locks` பயன்படுத்தப்படவில்லை), `localStorage` ping-pong, WebSocket, service worker install loop.
- **மிக சாத்தியமான காரணம் (நிரூபிக்கப்படாதது):** ஒவ்வொரு window-உம் தனித்தனியாக HD background video-வை decode செய்வது. 4 window-உம் கண்ணுக்குத் தெரிந்தால் இந்த branch அதைக் குறைக்காது; அது video setting (REQ-006) சார்ந்த product முடிவு.
- **செய்த மாற்றங்கள் (சுமை குறைப்பு):** மறைந்த tab-ல் background video, `VoiceBars` animation, tour/gift/lantern அளவீட்டு timer-கள், clock நிற்கும்; clock நிமிடத்திற்கு ஒரு தடவை மட்டும் update; service worker cache சுத்தம் ஒவ்வொரு file-க்கும் பதிலாக 20 file-க்கு ஒரு தடவை; மெதுவான network-ல் cache-ல் copy இருந்தால் 6–8 வினாடிக்குப் பிறகு அதைக் காட்டும் (network request நிறுத்தப்படாது). `public/sw.js` `v6 → v7`.
- **Claude திருப்பிவிட்டது:** tour audio-வை விடுவிக்கும் மாற்றம் (iPhone-ல் tour ஒலி உடையும் அபாயம், பலன் மிகக் குறைவு).
- **Owner-இடமிருந்து தேவை:** freeze எங்கே பார்த்தீர்கள் — live site-ஆ localhost-ஆ, எந்த 4 browser, எந்த சாதனம்.
- விவரம்: `r2-notes.md`.

### R3 — player (`src/contexts/AudioPlayerContext.tsx`)
- **a. Silence:** முன்பு அடுத்த Surah-ன் பெயர், Bismillah clip மட்டும் முன்கூட்டியே load ஆனது; verses, timings, glyphs JSON-உம் MP3-உம் மாறும் நேரத்தில்தான். இப்போது கடைசி ~25 வினாடியில் அவையும் முன்கூட்டியே load ஆகும் (offline, Save-Data, Repeat, Shuffle-ல் இல்லை). QA: இடைவெளி 0.09 வினாடி; அடுத்த Surah-ன் JSON ஒரே தடவை, மாறுவதற்கு முன்.
- **b. Loader:** Play கேட்டு 400 ms-ல் ஒலி நகரவில்லை என்றால் loader; ஒலி நகர்ந்ததும், Pause-ல், கடைசி Surah முடிந்ததும் மறையும். Design சோதனை: ஓடும் ஒலி மேல் loader வரவில்லை.
- **c. Lock screen:** `setPositionState` இப்போது சரியான நீளம் தெரிந்த பிறகே, வரம்புக்குள், பின்னோக்கிப் போகாமல் அனுப்பப்படுகிறது; பழைய Surah-ன் நீளம் அனுப்பப்படாது.
- **iPhone-ல் owner சரிபார்க்க வேண்டியவை (எங்களால் முடியாது):** lock screen-ல் நேரம்; phone lock ஆன நிலையில் Al-Fatihah → Al-Baqarah (prelude உடன், இல்லாமல்); Surah முடிவதற்கு ~25 வினாடி முன் ஓதல் நிற்காமல் இருப்பது (முன்கூட்டிய load புதியது); lock screen card ஓடும் Surah-ஐயே காட்டுவது.
- Recorder: மறைந்த tab-ல் background ஒரு வினாடி திரும்பாதபடி `src/lib/record/frameComposer.ts` திருத்தம் — சரிபார்க்கவில்லை.
- விவரம்: `r3-notes.md`, `review-r2-r3.md`, `review-2.md`.

### R4 — Urdu UI
- `<html lang>` இப்போது எல்லா UI மொழிக்கும் முதல் paint-லேயே சரியாக வருகிறது (`ur`, `ta`, `en`, …); மொழி மாற்றும்போதும் update. Storage தடுக்கப்பட்டால் `en`.
- **`dir` — owner முடிவு:** `<html dir="rtl">` போடவில்லை. App-ன் player, header, sheet-கள் இடது/வலது என்று நிலையாக எழுதப்பட்டுள்ளதால் முழுப் பக்கத்தையும் புரட்டினால் layout உடையும். பதிலாக Urdu உரைப் பகுதிகளுக்கு `dir="rtl"`: Settings, Reminders, Account, Waqf legend, Location sheet, Prayer times sheet, Language view, read page subtitle. Code reviewer, QA இரண்டும் இதையே பரிந்துரைக்கின்றன. முழு RTL வேண்டுமென்றால் அது தனி, பெரிய வேலை.
- Design சோதனையில் கண்டு திருத்தியவை: தொழுகை நேரப் பட்டியல், "A+ / A−" button-கள், Profile/Settings தலைப்பு, email placeholder, header clock pill-ல் சொல் வரிசை.

### R5 — free plan செலவு
- **Comments poll:** 10 வினாடிக்கு ஒரு தடவை, sheet மூடியிருந்தாலும் ஓடியது. இப்போது: page திறக்கும்போது ஒரு தடவை (badge எண்ணிக்கைக்கு); sheet திறந்திருக்கும்போது மட்டும் 60 வினாடிக்கு ஒரு தடவை; post/like/delete-க்குப் பின் உடனே. Stats, likes: 30 → 120 வினாடி. Offline-ல் எதுவும் இல்லை.
- **கணக்கு (ஒரு visitor, ஒரு மணி, sheet மூடிய நிலை):** 600 → 60 Supabase request (−90%). QA அளந்ததும் அதுவே.
- **`/read/` bots:** தவறான மொழி/Surah (`/surah/2/read/xx`, `/surah/999/read/ta`) மற்றும் `/surah/02/read/ta` போன்ற நகல் URL-கள் data எடுப்பதற்கு முன்பே 404. `robots.txt`: `/read/` page-களில் query string URL-கள் தடை; 11 crawler (GPTBot, CCBot, ClaudeBot, anthropic-ai, Bytespider, Amazonbot, AhrefsBot, SemrushBot, MJ12bot, DotBot, PetalBot) `/read/` page-களில் மட்டும் தடை; Googlebot, Bingbot அனுமதி. Middleware சேர்க்கவில்லை (அதுவே செலவு).
- **Owner முடிவுகள்:** (1) AI crawler-களைத் தடுப்பதால் AI tool-கள் அந்த page-களை மேற்கோள் காட்டுவது குறையும் — சரியா? (2) `robots.txt`-ஐ மதிக்காத bot-களுக்கு Vercel Firewall rule ஒன்று பரிந்துரை (`r5-notes.md`); எதுவும் configure செய்யவில்லை.
- விவரம்: `r5-notes.md`.

### R6 — QA
- **QA PASSED** — `qa.md` (ஒவ்வொரு item-க்கும் சான்று, screenshot-கள் `shots/qa/`). Localhost dev server, headless desktop Chromium மட்டும். typecheck, lint, 90 node test pass (`tests/pipeline` ஓடவில்லை).
- QA கண்ட பழைய பிழை (திருத்தப்பட்டது): browser storage தடுக்கப்பட்டால் `/surah/36`-ல் ayah உரை audio-வைப் பின்தொடரவில்லை.
- **சரிபார்க்காதவை:** iPhone-ல் எதுவும்; production build; offline; rotation; screen reader; மிகப் பெரிய எழுத்து; tab மறைந்த நிலையில் recording; live origin-ல் முன்கூட்டிய load-ன் CORS (localhost-ல் அது தோற்கிறது).
- 4 tab-ல் dev server-ல் splash 10–20 வினாடி நின்றது (dev-ன் பெரிய JS file-கள்); production-ல் அளக்கவில்லை.

---

## Design
- 3 சுற்று (`design-review.md`, screenshot-கள் `shots/`). Phone 390×844, tablet 820×1180, desktop 1440×900; Urdu, English, Tamil.
- சுற்று 1: Urdu-வில் 4 பிழை → திருத்தம். சுற்று 2: 2 மீதம் (Play-ல் comments badge `0` ஆவது; Urdu Profile தலைப்பு பாதி) → திருத்தம். **சுற்று 3 முடிவு: DESIGN OK** — badge Play-ல் `3`-லேயே நிற்கிறது (4 வினாடி தாமதத்துடனும்); Urdu தலைப்புகள் வலப்பக்கம், button-கள் இடப்பக்கம், back chevron புரண்டது; English, Tamil phone-ல் மாறவில்லை (desktop-ல் இந்தச் சுற்றில் பார்க்கவில்லை).
- இந்த branch-க்கு முன்பே இருந்து, தொடாமல் விட்டவை: comments இல்லாதபோது sheet "…" மட்டும் காட்டுவது; phone reciter picker-ல் வரிகள் search box-க்குப் பின்னால் தெரிவது; Urdu-வில் switch-கள் புரளாதது.

## Owner தெரிந்துகொள்ள வேண்டியவை
- QA, feedback form-ஐ ஒப்பிட `hudaguidance.com` live site-ஐ திறந்தது (எதையும் அனுப்பவோ சேமிக்கவோ இல்லை என்கிறது). R1 audio சோதனையின்போது சில listen பதிவுகள் production Supabase-ல் சேர்ந்திருக்கலாம்; பிந்தைய ஓட்டங்களில் தடுக்கப்பட்டன.
- Worktree-ல் `node_modules`, `.env.local` இரண்டும் main folder-க்கு symlink (git-ல் சேராது). Session folder-ன் `.claude/launch.json`-ல் `fixes-dec25` (port 3125) server entry சேர்க்கப்பட்டது.
- Main folder-ன் commit ஆகாத மாற்றங்கள் தொடப்படவில்லை.

## Owner-இடமிருந்து தேவையான முடிவுகள்
1. Localhost-ல் பார்த்து OK → அதன் பிறகு commit, PR, R2 upload (3 timing file), merge.
2. iPhone-ல் R3 சோதனைகள் (மேலே பட்டியல்).
3. R1b: Bangla-வில் தவறான ayah எண்கள்; clip download + re-align அனுமதி.
4. R2: freeze எங்கே, எந்த browser-களில்.
5. R4: `<html dir>` போடாமல் விட்டது சரியா.
6. R5: AI crawler தடை சரியா; Vercel Firewall rule வேண்டுமா.

## Localhost-ல் பார்க்க
- http://localhost:3125/app — Shatri தேர்ந்தெடுத்து `/surah/17/48`, `/surah/10/42`; Shuraim → `/surah/57/7`.
- Al-Fatihah-ஐ முழுதாக ஓட விடுங்கள் → Al-Baqarah.
- Chrome DevTools → Network → Slow 3G → Play.
- Settings → மொழி → اردو; Profile, Settings, தொழுகை நேரங்கள்.
- http://localhost:3125/robots.txt · http://localhost:3125/surah/2/read/xx (404).
