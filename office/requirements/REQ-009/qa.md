# REQ-009 QA (2027-01-01)

**QA PASSED** (Low defect 2 உள்ளன; merge-ஐத் தடுக்காது)

Environment: production build `http://localhost:3139/mobile-app`, Mac-ல் Chrome headless. Hero-க்கு "Change 2027-01-01" (video) criteria.

| Criteria | Result | Evidence |
|---|---|---|
| பழைய screens இல்லை | Pass | 4 படங்களும் `/app/v2/`; video frames-ல் Quran page இல்லை (`qa/video-frames.png`) |
| Video வரிசை: home, Asr/Dhuhr/Fajr/Tahajjud, time, leave sheet, Masjid done, Maghrib alarm, Tasbih, Prayers | Pass | `qa/video-frames.png`; 38.8 s, audio இல்லை |
| R2-லிருந்து video, poster; prototype note | Pass | `media.hudaguidance.com/videos/app-demo/v1/` |
| தானாக ஓடும், loop | Pass | loop: முடிவிலிருந்து 1.4 s-க்குத் திரும்பியது. Phone-ல் video திரைக்கு வந்ததும் ஓடுகிறது |
| Pause/play (click, Tab, Enter, Space, double click); pause நிலைக்கும் | Pass | `qa/focus.png`; button 44x44, label en/ta |
| Reduced motion-ல் autoplay இல்லை, tap செய்தால் ஓடும் | Pass | 375 ta |
| 320 / 375 / 768 / 900 / 901 / 1024 / 1280 / 1440, landscape, dark, 32px font: horizontal scroll இல்லை | Pass | overflow 0; `qa/375-*.png`, `qa/dark.png` |
| 4 கீழ் screens | Pass | load ஆகின்றன, alt உண்டு |
| en, ta | Pass | `qa/1280x800-*.png` |
| Console error இல்லை | Pass | ஒன்றே: `/_vercel/insights/script.js` 404 (local server-ல் மட்டும் இருக்கும் என்று ஊகம்; Vercel-ல் சரிபார்க்கவில்லை) |
| `tsc`, lint | Pass | error இல்லை. `npm run build` நான் ஓட்டவில்லை (சொன்னபடி) |
| Design defect 1: 1280x800 pause button முதல் screen-ல் | Fixed | bottom en 783, ta 790 (viewport 800) |
| Design defect 2: Prototype tag contrast | Fixed | `#7d5a1c` on `#f5f1e8` = 5.56:1, en + ta |
| Links `/app`, `/contact` | Pass | 200 |

## Defects (frontend-developer)
**DEF-001 (Low): குறைந்த உயரமுள்ள desktop-ல் pause button முதல் screen-க்குக் கீழே.**
Steps: Tamil, 1024x768 (அல்லது 1280x720), page-ஐத் திற. Expected: button viewport-க்குள். Actual: button bottom 794 > 768; 750 > 720. 1280x600-ல் en 687, ta 742 > 600. இருமுறை அளந்தது (ta). Video ஓடுகிறது; சிறிது scroll செய்தால் button தெரியும்.

**DEF-002 (Low): video load ஆகவில்லை என்றால் play button அழுத்தினால் எதுவும் நடக்காது.**
Steps: `huda-app.mp4` request-ஐ block செய், 375px, play அழுத்து. Expected: button மறைவது அல்லது ஒரு செய்தி. Actual: poster மட்டும்; button "Play"-லேயே இருக்கிறது (இருமுறை பார்த்தது). `qa/video-blocked.png`.

## சோதிக்க முடியாதவை
உண்மையான iPhone / Android / Safari (Low Power Mode), app background-க்குப் போய் திரும்புவது, screen reader (VoiceOver), tablet device.
