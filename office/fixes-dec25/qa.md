# QA: fix/known-bugs-dec25 (2026-12-25)

## Verdict: QA PASSED (localhost / desktop Chromium வரை)

Branch மாற்றங்களால் வந்த புதிய bug எதுவும் கிடைக்கவில்லை. iPhone-இல் பார்க்க வேண்டியவை கீழே தனியாக உள்ளன; அவை "வேலை செய்கிறது" என்று சொல்லப்படவில்லை.

**Live-க்கு முன் கட்டாயம்:** live app Quran data-வை R2-இலிருந்து (`media.hudaguidance.com/data/...`) எடுக்கிறது. Merge செய்த பிறகு `shuraim/57.json`, `shatri/10.json`, `shatri/17.json` ஆகிய 3 files R2-க்கு upload ஆகாவிட்டால் (`scripts/tools/upload-to-r2.mjs`) R1 fix live-இல் தெரியாது. இது code-ஐப் படித்து சொல்வது; upload செய்யவில்லை, R2-இல் இருப்பதைப் பார்க்கவில்லை.

Environment: `http://localhost:3125` (dev server), headless Chromium, 390x844 மற்றும் 1440x900. Screenshots: `office/fixes-dec25/shots/qa/`.
`npm run typecheck` pass; `npm run lint` pass (warnings மட்டும்); `node --test` (video, record, admin, feedback, support, tour, reminders) 90 pass, 0 fail. `tests/pipeline` ஓட்டவில்லை.

## முடிவுகள்

| Item | Result | ஆதாரம் |
|---|---|---|
| R1 word highlight (Shuraim 57:7; Shatri 10:42, 10:43, 17:48–17:50) | PASS | Audio ஓடும்போது lit word index ஒவ்வொன்றாக நகர்ந்தது: 57:7 0→14 (15/15), 10:42 0→10, 10:43 0→10, 17:48 0→8, 17:49 0→8, 17:50 0→4. பக்கத்து ayahs (57:6, 10:41, 17:47) அதே மாதிரி. 17:47-இல் 13→11 பின்னால் போவது reciter திரும்ப ஓதுவது (data-வில் உள்ளது). 200 ms sampling-இல் 17:50-இன் 4-ஆம் word (0.4 s) தவறியது; 40 ms sampling-இல் வந்தது. `r1-*.png`. சொல்லும் ஒலியும் word-உம் சரியாகப் பொருந்துகிறதா என்று காதால் கேட்கவில்லை |
| R2 4 contexts / 4 tabs | PASS | Freeze வரவில்லை. 4 contexts: ready 2.7 s; timer lag p95 55–64 ms, max 327 ms; long task max 273 ms; 30 s பின் pending request 0; 4-இலும் audio ஓடியது. 4 tabs: lag p95 37–49 ms, max 247 ms |
| R2 hidden tab-இல் video pause, VoiceBars நிற்பது | PASS (emulated) | `document.hidden`-ஐ script மூலம் மாற்றிப் பார்த்தது: 3 hidden pages-இல் ஓடும் video 0, 2 s-இல் bar updates 0 (audio தொடர்ந்தது); திரும்பக் காட்டியதும் video ஓடியது, updates 204–222. உண்மையான tab switch / lock அல்ல |
| R2 owner சொன்ன freeze சரியானதா | NOT VERIFIED | Fix-க்கு முன்போ பின்போ freeze reproduce ஆகவில்லை; `main` code ஓடும் இரண்டாவது server இல்லை. 4 உண்மையான browsers, GPU load அளக்கவில்லை. 4 tabs ஒன்றாகத் திறந்தால் dev server-இல் splash 10–20 s நின்றது: பெரிய dev JS files (`app/page.js` 11 s); production-இல் அளக்கவில்லை |
| R3a Al-Fatihah → Al-Baqarah | PASS | 1:7 `ended` (57.92 s) → அடுத்த Surah பெயர் `playing` (58.01 s): **0.09 s**. Bismillah → Surah audio: 0.01 s. `verses/2`, `timings/alafasy/2`, MP3 முதல் பகுதி (89 KB) switch-க்கு 25 s முன் வந்தன; JSON ஒவ்வொன்றும் ஒரே முறை (`glyphs/2` page load-இலேயே). MP3-க்கு switch-இல் இரண்டாவது range request உண்டு, அது playback stream; முழு file இருமுறை இல்லை |
| R3b slow network loader (400 kbps, 400 ms) | PASS | Play / Surah மாற்றம் / seek / meaning on: சுமார் 0.5 s-இல் loader வந்தது; audio நகர்ந்ததும் போனது; ஓடும் clip மேல் தங்கவில்லை. Pause செய்ததும் போனது. Surah 114 முடிந்த பின் loader இல்லை. Juz-இல் ayah jump slow network-இல் தனியாகச் சோதிக்கவில்லை |
| R3c `setPositionState` log (120 calls) | PASS | duration 0/NaN/Infinity எதுவும் இல்லை; position 0..duration-க்குள்; பின்னால் போகவில்லை; Al-Baqarah metadata-உடன் புதிய duration (7264.1) வந்தது; prelude/buffering-இல் rate 0.01, ஓடும்போது 1. ஆரம்பத்தில் 3 argument இல்லாத "clear" calls (இன்னும் track இல்லாதபோது). Speed மாற்றம் சோதிக்கவில்லை |
| R3 உண்மையான lock screen | NOT VERIFIED | iPhone வேண்டும் |
| R4 `<html lang>` | PASS | ur: `/app`, `/surah/36`, `/`, `/surah/36/read/ur` நான்கிலும் DOMContentLoaded-இலேயே `ur`. en, ta, ml, hi, id, bn, tr, fr, ms அவரவர் code; தவறான value → en. Settings-இல் اردو தேர்ந்ததும் reload இல்லாமல் `ur`. Storage block → page `en`-இல் load ஆனது (DEF-001 பார்க்க). Urdu containers-இல் `dir="rtl"` உண்டு (`read/ur`: 175 elements) |
| R5 Supabase requests | PASS | Sheet மூடி 3 நிமிடம்: comments **1**, stats/likes 1 s + 121 s (`get_quran_view_counts` 1 முறை, வேறு component). Sheet திறந்து 3 நிமிடம்: comments 181, 241, 301, 361 s (60 s-க்கு ஒன்று); stats/likes 241, 361 s. Badge sheet திறக்காமலே **3** |
| R5 404 / 200 | PASS | `/surah/999/read/ta`, `/surah/2/read/xx`, `/surah/02/read/ta`, `/surah/0/..`, `/surah/115/..` → 404; `/surah/2/read/ta`, `/surah/36/read/ur` → 200 |
| R5 robots.txt | PASS | கீழே paste |
| R6 pages (`/`, `/app`, `/surah/36`, `/juz/30`, `/ayah/surah-al-fatiha`, 3 read pages, `/whats-new`, `/blog`, `/about`, `/privacy`, `/contact`, 404) phone + desktop | PASS | எல்லாம் சரியான status; horizontal scroll 0; console error 404 page-இன் 404 மட்டும் |
| R6 first visit (splash → location → tour) | PASS | Skip (phone) மற்றும் 17 steps முழுவதும் (phone, desktop) முடிந்தது. Install step tour-க்குள்; browser-இன் உண்மையான install prompt சோதிக்கவில்லை |
| R6 sheets: Surah/Juz list, search, translation (தமிழ் on), reciter மாற்றம், settings pages, reminders, favourites, bookmark, account, support, record studio, comments, install, reading mode | PASS | திறந்தன; horizontal scroll 0. Search: `yaseen`, `2:255`, emoji, `<script>`, 300 எழுத்து: crash இல்லை. Sign-in, reminder save, comment post, payment, recording start செய்யவில்லை |
| R6 feedback form | PASS | Live site-இல் முதல் முறையே திறந்தது; localhost-இல் இரண்டாவது முறைதான் (கீழே "கவனிக்க") |
| R6 playback `/juz/30`, `/surah/36`, `/surah/2/255`, home demo | PASS | Audio ஓடியது, highlight நகர்ந்தது |

Console-இல் localhost-க்கு மட்டும் வருபவை: Google Sign-in "origin not allowed" 403; `media.hudaguidance.com` warm-up fetch CORS error (localhost origin அனுமதி இல்லாததால்). Live origin-இல் warm-up CORS சரியா என்று பார்க்கவில்லை.

### robots.txt (dev-இல் host `localhost:3000`)

```
User-Agent: *
Allow: /
Disallow: /admin
Disallow: /api
Disallow: /surah/*/read?*
Disallow: /surah/*/read/*?*
Disallow: /juz/*/read?*
Disallow: /juz/*/read/*?*

User-Agent: Googlebot
User-Agent: Bingbot
Allow: /
Allow: /surah/*/read
Allow: /surah/*/read/
Allow: /juz/*/read
Allow: /juz/*/read/
Disallow: /admin
Disallow: /api
Disallow: /surah/*/read?*
Disallow: /surah/*/read/*?*
Disallow: /juz/*/read?*
Disallow: /juz/*/read/*?*

User-Agent: GPTBot
User-Agent: CCBot
User-Agent: ClaudeBot
User-Agent: anthropic-ai
User-Agent: Bytespider
User-Agent: Amazonbot
User-Agent: AhrefsBot
User-Agent: SemrushBot
User-Agent: MJ12bot
User-Agent: DotBot
User-Agent: PetalBot
Allow: /
Disallow: /admin
Disallow: /api
Disallow: /surah/*/read/
Disallow: /juz/*/read/

Host: http://localhost:3000
Sitemap: http://localhost:3000/sitemap.xml
```

## Defects

### DEF-001 (low; இந்த branch-க்கு முன்பே உள்ளது; frontend-developer)
Browser storage block ஆனால் Surah-இன் ayah text வருவதில்லை.
1. localStorage access `SecurityError` தருமாறு வைக்கவும் (cookies / site data முழுவதும் block).
2. `/surah/36` திறந்து 40 s ஓட விடவும்.
- Expected: ஓதப்படும் ayah-க்கு ஏற்ப text மாற வேண்டும்.
- Actual: audio ஓடுகிறது; `quran-verses/36.json` request 0; screen-இல் "يس" மட்டும். Console-இல் unhandled rejection. இருமுறை reproduce ஆனது.
- காரணம்: `src/lib/data/quranVerses.ts` `dropLegacyVerseCaches()` — `typeof localStorage` check `try`-க்கு வெளியே.
- Screenshot: `def001-storage-blocked.png`.

## கவனிக்க (bug ஆக file செய்யவில்லை)
- Localhost-இல் page load ஆன பின் feedback form முதல் முயற்சியில் திறந்து உடனே மூடிக்கொள்கிறது (`useBackToClose` popstate; React strict mode). Live-இல் நடக்கவில்லை (settings மற்றும் lantern இரண்டும்).
- Urdu UI-இல் `/app`, `/surah/36`-இல் சில சிறு strings-க்கு (எ.கா. "اب چل رہا ہے") `direction` rtl இல்லை. அவை screen-இல் எப்படித் தெரிகின்றன என்று design பார்க்கவில்லை.
- `review-r2-r3.md` "CHANGES REQUESTED" நிலையில் உள்ளது; மறு review file இல்லை. Go live-க்கு முன் code-reviewer உறுதி செய்ய வேண்டும்.
- Recording நடக்கும்போது tab மாற்றினால் video background சரியா: NOT VERIFIED.
- Offline, app kill, rotation, screen reader, largest text, dark mode இந்த round-இல் சோதிக்கவில்லை.

## Owner முடிவு
`<html dir>` வேண்டுமென்றே set செய்யப்படவில்லை (Urdu-வில் layout இடம் மாறாது; Urdu text containers மட்டும் rtl). இப்படியே வைக்கலாமா? என் பரிந்துரை: வைக்கலாம்.

## உங்கள் iPhone-இல் பார்க்க வேண்டியவை
1. Lock screen-இல் நேரம் 0:00-இல் நிற்காமல் ஓடுகிறதா; Surah மாறும்போது சரியான நீளம் காட்டுகிறதா.
2. Lock செய்த நிலையில் Al-Fatihah → Al-Baqarah தானாகத் தொடர்கிறதா, இடைவெளி எவ்வளவு.
3. Mobile data / slow network-இல் loader, call அல்லது headphone எடுத்த பின் loader நின்றுவிடாமல் இருக்கிறதா.
4. 4 browsers / 4 tabs-இல் நீங்கள் பார்த்த freeze இன்னும் வருகிறதா.
5. R1 ayahs-இல் ஒலியோடு word highlight பொருந்துகிறதா.

## Test செய்தபோது
R1 runs-இல் audio ஓடியதால் சில listen / heartbeat entries production Supabase-இல் பதிவாகியிருக்கலாம்; அதன் பின் write RPC-கள் test browser-இல் block செய்யப்பட்டன. Feedback / live check-க்காக `hudaguidance.com`-ஐ read-only ஆகத் திறந்தேன். App code, commit, push, upload எதுவும் செய்யவில்லை.
