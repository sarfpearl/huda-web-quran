/* Copy from the approved design (en/ta dictionaries, verbatim). */
export const FEATURED_SLUG = "how-meaning-audio-works";
/** The featured post's picture: Al-Qasas's artwork, the lamp and the chest of
 *  books, without the Surah name over it (owner 2026-11-24). */
export const FEATURED_IMGS = { en: "/assets/images/surah/028-al-qasas.webp?v=1", ta: "/assets/images/surah/028-al-qasas.webp?v=1" };
/** Site pictures live on the media host; the blog's own ones ship with the site. */
export const blogImg = (path: string, media: (p: string) => string) => (path.startsWith("/blog/") ? path : media(path));
export const CAT_IDS = ["all", "guide", "quran", "news", "updates"] as const;
export const BLOG = {
  "en": {
    "t": {
      "eyebrow": "Blog",
      "h1a": "Notes, guides",
      "h1b": "and news",
      "lead": "How to get the most from HuDa, the Quran with its meaning, and what's new.",
      "filter": "Filter posts by category",
      "featured": "Featured",
      "featMeta": "Guide · 4 min read",
      "featTitle": "How HuDa's meaning audio works",
      "featText": "Hear the meaning of each ayah right after it is recited — in Tamil, English, Hindi, Urdu, Bengali or Indonesian — and how to set it up in a minute.",
      "date": "21 Nov 2026",
      "readPost": "Read the post →",
      "latest": "Latest posts",
      "showing": "Showing:",
      "more": "Load more posts",
      "touch": "Stay in touch",
      "notifyH": "Get new posts and launch news by email",
      "notifyP": "A short note when there's a new guide, a new meaning-audio language, or the mobile app is out. No spam.",
      "email": "Your email",
      "notify": "Notify me"
    },
    "cats": [
      "All posts",
      "Guide",
      "Quran",
      "News",
      "Updates"
    ],
    "posts": [
      {
        "slug": "five-ways-to-listen",
        "cat": "guide",
        "tag": "Guide",
        "time": "3 min read",
        "title": "Five ways to listen to the Quran with HuDa",
        "img": "/assets/images/surah/018-al-kahf.webp?v=1"
      },
      {
        "slug": "ayat-al-kursi-meaning",
        "cat": "quran",
        "tag": "Quran",
        "time": "3 min read",
        "title": "Ayat al-Kursi with Tamil and English meaning",
        "img": "/assets/images/surah/002-al-baqarah.webp?v=1"
      },
      {
        "slug": "hindi-meaning-audio",
        "cat": "news",
        "tag": "News",
        "time": "2 min read",
        "title": "Hindi meaning audio is on its way, in shā’ Allāh",
        "img": "/assets/images/surah/055-ar-rahman.webp?v=1"
      },
      {
        "slug": "reading-mode",
        "cat": "guide",
        "tag": "Guide",
        "time": "2 min read",
        "title": "Reading mode: the whole Surah on one page",
        "img": "/assets/images/surah/012-yusuf.webp?v=1"
      },
      {
        "slug": "now-in-47-languages",
        "cat": "updates",
        "tag": "Updates",
        "time": "2 min read",
        "title": "Now in 47 languages",
        "img": "/assets/images/surah/019-maryam.webp?v=1"
      },
      {
        "slug": "surah-al-mulk-meaning",
        "cat": "quran",
        "tag": "Quran",
        "time": "3 min read",
        "title": "Surah Al-Mulk with Tamil and English meaning",
        "img": "/assets/images/surah/067-al-mulk.webp?v=1"
      }
    ]
  },
  "ta": {
    "t": {
      "eyebrow": "கட்டுரைகள்",
      "h1a": "குறிப்புகள், வழிகாட்டிகள்",
      "h1b": "செய்திகள்",
      "lead": "HuDa-வை முழுமையாகப் பயன்படுத்துவது எப்படி, பொருளுடன் குர்ஆன், புதியவை என்ன.",
      "filter": "வகைப்படி கட்டுரைகளை வடிகட்டு",
      "featured": "சிறப்பு",
      "featMeta": "வழிகாட்டி · 4 நிமிட வாசிப்பு",
      "featTitle": "HuDa-வின் பொருள் ஒலி எப்படி வேலை செய்கிறது",
      "featText": "ஒவ்வொரு ஆயத்தும் ஓதப்பட்டவுடன் அதன் பொருளைத் தமிழிலோ English-லோ கேளுங்கள் — ஒரு நிமிடத்தில் அமைப்பது எப்படி.",
      "date": "21 நவம்பர் 2026",
      "readPost": "கட்டுரையைப் படி →",
      "latest": "புதிய கட்டுரைகள்",
      "showing": "காட்டப்படுவது:",
      "more": "மேலும் கட்டுரைகள்",
      "touch": "தொடர்பில் இருங்கள்",
      "notifyH": "புதிய கட்டுரைகளும் வெளியீட்டுச் செய்திகளும் email-ல்",
      "notifyP": "புதிய வழிகாட்டி, புதிய பொருள் ஒலி மொழி அல்லது மொபைல் ஆப் வெளியானால் ஒரு சிறு குறிப்பு. ஸ்பேம் இல்லை.",
      "email": "உங்கள் email",
      "notify": "எனக்குத் தெரிவி"
    },
    "cats": [
      "அனைத்தும்",
      "வழிகாட்டி",
      "குர்ஆன்",
      "செய்தி",
      "புதுப்பிப்புகள்"
    ],
    "posts": [
      {
        "slug": "five-ways-to-listen",
        "cat": "guide",
        "tag": "வழிகாட்டி",
        "time": "3 நிமிட வாசிப்பு",
        "title": "HuDa-வில் குர்ஆனைக் கேட்க ஐந்து வழிகள்",
        "img": "/assets/images/surah/018-al-kahf.webp?v=1"
      },
      {
        "slug": "ayat-al-kursi-meaning",
        "cat": "quran",
        "tag": "குர்ஆன்",
        "time": "3 நிமிட வாசிப்பு",
        "title": "ஆயத்துல் குர்ஸி — தமிழ், ஆங்கிலப் பொருளுடன்",
        "img": "/assets/images/surah/002-al-baqarah.webp?v=1"
      },
      {
        "slug": "hindi-meaning-audio",
        "cat": "news",
        "tag": "செய்தி",
        "time": "2 நிமிட வாசிப்பு",
        "title": "ஹிந்தி பொருள் ஒலி விரைவில், இன் ஷா அல்லாஹ்",
        "img": "/assets/images/surah/055-ar-rahman.webp?v=1"
      },
      {
        "slug": "reading-mode",
        "cat": "guide",
        "tag": "வழிகாட்டி",
        "time": "2 நிமிட வாசிப்பு",
        "title": "வாசிப்பு முறை: முழு சூராவும் ஒரே பக்கத்தில்",
        "img": "/assets/images/surah/012-yusuf.webp?v=1"
      },
      {
        "slug": "now-in-47-languages",
        "cat": "updates",
        "tag": "புதுப்பிப்புகள்",
        "time": "2 நிமிட வாசிப்பு",
        "title": "இப்போது 47 மொழிகளில்",
        "img": "/assets/images/surah/019-maryam.webp?v=1"
      },
      {
        "slug": "surah-al-mulk-meaning",
        "cat": "quran",
        "tag": "குர்ஆன்",
        "time": "3 நிமிட வாசிப்பு",
        "title": "சூரா அல்-முல்க் — தமிழ், ஆங்கிலப் பொருளுடன்",
        "img": "/assets/images/surah/067-al-mulk.webp?v=1"
      }
    ]
  }
};

export const POST_SLUGS = [FEATURED_SLUG, ...BLOG.en.posts.map((p) => p.slug)];
