import type { GuideSlug } from "../content";
import { RECITER_COUNT } from "@/lib/data/reciterCounts";

/*
 * The ten Learn guides, en / ta. Guide 5 (meaning-audio) is the approved
 * design's copy, verbatim; the other nine follow it. Every button name and
 * label is the app's own (src/components/home/**, src/lib/i18n/** — the
 * Tamil labels as the app shows them), so the steps match what people see.
 */

export interface GuideStep {
  n: string;
  title: string;
  /** Web Quran tab. */
  body: string;
  /** Mobile-app tab; the Web Quran text when unset. */
  bodyApp?: string;
  /** What the screenshot placeholder will show. */
  shot: string;
  /** The control, as labelled in the app. */
  ui: string;
}

export interface Guide {
  h1: string;
  h1Accent: string;
  /** "1 minute" — read in the meta line. */
  time: string;
  intro: string;
  tip: string;
  steps: GuideStep[];
}

interface ArticleCopy {
  t: {
    device: string;
    webTab: string;
    appTab: string;
    crumbLearn: string;
    guides: string;
    shot: string;
    tipLabel: string;
    helpful: string;
    yes: string;
    no: string;
    ask: string;
    thanks: string;
  };
  /** "Guide 5 of 10 · Web Quran · about 1 minute". */
  meta: (n: number, device: string, time: string) => string;
  topics: string[];
  guides: Record<GuideSlug, Guide>;
}

const EN: ArticleCopy = {
  t: {
    device: "Device",
    webTab: "Web Quran",
    appTab: "Mobile app",
    crumbLearn: "Learn",
    guides: "Guides",
    shot: "Screenshot",
    tipLabel: "Tip:",
    helpful: "Was this guide helpful?",
    yes: "Yes",
    no: "Not really",
    ask: "Ask us a question →",
    thanks: "Thank you for telling us.",
  },
  meta: (n, device, time) => `Guide ${n} of 10 · ${device} · about ${time}`,
  topics: [
    "Getting started",
    "Find a Surah or Juz",
    "Change the reciter",
    "Change the meaning language",
    "Hear the meaning after each ayah",
    "Reading mode",
    "Tajweed colours",
    "Bookmarks",
    "Prayer times & reminders",
    "Record & share a verse",
  ],
  guides: {
    "getting-started": {
      h1: "Getting started",
      h1Accent: "with HuDa",
      time: "1 minute",
      intro:
        "HuDa Web Quran runs in your browser — there is nothing to download. The first time you open it, a few short steps help you set it up.",
      tip: "you can take the tour again any time. Open the Surah & Juz list (the magnifier at the top right), tap Settings (⚙), then \"App tour\".",
      steps: [
        {
          n: "1",
          title: "Open hudaguidance.com",
          body: "Open hudaguidance.com in your phone's or computer's browser. HuDa asks once whether to use your location: tap \"Allow location\" for the prayer times where you are, or \"Not now\".",
          shot: "location question",
          ui: "Allow location · Not now",
        },
        {
          n: "2",
          title: "Add HuDa to your Home Screen",
          body: "Next, a short guide shows how to add HuDa to your Home Screen in the browser you are using (on a computer: how to install it). Follow it to open HuDa like an app, or close it for now — the Add to Home Screen button beside the player brings it back.",
          shot: "Add to Home Screen guide",
          ui: "Add HuDa to your Home Screen",
        },
        {
          n: "3",
          title: "Take the short tour",
          body: "A little lantern then visits each button and says what it does. On many steps you can tap the real button and try it: see today's prayer times, open the Tajweed colours, change the reciter, or tap Play and hear \"As-salamu alaykum\". Nothing you try is saved. Tap \"Begin\", or \"Skip\" if you would rather look around yourself.",
          shot: "app tour",
          ui: "Begin · Skip",
        },
        {
          n: "4",
          title: "Pick a Surah and listen",
          body: "When the tour ends, the big player opens. Tap the magnifier at the top right for the Surah & Juz list, then tap a Surah and the recitation starts. With a Word Sync reciter, each word lights up gold as it is recited.",
          shot: "Surah & Juz list",
          ui: "Surah · Juz",
        },
      ],
    },
    "find-a-surah": {
      h1: "Find a Surah",
      h1Accent: "or a Juz",
      time: "1 minute",
      intro:
        "Every Surah and all 30 Juz are one tap away — and the same search box also finds words, topics and ayah references.",
      tip: "while a Surah is playing, tap its name in the player to pick another one.",
      steps: [
        {
          n: "1",
          title: "Open the Surah & Juz list",
          body: "Tap the magnifier button at the top right of the screen. The list opens with the title \"Choose a Surah or Juz\".",
          shot: "top bar, Surah & Juz button",
          ui: "Choose a Surah or Juz",
        },
        {
          n: "2",
          title: "Browse by Surah or Juz",
          body: "Switch between the Surah and Juz tabs. Each Surah shows its number of verses and whether it is Meccan or Medinan; each Juz shows the Mushaf pages it covers.",
          shot: "Surah and Juz tabs",
          ui: "Surah | Juz",
        },
        {
          n: "3",
          title: "Or search",
          body: "Type in the box \"Search a Surah, word, topic or 2:255...\": a Surah's name or number, a Juz or page number, or any word. A reference such as 2:255 takes you straight to that ayah. Topic chips like Mercy or Patience search for you, and where your browser allows it the microphone searches by voice.",
          shot: "search results",
          ui: "Go to 2:255",
        },
        {
          n: "4",
          title: "Tap to listen",
          body: "Tap a Surah or a Juz and the recitation starts straight away.",
          shot: "recitation playing",
          ui: "Al-Baqarah · 286 Verses",
        },
      ],
    },
    "change-reciter": {
      h1: "Change",
      h1Accent: "the reciter",
      time: "1 minute",
      intro: `HuDa has ${RECITER_COUNT} reciters. Pick the voice you love — HuDa remembers it for next time.`,
      tip: "Settings › Reciter opens the same list. Not every reciter has every Juz recorded; HuDa tells you when one isn't available.",
      steps: [
        {
          n: "1",
          title: "Tap the reciter's photo",
          body: "At the top right, tap the round button with the current reciter's photo. The \"Quran Reciter\" list opens.",
          shot: "top bar, reciter photo",
          ui: "Quran Reciter",
        },
        {
          n: "2",
          title: "Word Sync or Audio Only",
          body: "With Word Sync reciters you see the ayah text and each word lights up as it is recited; switching to one continues from the same word. With Audio Only reciters you hear the recitation only; switching to one starts again from Ayah 1.",
          shot: "Word Sync and Audio Only tabs",
          ui: "Word Sync | Audio Only",
        },
        {
          n: "3",
          title: "Search and pick",
          body: "Type a name in \"Search Reciters...\" or scroll the list, then tap a reciter. Each one shows their style and country under the name. HuDa remembers your choice.",
          shot: "reciter list",
          ui: "Search Reciters...",
        },
      ],
    },
    "meaning-language": {
      h1: "Change",
      h1Accent: "the meaning language",
      time: "1 minute",
      intro:
        "Read the meaning of each ayah under the Arabic, in any of 47 languages. The language of HuDa's own buttons and labels is a separate setting.",
      tip: "the Translation button shows while the ayah text is on screen — with a Word Sync reciter, outside reading mode. The same choice is in Settings › Translation. To change HuDa's own labels (English, தமிழ் and more), use Settings › App language.",
      steps: [
        {
          n: "1",
          title: "Open Translation",
          body: "At the top of the player, tap the Translation button (the 文A icon).",
          bodyApp: "On the playing screen, tap the 文A icon at the top.",
          shot: "top bar, Translation button",
          ui: "文A  Translation",
        },
        {
          n: "2",
          title: "Search for your language",
          body: "Make sure \"Show translation\" is on. Then type in \"Search languages...\" — the language's name, in English or in its own script, or the translator's name.",
          shot: "Translation sheet, search",
          ui: "Search languages...",
        },
        {
          n: "3",
          title: "Tap it",
          body: "Tap a language. The sheet closes and the meaning shows under each ayah in that language. HuDa remembers it.",
          shot: "language list",
          ui: "தமிழ் · Tamil · Jan Trust  ✓",
        },
        {
          n: "4",
          title: "Arabic only?",
          body: "To hide the meaning, open Translation again and turn \"Show translation\" off.",
          shot: "Show translation switch",
          ui: "Show translation  ○",
        },
      ],
    },
    "meaning-audio": {
      h1: "Hear the meaning",
      h1Accent: "after each ayah",
      time: "1 minute",
      intro:
        "HuDa can read the meaning of each ayah aloud right after it is recited. It works in Tamil, English, Hindi, Urdu, Bengali and Indonesian today.",
      tip: "choose \"Meaning only\" to listen to the meanings one after another, without the recitation — handy while driving.",
      steps: [
        {
          n: "1",
          title: "Open Translation",
          body: "At the top of the player, tap the Translation button (the 文A icon).",
          bodyApp: "On the playing screen, tap the 文A icon at the top.",
          shot: "top bar, Translation button",
          ui: "文A  Translation",
        },
        {
          n: "2",
          title: "Switch on \"Read the meaning aloud\"",
          body: "Choose Tamil, English, Hindi, Urdu, Bengali or Indonesian as the meaning language, then turn on \"Read the meaning aloud\".",
          shot: "Translation sheet",
          ui: "Read the meaning aloud  ●",
        },
        {
          n: "3",
          title: "Pick how you listen",
          body: "\"Ayah + meaning\" plays the recitation, then its meaning. \"Meaning only\" plays just the meanings.",
          shot: "listening options",
          ui: "Ayah + meaning · Meaning only",
        },
      ],
    },
    "reading-mode": {
      h1: "Read the whole Surah",
      h1Accent: "as Mushaf pages",
      time: "1 minute",
      intro:
        "Reading mode shows the whole Surah — or Juz — page by page, as in the Madinah Mushaf, while the recitation goes on. The ayah being recited is lit, and the page follows it.",
      tip: "reading mode is Arabic only — the meaning stays in the one-ayah view. The ⤢ button in the top bar (\"Show only the text\") hides every other control; ⤡ brings them back.",
      steps: [
        {
          n: "1",
          title: "Turn on Reading mode",
          body: "With a Surah or Juz open, tap the book button in the top bar. Tap it again (\"Exit reading mode\") to go back to one ayah at a time.",
          shot: "top bar, Reading mode button",
          ui: "Reading mode",
        },
        {
          n: "2",
          title: "Pages, banners and page numbers",
          body: "Each Surah starts with its banner, and every page ends with its page number. In the player, « and » step one page; tap \"Page\" and its number to go to any Mushaf page by number or Surah.",
          shot: "Mushaf page, page number",
          ui: "«  Page 50  »",
        },
        {
          n: "3",
          title: "Tap to recite from there",
          body: "Tap an ayah and the recitation continues from it — with a Word Sync reciter you can tap a single word, too. Ayahs with a Sajdah are marked.",
          shot: "ayah lit on the page",
          ui: "Sajdah",
        },
        {
          n: "4",
          title: "Script, Tajweed and text size",
          body: "Choose Uthmani or IndoPak script and turn Tajweed colours on or off from the Tajweed button (guide 7); with IndoPak, the same panel explains the waqf (stop) signs. For bigger or smaller Arabic, open Settings › Text size (A− / A+, eight sizes), or pinch the text with two fingers.",
          shot: "Settings › Text size",
          ui: "A−  ● ● ● ●  A+",
        },
        {
          n: "5",
          title: "Pick up where you stopped",
          body: "When the last ayah you read is off screen, a \"Continue reading\" pill at the top takes you back to it.",
          shot: "Continue reading pill",
          ui: "Continue reading",
        },
      ],
    },
    "tajweed-colours": {
      h1: "Show the",
      h1Accent: "Tajweed colours",
      time: "1 minute",
      intro:
        "HuDa can colour the Arabic letters by their Tajweed rules — madd, ghunnah, qalqalah and more — in the one-ayah view and in reading mode.",
      tip: "the panel closes by itself after a few seconds. The same choices are in Settings › Quran script. The Tajweed button shows while the ayah text is on screen, with a Word Sync reciter.",
      steps: [
        {
          n: "1",
          title: "Open the Tajweed panel",
          body: "In the top bar, tap the Tajweed button (three coloured dots).",
          shot: "top bar, Tajweed button",
          ui: "Tajweed",
        },
        {
          n: "2",
          title: "Turn on Tajweed colours",
          body: "Switch on \"Tajweed colours\". The key below it shows what each colour means: silent letter, the four kinds of madd, ghunnah / ikhfa', qalqalah and tafkhim.",
          shot: "Tajweed panel, colour key",
          ui: "Tajweed colours  ●",
        },
        {
          n: "3",
          title: "Choose the script",
          body: "At the top of the panel, choose Uthmani or IndoPak. Tajweed colours are for the Uthmani script; with IndoPak the panel shows a key to the waqf (stop) signs instead, grouped as Stop, Pause and Continue.",
          shot: "Script choice",
          ui: "Uthmani | IndoPak",
        },
      ],
    },
    bookmarks: {
      h1: "Bookmark an ayah",
      h1Accent: "and come back to it",
      time: "1 minute",
      intro:
        "Like the ribbon in a printed Mushaf, HuDa keeps one bookmark: the ayah you mark. A new bookmark takes the place of the old one. It is kept in this browser.",
      tip: "\"Continue\" on the home screen plays the last Surah you listened to from where you left it, and in reading mode \"Continue reading\" takes you back to the last ayah you read.",
      steps: [
        {
          n: "1",
          title: "Tap Add bookmark",
          body: "While an ayah is playing, tap the bookmark button in the row beside the player (\"Add bookmark\"). It turns gold.",
          shot: "player row, bookmark button",
          ui: "Add bookmark",
        },
        {
          n: "2",
          title: "In reading mode",
          body: "In reading mode, the same button marks the ayah being recited — or, when nothing is playing, the first ayah on screen. The bookmarked ayah is marked on the page.",
          shot: "bookmark on the Mushaf page",
          ui: "Add bookmark",
        },
        {
          n: "3",
          title: "Go back to it",
          body: "When the recitation is stopped, a \"Bookmark\" pill shows at the top of the home screen. Tap it to open your bookmark in reading mode, reciting from that ayah. In reading mode, the \"Bookmark\" pill at the top takes you back to it.",
          shot: "Bookmark pill",
          ui: "Bookmark · Al-Baqarah 2:255",
        },
        {
          n: "4",
          title: "Remove it",
          body: "Tap the gold bookmark button again (\"Remove bookmark\") while that ayah is playing — or, in reading mode, while it is on screen.",
          shot: "player row, gold bookmark",
          ui: "Remove bookmark",
        },
      ],
    },
    "prayer-times": {
      h1: "Prayer times",
      h1Accent: "and reminders",
      time: "2 minutes",
      intro:
        "HuDa shows the prayer times where you are — worked out on your device from your location — and can remind you to read the Quran at the times you choose.",
      tip: "on iPhone and iPad, reminders work once HuDa is added to the Home Screen: open HuDa from there, then set your reminder. Settings › Prayer times & location opens the same prayer times sheet.",
      steps: [
        {
          n: "1",
          title: "Share your location",
          body: "The time pill at the top left shows the prayer of the hour. If HuDa doesn't know where you are yet, tap it and choose \"Allow location\".",
          shot: "top bar, time pill",
          ui: "Allow location",
        },
        {
          n: "2",
          title: "See today's times",
          body: "Tap the pill to open Prayer times: Fajr, Sunrise, Zawal, Dhuhr (Jumu'ah on Fridays), Asr, Sunset, Maghrib and Isha, with the current prayer highlighted. Moved somewhere else? Tap \"Update location\".",
          shot: "Prayer times sheet",
          ui: "Update location",
        },
        {
          n: "3",
          title: "Calculation method and Asr",
          body: "Below the times, choose the Calculation method (Muslim World League, Umm al-Qura, Karachi, ISNA and others) and the Asr time: \"Shafi'i · Maliki · Hanbali\" or \"Hanafi\". Both follow your region until you change them; \"Use my region's defaults\" sets them back.",
          shot: "Calculation method and Asr",
          ui: "Shafi'i · Maliki · Hanbali | Hanafi",
        },
        {
          n: "4",
          title: "Set a reminder",
          body: "Open the Surah & Juz list (the magnifier at the top right), tap Settings (⚙), then Reminders. Tap \"Add a reminder\", pick a time and allow notifications when asked. You can add up to 10, each with its own on / off switch.",
          shot: "Settings › Reminders",
          ui: "Add a reminder",
        },
      ],
    },
    "record-share": {
      h1: "Record & share",
      h1Accent: "a verse",
      time: "2 minutes",
      intro:
        "Send a link that opens an ayah, or record the recitation — with the word highlight and the meaning — as a short video for WhatsApp Status, Reels or YouTube.",
      tip: "WhatsApp Status takes about 90 seconds, Reels up to about 3 minutes. Recording works for a Surah (not a Juz), in browsers that can record video; elsewhere Share sends the link straight away.",
      steps: [
        {
          n: "1",
          title: "Tap Share",
          body: "In the row beside the player, tap the Share button, then choose \"Share link\" or \"Record video\".",
          shot: "player row, Share button",
          ui: "Share link · Record video",
        },
        {
          n: "2",
          title: "Share a link",
          body: "\"Share link\" sends a link that opens this ayah. Where your device has a share sheet it opens; otherwise the link is copied for you to paste.",
          shot: "share sheet",
          ui: "Link copied",
        },
        {
          n: "3",
          title: "Set up the video",
          body: "In \"Record video\", choose the ayahs (From ayah, To ayah), the Size — Phone 9:16, Square 1:1 or Wide 16:9 — and the Quality, then tap \"Start recording\". One video can be up to 10 minutes.",
          shot: "Record video setup",
          ui: "Start recording",
        },
        {
          n: "4",
          title: "Let it record",
          body: "HuDa records in real time, with the recitation and the meaning audio as you have them on. It stops by itself after the last ayah — or tap ■ to stop early.",
          shot: "recording",
          ui: "■  Stop recording",
        },
        {
          n: "5",
          title: "Trim and share",
          body: "In the Video Preview, move the trim handles if you want a shorter clip, then tap Share or Download.",
          shot: "Video Preview",
          ui: "Download · Share",
        },
      ],
    },
  },
};

const TA: ArticleCopy = {
  t: {
    device: "சாதனம்",
    webTab: "Web குர்ஆன்",
    appTab: "மொபைல் செயலி",
    crumbLearn: "கற்க",
    guides: "வழிகாட்டிகள்",
    shot: "திரைக்காட்சி",
    tipLabel: "குறிப்பு:",
    helpful: "இந்த வழிகாட்டி உதவியாக இருந்ததா?",
    yes: "ஆம்",
    no: "அவ்வளவாக இல்லை",
    ask: "எங்களிடம் கேளுங்கள் →",
    thanks: "தெரிவித்ததற்கு நன்றி.",
  },
  meta: (n, device, time) => `10-இல் ${n}-வது வழிகாட்டி · ${device} · சுமார் ${time}`,
  topics: [
    "தொடங்குவது எப்படி",
    "சூரா அல்லது ஜுஸ்உவைக் கண்டறிய",
    "காரியை மாற்ற",
    "பொருள் மொழியை மாற்ற",
    "ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேட்க",
    "வாசிப்பு முறை",
    "தஜ்வீத் வண்ணங்கள்",
    "புக்மார்க்குகள்",
    "தொழுகை நேரங்கள் & நினைவூட்டல்கள்",
    "வசனத்தைப் பதிவுசெய்து பகிர",
  ],
  guides: {
    "getting-started": {
      h1: "HuDa-வைத்",
      h1Accent: "தொடங்குவது எப்படி",
      time: "1 நிமிடம்",
      intro:
        "HuDa Web குர்ஆன் உங்கள் உலாவியிலேயே இயங்கும் — எதையும் பதிவிறக்க வேண்டியதில்லை. முதல் முறை திறக்கும்போது, சில சிறு படிகள் அதை அமைக்க உதவும்.",
      tip: "இந்த அறிமுகத்தை எப்போது வேண்டுமானாலும் மீண்டும் பார்க்கலாம். சூரா & ஜுஸ்உ பட்டியலைத் (மேல் வலது மூலையில் உள்ள பூதக்கண்ணாடி) திறந்து, அமைப்புகள் (⚙) › \"செயலி அறிமுகம்\"-ஐத் தொடுங்கள்.",
      steps: [
        {
          n: "1",
          title: "hudaguidance.com-ஐத் திறங்கள்",
          body: "உங்கள் போன் அல்லது கணினியின் உலாவியில் hudaguidance.com-ஐத் திறங்கள். உங்கள் இருப்பிடத்தைப் பயன்படுத்தலாமா என்று HuDa ஒருமுறை கேட்கும்: நீங்கள் இருக்கும் இடத்தின் தொழுகை நேரங்களுக்கு \"இருப்பிடத்தை அனுமதி\"-ஐத் தொடுங்கள், அல்லது \"இப்போது வேண்டாம்\".",
          shot: "இருப்பிடக் கேள்வி",
          ui: "இருப்பிடத்தை அனுமதி · இப்போது வேண்டாம்",
        },
        {
          n: "2",
          title: "முகப்புத் திரையில் சேருங்கள்",
          body: "அடுத்து, நீங்கள் பயன்படுத்தும் உலாவியில் HuDa-வை முகப்புத் திரையில் சேர்ப்பது எப்படி என்று ஒரு சிறு வழிகாட்டி காட்டும் (கணினியில்: நிறுவுவது எப்படி). அதைப் பின்பற்றினால் HuDa-வை ஒரு செயலி போலத் திறக்கலாம்; அல்லது இப்போதைக்கு மூடிவிடுங்கள் — பிளேயர் அருகிலுள்ள \"முகப்புத் திரையில் சேர்\" பொத்தான் அதை மீண்டும் கொண்டுவரும்.",
          shot: "முகப்புத் திரையில் சேர்க்கும் வழிகாட்டி",
          ui: "HuDa-வை முகப்புத் திரையில் சேர்க்கவும்",
        },
        {
          n: "3",
          title: "சிறு அறிமுகத்தைப் பாருங்கள்",
          body: "பிறகு ஒரு சிறிய விளக்கு ஒவ்வொரு பொத்தானுக்கும் சென்று அது என்ன செய்கிறது என்று சொல்லும். பல படிகளில் உண்மையான பொத்தானைத் தொட்டே முயன்று பார்க்கலாம்: இன்றைய தொழுகை நேரங்கள், தஜ்வீத் வண்ணங்கள், காரியை மாற்றுதல், Play தொட்டால் \"அஸ்ஸலாமு அலைக்கும்\" என்ற வாழ்த்து. நீங்கள் முயன்றது எதுவும் சேமிக்கப்படாது. \"தொடங்கு\"-ஐத் தொடுங்கள்; நீங்களே சுற்றிப் பார்க்க விரும்பினால் \"தவிர்\".",
          shot: "செயலி அறிமுகம்",
          ui: "தொடங்கு · தவிர்",
        },
        {
          n: "4",
          title: "சூராவைத் தேர்ந்தெடுத்துக் கேளுங்கள்",
          body: "அறிமுகம் முடிந்ததும் பெரிய player திறக்கும். மேலே வலதுபுறம் உள்ள பூதக்கண்ணாடியைத் தொட்டால் சூரா & ஜுஸ்உ பட்டியல் வரும்; ஒரு சூராவைத் தொட்டதும் ஓதல் தொடங்கும். சொல் ஒத்திசைவு உள்ள காரியுடன், ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.",
          shot: "சூரா & ஜுஸ்உ பட்டியல்",
          ui: "சூரா · ஜுஸ்உ",
        },
      ],
    },
    "find-a-surah": {
      h1: "சூரா அல்லது",
      h1Accent: "ஜுஸ்உவைக் கண்டறிய",
      time: "1 நிமிடம்",
      intro:
        "ஒவ்வொரு சூராவும் 30 ஜுஸ்உகளும் ஒரே தொடுதலில் கிடைக்கும் — அதே தேடல் பெட்டியில் சொற்கள், தலைப்புகள், ஆயத் குறிப்புகளையும் தேடலாம்.",
      tip: "ஒரு சூரா ஒலிக்கும்போது, பிளேயரில் உள்ள அதன் பெயரைத் தொட்டு வேறு சூராவைத் தேர்ந்தெடுக்கலாம்.",
      steps: [
        {
          n: "1",
          title: "சூரா & ஜுஸ்உ பட்டியலைத் திறங்கள்",
          body: "திரையின் மேல் வலது மூலையில் உள்ள பூதக்கண்ணாடி (தேடல்) பொத்தானைத் தொடுங்கள். \"சூரா அல்லது ஜுஸ்உ தேர்ந்தெடுக்கவும்\" என்ற தலைப்புடன் பட்டியல் திறக்கும்.",
          shot: "மேல் பட்டை, சூரா & ஜுஸ்உ பொத்தான்",
          ui: "சூரா அல்லது ஜுஸ்உ தேர்ந்தெடுக்கவும்",
        },
        {
          n: "2",
          title: "சூரா அல்லது ஜுஸ்உ வாரியாகப் பாருங்கள்",
          body: "\"சூரா\", \"ஜுஸ்உ\" தாவல்களுக்கு இடையே மாறுங்கள். ஒவ்வொரு சூராவுடனும் அதன் வசனங்களின் எண்ணிக்கையும் அது மக்கீயா மதனீயா என்பதும், ஒவ்வொரு ஜுஸ்உவுடனும் அது அடங்கிய முஸ்ஹஃப் பக்கங்களும் தெரியும்.",
          shot: "சூரா, ஜுஸ்உ தாவல்கள்",
          ui: "சூரா | ஜுஸ்உ",
        },
        {
          n: "3",
          title: "அல்லது தேடுங்கள்",
          body: "\"சூரா, சொல், தலைப்பு அல்லது 2:255 எனத் தேடுக...\" பெட்டியில் சூராவின் பெயர் அல்லது எண், ஜுஸ்உ அல்லது பக்க எண், அல்லது எந்தச் சொல்லையும் தட்டச்சு செய்யுங்கள். 2:255 போன்ற குறிப்பு உங்களை நேரடியாக அந்த ஆயத்துக்கு அழைத்துச் செல்லும். கருணை, பொறுமை போன்ற தலைப்புகளைத் தொட்டும் தேடலாம்; உங்கள் உலாவி அனுமதித்தால் மைக் மூலம் குரலாலும் தேடலாம்.",
          shot: "தேடல் முடிவுகள்",
          ui: "2:255 செல்",
        },
        {
          n: "4",
          title: "தொட்டுக் கேளுங்கள்",
          body: "ஒரு சூரா அல்லது ஜுஸ்உவைத் தொட்டதும் ஓதல் உடனே தொடங்கும்.",
          shot: "ஓதல் ஒலிக்கிறது",
          ui: "அல்-பகரா · 286 வசனங்கள்",
        },
      ],
    },
    "change-reciter": {
      h1: "காரியை",
      h1Accent: "மாற்ற",
      time: "1 நிமிடம்",
      intro: `HuDa-வில் ${RECITER_COUNT} காரிகள் உள்ளனர். உங்களுக்குப் பிடித்த குரலைத் தேர்ந்தெடுங்கள் — அடுத்த முறைக்கும் HuDa அதை நினைவில் வைத்திருக்கும்.`,
      tip: "அமைப்புகள் › காரி அதே பட்டியலைத் திறக்கும். எல்லாக் காரிகளிடமும் எல்லா ஜுஸ்உ ஓதல்களும் இல்லை; இல்லாதபோது HuDa அதைச் சொல்லும்.",
      steps: [
        {
          n: "1",
          title: "காரியின் படத்தைத் தொடுங்கள்",
          body: "மேல் வலது பக்கத்தில், தற்போதைய காரியின் படம் உள்ள வட்டப் பொத்தானைத் தொடுங்கள். \"குர்ஆன் காரி\" பட்டியல் திறக்கும்.",
          shot: "மேல் பட்டை, காரியின் படம்",
          ui: "குர்ஆன் காரி",
        },
        {
          n: "2",
          title: "சொல் ஒத்திசைவா, ஒலி மட்டுமா",
          body: "\"சொல் ஒத்திசைவு\" காரிகளுடன் ஆயத்தின் உரை தெரியும், ஓதப்படும் ஒவ்வொரு சொல்லும் ஒளிரும்; அவர்களில் ஒருவருக்கு மாறினால் அதே சொல்லிலிருந்து ஓதல் தொடரும். \"ஒலி மட்டும்\" காரிகளுடன் ஓதலை மட்டும் கேட்பீர்கள்; அவர்களில் ஒருவருக்கு மாறினால் ஆயத் 1 இலிருந்து மீண்டும் தொடங்கும்.",
          shot: "சொல் ஒத்திசைவு, ஒலி மட்டும் தாவல்கள்",
          ui: "சொல் ஒத்திசைவு | ஒலி மட்டும்",
        },
        {
          n: "3",
          title: "தேடித் தேர்ந்தெடுங்கள்",
          body: "\"காரிகளைத் தேடுக...\" பெட்டியில் பெயரைத் தட்டச்சு செய்யுங்கள் அல்லது பட்டியலை உருட்டி, ஒரு காரியைத் தொடுங்கள். ஒவ்வொருவரின் பெயருக்குக் கீழும் அவரது ஓதல் முறையும் நாடும் இருக்கும். உங்கள் தேர்வை HuDa நினைவில் வைக்கும்.",
          shot: "காரிகள் பட்டியல்",
          ui: "காரிகளைத் தேடுக...",
        },
      ],
    },
    "meaning-language": {
      h1: "பொருள் மொழியை",
      h1Accent: "மாற்ற",
      time: "1 நிமிடம்",
      intro:
        "ஒவ்வொரு ஆயத்தின் பொருளையும் அரபிக்குக் கீழே 47 மொழிகளில் எதிலும் படிக்கலாம். HuDa-வின் பொத்தான்கள், பெயர்களின் மொழி தனி அமைப்பு.",
      tip: "ஆயத் உரை திரையில் இருக்கும்போது — சொல் ஒத்திசைவு காரியுடன், வாசிப்பு முறைக்கு வெளியே — மொழிபெயர்ப்பு பொத்தான் தெரியும். இதே தேர்வு அமைப்புகள் › மொழிபெயர்ப்பு-இலும் உள்ளது. HuDa-வின் சொந்தப் பெயர்களின் மொழியை (English, தமிழ் மற்றும் பிற) மாற்ற அமைப்புகள் › ஆப் மொழி.",
      steps: [
        {
          n: "1",
          title: "மொழிபெயர்ப்பைத் திறங்கள்",
          body: "பிளேயரின் மேலே உள்ள மொழிபெயர்ப்பு (文A) பொத்தானைத் தொடுங்கள்.",
          bodyApp: "ஒலிக்கும் திரையின் மேலே உள்ள 文A குறியைத் தொடுங்கள்.",
          shot: "மேல் பட்டை, மொழிபெயர்ப்பு பொத்தான்",
          ui: "文A  மொழிபெயர்ப்பு",
        },
        {
          n: "2",
          title: "உங்கள் மொழியைத் தேடுங்கள்",
          body: "\"மொழிபெயர்ப்பைக் காட்டு\" இயக்கத்தில் இருக்கட்டும். பிறகு \"மொழிகளைத் தேடு...\" பெட்டியில் மொழியின் பெயரை (ஆங்கிலத்தில் அல்லது அதன் சொந்த எழுத்தில்) அல்லது மொழிபெயர்ப்பாளரின் பெயரைத் தட்டச்சு செய்யுங்கள்.",
          shot: "மொழிபெயர்ப்புத் தாள், தேடல்",
          ui: "மொழிகளைத் தேடு...",
        },
        {
          n: "3",
          title: "அதைத் தொடுங்கள்",
          body: "ஒரு மொழியைத் தொடுங்கள். தாள் மூடி, ஒவ்வொரு ஆயத்தின் கீழும் அந்த மொழியில் பொருள் தெரியும். HuDa அதை நினைவில் வைக்கும்.",
          shot: "மொழிப் பட்டியல்",
          ui: "தமிழ் · Tamil · Jan Trust  ✓",
        },
        {
          n: "4",
          title: "அரபி மட்டும் வேண்டுமா?",
          body: "பொருளை மறைக்க, மொழிபெயர்ப்பை மீண்டும் திறந்து \"மொழிபெயர்ப்பைக் காட்டு\"-ஐ அணைத்துவிடுங்கள்.",
          shot: "மொழிபெயர்ப்பைக் காட்டு சுவிட்ச்",
          ui: "மொழிபெயர்ப்பைக் காட்டு  ○",
        },
      ],
    },
    "meaning-audio": {
      h1: "ஒவ்வொரு ஆயத்துக்குப் பிறகும்",
      h1Accent: "பொருளைக் கேளுங்கள்",
      time: "1 நிமிடம்",
      intro:
        "ஒவ்வொரு ஆயத்தும் ஓதப்பட்ட உடனே அதன் பொருளை HuDa வாசித்துக் காட்டும். இப்போது தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் ஆகிய ஆறு மொழிகளில் கிடைக்கிறது.",
      tip: "ஓதல் இல்லாமல் பொருள்களை மட்டும் ஒன்றன் பின் ஒன்றாகக் கேட்க \"பொருள் மட்டும்\" என்பதைத் தேர்ந்தெடுங்கள் — பயணத்தின்போது வசதியானது.",
      steps: [
        {
          n: "1",
          title: "மொழிபெயர்ப்பைத் திறங்கள்",
          body: "பிளேயரின் மேலே உள்ள மொழிபெயர்ப்பு (文A) பொத்தானைத் தொடுங்கள்.",
          bodyApp: "ஒலிக்கும் திரையின் மேலே உள்ள 文A குறியைத் தொடுங்கள்.",
          shot: "மேல் பட்டை, மொழிபெயர்ப்பு பொத்தான்",
          ui: "文A  மொழிபெயர்ப்பு",
        },
        {
          n: "2",
          title: "\"பொருளை வாசித்துக் காட்டு\"-ஐ இயக்குங்கள்",
          body: "பொருள் மொழியாகத் தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம் அல்லது இந்தோனேசியத்தைத் தேர்ந்தெடுத்து, \"பொருளை வாசித்துக் காட்டு\"-ஐ இயக்குங்கள்.",
          shot: "மொழிபெயர்ப்புத் தாள்",
          ui: "பொருளை வாசித்துக் காட்டு  ●",
        },
        {
          n: "3",
          title: "எப்படிக் கேட்பது எனத் தேர்ந்தெடுங்கள்",
          body: "\"ஆயத் + பொருள்\" ஓதலையும் பின் அதன் பொருளையும் ஒலிக்கும். \"பொருள் மட்டும்\" பொருள்களை மட்டும் ஒலிக்கும்.",
          shot: "கேட்கும் தேர்வுகள்",
          ui: "ஆயத் + பொருள் · பொருள் மட்டும்",
        },
      ],
    },
    "reading-mode": {
      h1: "முழு சூராவையும்",
      h1Accent: "முஸ்ஹஃப் பக்கங்களாக",
      time: "1 நிமிடம்",
      intro:
        "வாசிப்பு முறையில் முழு சூராவும் — அல்லது ஜுஸ்உவும் — மதீனா முஸ்ஹஃபைப் போலப் பக்கம் பக்கமாகத் தெரியும்; ஓதல் தொடர்ந்துகொண்டே இருக்கும். ஓதப்படும் ஆயத் ஒளிரும், பக்கமும் அதனுடன் நகரும்.",
      tip: "வாசிப்பு முறை அரபி மட்டும் — பொருள் ஒரு-ஆயத் காட்சியில் தெரியும். மேல் பட்டையில் உள்ள ⤢ பொத்தான் (\"எழுத்தை மட்டும் காட்டு\") மற்ற எல்லாக் கட்டுப்பாடுகளையும் மறைக்கும்; ⤡ அவற்றைத் திரும்பக் கொண்டுவரும்.",
      steps: [
        {
          n: "1",
          title: "வாசிப்பு முறையை இயக்குங்கள்",
          body: "ஒரு சூரா அல்லது ஜுஸ்உ திறந்திருக்கும்போது, மேல் பட்டையில் உள்ள புத்தகப் பொத்தானைத் தொடுங்கள். மீண்டும் ஒவ்வொரு ஆயத்தாகப் பார்க்க அதையே திரும்பத் தொடுங்கள் (\"வாசிப்பு முறையிலிருந்து வெளியேறு\").",
          shot: "மேல் பட்டை, வாசிப்பு முறை பொத்தான்",
          ui: "வாசிப்பு முறை",
        },
        {
          n: "2",
          title: "பக்கங்கள், சூரா பட்டைகள், பக்க எண்கள்",
          body: "ஒவ்வொரு சூராவும் அதன் பட்டையுடன் (banner) தொடங்கும்; ஒவ்வொரு பக்கத்தின் முடிவிலும் பக்க எண் இருக்கும். பிளேயரில் « » ஒரு பக்கம் நகர்த்தும்; \"பக்கம்\" எண்ணைத் தொட்டு, பக்க எண் அல்லது சூரா மூலம் எந்த முஸ்ஹஃப் பக்கத்துக்கும் செல்லலாம்.",
          shot: "முஸ்ஹஃப் பக்கம், பக்க எண்",
          ui: "«  பக்கம் 50  »",
        },
        {
          n: "3",
          title: "தொட்ட இடத்திலிருந்து ஓதல்",
          body: "ஒரு ஆயத்தைத் தொட்டால் அங்கிருந்து ஓதல் தொடரும் — சொல் ஒத்திசைவு காரியுடன் ஒரு தனிச் சொல்லையும் தொடலாம். ஸஜ்தா உள்ள ஆயத்கள் குறிக்கப்பட்டிருக்கும்.",
          shot: "பக்கத்தில் ஒளிரும் ஆயத்",
          ui: "ஸஜ்தா",
        },
        {
          n: "4",
          title: "எழுத்துரு, தஜ்வீத், எழுத்து அளவு",
          body: "உஸ்மானி அல்லது இந்தோபாக் எழுத்துருவைத் தேர்ந்தெடுக்கவும், தஜ்வீத் வண்ணங்களை இயக்கவும் அணைக்கவும் தஜ்வீத் பொத்தானைப் பயன்படுத்துங்கள் (வழிகாட்டி 7); இந்தோபாக்கில் வக்ஃப் (நிறுத்தல்) குறிகளின் விளக்கமும் அதே பலகையில் உள்ளது. அரபியைப் பெரிதாக்க அல்லது சிறிதாக்க அமைப்புகள் › எழுத்து அளவு (A− / A+, எட்டு அளவுகள்) — அல்லது இரண்டு விரல்களால் உரையை விரித்து / சுருக்குங்கள்.",
          shot: "அமைப்புகள் › எழுத்து அளவு",
          ui: "A−  ● ● ● ●  A+",
        },
        {
          n: "5",
          title: "நிறுத்திய இடத்திலிருந்து தொடருங்கள்",
          body: "நீங்கள் கடைசியாகப் படித்த ஆயத் திரையில் இல்லாதபோது, மேலே தோன்றும் \"தொடர்ந்து ஓதுக\" உங்களை அங்கே அழைத்துச் செல்லும்.",
          shot: "தொடர்ந்து ஓதுக பட்டை",
          ui: "தொடர்ந்து ஓதுக",
        },
      ],
    },
    "tajweed-colours": {
      h1: "தஜ்வீத்",
      h1Accent: "வண்ணங்களைக் காட்ட",
      time: "1 நிமிடம்",
      intro:
        "மத், குன்னா, கல்கலா போன்ற தஜ்வீத் விதிகளுக்கேற்ப அரபி எழுத்துகளுக்கு HuDa வண்ணம் தரும் — ஒரு-ஆயத் காட்சியிலும் வாசிப்பு முறையிலும்.",
      tip: "சில வினாடிகளில் பலகை தானாக மூடிவிடும். இதே தேர்வுகள் அமைப்புகள் › குர்ஆன் எழுத்துரு-விலும் உள்ளன. ஆயத் உரை திரையில் இருக்கும்போது, சொல் ஒத்திசைவு காரியுடன், தஜ்வீத் பொத்தான் தெரியும்.",
      steps: [
        {
          n: "1",
          title: "தஜ்வீத் பலகையைத் திறங்கள்",
          body: "மேல் பட்டையில் உள்ள தஜ்வீத் பொத்தானைத் (மூன்று வண்ணப் புள்ளிகள்) தொடுங்கள்.",
          shot: "மேல் பட்டை, தஜ்வீத் பொத்தான்",
          ui: "தஜ்வீத்",
        },
        {
          n: "2",
          title: "\"தஜ்வீத் வண்ணங்கள்\"-ஐ இயக்குங்கள்",
          body: "\"தஜ்வீத் வண்ணங்கள்\"-ஐ இயக்குங்கள். அதன் கீழே ஒவ்வொரு வண்ணத்தின் பொருளும் இருக்கும்: உச்சரிக்கப்படாத எழுத்து, நான்கு வகை மத், குன்னா / இக்ஃபா, கல்கலா, தஃப்கீம்.",
          shot: "தஜ்வீத் பலகை, வண்ண விளக்கம்",
          ui: "தஜ்வீத் வண்ணங்கள்  ●",
        },
        {
          n: "3",
          title: "எழுத்துருவைத் தேர்ந்தெடுங்கள்",
          body: "பலகையின் மேலே \"உஸ்மானி\" அல்லது \"இந்தோபாக்\"-ஐத் தேர்ந்தெடுங்கள். தஜ்வீத் வண்ணங்கள் உஸ்மானி எழுத்துருவுக்கு மட்டுமே; இந்தோபாக்கில் அதற்குப் பதிலாக வக்ஃப் (நிறுத்தல்) குறிகளின் விளக்கம் — நிறுத்து, இடைநிறுத்தம், தொடரவும் எனப் பிரித்து — காட்டப்படும்.",
          shot: "எழுத்துருத் தேர்வு",
          ui: "உஸ்மானி | இந்தோபாக்",
        },
      ],
    },
    bookmarks: {
      h1: "ஆயத்தைப் புக்மார்க் செய்து",
      h1Accent: "மீண்டும் அங்கே வாருங்கள்",
      time: "1 நிமிடம்",
      intro:
        "அச்சிட்ட முஸ்ஹஃபில் உள்ள நாடா (ribbon) போல, நீங்கள் குறிக்கும் ஒரு ஆயத்தை HuDa ஒரே புக்மார்க்காக வைத்திருக்கும். புதிய புக்மார்க் பழையதின் இடத்தைப் பிடிக்கும். இது இந்த உலாவியிலேயே சேமிக்கப்படும்.",
      tip: "முகப்புத் திரையில் உள்ள \"தொடரவும்\", நீங்கள் கடைசியாகக் கேட்ட சூராவை விட்ட இடத்திலிருந்து ஒலிக்கும்; வாசிப்பு முறையில் \"தொடர்ந்து ஓதுக\" நீங்கள் கடைசியாகப் படித்த ஆயத்துக்கு அழைத்துச் செல்லும்.",
      steps: [
        {
          n: "1",
          title: "\"புக்மார்க் சேர்\"-ஐத் தொடுங்கள்",
          body: "ஒரு ஆயத் ஒலிக்கும்போது, பிளேயர் அருகிலுள்ள வரிசையில் உள்ள புக்மார்க் பொத்தானைத் (\"புக்மார்க் சேர்\") தொடுங்கள். அது தங்க நிறமாக மாறும்.",
          shot: "பிளேயர் வரிசை, புக்மார்க் பொத்தான்",
          ui: "புக்மார்க் சேர்",
        },
        {
          n: "2",
          title: "வாசிப்பு முறையில்",
          body: "வாசிப்பு முறையில், அதே பொத்தான் ஓதப்படும் ஆயத்தைக் குறிக்கும் — எதுவும் ஒலிக்காதபோது திரையில் உள்ள முதல் ஆயத்தை. குறித்த ஆயத் பக்கத்திலேயே அடையாளமிடப்படும்.",
          shot: "முஸ்ஹஃப் பக்கத்தில் புக்மார்க்",
          ui: "புக்மார்க் சேர்",
        },
        {
          n: "3",
          title: "அங்கே திரும்புங்கள்",
          body: "ஓதல் நின்றிருக்கும்போது, முகப்புத் திரையின் மேலே \"புக்மார்க்\" பட்டை தோன்றும். அதைத் தொட்டால் உங்கள் புக்மார்க் வாசிப்பு முறையில் திறந்து, அந்த ஆயத்திலிருந்து ஓதல் தொடங்கும். வாசிப்பு முறையிலும் மேலே உள்ள \"புக்மார்க்\" பட்டை உங்களை அங்கே அழைத்துச் செல்லும்.",
          shot: "புக்மார்க் பட்டை",
          ui: "புக்மார்க் · அல்-பகரா 2:255",
        },
        {
          n: "4",
          title: "நீக்க",
          body: "அந்த ஆயத் ஒலிக்கும்போது — அல்லது வாசிப்பு முறையில் அது திரையில் இருக்கும்போது — தங்க நிறப் புக்மார்க் பொத்தானை (\"புக்மார்க்கை நீக்கு\") மீண்டும் தொடுங்கள்.",
          shot: "பிளேயர் வரிசை, தங்க நிறப் புக்மார்க்",
          ui: "புக்மார்க்கை நீக்கு",
        },
      ],
    },
    "prayer-times": {
      h1: "தொழுகை நேரங்கள்",
      h1Accent: "& நினைவூட்டல்கள்",
      time: "2 நிமிடம்",
      intro:
        "நீங்கள் இருக்கும் இடத்தின் தொழுகை நேரங்களை HuDa காட்டும் — உங்கள் இருப்பிடத்தைக் கொண்டு உங்கள் சாதனத்திலேயே கணக்கிடப்படும். நீங்கள் தேர்ந்தெடுக்கும் நேரங்களில் குர்ஆன் ஓத நினைவூட்டவும் செய்யும்.",
      tip: "iPhone, iPad-இல் HuDa-வை முகப்புத் திரையில் சேர்த்த பிறகுதான் நினைவூட்டல்கள் வேலை செய்யும்: அங்கிருந்து HuDa-வைத் திறந்து நினைவூட்டலை அமையுங்கள். அமைப்புகள் › தொழுகை நேரம் & இருப்பிடம் அதே தொழுகை நேரப் பலகையைத் திறக்கும்.",
      steps: [
        {
          n: "1",
          title: "இருப்பிடத்தைப் பகிருங்கள்",
          body: "மேல் இடது மூலையில் உள்ள நேரப் பட்டை இப்போதைய தொழுகையைக் காட்டும். நீங்கள் இருக்கும் இடம் HuDa-வுக்கு இன்னும் தெரியாவிட்டால், அதைத் தொட்டு \"இருப்பிடத்தை அனுமதி\"-ஐத் தேர்ந்தெடுங்கள்.",
          shot: "மேல் பட்டை, நேரப் பட்டை",
          ui: "இருப்பிடத்தை அனுமதி",
        },
        {
          n: "2",
          title: "இன்றைய நேரங்களைப் பாருங்கள்",
          body: "பட்டையைத் தொட்டால் \"தொழுகை நேரங்கள்\" திறக்கும்: ஃபஜ்ர், சூரிய உதயம், ஸவால் (உச்சி), லுஹர் (வெள்ளிக்கிழமை ஜும்ஆ), அஸர், சூரிய அஸ்தமனம், மஃரிப், இஷா — இப்போதைய தொழுகை தனித்துத் தெரியும். வேறு இடத்துக்குச் சென்றீர்களா? \"இருப்பிடத்தைப் புதுப்பி\"-ஐத் தொடுங்கள்.",
          shot: "தொழுகை நேரப் பலகை",
          ui: "இருப்பிடத்தைப் புதுப்பி",
        },
        {
          n: "3",
          title: "கணக்கீட்டு முறையும் அஸரும்",
          body: "நேரங்களுக்குக் கீழே \"கணக்கீட்டு முறை\"-யைத் (Muslim World League, Umm al-Qura, Karachi, ISNA போன்றவை) தேர்ந்தெடுங்கள்; அஸர் நேரத்துக்கு \"ஷாஃபிஈ · மாலிகீ · ஹன்பலீ\" அல்லது \"ஹனஃபீ\". நீங்கள் மாற்றும் வரை இரண்டும் உங்கள் பகுதியின்படி இருக்கும்; \"என் பகுதியின் இயல்புநிலையைப் பயன்படுத்து\" அவற்றைத் திரும்ப அமைக்கும்.",
          shot: "கணக்கீட்டு முறை, அஸர்",
          ui: "ஷாஃபிஈ · மாலிகீ · ஹன்பலீ | ஹனஃபீ",
        },
        {
          n: "4",
          title: "நினைவூட்டலை அமையுங்கள்",
          body: "சூரா & ஜுஸ்உ பட்டியலைத் (மேல் வலது மூலையில் உள்ள பூதக்கண்ணாடி) திறந்து, அமைப்புகள் (⚙) › நினைவூட்டல்கள் செல்லுங்கள். \"நினைவூட்டல் சேர்\"-ஐத் தொட்டு, நேரத்தைத் தேர்ந்தெடுத்து, கேட்கும்போது அறிவிப்புகளை அனுமதியுங்கள். ஒவ்வொன்றுக்கும் தனி இயக்கு / அணை சுவிட்சுடன் 10 நினைவூட்டல்கள் வரை சேர்க்கலாம்.",
          shot: "அமைப்புகள் › நினைவூட்டல்கள்",
          ui: "நினைவூட்டல் சேர்",
        },
      ],
    },
    "record-share": {
      h1: "வசனத்தைப் பதிவுசெய்து",
      h1Accent: "பகிருங்கள்",
      time: "2 நிமிடம்",
      intro:
        "ஒரு ஆயத்தைத் திறக்கும் இணைப்பை அனுப்பலாம், அல்லது ஓதலை — சொல் ஒளிர்வுடனும் பொருளுடனும் — WhatsApp Status, Reels, YouTube-க்கான சிறு வீடியோவாகப் பதிவு செய்யலாம்.",
      tip: "WhatsApp Status-க்கு சுமார் 90 வினாடி, Reels-க்கு சுமார் 3 நிமிடம் வரை. வீடியோ பதிவு சூராவுக்கு மட்டுமே (ஜுஸ்உவுக்கு இல்லை), வீடியோ பதிவு செய்யக்கூடிய உலாவிகளில்; மற்ற இடங்களில் \"பகிர்\" நேரடியாக இணைப்பை அனுப்பும்.",
      steps: [
        {
          n: "1",
          title: "\"பகிர்\"-ஐத் தொடுங்கள்",
          body: "பிளேயர் அருகிலுள்ள வரிசையில் உள்ள பகிர் பொத்தானைத் தொட்டு, \"இணைப்பைப் பகிர்\" அல்லது \"வீடியோ பதிவு\"-ஐத் தேர்ந்தெடுங்கள்.",
          shot: "பிளேயர் வரிசை, பகிர் பொத்தான்",
          ui: "இணைப்பைப் பகிர் · வீடியோ பதிவு",
        },
        {
          n: "2",
          title: "இணைப்பைப் பகிர",
          body: "\"இணைப்பைப் பகிர்\" இந்த ஆயத்தைத் திறக்கும் இணைப்பை அனுப்பும். உங்கள் சாதனத்தில் பகிர்வுப் பட்டியல் இருந்தால் அது திறக்கும்; இல்லையெனில் ஒட்டுவதற்காக இணைப்பு நகலெடுக்கப்படும்.",
          shot: "பகிர்வுப் பட்டியல்",
          ui: "இணைப்பு நகலெடுக்கப்பட்டது",
        },
        {
          n: "3",
          title: "வீடியோவை அமையுங்கள்",
          body: "\"வீடியோ பதிவு\"-இல் ஆயத்களையும் (தொடக்க ஆயத், கடைசி ஆயத்), அளவையும் — போன் 9:16, சதுரம் 1:1 அல்லது அகலம் 16:9 — தரத்தையும் தேர்ந்தெடுத்து, \"பதிவைத் தொடங்கு\"-ஐத் தொடுங்கள். ஒரு வீடியோ அதிகபட்சம் 10 நிமிடம்.",
          shot: "வீடியோ பதிவு அமைப்பு",
          ui: "பதிவைத் தொடங்கு",
        },
        {
          n: "4",
          title: "பதிவாகட்டும்",
          body: "நீங்கள் இயக்கியுள்ள ஓதலுடனும் பொருள் ஒலியுடனும் HuDa நேரடியாகப் பதிவு செய்யும். கடைசி ஆயத் முடிந்ததும் தானாக நிற்கும் — முன்பே நிறுத்த ■ அழுத்துங்கள்.",
          shot: "பதிவாகிறது",
          ui: "■  பதிவை நிறுத்து",
        },
        {
          n: "5",
          title: "வெட்டிப் பகிருங்கள்",
          body: "\"வீடியோ முன்னோட்டம்\"-இல் விரும்பினால் தொடக்கத்தையும் முடிவையும் நகர்த்தி வெட்டுங்கள்; பிறகு \"பகிர்\" அல்லது \"பதிவிறக்கு\"-ஐத் தொடுங்கள்.",
          shot: "வீடியோ முன்னோட்டம்",
          ui: "பதிவிறக்கு · பகிர்",
        },
      ],
    },
  },
};

export const ARTICLE = { en: EN, ta: TA };
