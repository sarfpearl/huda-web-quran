# Design review: owner's list, 31 Dec (commit e473e491)

**Verdict: DESIGN OK** (இந்த commit-ஆல் தடுக்கும் defect இல்லை). பழைய / தொடாத 2 விஷயங்கள் கீழே.

Running app (localhost:3430), Chrome headless. iPhone / Safari bar / safe area **சரிபார்க்கவில்லை**.

## Text மட்டும் (⤢), meaning on
| Size | Result |
|---|---|
| 390x844, 360x740 | ⤡ 16–56px; text ink 76px-க்கு கீழே தொடங்குகிறது; ⤡-க்கு அடியில் text இல்லை. கீழே 12px + 20px fade. நீளமான meaning scroll ஆகிறது, கடைசி வரிக்கு scroll செய்ய முடிகிறது. ஓய்வு நிலையில் meaning 13px (scale 0.9; முன் 0.8 என்றால் 11.5px), வாசிக்கும்போது 14.4px |
| 820x1180, 1440x900 | வெட்டு இல்லை, overlap இல்லை, meaning 17–37px |
| 112:1 Tamil | மேலும் கீழும் சமநிலை சரி (390x844: 211px / 223px) |
| முதல் முறை lantern tip | OK அழுத்தும் வரை மட்டும்; பின் lantern இல்லை |

Screenshots: `design-review/textonly-phone-en.png`, `textonly-phone-hi-ta.png`, `textonly-tablet-desktop.png`, `textonly-sideways.png`

## Mode notice
390x844 (46px pill, 14px) மற்றும் 1440x900 (50px, 16px): player-க்கு மேல் உடனே தெரிகிறது, வெள்ளை / கருப்பு contrast AA-க்கு மேல். Reduced motion: `animation: none`. Screenshots: `design-review/notice-phone.png`, `notice-desktop.png`.

## இந்த commit-ஆல் வராதவை
| # | Size / page | Measured | Expected / fix | Who |
|---|---|---|---|---|
| 1 | 844x390 text-only, 4:34 / 18:19 / 112:1 | stage padding மேல் 80px, கீழ் 80px; 390-இல் 230px மட்டும் text (4:34 meaning 230/1102px; 18:19 230/859px). Owner கேட்ட "மேல் கீழ் இடத்தையும் பயன்படுத்து" sideways-இல் செய்யப்படவில்லை | `CenterVerseDisplay.tsx` `landBottom`: dockAway-இல் மேல் 64px (⤡ 16–64px), கீழ் safe-area + 12px → 314px (+37%) | frontend |
| 2 | 390x844, 1440x900 notice வரும்போது | notice dock-உள் இருப்பதால் ayah மறுபடி fit ஆகி 4.5s பின் திரும்புகிறது: 4:34 meaning pane 196→160px (phone); Arabic pane 636→531px, 40.8→38.4px (desktop). இந்த commit pill-ஐ சற்று உயரமாக்கியது | pill-ஐ dock-க்கு மேல் `absolute bottom-full` ஆக வைத்தால் jump இருக்காது | frontend |

## உறுதிப்படுத்தல் (முன்பே தெரிந்தது)
740x412: normal-லும் text-only-லும் meaning 20px / 398px.

## குறிப்புகள் (defect அல்ல)
- Notice-இன் gold border, glow: "neutral border" lesson-க்கு விலக்கு; owner "உடனே தெரிய வேண்டும்" என்றதால் ஏற்கலாம்.
- Phone-இல் ⤡ 40x40px (Apple பரிந்துரை 44px).
- Text-only-இல் recitation ஓடும்போது கையால் scroll செய்தால் 2.5s-க்குள் auto-follow திரும்ப இழுக்கிறது (4:34: 50→7px).
- 112:1 390x844-இல் Arabic pane 5px scroll (normal-இல் 7px).
- `impeccable detect`: gradient-text (இந்த commit அல்ல), notice bounce easing (advisory, defect அல்ல). design-critique / accessibility-audit / web-design-guidelines skills ஓட்டவில்லை; கையால் அளந்தேன்.
