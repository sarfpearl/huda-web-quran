/* Copy from the approved design (en/ta dictionaries, verbatim). */
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";

/** Optional sign-in is live (NEXT_PUBLIC_LOGIN=on): the account answer says so. */
const LOGIN_ON = process.env.NEXT_PUBLIC_LOGIN === "on";

export const FAQ = {
  "en": {
    "t": {
      "eyebrow": "Help",
      "h1a": "Questions people",
      "h1b": "ask us",
      "lead": "Short answers about HuDa, listening, languages and the mobile app.",
      "searchLabel": "Search questions",
      "searchPh": "Search — e.g. offline, Tamil, reciter",
      "search": "Search",
      "topics": "Topics",
      "stillQ": "Still have a question?",
      "writeTo": "Write to us at",
      "weRead": "— we read every message.",
      "contact": "Contact us →"
    },
    "groups": [
      {
        "id": "about",
        "name": "About HuDa",
        "items": [
          {
            "q": "What is HuDa?",
            "a": `A free Quran app for reading and listening: the Arabic recitation, with ${WORD_SYNC_RECITER_COUNT} reciters lit word by word, its meaning beside it and, in Tamil, English, Hindi, Urdu, Bengali and Indonesian, spoken aloud after each ayah.`
          },
          {
            "q": "Is HuDa free?",
            "a": "Yes. You can read and listen without paying. If you want to help, there is an optional way to support HuDa."
          },
          {
            "q": "Who makes HuDa?",
            "a": "HuDa is made by Sarfras (Sarf Pearl) and Afreen Parveen — a small, independent team. See the About page for the story."
          },
          {
            "q": "Do I need an account?",
            "a": LOGIN_ON
              ? "No. You can read and listen without signing up, and your bookmarks and settings stay in your own browser. If you like, sign in with Google or your email to keep your last read, bookmarks and settings on every device — listen to half a Surah on your phone and carry on from the same ayah on your computer."
              : "No. You can read and listen without signing up. Your bookmarks and settings are kept in your own browser."
          }
        ]
      },
      {
        "id": "listening",
        "name": "Listening",
        "items": [
          {
            "q": "How many reciters can I choose from?",
            "a": `${RECITER_COUNT}. Tap the reciter photo to change the voice; HuDa remembers your choice.`
          },
          {
            "q": "How do I hear the meaning after each ayah?",
            "a": "Open Translation (the 文A button), choose Tamil, English, Hindi, Urdu, Bengali or Indonesian, and switch on \"Read the meaning aloud\". Pick \"Ayah + meaning\" or \"Meaning only\"."
          },
          {
            "q": "Can I listen without the internet?",
            "a": "Partly. Once you have opened HuDa, the pages, Quran text, translations and images you have seen are kept in your browser, so reading works offline. Recitation and meaning audio stream from the internet, so listening needs a connection."
          },
          {
            "q": "Can I continue where I stopped?",
            "a": "Yes. Use \"Add bookmark\" on an ayah, and \"Continue reading\" brings you back to it."
          }
        ]
      },
      {
        "id": "reading",
        "name": "Reading & languages",
        "items": [
          {
            "q": "Which languages can I read the meaning in?",
            "a": "47 languages, including Tamil, English, Hindi, Urdu, Malayalam, Bengali, Indonesian and Chinese."
          },
          {
            "q": "Which languages have the spoken meaning?",
            "a": "Tamil, English, Hindi, Urdu, Bengali and Indonesian now, for all 114 Surahs. More languages will follow one at a time, in shā’ Allāh."
          },
          {
            "q": "Whose translations does HuDa use?",
            "a": "Tamil: Jan Trust Foundation. English: Saheeh International. Every language’s translator is listed on the Credits page."
          },
          {
            "q": "Can I see Tajweed rules on the Arabic?",
            "a": "Yes. Turn on Tajweed colours to see colour-coded rules; turn them off any time."
          }
        ]
      },
      {
        "id": "app",
        "name": "Mobile app",
        "items": [
          {
            "q": "When are the Android and iOS apps coming?",
            "a": "Soon, in shā’ Allāh. Leave your email on the Mobile app page and we will write to you on launch day."
          },
          {
            "q": "Can I use HuDa like an app today?",
            "a": "Yes. Open hudaguidance.com in your browser and add it to your home screen."
          }
        ]
      },
      {
        "id": "privacy",
        "name": "Privacy & support",
        "items": [
          {
            "q": "What data does HuDa keep about me?",
            "a": "Very little. Bookmarks, last-read place and settings stay in your browser. If you send feedback or turn on reminders, we keep what is needed for that. The Privacy page has the details."
          },
          {
            "q": "I found a mistake in a translation. What should I do?",
            "a": "On the Contact page, choose \"Translation mistake\" and add the Surah and ayah — you can attach a screenshot too. Or write to huda.sarf@gmail.com. We check every report against the translator’s published text."
          },
          {
            "q": "How can I support HuDa?",
            "a": "Share it with family and friends, and if you wish, give through the Support HuDa page."
          }
        ]
      }
    ]
  },
  "ta": {
    "t": {
      "eyebrow": "உதவி",
      "h1a": "மக்கள் கேட்கும்",
      "h1b": "கேள்விகள்",
      "lead": "HuDa, ஓதலைக் கேட்பது, மொழிகள், மொபைல் ஆப் பற்றிய சுருக்கமான பதில்கள்.",
      "searchLabel": "கேள்விகளைத் தேடுக",
      "searchPh": "தேடுக — எ.கா. ஆஃப்லைன், தமிழ், காரி",
      "search": "தேடு",
      "topics": "தலைப்புகள்",
      "stillQ": "இன்னும் கேள்வி உள்ளதா?",
      "writeTo": "எங்களுக்கு எழுதுங்கள்:",
      "weRead": "— ஒவ்வொரு செய்தியையும் படிக்கிறோம்.",
      "contact": "தொடர்பு கொள்ள →"
    },
    "groups": [
      {
        "id": "about",
        "name": "HuDa பற்றி",
        "items": [
          {
            "q": "HuDa என்றால் என்ன?",
            "a": `ஓதவும் கேட்கவும் உதவும் இலவச குர்ஆன் ஆப். அரபி ஓதுதலைக் கேட்கலாம்; ${WORD_SYNC_RECITER_COUNT} காரிகளுடன் ஒவ்வொரு வார்த்தையும் ஒளிரும்; பொருள் அருகிலேயே இருக்கும். தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் ஆகிய மொழிகளில் ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருள் வாசித்துக் காட்டப்படும்.`
          },
          {
            "q": "HuDa இலவசமா?",
            "a": "ஆம். பணம் செலுத்தாமல் ஓதலாம், கேட்கலாம். உதவ விரும்பினால், HuDa-வை ஆதரிக்க ஒரு வழி உள்ளது — அது உங்கள் விருப்பம்."
          },
          {
            "q": "HuDa-வை உருவாக்குபவர் யார்?",
            "a": "HuDa-வை Sarfras (Sarf Pearl)-உம் Afreen Parveen-உம் உருவாக்குகிறார்கள் — ஒரு சிறிய, சுயாதீனக் குழு. முழு கதை “எங்களைப் பற்றி” பக்கத்தில்."
          },
          {
            "q": "கணக்கு தேவையா?",
            "a": LOGIN_ON
              ? "தேவையில்லை. பதிவு செய்யாமலேயே படிக்கலாம், கேட்கலாம்; புத்தகக்குறிகளும் அமைப்புகளும் உங்கள் browser-இலேயே இருக்கும். விரும்பினால் Google அல்லது உங்கள் மின்னஞ்சல் மூலம் உள்நுழைந்து, கடைசியாகப் படித்த இடம், புத்தகக்குறிகள், அமைப்புகள் எல்லாவற்றையும் எல்லா சாதனங்களிலும் பெறலாம் — போனில் ஒரு சூராவின் பாதியைக் கேட்டு, மீதியைக் கணினியில் அதே ஆயத்திலிருந்து தொடரலாம்."
              : "தேவையில்லை. பதிவு செய்யாமலேயே படிக்கலாம், கேட்கலாம். உங்கள் புத்தகக்குறிகளும் அமைப்புகளும் உங்கள் browser-இலேயே சேமிக்கப்படும்."
          }
        ]
      },
      {
        "id": "listening",
        "name": "கேட்பது",
        "items": [
          {
            "q": "எத்தனை காரிகள் உள்ளனர்?",
            "a": `${RECITER_COUNT} காரிகள். குரலை மாற்ற காரியின் படத்தைத் தொடுங்கள்; உங்கள் தேர்வை HuDa நினைவில் வைத்துக்கொள்ளும்.`
          },
          {
            "q": "ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேட்பது எப்படி?",
            "a": "\"மொழிபெயர்ப்பு\" (文A பொத்தான்) திறந்து, தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம் அல்லது இந்தோனேசியத்தைத் தேர்ந்தெடுத்து, \"பொருளை வாசித்துக் காட்டு\"-ஐ on செய்யுங்கள். பிறகு \"ஆயத் + பொருள்\" அல்லது \"பொருள் மட்டும்\" என்பதைத் தேர்ந்தெடுங்கள்."
          },
          {
            "q": "இணையம் இல்லாமல் கேட்கலாமா?",
            "a": "பகுதியாக. ஒருமுறை திறந்த பக்கங்கள், குர்ஆன் உரை, மொழிபெயர்ப்புகள், படங்கள் உங்கள் browser-இல் சேமிக்கப்படுவதால் இணையம் இல்லாமலும் படிக்கலாம். ஓதலும் பொருள் ஒலியும் இணையத்திலிருந்து வருவதால் கேட்க இணைப்பு தேவை."
          },
          {
            "q": "நிறுத்திய இடத்திலிருந்து தொடரலாமா?",
            "a": "ஆம். ஆயத்தில் \"புக்மார்க் சேர்\" செய்யுங்கள்; \"தொடர்ந்து ஓதுக\" உங்களை அங்கேயே திரும்பக் கொண்டு வரும்."
          }
        ]
      },
      {
        "id": "reading",
        "name": "வாசிப்பு & மொழிகள்",
        "items": [
          {
            "q": "எந்த மொழிகளில் பொருளைப் படிக்கலாம்?",
            "a": "47 மொழிகளில் — தமிழ், English, ஹிந்தி, உருது, மலையாளம், வங்காளம், இந்தோனேசியம், சீனம் உட்பட."
          },
          {
            "q": "பொருள் ஒலி எந்த மொழிகளில் உள்ளது?",
            "a": "இப்போது தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் — 114 சூராக்களுக்கும். பிறகு ஒவ்வொன்றாக மேலும் மொழிகள் வரும், இன் ஷா அல்லாஹ்."
          },
          {
            "q": "எந்த மொழிபெயர்ப்புகள் பயன்படுத்தப்படுகின்றன?",
            "a": "தமிழ்: Jan Trust Foundation. English: Saheeh International. ஒவ்வொரு மொழியின் மொழிபெயர்ப்பாளரும் \"நன்றி\" பக்கத்தில் உள்ளனர்."
          },
          {
            "q": "அரபியில் தஜ்வீத் விதிகளைப் பார்க்கலாமா?",
            "a": "ஆம். \"தஜ்வீத் வண்ணங்கள்\"-ஐ on செய்தால் விதிகள் நிறங்களில் தெரியும்; எப்போது வேண்டுமானாலும் off செய்யலாம்."
          }
        ]
      },
      {
        "id": "app",
        "name": "மொபைல் ஆப்",
        "items": [
          {
            "q": "Android, iOS ஆப் எப்போது வரும்?",
            "a": "விரைவில், இன் ஷா அல்லாஹ். மொபைல் ஆப் பக்கத்தில் உங்கள் email-ஐக் கொடுங்கள்; வெளியாகும் நாளில் தெரிவிப்போம்."
          },
          {
            "q": "இப்போதே ஆப் போலப் பயன்படுத்தலாமா?",
            "a": "ஆம். உங்கள் browser-ல் hudaguidance.com-ஐத் திறந்து home screen-ல் சேர்த்துக்கொள்ளுங்கள்."
          }
        ]
      },
      {
        "id": "privacy",
        "name": "தனியுரிமை & ஆதரவு",
        "items": [
          {
            "q": "என்னைப் பற்றி என்ன தரவு சேமிக்கப்படுகிறது?",
            "a": "மிகக் குறைவு. புத்தகக்குறிகள், கடைசியாகப் படித்த இடம், அமைப்புகள் உங்கள் browser-இலேயே இருக்கும். கருத்து அனுப்பினாலோ நினைவூட்டலை இயக்கினாலோ, அதற்குத் தேவையானதை மட்டும் வைத்திருப்போம். விவரம் தனியுரிமைப் பக்கத்தில்."
          },
          {
            "q": "மொழிபெயர்ப்பில் பிழை கண்டால் என்ன செய்வது?",
            "a": "தொடர்பு பக்கத்தில் \"மொழிபெயர்ப்புப் பிழை\"-ஐத் தேர்ந்தெடுத்து சூரா, ஆயத் எண்ணைச் சேருங்கள் — ஒரு screenshot-ஐயும் இணைக்கலாம். அல்லது huda.sarf@gmail.com-க்கு எழுதுங்கள். ஒவ்வொரு புகாரையும் மொழிபெயர்ப்பாளரின் வெளியிடப்பட்ட உரையுடன் ஒப்பிட்டுச் சரிபார்க்கிறோம்."
          },
          {
            "q": "HuDa-வை எப்படி ஆதரிப்பது?",
            "a": "குடும்பத்தினருடனும் நண்பர்களுடனும் பகிருங்கள்; விரும்பினால் \"HuDa-வுக்கு ஆதரவு\" பக்கம் வழியாக உதவுங்கள்."
          }
        ]
      }
    ]
  }
};
