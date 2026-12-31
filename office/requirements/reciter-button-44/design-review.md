# Reciter button — design review

**Verdict: DESIGN OK** (ஒரே ஒரு வரம்பு: 344 px width-ல் tap area அகலம் 39.75 px)

Running app `http://localhost:3444/surah/18`, headless Chrome, 700 px-க்குக் கீழே touch/mobile mode. Photo-க்கு test picture பயன்படுத்தப்பட்டது.

| width | தெரியும் size | பழைய tap area | புதிய tap area (அகலம் x உயரம்) | பக்கத்து button-களுடன் gap |
|---|---|---|---|---|
| 344 | 36 | 35.75 x 36.5 | **39.75 x 44.5** | 4 |
| 360 / 375 / 390 | 40 | 40.5 x 40.5 | 44.5 x 44.5 | 6 |
| 412 / 430 | 44 | 44.5 x 44.5 | 44.5 x 44.5 | 6 |
| 768 / 1280 | 48 | 48.5 x 48.5 | 48.5 x 48.5 | 8 |

(அளவுகள் `elementFromPoint` scan; 0.25–0.5 px அளவீட்டுப் பிழை இருக்கும்.)

- பார்வை: பழைய class-உடன் ஒப்பிட்டபோது 8 width-களிலும் screenshot pixel அளவில் ஒன்றே.
- Tap area overlap: எந்த width-லும் பக்கத்து button-களுடன் overlap இல்லை.
- Photo: வட்டத்துக்குள்ளேயே (1 px border உள்ளே, `overflow: hidden`, முழு radius).
- பச்சை dot: 8 px, இடம் மாறவில்லை, வெட்டப்படவில்லை.
- Keyboard focus: Tab-ல் `:focus-visible` ring முழுதாகத் தெரிகிறது.
- பக்கவாட்டு scroll: இல்லை (`scrollWidth` = viewport).
- Theme: header-ல் `dark:` class இல்லை. 360–1280-ல் light/dark screenshot ஒன்றே; 344-ல் byte வித்தியாசம் உண்டு, கண்ணுக்கு ஒன்றே.

## வரம்பு (344 px)
Button 36 px, gap 4 px என்பதால் search button-உடன் centre இடைவெளி 40 px மட்டுமே. தோற்றத்தை மாற்றாமல் (size/gap) அருகருகே 44 px அகலம் கொடுக்க முடியாது. 44 வேண்டுமென்றால் header layout மாற்ற வேண்டும்; அது owner முடிவு.

## குறிப்பு (இந்த மாற்றத்தால் வந்ததல்ல)
768/1280-ல் focus ring கரும்பச்சை `rgb(26,81,64)`; கருப்பு header-ல் contrast சுமார் 2.2:1 (தேவை 3:1).

## சோதிக்காதது
உண்மையான phone, Safari/WebKit, Tamil UI, `design-critique` / accessibility skill-கள், Impeccable detector.

Screenshot: `design-review/compare.png` (o = பழையது, n = புதியது, d = dark, f = focus, p = play அழுத்திய பின்)
