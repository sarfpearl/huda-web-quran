# Design review: fixes-dec25 (running app, http://localhost:3125)

தேதி: 2026-12-25

## Verdict: DESIGN CHANGES

Player loading icon, comments badge/sheet-ஓட look, read page ரெண்டும் சரியா இருக்கு. Urdu-ல 4 slip இருக்கு. அதனால DESIGN CHANGES.
Screenshot எல்லாம் `office/fixes-dec25/shots/`-ல இருக்கு.

## இந்த branch-ல சரி பண்ண வேண்டியவை (frontend-developer)

| # | Screen | Size | Language | என்ன தப்பு | எப்படி இருக்கணும் | Screenshot |
|---|---|---|---|---|---|---|
| 1 | Prayer times sheet | phone, tablet, desktop | Urdu | Sheet பாதி RTL, பாதி LTR. Title, date, method, Asr வலது பக்கம். நடுவுல இருக்கிற நேர list மட்டும் LTR: பேர் இடது பக்கம், நேரம் வலது பக்கம். `PrayerTimesSheet.tsx`-ல `<ul>`-க்கு `dir` இல்ல | `<ul>`-க்கும் Urdu-ல `dir="rtl"`: பேர் வலது, நேரம் இடது. நேரத்துல இப்போ இருக்கிற `dir="ltr"` அப்படியே | `shots/urdu-phone-prayer.png`, `shots/urdu-tablet-prayer-pill.png` (compare: `shots/english-phone-prayer.png`) |
| 2 | Settings > Text size | phone, tablet, desktop | Urdu | Button-ல "A+" / "A−"-க்கு பதிலா "+A" / "−A" தெரியுது (computed `direction: rtl`) | அந்த ரெண்டு label-க்கும் `dir="ltr"` | `shots/urdu-phone-textsize.png` |
| 3 | Profile, Settings, அதோட உள் page-கள் (header) | phone, tablet, desktop | Urdu | Content வலது பக்கம் align ஆகுது, ஆனா heading ("پروفائل", "ترتیبات") மேல இருக்கிற சின்ன label-ஓட இடது பக்கமே இருக்கு. Phone-ல heading text x = 25–80 (390-ல), `direction: ltr` | Header-ம் RTL: title வலது பக்கம், button-கள் இடது பக்கம், back chevron திரும்பி இருக்கணும். Sheet-கள்ல (Prayer, Translation) ஏற்கனவே இப்படி இருக்கு | `shots/urdu-phone-settings-header.png`, `shots/urdu-phone-profile.png` |
| 4 | Profile > Email sign-in field | phone (மத்த size-லயும் அதே code) | Urdu | Placeholder "آپ کا ای میل پتہ" இடது பக்கம் ஒட்டி இருக்கு (`dir="ltr"`), சுத்தி எல்லாம் வலது பக்கம் | Email type பண்றது LTR-ஆவே இருக்கட்டும்; placeholder மட்டும் (அல்லது Urdu-ல field முழுசும்) right align | `shots/urdu-phone-email.png` |

## பழைய பிரச்சனைகள் (இந்த branch கொண்டு வரல; owner / office floor முடிவு)

| # | Screen | Size / Language | என்ன | Screenshot |
|---|---|---|---|---|
| P1 | Header clock pill (location allow பண்ண பிறகு) | tablet, desktop / Urdu | வரிசை குழம்புது: "12:10 جمعہ PM سے" மாதிரி தெரியுது, நேரம் ரெண்டா பிரியுது. Fix சின்னது: பேரையும் நேரத்தையும் தனித்தனி `<bdi>`-ல போடணும். Pill-ஐ இந்த branch தொடுது, அதனால இப்பவே சேத்து சரி பண்ணலாம்னு என் pick | `shots/urdu-pill.png` |
| P2 | Comments sheet, comment இல்லாதப்போ | எல்லா size | "…" மட்டும் தெரியுது. "இன்னும் comment இல்ல" மாதிரி ஒரு வரி வேணும் (`QuranEngagement.tsx:939`) | `shots/urdu-phone-comments-empty.png` |
| P3 | Reciter picker, scroll பண்ணும்போது | phone / English, Urdu | List search box-க்கு பின்னால தெரியுது, பேரும் placeholder-ம் ஒண்ணு மேல ஒண்ணு | scratchpad மட்டும் |
| P4 | Switch-கள் | Urdu | RTL-ல switch mirror ஆகல (off = knob இடது). Apple / Google guideline-படி mirror ஆகணும் | `shots/urdu-phone-reminders.png` |

## சரியா இருப்பவை

- **Urdu:** Settings list (chevron திரும்பி இருக்கு, text-ஐ தொடல), App language, Translation page/sheet, Quran script, Waqf legend, Reminders (6:30 AM வரிசை சரி), Account signed-out, Location ask sheet, search / Surah list, Comments sheet. Clipping, overlap எதுவும் இல்ல; padding ரெண்டு பக்கமும் சமம் (screenshot-ல பாத்தது).
- **English, Tamil (phone):** Profile, Settings, Translation, Text size, Quran script, Reminders, Prayer sheet, Comments சாதாரணமா இருக்கு. Code-லயும் en/ta-க்கு `dir` வராது. `main`-ஐ பக்கத்துல ஓட்டி pixel compare பண்ணல.
- **Read page `/surah/36/read/ur`, `/ta`:** phone, desktop (tablet-ல ur மட்டும்). Horizontal scroll இல்ல, ur subtitle `dir=rtl` center, ta `ltr`.
- **Player loading icon (CDP, ~400 kbps, 400 ms; phone, desktop):**
  - Play அழுத்தி ~0.5s-ல icon வருது, sound நகர ஆரம்பிச்சதும் போகுது.
  - Sound ஓடும்போது icon வந்த ஒரு sample கூட இல்ல. Network stall ஆகி sound நின்னா மட்டும் திரும்ப வருது.
  - Loading நடுவுல Pause (Surah MP3-லயும், Isti'adhah prelude-லயும்) அழுத்தினா உடனே போகுது, 8s வரை திரும்ப வரல.
  - Seek பண்ணினாலும் இதே மாதிரி வந்து போகுது.
  - `shots/player-loading.png`
- **Comments badge:** sheet திறக்காமலே count (3) தெரியுது.

## கவனிச்சது (defect-ஆ கணக்கு போடல)

- Play அழுத்தின உடனே comment badge ஒரு நொடிக்குள்ள "0" ஆகி திரும்ப "3" வருது; slow network-ல "0" ரொம்ப நேரம் இருக்கு (ஒரு run-ல பல நொடி). Stats "–" ஆகுற அதே நேரம் நடக்குது. இப்போ sheet மூடி இருந்தா comments poll ஆகாது, அதனால அந்த request fail ஆனா "0" அப்படியே நிக்கலாம். `main`-ல இருக்கானு பாக்கல. code-reviewer / QA பாக்கலாம்.
- Home player Urdu-லயும் LTR layout தான்; "Previous Ayah" / "Next Ayah" label English-ல இருக்கு. இந்த branch scope-ல இல்ல.

## Light / dark

- `/app` எப்பவும் dark design தான், light version இல்ல.
- Read page-ஐ `colorScheme` light, dark ரெண்டுலயும் ஓட்டினேன்; ரெண்டும் ஒரே மாதிரி தெரியுது, படிக்க பிரச்சனை இல்ல.

## Check பண்ண முடியாதவை / பண்ணாதவை

- Signed-in Account page (login இல்ல).
- ஆடியோ முடிஞ்ச பிறகு (end) icon நிக்குதானு பாக்கல; Pause மட்டும் test பண்ணேன்.
- Real iPhone / Android, lock screen.
- English / Tamil-ஐ tablet, desktop-ல முழுசா பாக்கல (desktop-ல English comments மட்டும்).
- App screen-கள்ல ரொம்ப நீளமான Surah பேர் தனியா test பண்ணல. English player-ல "Quran • Surah 1 · 7 Verses …" phone-ல ellipsis ஆகுது (பழையது).
- Reminders-ல "இப்போ கிடைக்கல" error localhost-ல வருது (server setup இல்ல).
- Impeccable `detect` changed `.tsx` file-கள்ல ஓட்டினேன்: finding எதுவும் இல்ல. URL detect, scored critique, accessibility-audit skill-கள் ஓட்டல; contrast / tap size அளக்கல (இந்த branch style மாத்தல).

---

## மறு சோதனை (2026-12-25)

### Verdict: DESIGN CHANGES

1–4-ல மூணு சரி, ஒண்ணு பாதி. Clock pill சரி. Comments badge இன்னும் "0" ஆகுது.
Phone 390x844, desktop 1440x900. Screenshot: `office/fixes-dec25/shots/recheck/`.

| Item | நிலை | அளந்தது / பாத்தது | Screenshot |
|---|---|---|---|
| 1. Prayer list RTL | சரி | `ul` = rtl; பேர் வலது, நேரம் இடது (phone x 284 / 49, desktop 882 / 501); நேரம் `ltr` | `urdu-phone.png`, `urdu-desktop.png` |
| 2. "A+" / "A−" | சரி | ரெண்டு size-லயும் சரியா தெரியுது | `urdu-phone.png`, `urdu-desktop.png` |
| 3. Profile / Settings header | பாதி (சின்னது) | Title `rtl` ஆச்சு. Sub-page-ல close button பக்கத்துல ஒட்டி இருக்கு, பரவாயில்ல. Profile-ல மூணு button வலது பக்கமே இருக்கிறதால title நடுவுல நிக்குது: phone-ல title வலது ஓரம் x=217, கீழ content வலது ஓரம் ~344. Fix: Urdu-ல header row-க்கு `dir="rtl"` (title வலது, button-கள் இடது, back chevron திருப்பி) | `urdu-phone.png`, `urdu-desktop.png` |
| 4. Email field | சரி | Placeholder வலது; type பண்ண email `ltr`, இடது | `urdu-phone.png`, `urdu-desktop.png` |
| Clock pill | சரி | Urdu "جمعہ 12:10 PM سے" வலதுலருந்து சரியா படிக்குது; en "Jumu'ah from 12:10 PM", ta "ஜும்ஆ 12:10 PM முதல்" | `clock-pill.png`, `urdu-desktop.png`, `en-ta-desktop.png` |
| Comments badge | **இன்னும் தப்பு** (frontend-developer) | Play அழுத்தினா URL `/app` -> `/surah/1` ஆகுது, badge புது element-ஆ வருது, அதனால "வெச்சிருந்த count" போயிடுது. Comments request-ஐ 4s delay பண்ணா badge ~4.1s "0" காட்டுது (phone, desktop). Delay இல்லாம ஒரு நொடிக்குள்ள 3 -> 0 -> 3. Fix: கடைசி count/list-ஐ component-க்கு வெளிய (module level cache) வெச்சு, அதுலருந்து ஆரம்பிக்கணும் | (அளவு மட்டும்) |

**English / Tamil:** Profile, Email, Text size, Prayer sheet, clock pill முன்ன மாதிரியே இருக்கு (`en-ta-phone.png`, `en-ta-desktop.png`, `en-ta-prayer.png`). `en-ta-phone.png`, `en-ta-desktop.png`-ல English prayer frame ரெண்டும், Tamil desktop prayer frame-ம் என் script தப்பா click பண்ணினது; சரியானது `en-ta-prayer.png`. `main`-ஐ பக்கத்துல ஓட்டி compare பண்ணல.

**கவனிச்சது:** சில frame-ல Next dev-ஓட "1 Issue" badge வந்துச்சு. Console-ல Google sign-in "origin is not allowed" 403 இருந்துச்சு; localhost:3125 காரணமா இருக்கலாம், badge அதுதானானு உறுதி பண்ணல.
