/* Copy from the approved design (en/ta dictionaries, verbatim). */
import { RECITER_COUNT } from "@/lib/data/reciterCounts";
export const GUIDE_SLUGS = [
  "getting-started",
  "find-a-surah",
  "change-reciter",
  "meaning-language",
  "meaning-audio",
  "reading-mode",
  "tajweed-colours",
  "bookmarks",
  "prayer-times",
  "record-share"
] as const;
export type GuideSlug = (typeof GUIDE_SLUGS)[number];
export const LEARN = {
  "en": {
    "t": {
      "device": "Device",
      "webTab": "Web Quran",
      "appTab": "Mobile app",
      "eyebrow": "Learn HuDa",
      "h1": "Everything HuDa can do,",
      "h1Accent": "one step at a time",
      "lead": "Short guides with screenshots. Pick the device you use — the steps change to match.",
      "appSoon": "The mobile app is coming soon, in shā’ Allāh — these guides will be ready on launch day.",
      "quickEyebrow": "Quick start",
      "quickTitle": "Listening in under a minute",
      "allGuides": "All guides",
      "tenGuides": "Ten short guides",
      "searchGuides": "Search guides",
      "searchPh": "Search guides…",
      "videoEyebrow": "Video tutorials",
      "videoTitle": "Prefer to watch?",
      "videoLead": "Short screen recordings of HuDa Web with sound, one to two minutes each.",
      "videoTag": "[VIDEO — to record]",
      "helpTitle": "Can't find what you need?",
      "helpBody": "Look through the common questions, or write to us — we read every message.",
      "faq": "Read the FAQ",
      "contact": "Contact us →"
    },
    "quick": [
      {
        "n": "1",
        "title": "Pick a Surah",
        "body": "Open the list, search by name or number."
      },
      {
        "n": "2",
        "title": "Choose voice & language",
        "body": "Tap the reciter photo, then the 文A button."
      },
      {
        "n": "3",
        "title": "Press play",
        "body": "With a Word Sync reciter, each word lights up gold as it is recited."
      }
    ],
    "appGettingStarted": "Install HuDa and open it for the first time.",
    "videos": [
      {
        "title": "Getting started with HuDa",
        "img": "/learn/video/start.webp?v=5",
        "video": "/learn/video/start.mp4?v=5"
      },
      {
        "title": "Hear the meaning after each ayah",
        "img": "/learn/video/meaning.webp?v=5",
        "video": "/learn/video/meaning.mp4?v=5"
      },
      {
        "title": "Reading mode and bookmarks",
        "img": "/learn/video/reading.webp?v=5",
        "video": "/learn/video/reading.mp4?v=5"
      }
    ],
    "guides": [
      {
        "slug": "getting-started",
        "n": "Guide 1",
        "title": "Getting started",
        "body": "Open hudaguidance.com and add it to your home screen.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "play"
      },
      {
        "slug": "find-a-surah",
        "n": "Guide 2",
        "title": "Find a Surah or Juz",
        "body": "Search by name or number, or browse the 30 Juz.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "list"
      },
      {
        "slug": "change-reciter",
        "n": "Guide 3",
        "title": "Change the reciter",
        "body": `Pick one of ${RECITER_COUNT} reciters; HuDa remembers your choice.`,
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "people"
      },
      {
        "slug": "meaning-language",
        "n": "Guide 4",
        "title": "Change the meaning language",
        "body": "Read the meaning beside the Arabic in any of 47 languages.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "globe"
      },
      {
        "slug": "meaning-audio",
        "n": "Guide 5",
        "title": "Hear the meaning after each ayah",
        "body": "Turn on \"Read the meaning aloud\" — in six languages today.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "wave"
      },
      {
        "slug": "reading-mode",
        "n": "Guide 6",
        "title": "Reading mode",
        "body": "The whole Surah as a Mushaf page, the recited ayah lit.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "book"
      },
      {
        "slug": "tajweed-colours",
        "n": "Guide 7",
        "title": "Tajweed colours",
        "body": "Show colour-coded Tajweed rules on the Arabic.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "palette"
      },
      {
        "slug": "bookmarks",
        "n": "Guide 8",
        "title": "Bookmarks",
        "body": "Mark an ayah with \"Add bookmark\" and come back to it later.",
        "time": "1 min",
        "tag": "Read the guide →",
        "icon": "bookmark"
      },
      {
        "slug": "prayer-times",
        "n": "Guide 9",
        "title": "Prayer times & reminders",
        "body": "See today’s prayer times and set a gentle daily reminder.",
        "time": "2 min",
        "tag": "Read the guide →",
        "icon": "bell"
      },
      {
        "slug": "record-share",
        "n": "Guide 10",
        "title": "Record & share a verse",
        "body": "Make a short video of an ayah, or share a link to it.",
        "time": "2 min",
        "tag": "Read the guide →",
        "icon": "video"
      }
    ]
  },
  "ta": {
    "t": {
      "device": "சாதனம்",
      "webTab": "Web குர்ஆன்",
      "appTab": "மொபைல் செயலி",
      "eyebrow": "HuDa வழிகாட்டி",
      "h1": "HuDa செய்யும் அனைத்தும்,",
      "h1Accent": "ஒவ்வொரு படியாக",
      "lead": "திரைக்காட்சிகளுடன் கூடிய சிறு வழிகாட்டிகள். நீங்கள் பயன்படுத்தும் சாதனத்தைத் தேர்ந்தெடுங்கள் — படிகள் அதற்கேற்ப மாறும்.",
      "appSoon": "மொபைல் செயலி விரைவில் வருகிறது, இன் ஷா அல்லாஹ் — வெளியீட்டு நாளில் இந்த வழிகாட்டிகள் தயாராக இருக்கும்.",
      "quickEyebrow": "விரைவுத் தொடக்கம்",
      "quickTitle": "ஒரு நிமிடத்துக்குள் கேட்கத் தொடங்குங்கள்",
      "allGuides": "அனைத்து வழிகாட்டிகளும்",
      "tenGuides": "பத்து சிறு வழிகாட்டிகள்",
      "searchGuides": "வழிகாட்டிகளைத் தேடுக",
      "searchPh": "வழிகாட்டிகளைத் தேடுக…",
      "videoEyebrow": "வீடியோ விளக்கங்கள்",
      "videoTitle": "பார்த்துக் கற்க விரும்புகிறீர்களா?",
      "videoLead": "HuDa Web-இன் ஒலியுடன் கூடிய சிறு திரைப் பதிவுகள், ஒவ்வொன்றும் ஒன்று முதல் இரண்டு நிமிடம்.",
      "videoTag": "[வீடியோ — பதிவு செய்ய வேண்டும்]",
      "helpTitle": "தேவையானது கிடைக்கவில்லையா?",
      "helpBody": "பொதுவான கேள்விகளைப் பாருங்கள், அல்லது எங்களுக்கு எழுதுங்கள் — ஒவ்வொரு செய்தியையும் படிக்கிறோம்.",
      "faq": "கேள்வி-பதில்களைப் படியுங்கள்",
      "contact": "தொடர்பு கொள்ள →"
    },
    "quick": [
      {
        "n": "1",
        "title": "சூராவைத் தேர்ந்தெடுங்கள்",
        "body": "பட்டியலைத் திறந்து, பெயர் அல்லது எண்ணால் தேடுங்கள்."
      },
      {
        "n": "2",
        "title": "காரியையும் மொழியையும் தேர்ந்தெடுங்கள்",
        "body": "காரியின் படத்தைத் தொட்டு, பின் 文A பொத்தானைத் தொடுங்கள்."
      },
      {
        "n": "3",
        "title": "இயக்குங்கள்",
        "body": "சொல் ஒத்திசைவு உள்ள காரியுடன், ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்."
      }
    ],
    "appGettingStarted": "HuDa-வை நிறுவி முதல் முறையாகத் திறங்கள்.",
    "videos": [
      {
        "title": "HuDa-வைத் தொடங்குவது",
        "img": "/learn/video/start.webp?v=5",
        "video": "/learn/video/start.mp4?v=5"
      },
      {
        "title": "ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேட்பது",
        "img": "/learn/video/meaning.webp?v=5",
        "video": "/learn/video/meaning.mp4?v=5"
      },
      {
        "title": "வாசிப்பு முறையும் புக்மார்க்குகளும்",
        "img": "/learn/video/reading.webp?v=5",
        "video": "/learn/video/reading.mp4?v=5"
      }
    ],
    "guides": [
      {
        "slug": "getting-started",
        "n": "வழிகாட்டி 1",
        "title": "தொடங்குவது எப்படி",
        "body": "hudaguidance.com-ஐத் திறந்து, முகப்புத் திரையில் சேர்த்துக்கொள்ளுங்கள்.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "play"
      },
      {
        "slug": "find-a-surah",
        "n": "வழிகாட்டி 2",
        "title": "சூரா அல்லது ஜுஸ்உவைக் கண்டறிய",
        "body": "பெயர் அல்லது எண்ணால் தேடுங்கள், அல்லது 30 ஜுஸ்உக்களைப் பாருங்கள்.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "list"
      },
      {
        "slug": "change-reciter",
        "n": "வழிகாட்டி 3",
        "title": "காரியை மாற்ற",
        "body": `${RECITER_COUNT} காரிகளில் ஒருவரைத் தேர்ந்தெடுங்கள்; உங்கள் தேர்வை HuDa நினைவில் வைக்கும்.`,
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "people"
      },
      {
        "slug": "meaning-language",
        "n": "வழிகாட்டி 4",
        "title": "பொருள் மொழியை மாற்ற",
        "body": "அரபிக்கு அருகில் 47 மொழிகளில் எதிலும் பொருளைப் படியுங்கள்.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "globe"
      },
      {
        "slug": "meaning-audio",
        "n": "வழிகாட்டி 5",
        "title": "ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேட்க",
        "body": "\"பொருளை வாசித்துக் காட்டு\" என்பதை இயக்குங்கள் — இப்போது தமிழ், ஆங்கிலம்.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "wave"
      },
      {
        "slug": "reading-mode",
        "n": "வழிகாட்டி 6",
        "title": "வாசிப்பு முறை",
        "body": "முழு சூராவும் முஸ்ஹஃப் பக்கமாக, ஓதப்படும் ஆயத் ஒளிர்ந்தபடி.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "book"
      },
      {
        "slug": "tajweed-colours",
        "n": "வழிகாட்டி 7",
        "title": "தஜ்வீத் வண்ணங்கள்",
        "body": "அரபியில் தஜ்வீத் விதிகளை வண்ணங்களாகக் காட்டுங்கள்.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "palette"
      },
      {
        "slug": "bookmarks",
        "n": "வழிகாட்டி 8",
        "title": "புக்மார்க்குகள்",
        "body": "\"புக்மார்க் சேர்\" மூலம் ஒரு ஆயத்தைக் குறித்து, பிறகு அங்கேயே திரும்புங்கள்.",
        "time": "1 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "bookmark"
      },
      {
        "slug": "prayer-times",
        "n": "வழிகாட்டி 9",
        "title": "தொழுகை நேரங்கள் & நினைவூட்டல்கள்",
        "body": "இன்றைய தொழுகை நேரங்களைப் பார்த்து, தினசரி நினைவூட்டலை அமையுங்கள்.",
        "time": "2 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "bell"
      },
      {
        "slug": "record-share",
        "n": "வழிகாட்டி 10",
        "title": "வசனத்தைப் பதிவுசெய்து பகிர",
        "body": "ஒரு ஆயத்தின் சிறு வீடியோவை உருவாக்குங்கள், அல்லது அதன் இணைப்பைப் பகிருங்கள்.",
        "time": "2 நிமிடம்",
        "tag": "வழிகாட்டியைப் படியுங்கள் →",
        "icon": "video"
      }
    ]
  }
};
