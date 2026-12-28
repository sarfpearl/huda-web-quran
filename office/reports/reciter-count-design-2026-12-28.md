# Design check — காரிகள் எண்ணிக்கை 47 (2026-12-28)

**Verdict: DESIGN OK.** இந்த change-ஆல் வந்த layout defect எதுவும் இல்லை.

Check செய்தது (http://localhost:3403, 375 & 1280, English & Tamil, headless Chrome):
- /, /features, /features/word-by-word, /features/meaning-audio, /features/reading-mode, /reciters, /press, /web, /mobile-app: 36 page load-களிலும் horizontal overflow இல்லை; screen text-ல் "51" இல்லை. நீளமான வரிகள் சரியாக wrap ஆகின்றன; cut-off இல்லை.
- /reciters: 47 cards; 375-ல் 1 column, 1280-ல் 4 columns (கடைசி row-ல் 3, முன்பும் 51-ல் அதேபோல்). ஒரே row-ல் card உயரம் சமம். Filters: All 47, Saudi 24, Egypt 9, Kuwait 4, Other 10 (கூட்டல் 47). Empty search message சரி.
- /app reciter picker: Word Sync 9 + Audio Only 38 = 47.
- Footer: 114 / 47 / 47 சரியாக உள்ளது.

கவனிக்க (defect அல்ல):
- Home hero lead நீளமானதால் 375 Tamil-ல் 5 வரிகள் (120px), English-ல் 3 வரிகள் (72px). Button-கள் சரியாக உள்ளன.

இந்த change-க்கு முன்பே இருந்தவை (text/CSS diff-ல் தொடப்படவில்லை; பழைய build-உடன் ஒப்பிட்டுப் பார்க்கவில்லை):
- Picker-ல் "Sheikh Muhammad Mahmoud al Tablawi" பெயர் ellipsis ஆகிறது (375, 1280).
- /reciters search placeholder 375-ல் பாதியில் வெட்டப்படுகிறது.

Check செய்யாதவை: tablet width, உண்மையான phone, Impeccable detect மற்றும் critique/accessibility skills (text மட்டும் மாறியதால்).
Screenshots (தற்காலிகம்): /private/tmp/claude-502/s/565928297355/scratchpad/shots/
