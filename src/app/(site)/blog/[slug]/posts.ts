/*
 * The body of every blog post, in English and Tamil, as a list of blocks that
 * BlogPostClient draws with the approved post design.
 *
 * Inline markup inside text: [label](/path) is a link, **text** is bold.
 *
 * Quran text is never typed here: an "ayah" block names the ayat and the page
 * reads the Arabic (QPC, public/data/quran-glyphs) and the meanings
 * (Saheeh International / Jan Trust, public/data/quran-verses) at build time.
 */
import { FEATURED_SLUG } from "../content";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { POST } from "./content";

export type Block =
  | { k: "p"; t: string }
  | { k: "h2"; t: string }
  | { k: "h3"; t: string }
  | { k: "ol"; items: string[] }
  | { k: "ul"; items: string[] }
  | { k: "quote"; t: string }
  | { k: "keys"; title: string; items: string[] }
  | {
      k: "ayah";
      /** [surah, ayah] pairs, shown in order. */
      ayat: [number, number][];
      /** "lang": only the page language's meaning; "both": English and Tamil. */
      meaning: "lang" | "both";
      credit: string;
      img: string;
      listen: { href: string; label: string };
      /** Word drawn gold as "being recited" (single-ayah figures only). */
      active?: number;
    };

export interface PostBody {
  /** One-line summary (meta description, share text). */
  excerpt: string;
  blocks: Block[];
}

/** Published date of every post (all written together). */
export const POST_DATE_ISO = "2026-11-21";
export const POST_DATE = { en: "21 Nov 2026", ta: "21 நவம்பர் 2026" };
export const AUTHOR = { en: "Afreen Parveen", ta: "Afreen Parveen" };

const CREDIT_BOTH = {
  en: "English: Saheeh International · Tamil: Jan Trust Foundation",
  ta: "ஆங்கிலம்: Saheeh International · தமிழ்: Jan Trust Foundation",
};

/** The featured post, built from its approved copy in ./content.ts. */
function featured(lang: "en" | "ta"): PostBody {
  const t = POST[lang].t;
  return {
    excerpt: t.p1,
    blocks: [
      { k: "p", t: t.p1 },
      { k: "h2", t: t.h2a },
      { k: "ol", items: [t.s1, t.s2, t.s3] },
      { k: "h3", t: t.h3 },
      { k: "p", t: `**${t.mA}** ${t.mAtext} **${t.mB}** ${t.mBtext}` },
      { k: "quote", t: t.quote },
      { k: "h2", t: t.h2b },
      { k: "p", t: t.p2 },
      { k: "ayah", ayat: [[1, 2]], meaning: "lang", credit: t.credit, img: "/assets/images/surah/001-al-fatihah.webp?v=1", listen: { href: "/surah/1/2", label: t.listen }, active: 2 },
      { k: "h2", t: t.h2c },
      { k: "p", t: t.p3 },
      { k: "keys", title: t.keyH, items: [t.k1, t.k2, t.k3] },
    ],
  };
}

export const BODY: Record<string, { en: PostBody; ta: PostBody }> = {
  [FEATURED_SLUG]: { en: featured("en"), ta: featured("ta") },

  /* ------------------------------------------------------------------ */
  "five-ways-to-listen": {
    en: {
      excerpt: "Word by word, ayah and meaning, meanings only, the Mushaf page or a calm scene — five ways to listen to the Quran in HuDa, and when each one helps.",
      blocks: [
        { k: "p", t: "HuDa is built around listening. Open any Surah, press play, and the reciter you chose reads it ayah by ayah. But there is more than one way to listen — here are five, and the moments each one is good for." },
        { k: "h2", t: "1. Follow every word" },
        { k: "p", t: `The simplest way: press play and watch. While the reciter reads, the word being recited glows gold. Words already read stay bright and the ones still to come are dimmed, so your eyes never lose the place. This works with ${WORD_SYNC_RECITER_COUNT} of the reciters; with the others, the full Surah opens in Reading mode and moves along as you listen.` },
        { k: "p", t: `Pick a voice from [${RECITER_COUNT} reciters](/reciters) — Mishary Alafasy, Abdur-Rahman As-Sudais and many more. You can switch any time, and HuDa remembers your choice. [More about word by word →](/features/word-by-word)` },
        { k: "h2", t: "2. The ayah, then its meaning" },
        { k: "p", t: "Turn on meaning audio and, after each ayah, a calm voice reads its meaning in your language before the next ayah begins. You understand what you just heard without looking at the screen." },
        { k: "ol", items: ["Open **Translation** — the 文A button at the top of the player.", "Choose your meaning language — Tamil, English, Hindi, Urdu, Bengali or Indonesian.", "Switch on **“Read the meaning aloud”** and choose **“Ayah + meaning”**."] },
        { k: "p", t: "[How meaning audio works →](/blog/how-meaning-audio-works)" },
        { k: "h2", t: "3. Meanings only" },
        { k: "p", t: "Choose **“Meaning only”** in the same place and HuDa plays just the meanings, one after another. It is handy on the move, or when you want to follow the message of a whole Surah in one sitting. The spoken meaning is in Tamil, English, Hindi, Urdu, Bengali and Indonesian today." },
        { k: "h2", t: "4. Listen with the page in front of you" },
        { k: "p", t: "Tap the book button beside the player to switch to Reading mode. The Surah appears page by page, the way it is printed in the Madinah Mushaf. The ayah being recited stays lit and the page follows the reciter — good for reading along with a longer Surah. [Read more about Reading mode →](/blog/reading-mode)" },
        { k: "h2", t: "5. Listen with a calm scene" },
        { k: "p", t: "Behind the text, HuDa can show real nature footage or still artwork; switch between them in one tap. If you are learning to recite, turn on [Tajweed colours](/learn/tajweed-colours) as well, so the recitation rules show on the letters while you listen." },
        { k: "h2", t: "A few things that help" },
        { k: "ul", items: [
          "Listening streams from the internet, so you need a connection. Pages and text you have already opened can still be read offline.",
          "[Bookmark an ayah](/learn/bookmarks) and pick up exactly where you stopped.",
          "Every ayah has its own link that opens right on it, ready to play — for example [Ayat al-Kursi](/surah/2/255). Send it to someone, or [record a short video](/learn/record-share) of the ayah with its scene and meaning.",
        ] },
        { k: "keys", title: "Key takeaways", items: [
          "Word by word: each word glows gold as it is recited.",
          "“Ayah + meaning” or “Meaning only” — in six languages today.",
          "Reading mode and calm scenes change what you see while you listen.",
        ] },
        { k: "p", t: "New to HuDa? The [step-by-step guides](/learn) take about a minute each." },
      ],
    },
    ta: {
      excerpt: "வார்த்தைக்கு வார்த்தை, ஆயத்தும் பொருளும், பொருள் மட்டும், முஸ்ஹஃப் பக்கம், அமைதியான காட்சி — HuDa-வில் குர்ஆனைக் கேட்க ஐந்து வழிகள்.",
      blocks: [
        { k: "p", t: "HuDa கேட்பதை மையமாகக் கொண்டு உருவாக்கப்பட்டது. எந்த சூராவையும் திறந்து play அழுத்தினால், நீங்கள் தேர்ந்தெடுத்த காரி ஆயத் ஆயத்தாக ஓதுவார். ஆனால் கேட்க ஒரே ஒரு வழி மட்டும் இல்லை — இதோ ஐந்து வழிகள், ஒவ்வொன்றும் எப்போது உதவும் என்பதுடன்." },
        { k: "h2", t: "1. ஒவ்வொரு வார்த்தையையும் பின்தொடருங்கள்" },
        { k: "p", t: `மிக எளிய வழி: play அழுத்திப் பாருங்கள். காரி ஓதும்போது, ஓதப்படும் வார்த்தை தங்க நிறத்தில் ஒளிரும். ஏற்கெனவே ஓதப்பட்டவை பிரகாசமாகவும், இனி வருபவை மங்கலாகவும் இருக்கும் — அதனால் இடம் தவறாது. இது ${WORD_SYNC_RECITER_COUNT} காரிகளுடன் வேலை செய்யும்; மற்ற காரிகளுக்கு முழு சூராவும் வாசிப்பு முறையில் திறந்து, கேட்கக் கேட்க நகரும்.` },
        { k: "p", t: `[${RECITER_COUNT} காரிகளில்](/reciters) ஒருவரைத் தேர்ந்தெடுங்கள் — மிஷாரி அல்-அஃபாஸி, அப்துர்-ரஹ்மான் அஸ்-ஸுதைஸ் மற்றும் பலர். எப்போது வேண்டுமானாலும் மாற்றலாம்; உங்கள் தேர்வை HuDa நினைவில் வைத்திருக்கும். [வார்த்தைக்கு வார்த்தை பற்றி மேலும் →](/features/word-by-word)` },
        { k: "h2", t: "2. ஆயத், பிறகு அதன் பொருள்" },
        { k: "p", t: "பொருள் ஒலியை on செய்தால், ஒவ்வொரு ஆயத்துக்குப் பிறகும், அடுத்த ஆயத் தொடங்கும் முன், அமைதியான ஒரு குரல் அதன் பொருளை உங்கள் மொழியில் வாசிக்கும். திரையைப் பார்க்காமலேயே, கேட்டதைப் புரிந்துகொள்ளலாம்." },
        { k: "ol", items: ["Player-ன் மேலே உள்ள **மொழிபெயர்ப்பு** (文A) பொத்தானைத் திறங்கள்.", "பொருள் மொழியைத் தேர்ந்தெடுங்கள் — தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம் அல்லது இந்தோனேசியம்.", "**“பொருளை வாசித்துக் காட்டு”**-ஐ on செய்து, **“ஆயத் + பொருள்”** என்பதைத் தேர்ந்தெடுங்கள்."] },
        { k: "p", t: "[பொருள் ஒலி எப்படி வேலை செய்கிறது →](/blog/how-meaning-audio-works)" },
        { k: "h2", t: "3. பொருள் மட்டும்" },
        { k: "p", t: "அதே இடத்தில் **“பொருள் மட்டும்”** என்பதைத் தேர்ந்தெடுத்தால், பொருள்களை மட்டும் ஒன்றன்பின் ஒன்றாக HuDa ஒலிக்கும். பயணத்தின்போதும், ஒரு முழு சூராவின் செய்தியை ஒரே அமர்வில் பின்தொடர விரும்பும்போதும் இது வசதியானது. பொருள் ஒலி இப்போது தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் ஆகிய ஆறு மொழிகளில் உள்ளது." },
        { k: "h2", t: "4. பக்கத்தைப் பார்த்தபடி கேளுங்கள்" },
        { k: "p", t: "வாசிப்பு முறைக்கு மாற, Player-க்கு அருகிலுள்ள புத்தக பொத்தானைத் தொடுங்கள். மதீனா முஸ்ஹஃபில் அச்சிடப்பட்டிருப்பது போலவே சூரா பக்கம் பக்கமாகத் தோன்றும். ஓதப்படும் ஆயத் ஒளிர்ந்தபடி இருக்கும்; பக்கம் காரியைப் பின்தொடரும் — நீண்ட சூராவைக் கூடவே படிக்க ஏற்றது. [வாசிப்பு முறை பற்றி மேலும் →](/blog/reading-mode)" },
        { k: "h2", t: "5. அமைதியான காட்சியுடன் கேளுங்கள்" },
        { k: "p", t: "உரைக்குப் பின்னால் இயற்கைக் காட்சிகளையோ ஓவியங்களையோ HuDa காட்டும்; ஒரே தொடுதலில் மாற்றலாம். ஓதக் கற்றுக்கொண்டிருந்தால், [தஜ்வீத் நிறங்களையும்](/learn/tajweed-colours) on செய்யுங்கள் — கேட்கும்போதே ஓதல் விதிகள் எழுத்துகளில் தெரியும்." },
        { k: "h2", t: "உதவும் சில குறிப்புகள்" },
        { k: "ul", items: [
          "ஒலி இணையத்திலிருந்து வருவதால், கேட்க இணைய இணைப்பு தேவை. ஏற்கெனவே திறந்த பக்கங்களையும் உரையையும் இணையம் இல்லாமலும் படிக்கலாம்.",
          "[ஒரு ஆயத்தைப் புத்தகக்குறியிடுங்கள்](/learn/bookmarks); நிறுத்திய இடத்திலிருந்தே தொடருங்கள்.",
          "ஒவ்வொரு ஆயத்துக்கும் அதிலேயே திறந்து ஒலிக்கத் தயாராக இருக்கும் தனி link உண்டு — உதாரணமாக [ஆயத்துல் குர்ஸி](/surah/2/255). அதை யாருக்காவது அனுப்புங்கள், அல்லது காட்சியும் பொருளும் கொண்ட [சிறிய வீடியோவாகப் பதிவுசெய்யுங்கள்](/learn/record-share).",
        ] },
        { k: "keys", title: "முக்கியக் குறிப்புகள்", items: [
          "வார்த்தைக்கு வார்த்தை: ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.",
          "“ஆயத் + பொருள்” அல்லது “பொருள் மட்டும்” — இப்போது ஆறு மொழிகளில்.",
          "வாசிப்பு முறையும் அமைதியான காட்சிகளும் கேட்கும்போது நீங்கள் பார்ப்பதை மாற்றுகின்றன.",
        ] },
        { k: "p", t: "HuDa-வுக்குப் புதியவரா? [படிப்படியான வழிகாட்டிகள்](/learn) ஒவ்வொன்றும் சுமார் ஒரு நிமிடம்." },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  "ayat-al-kursi-meaning": {
    en: {
      excerpt: "Ayat al-Kursi (Al-Baqarah 2:255) in Arabic, with its English meaning (Saheeh International) and Tamil meaning (Jan Trust Foundation), and how to listen to it in HuDa.",
      blocks: [
        { k: "p", t: "Ayat al-Kursi is the 255th ayah of Surah Al-Baqarah, the second Surah of the Quran. Al-Baqarah is a Madinan Surah of 286 ayat. The ayah takes its name from a word in it: Kursi, which appears in the line “His Kursi extends over the heavens and the earth”." },
        { k: "p", t: "Here it is in full, as HuDa shows it, with its English and Tamil meaning." },
        { k: "h2", t: "The ayah and its meaning" },
        { k: "ayah", ayat: [[2, 255]], meaning: "both", credit: `Al-Baqarah 2:255 · ${CREDIT_BOTH.en}`, img: "/assets/images/surah/002-al-baqarah.webp?v=1", listen: { href: "/surah/2/255", label: "Listen in HuDa" } },
        { k: "h2", t: "About these translations" },
        { k: "p", t: "A translation carries the meaning of the Arabic into another language; it is not the Quran itself. The English is by Saheeh International and the Tamil by the Jan Trust Foundation — the same two translations HuDa shows beside the Arabic. Words in [square brackets] in the English and in (round brackets) in the Tamil are added by the translators to make the sentence clear in that language." },
        { k: "p", t: "The Arabic above is the Uthmani text of the Madinah Mushaf, the same script you see in the player." },
        { k: "h2", t: "Listen to it, ayah and meaning" },
        { k: "p", t: "Open [Ayat al-Kursi in HuDa](/surah/2/255) and press play. The link opens right on the ayah. While the reciter reads, each word glows gold as it is recited, so you can follow the Arabic word by word." },
        { k: "p", t: "To hear the meaning as well, open **Translation** (the 文A button), choose Tamil, English, Hindi, Urdu, Bengali or Indonesian, and switch on **“Read the meaning aloud”**. With **“Ayah + meaning”**, the recitation plays first and then a calm voice reads its meaning. [How meaning audio works →](/blog/how-meaning-audio-works)" },
        { k: "h2", t: "Read it in your language" },
        { k: "p", t: "The [Ayat al-Kursi page](/ayah/ayat-al-kursi) has the Arabic with its meaning to read and share. In the app you can read the meaning beside the Arabic in [47 languages](/languages) — change it from Translation at any time." },
        { k: "h2", t: "Keep it close" },
        { k: "ul", items: [
          "[Bookmark](/learn/bookmarks) the ayah to come back to it in one tap.",
          "Try different [reciters](/reciters) — HuDa remembers the one you choose.",
          "[Record a short video](/learn/record-share) of the ayah with its scene and meaning to share with family.",
        ] },
        { k: "keys", title: "Key takeaways", items: [
          "Ayat al-Kursi is Al-Baqarah 2:255.",
          "English meaning: Saheeh International · Tamil meaning: Jan Trust Foundation.",
          "[Listen word by word](/surah/2/255), with the meaning spoken after it.",
        ] },
      ],
    },
    ta: {
      excerpt: "ஆயத்துல் குர்ஸி (அல்-பகரா 2:255) அரபியில், தமிழ் (Jan Trust Foundation), ஆங்கில (Saheeh International) பொருளுடன் — HuDa-வில் கேட்பது எப்படி.",
      blocks: [
        { k: "p", t: "ஆயத்துல் குர்ஸி, குர்ஆனின் இரண்டாவது சூராவான அல்-பகராவின் 255-வது ஆயத் ஆகும். அல்-பகரா 286 ஆயத்களைக் கொண்ட மதனீ சூரா. இந்த ஆயத்தில் வரும் “குர்ஸி” என்ற சொல்லிலிருந்தே இதற்கு இப்பெயர் வந்தது." },
        { k: "p", t: "HuDa காட்டுவது போலவே, அதன் தமிழ், ஆங்கிலப் பொருளுடன் முழு ஆயத் இதோ." },
        { k: "h2", t: "ஆயத்தும் அதன் பொருளும்" },
        { k: "ayah", ayat: [[2, 255]], meaning: "both", credit: `அல்-பகரா 2:255 · ${CREDIT_BOTH.ta}`, img: "/assets/images/surah/002-al-baqarah.webp?v=1", listen: { href: "/surah/2/255", label: "HuDa-வில் கேளுங்கள்" } },
        { k: "h2", t: "இந்த மொழிபெயர்ப்புகள் பற்றி" },
        { k: "p", t: "மொழிபெயர்ப்பு அரபியின் பொருளை வேறொரு மொழியில் தருகிறது; அது குர்ஆனே அல்ல. தமிழ் மொழிபெயர்ப்பு Jan Trust Foundation-உடையது; ஆங்கிலம் Saheeh International-உடையது — HuDa அரபிக்கு அருகில் காட்டும் அதே இரண்டு மொழிபெயர்ப்புகள். தமிழில் (அடைப்புக்குறிகளுக்குள்) உள்ள சொற்களும், ஆங்கிலத்தில் [சதுர அடைப்புகளுக்குள்] உள்ள சொற்களும், அந்த மொழியில் வாக்கியம் தெளிவாக இருக்க மொழிபெயர்ப்பாளர்கள் சேர்த்தவை." },
        { k: "p", t: "மேலே உள்ள அரபி, மதீனா முஸ்ஹஃபின் உஸ்மானி உரை — Player-ல் நீங்கள் பார்க்கும் அதே எழுத்து." },
        { k: "h2", t: "ஆயத்தையும் பொருளையும் கேளுங்கள்" },
        { k: "p", t: "[HuDa-வில் ஆயத்துல் குர்ஸியைத்](/surah/2/255) திறந்து play அழுத்துங்கள். இந்த link நேராக அந்த ஆயத்திலேயே திறக்கும். காரி ஓதும்போது ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்; அரபியை வார்த்தைக்கு வார்த்தை பின்தொடரலாம்." },
        { k: "p", t: "பொருளையும் கேட்க, **மொழிபெயர்ப்பு** (文A) பொத்தானைத் திறந்து, தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம் அல்லது இந்தோனேசியத்தைத் தேர்ந்தெடுத்து, **“பொருளை வாசித்துக் காட்டு”**-ஐ on செய்யுங்கள். **“ஆயத் + பொருள்”** என்பதில், முதலில் ஓதல், பிறகு அமைதியான குரலில் அதன் பொருள். [பொருள் ஒலி எப்படி வேலை செய்கிறது →](/blog/how-meaning-audio-works)" },
        { k: "h2", t: "உங்கள் மொழியில் படியுங்கள்" },
        { k: "p", t: "[ஆயத்துல் குர்ஸி பக்கத்தில்](/ayah/ayat-al-kursi) அரபியையும் அதன் பொருளையும் படித்துப் பகிரலாம். ஆப்பில் அரபிக்கு அருகில் [47 மொழிகளில்](/languages) பொருளைப் படிக்கலாம் — மொழிபெயர்ப்பில் எப்போது வேண்டுமானாலும் மாற்றலாம்." },
        { k: "h2", t: "எப்போதும் அருகில் வைத்திருங்கள்" },
        { k: "ul", items: [
          "ஒரே தொடுதலில் திரும்ப வர, ஆயத்தைப் [புத்தகக்குறியிடுங்கள்](/learn/bookmarks).",
          "வெவ்வேறு [காரிகளின்](/reciters) ஓதலைக் கேளுங்கள் — நீங்கள் தேர்ந்தெடுப்பதை HuDa நினைவில் வைத்திருக்கும்.",
          "குடும்பத்தினருடன் பகிர, காட்சியும் பொருளும் கொண்ட [சிறிய வீடியோவாகப் பதிவுசெய்யுங்கள்](/learn/record-share).",
        ] },
        { k: "keys", title: "முக்கியக் குறிப்புகள்", items: [
          "ஆயத்துல் குர்ஸி என்பது அல்-பகரா 2:255.",
          "தமிழ் பொருள்: Jan Trust Foundation · ஆங்கிலப் பொருள்: Saheeh International.",
          "[வார்த்தைக்கு வார்த்தை கேளுங்கள்](/surah/2/255); அதன் பின் பொருளும் ஒலிக்கும்.",
        ] },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  "hindi-meaning-audio": {
    en: {
      excerpt: "HuDa's spoken meaning comes one language at a time. Tamil and English are live; Hindi is being recorded now. Here is what that means and what you can use today.",
      blocks: [
        { k: "p", t: "**Update, 13 December 2026:** Hindi meaning audio is now live, al-ḥamdu lillāh — together with Urdu, Bengali and Indonesian, for all 114 Surahs. Open **Translation** (文A), choose one of them and switch on **“Read the meaning aloud”**. The note below is from when Hindi was still being recorded." },
        { k: "p", t: "HuDa can read the meaning of each ayah aloud, right after the reciter finishes it. Today that works in Tamil and English. The next language is Hindi, in shā’ Allāh, and it is being recorded now." },
        { k: "h2", t: "Why one language at a time" },
        { k: "p", t: "Spoken meaning is recorded ayah by ayah, for the whole Quran, in each language. So it comes one language at a time: Tamil and English first, Hindi next, and then the most widely spoken languages after that, in shā’ Allāh." },
        { k: "p", t: "We are not giving a date. When Hindi is ready, in shā’ Allāh, it will appear in the same place as Tamil and English, and we will say so on [What's new](/whats-new)." },
        { k: "h2", t: "What you can use today" },
        { k: "p", t: "You do not have to wait to read the meaning in Hindi. Hindi is already one of the [47 meaning languages](/languages) in HuDa — the translation by Azizul Haque al-Umari — shown beside the Arabic as each ayah is recited. Every Surah also has a Hindi reading page on the site, starting with [Al-Fatihah in Hindi](/surah/1/read/hi)." },
        { k: "ol", items: [
          "Open **Translation** — the 文A button at the top of the player.",
          "Choose हिन्दी as the meaning language.",
          "Press play: the Hindi meaning sits under the Arabic while you listen.",
        ] },
        { k: "p", t: "If you also understand Tamil or English, you can switch on **“Read the meaning aloud”** in one of those languages now, with **“Ayah + meaning”** or **“Meaning only”**. [How meaning audio works →](/blog/how-meaning-audio-works)" },
        { k: "h2", t: "Where it will be" },
        { k: "p", t: "Nothing new to learn: Hindi will be one more choice inside Translation, next to the switch you already know, in shā’ Allāh. Pick Hindi, switch on “Read the meaning aloud”, and the voice will read each ayah's meaning in Hindi." },
        { k: "h2", t: "Hear about it first" },
        { k: "p", t: "Leave your email in the box at the bottom of the [blog page](/blog) and we will send a short note when Hindi meaning audio is out, in shā’ Allāh. You can also tell us which language you would like after Hindi through the [contact page](/contact)." },
        { k: "keys", title: "Key takeaways", items: [
          "Meaning audio is live in Tamil and English.",
          "Hindi is being recorded now — no date yet, but soon, in shā’ Allāh.",
          "You can already read the Hindi meaning beside the Arabic.",
        ] },
      ],
    },
    ta: {
      excerpt: "HuDa-வின் பொருள் ஒலி ஒவ்வொரு மொழியாக வருகிறது. தமிழும் ஆங்கிலமும் இப்போது உள்ளன; ஹிந்தி இப்போது பதிவாகிறது. இன்றே என்ன பயன்படுத்தலாம் என்பதுடன்.",
      blocks: [
        { k: "p", t: "**புதுப்பிப்பு, 13 டிசம்பர் 2026:** ஹிந்தி பொருள் ஒலி இப்போது கிடைக்கிறது, அல்ஹம்துலில்லாஹ் — உருது, வங்காளம், இந்தோனேசியம் ஆகியவற்றுடன், 114 சூராக்களுக்கும். **மொழிபெயர்ப்பு** (文A) திறந்து, அவற்றில் ஒன்றைத் தேர்ந்தெடுத்து **“பொருளை வாசித்துக் காட்டு”**-ஐ on செய்யுங்கள். கீழே உள்ள குறிப்பு ஹிந்தி பதிவாகிக் கொண்டிருந்தபோது எழுதியது." },
        { k: "p", t: "காரி ஒரு ஆயத்தை ஓதி முடித்த உடனே, அதன் பொருளை HuDa வாசித்துக் காட்டும். இன்று இது தமிழிலும் ஆங்கிலத்திலும் இயங்குகிறது. அடுத்த மொழி ஹிந்தி, இன் ஷா அல்லாஹ் — அது இப்போது பதிவாகிக் கொண்டிருக்கிறது." },
        { k: "h2", t: "ஏன் ஒவ்வொரு மொழியாக?" },
        { k: "p", t: "பொருள் ஒலி, ஒவ்வொரு மொழியிலும், முழு குர்ஆனுக்கும் ஆயத் ஆயத்தாகப் பதிவு செய்யப்படுகிறது. அதனால் ஒரு நேரத்தில் ஒரு மொழியாக வருகிறது: முதலில் தமிழ், ஆங்கிலம்; அடுத்து ஹிந்தி; பிறகு அதிகம் பேசப்படும் மொழிகள், இன் ஷா அல்லாஹ்." },
        { k: "p", t: "தேதி எதுவும் சொல்லவில்லை. ஹிந்தி தயாரானதும், இன் ஷா அல்லாஹ், தமிழ், ஆங்கிலம் இருக்கும் அதே இடத்தில் தோன்றும்; அதை [புதியவை](/whats-new) பக்கத்தில் அறிவிப்போம்." },
        { k: "h2", t: "இன்றே பயன்படுத்தக்கூடியவை" },
        { k: "p", t: "ஹிந்தியில் பொருளைப் படிக்கக் காத்திருக்க வேண்டியதில்லை. HuDa-வின் [47 பொருள் மொழிகளில்](/languages) ஹிந்தியும் ஒன்று — அஸீஸுல் ஹக் அல்-உமரி அவர்களின் மொழிபெயர்ப்பு — ஒவ்வொரு ஆயத்தும் ஓதப்படும்போது அரபிக்கு அருகில் தெரியும். ஒவ்வொரு சூராவுக்கும் தளத்தில் ஹிந்தி வாசிப்புப் பக்கமும் உண்டு; [ஹிந்தியில் அல்-ஃபாத்திஹா](/surah/1/read/hi)-விலிருந்து தொடங்குங்கள்." },
        { k: "ol", items: [
          "Player-ன் மேலே உள்ள **மொழிபெயர்ப்பு** (文A) பொத்தானைத் திறங்கள்.",
          "பொருள் மொழியாக हिन्दी-ஐத் தேர்ந்தெடுங்கள்.",
          "Play அழுத்துங்கள்: நீங்கள் கேட்கும்போது ஹிந்தி பொருள் அரபிக்குக் கீழே இருக்கும்.",
        ] },
        { k: "p", t: "தமிழோ ஆங்கிலமோ உங்களுக்குப் புரியுமென்றால், அவற்றில் ஒன்றில் **“பொருளை வாசித்துக் காட்டு”**-ஐ இப்போதே on செய்யலாம் — **“ஆயத் + பொருள்”** அல்லது **“பொருள் மட்டும்”**. [பொருள் ஒலி எப்படி வேலை செய்கிறது →](/blog/how-meaning-audio-works)" },
        { k: "h2", t: "எங்கே இருக்கும்" },
        { k: "p", t: "புதிதாகக் கற்க எதுவும் இல்லை: மொழிபெயர்ப்புக்குள், உங்களுக்கு ஏற்கெனவே தெரிந்த switch-க்கு அருகிலேயே ஹிந்தியும் ஒரு தேர்வாக இருக்கும், இன் ஷா அல்லாஹ். ஹிந்தியைத் தேர்ந்தெடுத்து, “பொருளை வாசித்துக் காட்டு”-ஐ on செய்தால், ஒவ்வொரு ஆயத்தின் பொருளையும் குரல் ஹிந்தியில் வாசிக்கும்." },
        { k: "h2", t: "முதலில் தெரிந்துகொள்ளுங்கள்" },
        { k: "p", t: "[கட்டுரைகள் பக்கத்தின்](/blog) அடியில் உள்ள பெட்டியில் உங்கள் email-ஐக் கொடுங்கள்; ஹிந்தி பொருள் ஒலி வெளியானதும், இன் ஷா அல்லாஹ், ஒரு சிறு குறிப்பு அனுப்புவோம். ஹிந்திக்குப் பிறகு எந்த மொழி வேண்டும் என்பதை [தொடர்பு பக்கம்](/contact) வழியாகவும் சொல்லலாம்." },
        { k: "keys", title: "முக்கியக் குறிப்புகள்", items: [
          "பொருள் ஒலி தமிழிலும் ஆங்கிலத்திலும் இயங்குகிறது.",
          "ஹிந்தி இப்போது பதிவாகிறது — இன்னும் தேதி இல்லை; விரைவில், இன் ஷா அல்லாஹ்.",
          "ஹிந்தி பொருளை அரபிக்கு அருகில் இப்போதே படிக்கலாம்.",
        ] },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  "reading-mode": {
    en: {
      excerpt: "Reading mode shows the whole Surah page by page, like the Madinah Mushaf, with the recited ayah lit and the page following the reciter. How to use it.",
      blocks: [
        { k: "p", t: "Most of the time HuDa shows one ayah at a time, large, over a calm scene. That is lovely for listening — but sometimes you want to see the page, the way it is printed in a Mushaf. That is what Reading mode is for." },
        { k: "h2", t: "The whole Surah, like a Mushaf page" },
        { k: "p", t: "Switch to Reading mode and the Surah appears page by page, following the pages of the Madinah Mushaf, with the page number at the foot of each page. You can read ahead, look back, or simply read without pressing play." },
        { k: "h2", t: "Turn it on" },
        { k: "ol", items: [
          "Open any Surah — [find it by name or number](/learn/find-a-surah).",
          "Tap the **book button** beside the player.",
          "To go back to the one-ayah view, tap the same button again (**Exit reading mode**).",
        ] },
        { k: "h2", t: "It follows the reciter" },
        { k: "p", t: "Press play while you are in Reading mode. The ayah being recited glows gold, and the page scrolls along with it, so you can read along with a long Surah without losing your place." },
        { k: "quote", t: "Read the page the way it is printed — and still hear every ayah." },
        { k: "h2", t: "Pick up where you stopped" },
        { k: "p", t: "When you have a last place, **Continue reading** appears at the top and takes you straight back to it. [Bookmarks](/learn/bookmarks) you have made show on the page too." },
        { k: "h2", t: "Make it comfortable" },
        { k: "ul", items: [
          "**Text size** — in Settings, make the Arabic bigger or smaller.",
          "**Script** — read in Uthmani or IndoPak, whichever you grew up with.",
          "**[Tajweed colours](/learn/tajweed-colours)** — show the colour-coded recitation rules on the Arabic, or turn them off.",
        ] },
        { k: "h2", t: "Reading on the website" },
        { k: "p", t: "Every Surah also has a reading page on the site, with the Arabic and its Tamil and English meaning — for example [Surah Al-Mulk](/surah/67/read). From there, one tap opens the same Surah in HuDa to listen." },
        { k: "keys", title: "Key takeaways", items: [
          "Reading mode shows the Surah page by page, like the Madinah Mushaf.",
          "Turn it on and off with the book button beside the player.",
          "The recited ayah stays lit, and “Continue reading” takes you back to your place.",
        ] },
        { k: "p", t: "More: [Reading mode feature page](/features/reading-mode) · [step-by-step guide](/learn/reading-mode)." },
      ],
    },
    ta: {
      excerpt: "வாசிப்பு முறை, மதீனா முஸ்ஹஃப் போல முழு சூராவையும் பக்கம் பக்கமாகக் காட்டுகிறது — ஓதப்படும் ஆயத் ஒளிரும், பக்கம் காரியைப் பின்தொடரும். பயன்படுத்துவது எப்படி.",
      blocks: [
        { k: "p", t: "பெரும்பாலும் HuDa ஒரு நேரத்தில் ஒரு ஆயத்தை, பெரிதாக, அமைதியான காட்சியின் மேல் காட்டும். கேட்பதற்கு அது அழகானது — ஆனால் சில நேரங்களில், முஸ்ஹஃபில் அச்சிடப்பட்டிருப்பது போலப் பக்கத்தையே பார்க்கத் தோன்றும். அதற்குத்தான் வாசிப்பு முறை." },
        { k: "h2", t: "முழு சூராவும், முஸ்ஹஃப் பக்கம் போல" },
        { k: "p", t: "வாசிப்பு முறைக்கு மாறினால், மதீனா முஸ்ஹஃபின் பக்கங்களைப் பின்பற்றி சூரா பக்கம் பக்கமாகத் தோன்றும்; ஒவ்வொரு பக்கத்தின் அடியிலும் பக்க எண் இருக்கும். முன்னே படிக்கலாம், பின்னே பார்க்கலாம், அல்லது play அழுத்தாமலேயே படிக்கலாம்." },
        { k: "h2", t: "on செய்வது எப்படி" },
        { k: "ol", items: [
          "எந்த சூராவையும் திறங்கள் — [பெயர் அல்லது எண் மூலம் கண்டறியுங்கள்](/learn/find-a-surah).",
          "Player-க்கு அருகிலுள்ள **புத்தக பொத்தானைத்** தொடுங்கள்.",
          "ஒரு-ஆயத் காட்சிக்குத் திரும்ப, அதே பொத்தானை மீண்டும் தொடுங்கள் (**வாசிப்பு முறையிலிருந்து வெளியேறு**).",
        ] },
        { k: "h2", t: "காரியைப் பின்தொடரும்" },
        { k: "p", t: "வாசிப்பு முறையில் இருக்கும்போது play அழுத்துங்கள். ஓதப்படும் ஆயத் தங்க நிறத்தில் ஒளிரும்; பக்கமும் அதனுடன் நகரும் — நீண்ட சூராவைக் கூடவே படிக்கும்போது இடம் தவறாது." },
        { k: "quote", t: "அச்சிடப்பட்டது போலவே பக்கத்தைப் படியுங்கள் — ஒவ்வொரு ஆயத்தையும் கேட்டபடியே." },
        { k: "h2", t: "நிறுத்திய இடத்திலிருந்து தொடருங்கள்" },
        { k: "p", t: "கடைசியாகப் படித்த இடம் இருந்தால், மேலே **தொடர்ந்து ஓதுக** தோன்றும்; அது உங்களை நேராக அங்கே அழைத்துச் செல்லும். நீங்கள் வைத்த [புத்தகக்குறிகளும்](/learn/bookmarks) பக்கத்திலேயே தெரியும்." },
        { k: "h2", t: "உங்களுக்கு ஏற்றபடி அமையுங்கள்" },
        { k: "ul", items: [
          "**எழுத்து அளவு** — அமைப்புகளில் அரபியைப் பெரிதாக்கலாம் அல்லது சிறிதாக்கலாம்.",
          "**எழுத்துரு** — நீங்கள் பழகிய உஸ்மானி அல்லது இந்தோபாக் எழுத்தில் படியுங்கள்.",
          "**[தஜ்வீத் நிறங்கள்](/learn/tajweed-colours)** — அரபியில் நிறக் குறியீட்டு ஓதல் விதிகளைக் காட்டலாம், அல்லது off செய்யலாம்.",
        ] },
        { k: "h2", t: "இணையதளத்தில் படிக்க" },
        { k: "p", t: "ஒவ்வொரு சூராவுக்கும் தளத்தில் அரபியும் அதன் தமிழ், ஆங்கிலப் பொருளும் கொண்ட வாசிப்புப் பக்கம் உண்டு — உதாரணமாக [சூரா அல்-முல்க்](/surah/67/read). அங்கிருந்து ஒரே தொடுதலில் அதே சூராவை HuDa-வில் திறந்து கேட்கலாம்." },
        { k: "keys", title: "முக்கியக் குறிப்புகள்", items: [
          "வாசிப்பு முறை சூராவை மதீனா முஸ்ஹஃப் போலப் பக்கம் பக்கமாகக் காட்டும்.",
          "Player-க்கு அருகிலுள்ள புத்தக பொத்தானால் on/off செய்யுங்கள்.",
          "ஓதப்படும் ஆயத் ஒளிரும்; “தொடர்ந்து ஓதுக” உங்கள் இடத்துக்கே அழைத்துச் செல்லும்.",
        ] },
        { k: "p", t: "மேலும்: [வாசிப்பு முறை வசதிப் பக்கம்](/features/reading-mode) · [படிப்படியான வழிகாட்டி](/learn/reading-mode)." },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  "now-in-47-languages": {
    en: {
      excerpt: "HuDa now shows the meaning of the Quran in 47 languages, each a well-known, named translation — from Tamil and English to Kannada, Telugu, Spanish, Chinese and Persian.",
      blocks: [
        { k: "p", t: "With the latest update, 37 more languages joined HuDa. You can now read the meaning of the Quran beside the Arabic in **47 languages** — Kannada, Telugu, Spanish, Chinese, Persian and many more." },
        { k: "h2", t: "A named translation for every language" },
        { k: "p", t: "Each language is a well-known translation, and HuDa names its translator, so you always know whose words you are reading. A few of them:" },
        { k: "ul", items: [
          "**Tamil** — Jan Trust Foundation",
          "**English** — Saheeh International",
          "**Urdu** — Fateh Muhammad Jalandhry",
          "**Malayalam** — Abdul Hameed & Parappoor",
          "**Hindi** — Azizul Haque al-Umari",
          "**Bengali** — Muhiuddin Khan",
          "**Indonesian** — Ministry of Religious Affairs",
          "**Chinese (Simplified)** — Ma Jian",
        ] },
        { k: "p", t: "The full list, with every translator, is on the [languages page](/languages)." },
        { k: "h2", t: "Change your meaning language" },
        { k: "ol", items: [
          "Open **Translation** — the 文A button at the top of the player.",
          "Pick your language from the list.",
          "Press play: the meaning sits under the Arabic as each ayah is recited.",
        ] },
        { k: "p", t: "Languages written from right to left, such as Urdu, Persian and Pashto, are shown right to left. [Step-by-step guide →](/learn/meaning-language)" },
        { k: "p", t: "The meaning follows the recitation: while each word of the ayah glows gold, the meaning of that ayah waits right under it, so you can listen to the Arabic and understand it at the same time." },
        { k: "h2", t: "Reading pages in every language" },
        { k: "p", t: "On the website, every Surah has a reading page in each of these languages, with the Arabic and the meaning side by side — for example [Al-Fatihah in Urdu](/surah/1/read/ur) or [Al-Fatihah in Malayalam](/surah/1/read/ml). They are easy to share, and one tap opens the Surah in HuDa to listen." },
        { k: "h2", t: "What about the spoken meaning?" },
        { k: "p", t: "Reading the meaning works in all 47 languages. The spoken meaning — a voice reading each ayah's meaning after it is recited — comes one language at a time: Tamil, English, Hindi, Urdu, Bengali and Indonesian now, more after that, in shā’ Allāh. [How meaning audio works →](/blog/how-meaning-audio-works)" },
        { k: "keys", title: "Key takeaways", items: [
          "47 meaning languages, each with its translator named.",
          "Change it any time from Translation (文A).",
          "Spoken meaning: Tamil, English, Hindi, Urdu, Bengali and Indonesian now; more to come, in shā’ Allāh.",
        ] },
        { k: "p", t: "Is your language missing, or does a translation read oddly? [Tell us](/contact) — we read every message." },
      ],
    },
    ta: {
      excerpt: "HuDa இப்போது குர்ஆனின் பொருளை 47 மொழிகளில் காட்டுகிறது — ஒவ்வொன்றும் பெயர் குறிப்பிடப்பட்ட நன்கறியப்பட்ட மொழிபெயர்ப்பு; தமிழ், ஆங்கிலம் முதல் கன்னடம், தெலுங்கு, ஸ்பானிஷ், சீனம், பாரசீகம் வரை.",
      blocks: [
        { k: "p", t: "சமீபத்திய புதுப்பிப்பில், மேலும் 37 மொழிகள் HuDa-வில் சேர்ந்துள்ளன. இப்போது குர்ஆனின் பொருளை அரபிக்கு அருகில் **47 மொழிகளில்** படிக்கலாம் — கன்னடம், தெலுங்கு, ஸ்பானிஷ், சீனம், பாரசீகம் மற்றும் பல." },
        { k: "h2", t: "ஒவ்வொரு மொழிக்கும் பெயர் குறிப்பிடப்பட்ட மொழிபெயர்ப்பு" },
        { k: "p", t: "ஒவ்வொரு மொழியும் நன்கறியப்பட்ட ஒரு மொழிபெயர்ப்பு; அதன் மொழிபெயர்ப்பாளரின் பெயரை HuDa காட்டுகிறது — நீங்கள் யாருடைய சொற்களைப் படிக்கிறீர்கள் என்பது எப்போதும் தெரியும். அவற்றில் சில:" },
        { k: "ul", items: [
          "**தமிழ்** — Jan Trust Foundation",
          "**ஆங்கிலம்** — Saheeh International",
          "**உருது** — ஃபதேஹ் முஹம்மது ஜாலந்தரி",
          "**மலையாளம்** — அப்துல் ஹமீது & பரப்பூர்",
          "**ஹிந்தி** — அஸீஸுல் ஹக் அல்-உமரி",
          "**வங்காளம்** — முஹியுத்தீன் கான்",
          "**இந்தோனேசியம்** — இந்தோனேசிய சமய விவகார அமைச்சகம்",
          "**சீனம் (எளிமைப்படுத்தப்பட்டது)** — மா ஜியான்",
        ] },
        { k: "p", t: "ஒவ்வொரு மொழிபெயர்ப்பாளருடனும் முழுப் பட்டியல் [மொழிகள் பக்கத்தில்](/languages) உள்ளது." },
        { k: "h2", t: "பொருள் மொழியை மாற்றுங்கள்" },
        { k: "ol", items: [
          "Player-ன் மேலே உள்ள **மொழிபெயர்ப்பு** (文A) பொத்தானைத் திறங்கள்.",
          "பட்டியலில் உங்கள் மொழியைத் தேர்ந்தெடுங்கள்.",
          "Play அழுத்துங்கள்: ஒவ்வொரு ஆயத்தும் ஓதப்படும்போது அதன் பொருள் அரபிக்குக் கீழே இருக்கும்.",
        ] },
        { k: "p", t: "உருது, பாரசீகம், பஷ்தூ போன்ற வலமிருந்து இடமாக எழுதப்படும் மொழிகள் வலமிருந்து இடமாகவே காட்டப்படும். [படிப்படியான வழிகாட்டி →](/learn/meaning-language)" },
        { k: "p", t: "பொருள் ஓதலைப் பின்தொடரும்: ஆயத்தின் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்போது, அந்த ஆயத்தின் பொருள் அதற்குக் கீழேயே இருக்கும் — அரபியைக் கேட்டபடியே புரிந்துகொள்ளலாம்." },
        { k: "h2", t: "ஒவ்வொரு மொழியிலும் வாசிப்புப் பக்கங்கள்" },
        { k: "p", t: "இணையதளத்தில், ஒவ்வொரு சூராவுக்கும் இந்த ஒவ்வொரு மொழியிலும் அரபியும் பொருளும் அருகருகே கொண்ட வாசிப்புப் பக்கம் உண்டு — உதாரணமாக [உருதுவில் அல்-ஃபாத்திஹா](/surah/1/read/ur) அல்லது [மலையாளத்தில் அல்-ஃபாத்திஹா](/surah/1/read/ml). இவற்றை எளிதாகப் பகிரலாம்; ஒரே தொடுதலில் சூராவை HuDa-வில் திறந்து கேட்கலாம்." },
        { k: "h2", t: "பொருள் ஒலி பற்றி?" },
        { k: "p", t: "பொருளைப் படிப்பது 47 மொழிகளிலும் இயங்குகிறது. பொருள் ஒலி — ஒவ்வொரு ஆயத்தும் ஓதப்பட்ட பின் அதன் பொருளை வாசிக்கும் குரல் — ஒவ்வொரு மொழியாக வருகிறது: இப்போது தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம்; பிறகு மேலும், இன் ஷா அல்லாஹ். [பொருள் ஒலி எப்படி வேலை செய்கிறது →](/blog/how-meaning-audio-works)" },
        { k: "keys", title: "முக்கியக் குறிப்புகள்", items: [
          "47 பொருள் மொழிகள், ஒவ்வொன்றிலும் மொழிபெயர்ப்பாளர் பெயருடன்.",
          "மொழிபெயர்ப்பில் (文A) எப்போது வேண்டுமானாலும் மாற்றலாம்.",
          "பொருள் ஒலி: இப்போது தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம்; மேலும் வரும், இன் ஷா அல்லாஹ்.",
        ] },
        { k: "p", t: "உங்கள் மொழி இல்லையா, அல்லது ஒரு மொழிபெயர்ப்பு சரியாகப் படவில்லையா? [எங்களிடம் சொல்லுங்கள்](/contact) — ஒவ்வொரு செய்தியையும் படிக்கிறோம்." },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  "surah-al-mulk-meaning": {
    en: {
      excerpt: "Surah Al-Mulk (67) — the opening ayat in Arabic with their English (Saheeh International) and Tamil (Jan Trust Foundation) meaning, and where to read and listen to all 30.",
      blocks: [
        { k: "p", t: "Surah Al-Mulk is the 67th Surah of the Quran. It is a Meccan Surah of 30 ayat. It takes its name from a word in its first ayah, al-mulk, which Saheeh International translates as “dominion” and the Jan Trust Foundation as “ஆட்சி”." },
        { k: "p", t: "Below are its first four ayat as HuDa shows them, with their English and Tamil meaning. The whole Surah is one tap away." },
        { k: "h2", t: "The opening ayat and their meaning" },
        { k: "ayah", ayat: [[67, 1], [67, 2], [67, 3], [67, 4]], meaning: "both", credit: `Al-Mulk 67:1–4 · ${CREDIT_BOTH.en}`, img: "/assets/images/surah/067-al-mulk.webp?v=1", listen: { href: "/surah/67", label: "Listen in HuDa" } },
        { k: "h2", t: "Read all 30 ayat" },
        { k: "p", t: "The [Surah Al-Mulk reading page](/surah/67/read) has every ayah, in Arabic with its Tamil and English meaning, on one page. It is easy to read on a phone and easy to share." },
        { k: "p", t: "Prefer another language? The same page exists in each of HuDa's [47 meaning languages](/languages) — for example [Al-Mulk in Urdu](/surah/67/read/ur) or [in Hindi](/surah/67/read/hi)." },
        { k: "h2", t: "Listen to the whole Surah" },
        { k: "p", t: "Open [Surah Al-Mulk in HuDa](/surah/67) and press play. Each word glows gold as it is recited. A few ways to make it your own:" },
        { k: "ul", items: [
          "**Hear the meaning too** — in Translation (文A), switch on “Read the meaning aloud” in Tamil, English, Hindi, Urdu, Bengali or Indonesian and choose “Ayah + meaning”. [How meaning audio works →](/blog/how-meaning-audio-works)",
          "**See the page** — tap the book button for [Reading mode](/blog/reading-mode): the Surah page by page, like the Madinah Mushaf, the recited ayah lit.",
          `**Pick a voice** — any of [${RECITER_COUNT} reciters](/reciters); HuDa remembers your choice.`,
        ] },
        { k: "h2", t: "About these translations" },
        { k: "p", t: "A translation carries the meaning of the Arabic into another language; it is not the Quran itself. The English is by Saheeh International and the Tamil by the Jan Trust Foundation. Words in [square brackets] in the English and in (round brackets) in the Tamil are added by the translators to make the sentence clear in that language. The Arabic is the Uthmani text of the Madinah Mushaf." },
        { k: "keys", title: "Key takeaways", items: [
          "Surah Al-Mulk is Surah 67: Meccan, 30 ayat.",
          "[Read all 30 ayat](/surah/67/read) with Tamil and English meaning.",
          "[Listen word by word](/surah/67), with the meaning spoken.",
        ] },
      ],
    },
    ta: {
      excerpt: "சூரா அல்-முல்க் (67) — தொடக்க ஆயத்கள் அரபியில், தமிழ் (Jan Trust Foundation), ஆங்கில (Saheeh International) பொருளுடன்; 30 ஆயத்களையும் எங்கே படிக்கலாம், கேட்கலாம்.",
      blocks: [
        { k: "p", t: "சூரா அல்-முல்க், குர்ஆனின் 67-வது சூரா. இது 30 ஆயத்களைக் கொண்ட மக்கீ சூரா. அதன் முதல் ஆயத்தில் வரும் “அல்-முல்க்” என்ற சொல்லிலிருந்து இப்பெயர் வந்தது; Jan Trust Foundation அதை “ஆட்சி” என்றும், Saheeh International “dominion” என்றும் மொழிபெயர்க்கின்றன." },
        { k: "p", t: "HuDa காட்டுவது போலவே, அதன் முதல் நான்கு ஆயத்கள் தமிழ், ஆங்கிலப் பொருளுடன் கீழே. முழு சூராவும் ஒரே தொடுதலில்." },
        { k: "h2", t: "தொடக்க ஆயத்களும் அவற்றின் பொருளும்" },
        { k: "ayah", ayat: [[67, 1], [67, 2], [67, 3], [67, 4]], meaning: "both", credit: `அல்-முல்க் 67:1–4 · ${CREDIT_BOTH.ta}`, img: "/assets/images/surah/067-al-mulk.webp?v=1", listen: { href: "/surah/67", label: "HuDa-வில் கேளுங்கள்" } },
        { k: "h2", t: "30 ஆயத்களையும் படியுங்கள்" },
        { k: "p", t: "[சூரா அல்-முல்க் வாசிப்புப் பக்கத்தில்](/surah/67/read) ஒவ்வொரு ஆயத்தும் அரபியிலும் அதன் தமிழ், ஆங்கிலப் பொருளுடனும் ஒரே பக்கத்தில் உள்ளது. போனில் படிக்கவும் பகிரவும் எளிது." },
        { k: "p", t: "வேறு மொழி வேண்டுமா? HuDa-வின் [47 பொருள் மொழிகள்](/languages) ஒவ்வொன்றிலும் இதே பக்கம் உண்டு — உதாரணமாக [உருதுவில் அல்-முல்க்](/surah/67/read/ur) அல்லது [ஹிந்தியில்](/surah/67/read/hi)." },
        { k: "h2", t: "முழு சூராவையும் கேளுங்கள்" },
        { k: "p", t: "[HuDa-வில் சூரா அல்-முல்க்கைத்](/surah/67) திறந்து play அழுத்துங்கள். ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும். உங்களுக்கு ஏற்றபடி அமைக்கச் சில வழிகள்:" },
        { k: "ul", items: [
          "**பொருளையும் கேளுங்கள்** — மொழிபெயர்ப்பில் (文A) தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம் அல்லது இந்தோனேசியத்தில் “பொருளை வாசித்துக் காட்டு”-ஐ on செய்து “ஆயத் + பொருள்” தேர்ந்தெடுங்கள். [பொருள் ஒலி எப்படி வேலை செய்கிறது →](/blog/how-meaning-audio-works)",
          "**பக்கத்தைப் பாருங்கள்** — [வாசிப்பு முறைக்குப்](/blog/reading-mode) புத்தக பொத்தானைத் தொடுங்கள்: மதீனா முஸ்ஹஃப் போலப் பக்கம் பக்கமாக, ஓதப்படும் ஆயத் ஒளிர்ந்தபடி.",
          `**குரலைத் தேர்ந்தெடுங்கள்** — [${RECITER_COUNT} காரிகளில்](/reciters) எவரையும்; உங்கள் தேர்வை HuDa நினைவில் வைத்திருக்கும்.`,
        ] },
        { k: "h2", t: "இந்த மொழிபெயர்ப்புகள் பற்றி" },
        { k: "p", t: "மொழிபெயர்ப்பு அரபியின் பொருளை வேறொரு மொழியில் தருகிறது; அது குர்ஆனே அல்ல. தமிழ் மொழிபெயர்ப்பு Jan Trust Foundation-உடையது; ஆங்கிலம் Saheeh International-உடையது. தமிழில் (அடைப்புக்குறிகளுக்குள்) உள்ள சொற்களும், ஆங்கிலத்தில் [சதுர அடைப்புகளுக்குள்] உள்ள சொற்களும், அந்த மொழியில் வாக்கியம் தெளிவாக இருக்க மொழிபெயர்ப்பாளர்கள் சேர்த்தவை. அரபி, மதீனா முஸ்ஹஃபின் உஸ்மானி உரை." },
        { k: "keys", title: "முக்கியக் குறிப்புகள்", items: [
          "சூரா அல்-முல்க் 67-வது சூரா: மக்கீ, 30 ஆயத்கள்.",
          "[30 ஆயத்களையும்](/surah/67/read) தமிழ், ஆங்கிலப் பொருளுடன் படியுங்கள்.",
          "[வார்த்தைக்கு வார்த்தை கேளுங்கள்](/surah/67); பொருளும் ஒலிக்கும்.",
        ] },
      ],
    },
  },
};

/** Every [surah, ayah] an ayah block in this post shows (same in both languages). */
export function postAyat(slug: string): [number, number][] {
  const out: [number, number][] = [];
  for (const b of BODY[slug]?.en.blocks ?? []) if (b.k === "ayah") out.push(...b.ayat);
  return out;
}
