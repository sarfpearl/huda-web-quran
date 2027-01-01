# Review — reciter button tap area (2026-12-31)

**Verdict: APPROVED** (Blocker 0, Major 0)

பார்த்தது: `src/components/home/ImmersiveHeader.tsx` diff, `tap-44` (globals.css:312), அருகில் உள்ள button-கள், tooltip, focus ring, `public/sw.js`.

## சரிபார்த்தவை
- **Correctness:** பழைய code-இல் button-இன் `overflow-hidden`, tap area-வையும் வெட்டியது. இப்போது அது வெட்டப்படவில்லை.
- **Look:** photo, icon இரண்டும் உள்ளே இருக்கும் circle-க்குள் (`rounded-full overflow-hidden`) இருக்கின்றன; வெளியே வராது. Focus ring button-க்கு வெளியே வரும் outline; முன்பும் இப்போதும் ஒன்றே. Tooltip `<body>` portal-இல் வருகிறது; பாதிப்பு இல்லை.
- **Tap area அளவு:** அதே அளவுகளுடன் தனி HTML page-இல், headless Chrome-இல் அளந்தது (0.5px படி, ±1px):

| Screen width | Button / gap | முன்பு | இப்போது (அகலம் x உயரம்) |
|---|---|---|---|
| < 360 | 36 / 4 | 36x36 | **40x44** |
| 360–399 | 40 / 6 | 40x40 | 44x44 |
| 400–639 | 44 / 6 | 44x44 | 44x44 |
| 640+ (sm, desktop) | 48 / 8 | 48x48 | 48x48 |

## Findings
1. **Minor — ImmersiveHeader.tsx:491, 360px-க்கு குறைவான phone.** Gap 4px மட்டுமே; வலது button-இன் tap area அந்த gap-ஐ எடுத்துக்கொள்கிறது. அதனால் அகலம் 40px, 44 அல்ல. தவறான button திறக்காது: overlap gap-க்குள் மட்டுமே, தெரியும் circle மீது இல்லை. `tap-44` உள்ள அருகில் உள்ள button-களுக்கும் இதே எல்லை உண்டு. முழு 44 வேண்டுமென்றால் row-இன் gap 8px ஆக வேண்டும்; அது layout மாற்றம், தனி முடிவு.
2. **Nit — ImmersiveHeader.tsx:516, comment பாதி உண்மை.** உள் circle வெட்டுவது உண்மை. ஆனால் dot button-க்கு வெளியே இருக்க அது காரணம் ஆகாது: button-க்குள், circle-க்கு வெளியே வைத்தாலும் வெட்டப்படாது. பரிந்துரை: "Playing indicator: kept outside the photo circle, whose overflow-hidden would clip it."

## குறிப்பு
- `public/sw.js` VERSION: இந்த மாற்றம் hashed `/_next/static` file-இல் வருகிறது, page network first; அதனால் bump தேவையில்லை என்பது என் கருத்து. Principles-இல் உள்ள rule பொதுவாக bump கேட்கிறது; release-இல் முடிவு செய்யவும்.
- இதற்கு automated test இல்லை; சிறிய CSS மாற்றம் என்பதால் தடையில்லை.
- சரிபார்க்காதவை: ஓடும் app, உண்மையான phone. `tsc`, tests parent session ஓட்டியது; மீண்டும் ஓட்டவில்லை.

---

# Review 2 — அழுத்தும்போது tap area, profile button (7ee15647, 188e8536)

**Verdict: APPROVED** (Blocker 0, Major 0)

## சரிபார்த்தவை
- **ஓரத்தில் அழுத்துவது:** headless Chrome-இல் தனி HTML page-இல் அளந்தது (0.25px படி; ±0.75px). அழுத்திய நிலையை நேரடி class/scale மூலம் உருவாக்கியது, உண்மையான விரல் தொடுதல் அல்ல.

| Button | அழுத்தாதபோது | அழுத்தும்போது, முன்பு | அழுத்தும்போது, இப்போது |
|---|---|---|---|
| 36 / 40 / 44 | 44.75 | 40.75 | **45.25** |
| 48 (640px+) | 48.75 | 44.25 | **47.25** |

- **மற்ற `tap-44` button-கள்:** code-இல் எல்லா இடங்களும் பார்த்தது. பெரிய area அழுத்தும் நேரத்தில் மட்டுமே; அப்போது விரல் ஏற்கனவே அந்த button மீது இருக்கிறது, அதனால் பக்கத்து button-இன் click-ஐ எடுக்காது. 95% ஆக சுருங்கும் / சுருங்காத சிறிய button-களில் ஒரு பக்கம் சுமார் 1–2.5px மட்டுமே கூடுகிறது. அகலமான text button-களில் (PrayerTimesSheet.tsx:109, 204) அகலத்தின் 6% கூடுகிறது; sheet-இன் 20px padding-க்குள் அடங்கும்.
- **Profile photo:** `<img>`-க்கே `rounded-full object-cover` உள்ளது (AccountAvatar.tsx:66), அதனால் button-இன் `overflow-hidden` இல்லாமலும் வட்டமாகவே வெட்டப்படும். Component ஒரே இடத்தில்தான் பயன்படுகிறது (ImmersiveHeader.tsx:574). எழுத்து, guest icon இரண்டும் வட்டத்துக்குள் அடங்கும்.

## Findings
1. **Nit — globals.css:328-329, 48px button (640px+).** `112%` border-ஐ கழித்த 46px-இல் கணக்கிடப்படுகிறது; அதனால் அழுத்தும்போது ஒரு பக்கம் சுமார் 0.8px இன்னும் விடுபடுகிறது. அந்த மெல்லிய ஓரத்தில் mouse click தவறலாம். பரிந்துரை: இரண்டு `112%`-ஐயும் `116%` ஆக்கலாம். தடையில்லை.

## சரிபார்க்காதவை
- ஓடும் app, உண்மையான phone. `tsc`, 78 tests parent session ஓட்டியது; மீண்டும் ஓட்டவில்லை. இந்த மாற்றத்துக்கு automated test இல்லை.
