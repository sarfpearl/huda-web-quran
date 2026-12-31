# Review — இரண்டு merge (9d818c2b → 31122145)

**Verdict: APPROVED** (Blocker இல்லை, Major இல்லை)

Code படித்துப் பார்த்தது. ஓட்டியவை: `tests/player` 143/143 pass, `tsc --noEmit` error இல்லை, Python timing test pass.
**பார்க்காதவை:** build, browser, உண்மையான iPhone. அர்த்தம் நிற்பதற்கும் scroll reset-க்கும் automated test இல்லை; phone-ல் ஒரு நீளமான ayah-ஐ பார்க்க வேண்டும்.

## சரி என்று பார்த்தவை
- **Arabic ஓதும்போது அர்த்தம் நிற்கிறது:** margin read-back மூன்று இடத்திலும் உள்ளது, `samePx` ஒப்பீடும் உள்ளது; settle fit திரும்பத் திரும்ப ஓடாது. ஒரே ayah-ன் re-fit scroll இடத்தை திரும்ப வைக்கிறது (CenterVerseDisplay.tsx:873-884). அடுத்த வரி வரும்போது மட்டும் ஒரு வரி நகரும் (1086-1103).
- **Reset:** புது ayah, Arabic → அர்த்தம் இரண்டிலும் மேலே போகிறது (902). `toTop` true ஆனால் அதே effect-ல் `fit` உடனே ஓடுகிறது; மிச்சமாகி பிறகு குதிக்காது.
- **Ayah போகும்போது:** `!leavingMeaning` இருப்பதால் நின்ற இடத்திலேயே போகிறது. மற்ற branch-ன் `pendingReset = false`-க்கு சமம்.
- **ஒரே வித்தியாசம்:** play நின்றபின் அர்த்தம் முடிந்தால் மற்ற branch மேலே போகும்; இது இருந்த இடத்தில் நிற்கும். குறை இல்லை. மற்ற branch-ன் fix எதுவும் விடுபடவில்லை.
- **Tap-zoom guard:** file மாறவில்லை; iOS-ல் மட்டும் install, unmount-ல் நீக்கம். `installTapHaptics` தனி effect-ல் உள்ளது.
- **Haptics:** 40 ms dedupe `isIOSDevice` மாற்றத்துக்குப் பிறகும் உள்ளது; guard அனுப்பும் click-க்கும் ஒரு tick மட்டும். மறைந்த switch-ன் click திரும்ப tick ஆகாது.
- **VoiceBars:** unmount, tab மறைதல் இரண்டிலும் timer, raf இரண்டும் நிற்கும்; `kick` இரண்டாவது loop தொடங்காது; pause-ல் dot ஆனதும் loop முடியும்.
- **Button tap area:** press-ல் 90% சுருங்கினாலும் 49 × 0.9 ≈ 44px. Profile button-ல் `overflow-hidden` எடுத்ததால் tap area வெட்டப்படாது; photo-வுக்கு தனி `rounded-full` உள்ளது.

## Minor (merge-ஐ தடுக்காது)
1. **Word-ஐ தட்டினாலும் follow 4 வினாடி நிற்கும்** — CenterVerseDisplay.tsx:1031-1046.
   - எப்போது: scroll ஆகும் நீளமான ayah-ல் pane-ன் கீழ்ப்பக்க word-ஐ தட்டி அங்கிருந்து கேட்டால். `touchstart` tap-ஐயும் கை scroll என்று எடுக்கிறது.
   - விளைவு: 4 வினாடி வரை ஓதும் வரி pane-க்கு கீழே மறையலாம்; பிறகு தானாக சரியாகும். முன்பு முதல் ayah-ல் மட்டும் இருந்தது, இப்போது எல்லா ayah-லும். மற்ற branch-லும் இதே; merge பிழை அல்ல.
   - Fix: `touchstart`-க்கு பதில் `touchmove`-ல் (wheel அப்படியே) நேரத்தை பதிவு செய்யவும்.
2. **Side by side-ல் வரி "இரண்டாவது" இடத்தில் சரியாக நிற்காது** — 1094-1102. முந்தைய review-ன் Minor 3; அப்படியே உள்ளது.
