# Design check — live ready build (2026-12-31, commit 64a50d27)

**Verdict: DESIGN OK** (ஒரு சிறிய குறிப்புடன், landscape phone)

Headless Chrome, http://localhost:3430. அளவுகள் px.

## "Choose a Surah or Juz" — list கடைசியில் (`src/components/home/TopicPickerModal.tsx:1226-1236`)

| screen | கடைசி row முதல் logo button வரை | குறிப்பு |
|---|---|---|
| 360 / 375 / 430 | 12–13 | Surah, Juz |
| 375 + safe area 34 (simulate) | 12–13 | mic panel கீழிருந்து 46 |
| landscape 812x375, 844x390 (+21) | 12–13 | கீழே உள்ள குறிப்பு |
| tablet 820 | 12 | |
| desktop 1440x900, 1280x600 | 12 | |
| Urdu (360, 375 safe, landscape, 820, 1440) | 12–13 | |
| voice இல்லாத browser (desktop 1440) | 12 | pb 104 |

- Search, குறைவான results ("yaseen"): கடைசி row முதல் mic வரை 76–77. Results இல்லை: message mic-ஐத் தொடவில்லை (76 முதல் மேலே). Search-இல் logo மறைகிறது.
- Horizontal overflow எங்கும் இல்லை.

## Listen band (`src/components/site/quran/SurahReader.tsx:103,131`, `FamousAyahView.tsx:143`)
- English, Tamil; `/surah/1/read`, `/ayah/ayat-al-kursi` (English `/surah/18/read`-உம்): 2–4 வரிகளில் சுத்தமாக wrap ஆகிறது, overflow 0, padding இருபுறமும் சமம் (36/36 அல்லது 38/38). Tamil 360/430-இல் surah பக்கம் 4 வரி, கடைசி வரி 81px; வெட்டு இல்லை.

## குறிப்பு (release-ஐத் தடுக்காது) — developer: frontend
- Landscape phone 812x375: list-இன் கடைசியில், கடைசி row-இன் மேல் பாதி sticky search box-க்குப் பின்னால் போகிறது (row தெரியும் பகுதி சுமார் 38px; "An-Nas" பெயர் மறைகிறது), கீழே 156px காலி. காரணம் `TopicPickerModal.tsx:1232` (`9rem`) — உயரம் 375 மட்டுமே. சற்று மேலே scroll செய்தால் row தெரியும். யோசனை: short landscape-இல் இரு button-களை பக்கம்பக்கமாக வைப்பது.

## சரிபார்க்காதவை
- உண்மையான iPhone safe area / keyboard (Chrome-இல் simulate மட்டும்).
- Favourites: phone 375-இல் "Open Favourites" அழுத்தியும் capture-இல் Favourites panel வரவில்லை (Surah list தெரிந்தது; script-இன் click காரணமாக இருக்கலாம்), எனவே **unverified**. Code-இல் Favourites-க்கு இந்த padding இல்லை (`!isFavourites`).
- Phone-இல் voice இல்லாத நிலை (override வேலை செய்யவில்லை; code படி pb 92).
- Dark/light இரண்டும் தனித்தனியாக, `/ayah` மற்ற slug-கள், Tamil app language-இல் sheet, design-critique / accessibility skills (சிறிய check என்பதால் ஓட்டவில்லை). Impeccable detect: findings 0.
- முன்பு இருந்த padding `pb-36` (144px); இப்போது 156px. எனவே landscape குறை பெரும்பாலும் பழையது, 12px கூடியுள்ளது.

## Sticky search header

**Verdict: DESIGN CHANGES** (சிறியவை). Owner சொன்ன குறை சரியாகிவிட்டது: phone-இல் search box-க்குப் பின்னால் list தெரியவில்லை; title + search ஒரே solid bar (rgb 14,16,15), இடையில் gap 0px, கீழே மென்மையான fade.

Running app http://localhost:3430, headless Chrome, px. Screenshots: `/private/tmp/claude-502/s/405925174088/scratchpad/dr/` (a.png முதல் g.png வரை; தற்காலிக folder).

### சரியாக உள்ளவை
- Language list, mushaf page picker, Surah list: 390x844, 812x375; English, Tamil, Urdu. Sideways overflow 0, page error 0.
- Typed search ("al") + results, topic chip (Paradise): 390, 812; மூன்று மொழிகளிலும் bar சுத்தம். Tamil title 2 வரியானாலும் (search top 228, English 200) seam இல்லை.
- 768x1024, 820x1180, 1280x800: Surah browser-இல் sticky search இல்லை (பழையபடி).

### குறைகள்
| # | எங்கே | அளவு | எதிர்பார்ப்பு | யார் |
|---|---|---|---|---|
| 1 | Portrait: stuck ஆகும்போதும் விடுபடும்போதும் ஒரு step. `src/components/ui/ActionSheet.tsx:59-63` | Title backing 30ms-க்குள் உடனே வருகிறது/போகிறது (`hidden`→`block`); search backing 200ms fade (81ms-இல் 0.24, 164ms-இல் 0.92). சுமார் 0.2s ஒரு பாதி மட்டும் dark | இரண்டும் ஒன்றாக fade. Title span எப்போதும் `block`; portrait-இல் join இல்லாதபோது `opacity-0` | frontend |
| 2 | 812x375 Surah list, search results, topic chip: list கடைசி. **இன்னும் அப்படியே (இன்னும் மோசமாகத் தெரிகிறது)**. `src/components/home/TopicPickerModal.tsx:1233-1235` | கடைசி row 141–219; search 134.5–188.5, fade 208.5 வரை. 78px-இல் 47.5px box-க்குப் பின்னால்; பெயர் தெரியவில்லை; சுமார் 26px மங்கலாக. Solid ஆனதால் முன்பு மங்கலாகத் தெரிந்த பகுதியும் இப்போது மறைகிறது. Search results-இல் கடைசியில் list காலியாகத் தெரிகிறது | கடைசி row முழுதாகத் தெரிய வேண்டும். Short landscape-இல் logo, mic பக்கம்பக்கமாக வைத்து bottom padding குறைக்க வேண்டும் | frontend |

### குறிப்புகள்
- Language, page, reciter sheet-கள் ஒரே `StickySearch` என்பதால் tablet, desktop-இலும் scroll செய்தால் இப்போது solid bar வருகிறது ("tablet/desktop மாறவில்லை" என்பது Surah browser-க்கு மட்டும்). பார்வைக்குச் சரி.
- Urdu-இல் இந்த sheet-கள் RTL ஆகாமல் LTR-இல் உள்ளன; இந்த diff-ஆல் அல்ல.

### சரிபார்க்காதவை
- உண்மையான iPhone / Safari, keyboard, safe area.
- பழைய build-உடன் நேரடி ஒப்பீடு; 360 width; Favourites; light theme.
- `design-critique`, accessibility skills ஓட்டவில்லை (சிறிய மாற்றம்). Impeccable detect (`ActionSheet.tsx`): 0.

### Recheck

**Verdict: DESIGN CHANGES** (ஒன்று, சிறியது).

சரியானவை:
- Portrait fade (390x844): title, search opacity இரு திசையிலும் ஒன்றே (stick 94ms: 0.46/0.46; unstick 97ms: 0.54/0.54). குறை 1 முடிந்தது.
- 812x375, 667x375 Surah list (en, ta, ur): கடைசி row 205–283 / 213–283; search box bottom 180.5; mic top 295 (gap 12). Logo–mic இடைவெளி 8, ஒரே top/bottom (295–351).
- Portrait 390: row 617.7–687.7, logo 700, mic 764: மாறவில்லை.
- Unjoined title (812, 667, சிறிது scroll): 0.86 + blur + fade. Search இல்லாத Profile, Feedback sheet (812, 667): அதேபோல் சரி.
- Dictation hint (iPhone user agent): hint bottom 287, mic top 295 (gap 8); logo-வைத் தொடவில்லை.

| # | எங்கே | அளவு | எதிர்பார்ப்பு | யார் |
|---|---|---|---|---|
| 2a | 812x375, 667x375: typed search ("al"), topic chip results-இன் கடைசி card (en, ta, ur). `src/components/home/TopicPickerModal.tsx:1233` | Card 166.5–283 (116.5px); search box bottom 180.5, backing 188.5. Surah பெயர் வரி மறைகிறது (22px backing-க்குப் பின்). Padding மட்டும் குறைத்தால் போதாது: card mic-இல் (top 295) படும் | Phone landscape-இல் verse card ≤ 94px (compact), அல்லது mic-க்கு card பக்கத்தில் இடம் விட்டு padding குறைப்பது | frontend |

குறிப்பு (பழையது, HEAD-இலும் உள்ளது): `TopicPickerModal.tsx:1363` class `right-20rounded-2xl` எழுத்துப் பிழை, hint மூலைகள் சதுரம் (radius 0px). `rounded-2xl` ஆக வேண்டும்.

சரிபார்க்காதவை: உண்மையான iPhone, keyboard திறந்த நிலை; portrait-இல் scroll ஆகும் search இல்லாத sheet (390-இல் content scroll ஆகவில்லை). Screenshots: `/private/tmp/claude-502/s/405925174088/scratchpad/dr/` (r-*.png, s-*.png).

### After the recheck (measured by the main session, not by the design reviewer)
- 2a fixed: result card 90 px in phone landscape (was 116.5), 193-283 at 812x375 and 667x375 for "al" and "mercy"; backing solid to 193, name readable, mic top 295. Portrait 390 and 360 cards unchanged (117 px).
- Hint class typo fixed (`rounded-2xl`); not looked at on screen again.
- Not measured again: Tamil and Urdu, topic chip.
