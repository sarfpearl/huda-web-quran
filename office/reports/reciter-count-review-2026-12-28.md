# Review: ஓதுபவர் எண்ணிக்கை 51 → 47, audio இல்லாத 4 பேரை மறைத்தல்

**Verdict: CHANGES REQUESTED** (Blocker 0 · Major 1 · Minor 3 · Nit 2). code சரி; மீதமுள்ளது இரண்டு பக்கங்களின் சில வரிகள்.

## Major
1. **Word-by-word எல்லோருக்கும் என்பது போன்ற வரிகள் இன்னும் உள்ளன**
   - `src/app/(site)/learn/content.ts:56` (EN), `:209` (TA): step 2 "ஓதுபவரைத் தேர்ந்தெடுங்கள்", உடனே step 3 "Each word lights up gold as it is recited." மற்ற 38 பேரில் ஒருவரைத் தேர்ந்தெடுத்தவருக்கு எந்த வார்த்தையும் ஒளிராது.
   - `src/app/(site)/faq/content.ts:30` (EN), `:148` (TA): "the Arabic recited word by word" / "அரபி வார்த்தை வார்த்தையாக ஓதப்படும்". இதே வாக்கியம் Press பக்கத்தில் திருத்தப்பட்டது; இங்கே விடுபட்டது.
   - Fix: learn: "With a Word Sync reciter, each word lights up gold as it is recited." (`learn/[slug]/content.ts:116` இல் உள்ள அதே சொற்கள்). FAQ: "the Arabic recitation, word-by-word highlighting with 9 of the reciters, …" (எண் `WORD_SYNC_RECITER_COUNT` இலிருந்து). TA-விலும் அதே.

## Minor
2. **`scripts/qa/audio-sources.cjs:133-140`: network முழுதும் இல்லையென்றால் பாதுகாப்பு வேலை செய்யாது.** எல்லா HEAD-உம் தோற்றால் (status 0) `audio200` காலி, அதனால் check தாண்டிப் போகும்; 42 பேரும் "audio இல்லை" என எழுதி count 9 ஆகும். ஒரு server மட்டும் விழுந்தாலும் அதன் ஓதுபவர்கள் மறைவார்கள். முன்பு மங்கலாக மட்டும் தெரிந்தார்கள்; இப்போது மறைவதால் விளைவு பெரிது. Fix: status 0 வந்த link ஒன்றாவது இருந்தால் (3 முயற்சிக்குப் பின்) எதையும் எழுதாமல் exit 1; `--no-probe`-க்கும் இது பொருந்த வேண்டும்.
3. **`src/components/home/ImmersiveHomeClient.tsx:2508`: Continue button பழைய நேரத்தைக் காட்டுகிறது, ஆனால் 0:00-இல் தொடங்குகிறது** (சேமித்தவர் மறைக்கப்பட்டிருந்தால் மட்டும்). Fix: `startAt`-ஐ handler-க்கு வெளியே கணக்கிட்டு அதையே காட்டவும்; 0 என்றால் நேரத்தை விடவும்.
4. **Web பக்கம்: `web/WebClient.tsx:43, 55, 73, 78`** "each word lights up as it is recited". app திறக்கும்போது வரும் default ஓதுபவருக்கு இது உண்மை, அதனால் தடை இல்லை; Major 1 உடன் சேர்த்து "with 9 of the reciters" சேர்ப்பது நல்லது.

## Nit
5. `src/lib/i18n/pickers.ts:152` "Recordings unavailable" இப்போது பயனில் இல்லை (brief வேண்டுமென்றே விட்டது).
6. `scripts/qa/reciter-count.cjs:87` regex, `'51'` போன்ற தனி எண்ணையும் FAQ-இன் "51."-ஐயும் பிடிக்காது. இப்போது அப்படி எதுவும் மீதமில்லை.

## இந்த மாற்றத்துக்கு வெளியே (பழையவை)
- Reading mode பற்றிய வரிகள் "ஓதப்படும் ஆயத் ஒளிரும்" என்கின்றன (`ReadingModeClient.tsx:41`, `home/HomeClient.tsx:766`, `posts.ts:276, 309`). Audio Only Surah-வில் ஆயத் ஒளிராது, பக்கம் மட்டும் நகரும் (`ImmersiveHomeClient.tsx:1572`).
- `learn/[slug]/content.ts:178`: Audio Only-இல் "you hear the recitation only" என்கிறது; உண்மையில் Reading mode திறக்கிறது.
- Grow: `office/grow/2026-12-14-launch/` (social-plan, marketing, storyboard), `.agents/product-marketing.md` இல் இன்னும் 51; ஜனவரி post-களுக்கு முன் திருத்த வேண்டும்.

## சரிபார்த்தவை
- **மறைத்தல்:** picker, /reciters (எண், title, தேடல்), `/app?reciter=`, சேமித்த தேர்வு, Continue, account sync: எல்லாம் `AVAILABLE_RECITERS` / `getReciterById` வழியே; மறைந்தவர் வெளிவரும் வழி இல்லை. sitemap-இல் ஓதுபவருக்கென தனிப் பக்கம் இல்லை. Continue-க்கு `startAt: 0` உண்மையிலேயே 0-இல் தொடங்கும். வேறு ஓதுபவர் சேமிக்கப்பட்டிருந்தால் default-க்குப் பதில் அவர் வருவார்; அது சரி.
- **Redirect விதி:** 42 Audio Only ஓதுபவர்கள் × 4 Surah (1, 18, 67, 114) நேரடியாகக் கேட்டேன். 38 பேரின் folder பெயரும் சரி. Shorbaji → Shuraim, Refaat (67, 114) மற்றும் Barrak (18) → Minshawi சரியாக நிராகரிக்கப்படுகின்றன. Toure, Jazairi, Alarabi → 404.
- **Import இடம்:** எல்லா client file-களிலும் `"use client"`-க்குப் பின்னர்; சரி.
- `reciter-count.cjs` pass, typecheck pass. `public/sw.js` v7 இன்னும் live ஆகவில்லை (live: v6), அதனால் version மாற்றம் தேவையில்லை.
- **பார்க்காதவை:** build, browser-இல் திரைகள், `audio-sources.cjs`-இன் முழு முடிவு (ஓடிக்கொண்டிருந்தது). அது முடிந்ததும் `reciter-count.cjs`-ஐ மீண்டும் ஓட்ட வேண்டும்.
