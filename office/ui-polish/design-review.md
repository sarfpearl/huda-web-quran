# Design review: 11px-க்கு கீழ் இருந்த text-ஐ 11px ஆக்கிய commit (8c6defd9)

**Verdict: DESIGN OK.** இந்த size மாற்றத்தால் wrapping, clipping, overlap, badge overflow எதுவும் உடையவில்லை.

## பார்த்தது
Production build (localhost:3458), Chrome. 360, 390, 834, 1440 மற்றும் phone-landscape 740, 844. Tamil, English இரண்டும்.
Player "Now Playing", landscape rail title, time/location widget (நீளமான இடப்பெயருடன்), reciter picker, Surah/Juz search, Mushaf page picker, support sheet, About, comments panel, first-visit tour (முதல் சில steps), website mobile menu, app language menu, /languages, /credits, /, /quran, /web, /learn, splash. எங்கும் horizontal page overflow 0px.

Screenshots: `design-review/`.

## முன்பே இருந்தவை (இந்த commit காரணம் அல்ல; browser-ல் பழைய size வைத்தும் அதே)
| Screen | என்ன | File |
|---|---|---|
| /languages, Tamil, 360/390 | "குரல்: கிடைக்கிறது" pill 2 வரி (101x39px); 6 pills | `src/components/site/quran/LanguagesView.tsx:307` |
| /credits, 360 | "Bahasa Indonesia" பெயர் "..." ஆக வெட்டப்படுகிறது | `src/app/(site)/credits/CreditsPage.tsx` |

## திறக்காதவை / சரிபார்க்காதவை
- Bookmarks panel: `BookmarksPanel` எங்கும் import ஆகவில்லை, app-ல் திறக்க வழி இல்லை (`src/components/home/BookmarksPanel.tsx:29`).
- Comment delete button: admin login வேண்டும் (`QuranEngagement.tsx:214`).
- Home page-ல் `MeaningLangPill` dropdown.
- உண்மையான iPhone/Safari.
- Impeccable detect மற்றும் முழு design/accessibility skills ஓடவில்லை: task, size மாற்றத்தால் உடைவு மட்டும்.
