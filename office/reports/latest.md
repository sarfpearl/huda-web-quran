# Mobile app page video - 2027-01-01 (branch feat/mobile-app-screens, not committed)
- Done: video + poster on R2 (videos/app-demo/v1/, 1.85 MB + 52 KB, not re-compressed); /mobile-app hero plays it; old prototype removed.
- Code review APPROVED. Design review: 2 defects, fixed. QA PASSED.
- Open, low: in Tamil at 1024x768 / 1280x720 the pause button is ~30px below the fold; if the video fails to load, Play does nothing.
- Not tested: real phone / Safari, VoiceOver.
- Owner's turn: check http://localhost:3139/mobile-app; decide whether the 4 lower images also move to R2; commit/PR only on the owner's word.

# தெரிந்த bugs சரிசெய்தல் - 2026-12-31 (branch fix/known-bugs-dec31)

## Key points
- தயார்: Hindi, Urdu, Indonesian, Bengali meaning-ல் word highlight நேரங்கள் சரிசெய்யப்பட்டன; iPhone வேக tap zoom, Hindi meaning text ஆட்டம் சரி. உங்கள் 5 checks-உம் சரி.
- Tamil word நேரங்கள் (2027-01-01): 114 சூராவும் புதிதாக எடுத்து, சரி செய்து, local commit 104dee6b. File check 0 failing; குரல் நிறுத்தத்தோடு 96% சரி (பழையது 12%); 40 இடங்களைக் கேட்டதில் 37 சரி (பழையது 23). 26:1, 28:1 பழைய நேரமே. Owner இன்னும் பார்க்கவில்லை. 27 "பெரும்பாலேர்" ஆயத்துகள் வேறு session-ல் புது audio ஆகின்றன; அவற்றின் நேரம் அங்கே.
- Risk: site freeze-ஐ மீண்டும் உருவாக்க முடியவில்லை; காரணம் நிரூபிக்கப்படவில்லை. Firefox, Edge test செய்யவில்லை.
- கடைசி scroll மாற்றத்துக்கு design-reviewer, qa-engineer ஓடவில்லை.
- முடிவு தேவை: push, merge, live செய்யலாமா? இதுவரை எதுவும் push ஆகவில்லை.

## Health: at risk
நான்கு மொழி வேலை தயார்; ஆனால் freeze காரணம் தெரியாது, கடைசி மாற்றத்துக்கு design / QA check இல்லை. Step: 7 (Testing), Go Live உங்கள் OK-க்காகக் காத்திருக்கிறது.

## சரிபார்த்தவை
- 6 commits, எல்லாம் local மட்டும் (எந்த remote branch-லும் இல்லை).
- Hindi, Urdu, Indonesian, Bengali: ஒவ்வொன்றிலும் 6236 ayah; base-உடன் ஒப்பிட்டதில் வார்த்தைகள் மாறவில்லை, நேர வரிசை பிழை இல்லை.
- Structure check: Indonesian, Urdu, Bengali - 114 files, 0 failing (log உள்ளது).
- Tests: player 58/58, repair script 26/26. கடைசி scroll மாற்றத்துக்குப் பிறகு build ஒன்று உள்ளது.
- Code review: zoom guard APPROVED; repair script APPROVED; meaning ஆட்டம் APPROVED (code படித்து மட்டும்). [review](../fixes-dec31/review.md), [review-shake](../fixes-dec31/review-shake.md)

## சரிபார்க்கப்படாதவை
- Hindi structure check: log கிடைக்கவில்லை. "18:19 மட்டும், காரணம் Mac-ல் உள்ள clip site-ஐ விடப் பழையது" என்பது team சொன்னது.
- Repair review கேட்ட "1 விநாடிக்கு மேல் நகர்ந்த வார்த்தைகளைப் பார்க்க": commit-ல் "மீண்டும் கேட்கப்பட்டது" என்று உள்ளது; தனி ஆதாரம் பார்க்கவில்லை.
- உங்கள் 5 checks (iPhone 3:152 Hindi, iPad 60:10 Hindi, வேக Next Ayah, வேக Play/Pause, Urdu/Indonesian/Bengali ஒவ்வொரு ayah) பதில் நீங்கள் சொன்னது; files-ல் பதிவு இல்லை.

## உங்களிடம் கேள்வி
தயாரான வேலையை Tamil-க்குக் காத்திருக்காமல் push, merge, live செய்யலாமா?
- (அ) ஆம், இப்போது live; Tamil பிறகு. **என் பரிந்துரை**, ஆனால் live-க்கு முன் scroll மாற்றத்துக்கு design / QA check.
- (ஆ) Tamil முடியும் வரை காத்திருக்க.

## அடுத்தது
design-reviewer + qa-engineer (scroll மாற்றம்), பிறகு உங்கள் OK வந்தால் release-engineer. Tamil: owner link-ல் பார்த்த பிறகு.
