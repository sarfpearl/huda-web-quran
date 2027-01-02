## REQ-010 — Live (2027-01-01)
Web Quran இப்போது hudaguidance.com/web-quran-ல் இருக்கிறது; பழைய /app அங்கே போகிறது (PR 361).
Test செய்யாதவை: உண்மையான phone install, offline, notification tap, Google login.

# HuDa அறிமுக வீடியோ சரிபார்ப்பு (Grow, REQ இல்லை) - 2026-12-19

## Key points
- Video பெரும்பாலும் சரி: இரு mp4-உம் 1080x1920, audio உண்டு, -14.4 / -14.3 LUFS. Tamil 59.7 s, English 55.3 s.
- Storyboard-இலிருந்து காட்சி 5, 6, 7, 8, 9, 11 வேறுபடுகின்றன (producer 5, 6, 8, 11 மட்டும் சொன்னார்; 7, 9 கூடுதல்).
- Reciter list (காட்சி 5) frame-ல் முதல் வரி மேலே மறைந்து search பெட்டியுடன் மேலெழுகிறது: சிறு visual குறை.
- 8 பொருள் clip-க்கு சிரிப்பு/பெருமூச்சு சோதனை முழுமையாக இல்லை: 2026-12-14 sweep-ல் இவை இருந்தனவா என்று உறுதிப்படுத்த முடியவில்லை.
- Publish/upload நடந்ததற்கு அடையாளம் இல்லை; dev server, Chrome, worktree எதுவும் மீதம் இல்லை.

## Health: on track (owner பார்வைக்கு முன் இரு முடிவுகள் வேண்டும்)

## சரிபார்த்தவை
- ffprobe: h264 + aac, 30 fps, 1080x1920. ebur128: TA -14.4 LUFS, EN -14.3 LUFS.
- Audio: src/audio-ல் Shuraim + cruz clips மட்டும்; narration, இசை, புதிய குரல் இல்லை. Fonts: ATM 032 Bold, Poppins; logo = logo-480.png (master resize).
- Captions: இரண்டிலும் ATM 032 credit உண்டு. "in shā’ Allāh / இன் ஷா அல்லாஹ்" உண்டு (காட்சி 12 + caption).
- தொலைபேசி எண், போட்டியாளர் பெயர், personal data: frames-ல் இல்லை. Master logo-வில் crescent உண்டு (master என்பதால் சரி); தனி நட்சத்திர அலங்காரம் இல்லை.
- Frames (5/20/40/55 s, இரு மொழி): text மேலெழுதல் இல்லை, caption safe area-க்குள். குறை: EN 20 s reciter list மேல் வரி search பெட்டிக்குப் பின் மறைகிறது.
- ps: dev.pid 39078 ஓடவில்லை, port 3111 கேட்கவில்லை, Chrome/Playwright இல்லை. 4173-ல் ஓடும் server வேறு project (ZMX Kit Studio), நம்முடையது அல்ல. `huda-rec` worktree இல்லை.
- Upload: எந்த upload command-உம் பதிவில் இல்லை; ஆனால் இது "இல்லை என்பதற்கான அடையாளம்" மட்டுமே, முழு நிரூபணம் அல்ல.

## Storyboard vs final
- 5: ஓதுபவர் மாற்றம் இல்லை; list மட்டும் காட்டப்படுகிறது (storyboard-ல் தொட்டு ஓதல் தொடர்தல்).
- 6: Uthmani→IndoPak / Tajweed / Text size / Mushaf காட்டப்படவில்லை; Ayat 4 வாசிப்புத் திரை மட்டும்.
- 7: இயற்கை வீடியோ + play button அல்ல; app-ன் "Show the controls" குறிப்பு.
- 8: "Bookmark added" toast மட்டும்; Continue reading இல்லை.
- 9: "Use your location" கேள்வி dialog (நகரப் பெயர் இல்லை, இடம் தரவில்லை).
- 11: Android Chrome "Add to Home Screen" dialog; phone-ல் HuDa icon இல்லை.
- Tamil 59.7 s vs English 55.3 s (storyboard 55-59 அனுமதித்தது). 16:9 பதிப்பு செய்யப்படவில்லை.

## சரிபார்க்கப்படாதவை
- 8 meaning clips (ta/en 1:2, 1:3, 1:4, 1:6): repo-வில் 2026-12-14 sweep detector script கிடைக்கவில்லை (decisions.md: ta 23, en 26 clips மீண்டும் உருவாக்கப்பட்டு சோதிக்கப்பட்டன; இந்த 8 அவற்றில் உள்ளனவா என்று பதிவில் இல்லை). Producer-ன் check_audio.py (இலவச, timing-gap energy சோதனை) நான் ஓட்டினேன்: 8-ம் PASS, Shuraim 4 cut-ம் PASS. இது சிரிப்பு/பெருமூச்சு detector அல்ல; Whisper சோதனை இல்லை. எனவே: unchecked.
- ta 1:2, 1:4, en 1:2, 1:4, 1:6: கடைசி வார்த்தை timing file நீளத்தை 0.15 s தாண்டுகிறது; clip முடிவு -70 dB என்பதால் வெட்டப்படவில்லை போலும், ஆனால் காதால் உறுதி இல்லை.
- Shuraim ஓதலை Instagram/YouTube-ல் பயன்படுத்த owner உறுதி இன்னும் பெறப்படவில்லை (storyboard OK #1).
- Video-வை நான் கேட்கவில்லை; audio அளவுகள் மட்டும்.

## owner முடிவு வேண்டியவை
1. காட்சி 5-11 வேறுபாடுகளுடன் ஏற்கலாமா, அல்லது producer மீண்டும் record செய்யவா? பரிந்துரை: caption-கள் திரையுடன் பொருந்துவதால் ஏற்கலாம்; ஆனால் காட்சி 6 caption ("உங்களுக்குப் பழகிய முறையில் வாசியுங்கள்") திரையில் காட்டப்படாத வசதியைச் சொல்கிறது: caption மாற்றவும் அல்லது re-record.
2. Meaning clips-ஐ நீங்கள் காதால் கேட்கிறீர்களா, அல்லது sweep பதிவை உறுதி செய்யவா?
3. Shuraim ஓதல் social-ல் பயன்படுத்த உறுதியா?

அடுத்த படி: producer திருத்தம் (owner முடிவுப்படி) -> மீண்டும் சரிபார்ப்பு. Publish owner மட்டும்.
