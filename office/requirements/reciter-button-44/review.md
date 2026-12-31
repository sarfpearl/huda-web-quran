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
