# REQ-009 review (hero video): APPROVED

பழைய prototype review-க்கு பதிலாக இது. Blocker, Major இல்லை.

## சரிபார்த்தவை
- `tsc --noEmit`, eslint: சரி. Build-ஐ நான் மறுபடி ஓட்டவில்லை (pass என்று சொல்லப்பட்டது).
- Headless Chrome, `localhost:3139`, 1440 / 1024 / 900 / 375 px: video தானாக ஓடுகிறது, horizontal scroll இல்லை, console error இல்லை. 375-இல் திரைக்கு வெளியே இருக்கும்போது ஓடவில்லை, scroll செய்ததும் ஓடுகிறது.
- Pause அழுத்தி scroll செய்து திரும்பினால் pause நிலைக்கிறது. Reduced motion-இல் ஓடவில்லை, button "Play" காட்டுகிறது.
- R2: video, poster இரண்டும் 200; local file-உடன் SHA-1 ஒன்றே; range request 206; cache 1 year. H.264, yuv420p, 38.8 s, 1.94 MB, audio இல்லை, moov முன்னால் (உடனே ஓடத் தொடங்கும்).
- `sw.js` v9. AppDemo, AppFlow, FLOW reference எதுவும் இல்லை.
- `upload.mjs`: secret print இல்லை, இருக்கும் file-ஐ overwrite செய்யாது, 404 தவிர மற்ற error-இல் நிற்கும். சரி.
- சரிபார்க்காதவை: உண்மையான iPhone / Safari (Low Power Mode உட்பட). இதற்கு automated test இல்லை; QA கையால் பார்க்க வேண்டும்.

## Minor
1. **`office/requirements/REQ-009/video/stills/`, `out/`: git-க்கு வெளியே வைக்கவும்.** இப்போது ignore இல்லை; folder-ஐ add செய்தால் 34 MB + 2.1 MB repo history-இல் நிரந்தரமாகச் சேரும். Fix: commit-க்கு முன் `.gitignore`-இல் `office/requirements/*/video/stills/` மற்றும் `office/requirements/*/video/out/`. Worktree-ஐ நீக்கும் முன் stills-ஐ வேறு இடத்தில் copy செய்யவும்; இல்லையெனில் video-வை மறுபடி எடுக்க அவை இருக்காது.
2. **`.gitignore:17` (`*.py`): `make.py`, `stills_v2.py` commit-இல் தானாகச் சேராது.** Worktree போனால் video script-உம் போகும். Fix: வேண்டுமென்றால் `git add -f`.

## Nit
3. `AppVideo.tsx:58`: `entries.some(...)` ஒரே batch-இல் பழைய entry-யையும் எண்ணும்; மிக வேகமாக scroll செய்தால் திரைக்கு வெளியே video ஓடலாம் (அரிது). Fix: கடைசி entry-யை மட்டும் பார்க்கவும்.
4. `AppClient.tsx:25` "பள்ளிவாசல்", `AppVideo.tsx` label "மஸ்ஜித்"; ஒரே சொல் நல்லது.
5. `public/app/app-*.webp`, `real-*.webp` (7 file, சுமார் 0.2 MB) இப்போது எங்கும் பயன்படவில்லை; நீக்கலாம்.
6. `office/reports/latest.md` இன்னும் "R2 upload, page-ல் சேர்த்தல் இல்லை" என்கிறது; புதுப்பிக்கவும்.

## Owner முடிவு (merge-க்கு முன்)
- `office/principles.md` (Data): எல்லா media-வும் R2-இலிருந்து. கீழே உள்ள 4 app screen படங்கள் (`public/app/v2/`, சுமார் 0.15 MB) site-இலேயே உள்ளன. முன்பிருந்த `/app/*` படங்களும் அப்படியே இருந்ததால் இதை Blocker ஆக்கவில்லை. R2-க்கு மாற்றுவதா, இங்கேயே இருக்கலாமா?
