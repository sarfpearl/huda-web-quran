"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Accent, Eyebrow, Wrap } from "@/components/site/ui";
import { useSiteLang } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";

type Tag = "New" | "Improved" | "Fixed";
type Item = [Tag, string, string, string, string]; // tag, en title, en body, ta title, ta body

/** Built from the real merged pull requests (sarfpearl/huda-web-quran), newest first. */
const DAYS: { date: string; items: Item[] }[] = [
  { date: "1 Jan", items: [
    ["Fixed", "No more green strips on iPhone and iPad", "In Safari the scene now reaches behind the browser's bars instead of leaving flat green strips. On Android the top bar is now black.", "iPhone, iPad-இல் green பட்டைகள் இல்லை", "Safari-யில் green பட்டைகளுக்குப் பதில் உலாவியின் பட்டைகளுக்குப் பின்னாலும் காட்சி தெரிகிறது. Android-இல் மேல் பட்டை இப்போது கருப்பு."],
  ] },
  { date: "31 Dec", items: [
    ["Fixed", "A fuller screen on iPhone Duo", "In Safari the scene now fills the screen behind the browser's buttons, sheets reach the bottom, and the text sits in the middle. Verses no longer overlap on a phone held sideways.", "iPhone Duo-வில் முழுத் திரை", "Safari-யில் உலாவியின் பொத்தான்களுக்குப் பின்னாலும் காட்சி நிறைகிறது; sheet-கள் கீழ் ஓரம் வரை வருகின்றன; உரை நடுவில் இருக்கிறது. போனைப் பக்கவாட்டில் பிடிக்கும்போது வசன வரிகள் இனி ஒன்றன்மேல் ஒன்று ஏறாது."],
    ["Improved", "Highlight in step with the voice", "The gold word highlight in the Arabic was measured again for every word-by-word reciter, so it no longer runs ahead of the voice. The spoken English meaning has new word times too, for every ayah.", "குரலோடு சேர்ந்து ஒளிரும் சொல்", "சொல்லுக்குச் சொல் பின்தொடரும் எல்லா காரிகளுக்கும் அரபிச் சொல்லின் நேரம் மீண்டும் அளக்கப்பட்டது; ஒளி இனி குரலை முந்தாது. ஆங்கிலப் பொருள் ஒலிக்கும் எல்லா வசனங்களுக்கும் புதிய சொல் நேரங்கள் உள்ளன."],
    ["Improved", "Every reciter listed can be heard", "The reciter list now shows only the reciters you can listen to, and marks the ones with word-by-word highlighting.", "பட்டியலில் உள்ள எல்லா காரிகளுக்கும் ஒலி", "காரிகள் பட்டியலில் இனி கேட்கக்கூடியவர்கள் மட்டுமே; சொல்லுக்குச் சொல் பின்தொடரக்கூடியவர்கள் தனியாகக் குறிக்கப்பட்டுள்ளனர்."],
    ["Improved", "Larger verses on big screens", "On computers and other large screens the Arabic and its meaning are now shown larger in the player.", "பெரிய திரையில் பெரிய எழுத்து", "கணினி போன்ற பெரிய திரைகளில் பிளேயரில் அரபியும் பொருளும் இனி பெரிதாகத் தெரியும்."],
    ["Fixed", "The end of the search list", "The microphone and logo buttons no longer cover the last row of the search list.", "தேடல் பட்டியலின் கடைசி வரி", "மைக், லோகோ பொத்தான்கள் இனி தேடல் பட்டியலின் கடைசி வரியை மறைக்காது."],
    ["Improved", "A clearer search box", "When you scroll a list on a phone, the rows no longer show through behind the search box.", "தெளிவான தேடல் பெட்டி", "போனில் பட்டியலை scroll செய்யும்போது, வரிகள் இனி தேடல் பெட்டிக்குப் பின்னால் தெரியாது."],
  ] },
  { date: "13 Dec", items: [
    ["New", "Meaning audio in four more languages", "The meaning is now also read aloud in Hindi, Urdu, Bengali and Indonesian, for all 114 Surahs. Open Translation (文A), pick one of them and switch on “Read the meaning aloud”.", "மேலும் நான்கு மொழிகளில் பொருள் ஒலி", "இனி ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் மொழிகளிலும் 114 சூராக்களுக்கும் பொருள் வாசித்துக் காட்டப்படும். மொழிபெயர்ப்பு (文A) திறந்து, அவற்றில் ஒன்றைத் தேர்ந்தெடுத்து “பொருளை வாசித்துக் காட்டு”-ஐ on செய்யுங்கள்."],
    ["New", "A tour you can try", "The first-visit tour now lets you tap the real buttons: see today's prayer times, open the Tajweed colours, change the reciter, and tap Play to hear \"As-salamu alaykum\". Nothing you try is saved, and the tour ends on the big player.", "முயன்று பார்க்கும் அறிமுகம்", "முதல் வருகை அறிமுகத்தில் இப்போது உண்மையான பொத்தான்களைத் தொட்டே பார்க்கலாம்: இன்றைய தொழுகை நேரங்கள், தஜ்வீத் வண்ணங்கள், காரியை மாற்றுதல், Play தொட்டால் \"அஸ்ஸலாமு அலைக்கும்\". நீங்கள் முயன்றது எதுவும் சேமிக்கப்படாது; அறிமுகம் பெரிய player-உடன் முடியும்."],
  ] },
  { date: "11 Dec", items: [
    ["Improved", "Meaning read aloud in one voice", "The meaning is now always read by one male voice, in English and Tamil alike.", "பொருள் ஒரே குரலில்", "பொருள் இனி ஆங்கிலத்திலும் தமிழிலும் ஒரே ஆண் குரலில் வாசிக்கப்படும்."],
  ] },
  { date: "25 Nov", items: [
    ["Improved", "The language being read is the larger one", "While the meaning is spoken, its text grows and the Arabic steps back; when the recitation resumes, both return to normal.", "ஓதப்படும் மொழி பெரிதாக", "பொருள் ஒலிக்கும்போது அதன் உரை பெரிதாகி அரபி சிறிதாகும்; ஓதல் தொடர்ந்ததும் இரண்டும் வழக்கமான அளவுக்குத் திரும்பும்."],
  ] },
  { date: "23–24 Nov", items: [
    ["Fixed", "Search keeps up with your typing", "The search box no longer loses focus after the first letter.", "தட்டச்சுக்கு ஏற்ப தேடல்", "முதல் எழுத்துக்குப் பிறகு தேடல் பெட்டி இனி கவனத்தை இழக்காது."],
    ["Fixed", "A clean start to each recitation", "The Isti'adhah shows in the Mushaf script from its first moment, and Safari no longer puts a play button over the scene.", "ஓதலின் தெளிவான தொடக்கம்", "இஸ்திஆதா முதல் கணத்திலேயே முஸ்ஹஃப் எழுத்தில் தெரியும்; Safari இனி காட்சியின் மேல் play பொத்தானைக் காட்டாது."],
    ["Improved", "Show only the text, on phones too", "The ⤢ button now hides the controls on a phone held upright as well.", "போனிலும் உரை மட்டும்", "போனை நேராகப் பிடித்திருக்கும்போதும் ⤢ பொத்தான் இப்போது கட்டுப்பாடுகளை மறைக்கும்."],
  ] },
  { date: "21–22 Nov", items: [
    ["Improved", "iPad and tablets", "Landscape on an iPad uses the side-rail player, a long ayah fits the screen, and tablets get previous and next ayah buttons.", "iPad, டேப்லெட்", "iPad-ஐ கிடைமட்டமாக வைத்தால் பக்கவாட்டு player; நீண்ட ஆயத் திரையில் அடங்கும்; டேப்லெட்டில் முந்தைய, அடுத்த ஆயத் பொத்தான்கள்."],
    ["Improved", "Ayah links play by themselves", "Open a link to an ayah and its recitation starts right away.", "ஆயத் இணைப்புகள் தானே ஒலிக்கும்", "ஒரு ஆயத்தின் இணைப்பைத் திறந்தால் அதன் ஓதல் உடனே தொடங்கும்."],
    ["Improved", "Isti'adhah meaning, word by word", "Its meaning words now light up one by one as they are read.", "இஸ்திஆதா பொருள், வார்த்தை வார்த்தையாக", "அதன் பொருள் வார்த்தைகள் வாசிக்கப்படும்போது ஒவ்வொன்றாக ஒளிரும்."],
    ["Fixed", "Word timing for 14 Surahs", "Highlighting and meaning pauses now follow the voice in 14 Surahs where they drifted.", "14 சூராக்களில் வார்த்தை நேரம்", "நேரம் விலகியிருந்த 14 சூராக்களில் ஒளிர்வும் பொருள் இடைநிறுத்தங்களும் இப்போது குரலைப் பின்தொடரும்."],
    ["Improved", "A golden play button", "One clean gold play button with a progress ring.", "தங்க நிற play பொத்தான்", "முன்னேற்ற வளையத்துடன் ஒரு தெளிவான தங்க நிற play பொத்தான்."],
  ] },
  { date: "20 Nov", items: [
    ["New", "Meaning in 37 more languages", "Kannada, Telugu, Spanish, Chinese, Persian and more — 47 meaning languages in all.", "மேலும் 37 மொழிகளில் பொருள்", "கன்னடம், தெலுங்கு, ஸ்பானிஷ், சீனம், பாரசீகம் மற்றும் பல — மொத்தம் 47 பொருள் மொழிகள்."],
    ["New", "Support HuDa", "A quiet way to help keep HuDa free, with UPI or Ko-fi.", "HuDa-வுக்கு ஆதரவு", "HuDa-வை இலவசமாக வைத்திருக்க UPI அல்லது Ko-fi மூலம் உதவும் ஒரு அமைதியான வழி."],
    ["Improved", "Cleaner icons everywhere", "One consistent icon set across the app.", "எங்கும் தெளிவான icons", "ஆப் முழுவதும் ஒரே சீரான icon தொகுப்பு."],
    ["Improved", "Landscape reading", "The meaning text now stays at one steady size in landscape.", "கிடைமட்ட வாசிப்பு", "கிடைமட்டத்தில் பொருள் உரை இப்போது ஒரே நிலையான அளவில் இருக்கும்."],
  ] },
  { date: "19 Nov", items: [
    ["Improved", "Landscape mode on phones", "A side-rail player, the ayah centred on screen, and tap to hide the controls.", "போனில் கிடைமட்ட முறை", "பக்கவாட்டு player, திரையின் நடுவில் ஆயத், controls-ஐ மறைக்கத் தொடுங்கள்."],
    ["Fixed", "IndoPak script", "A stray dotted circle no longer shows in IndoPak text.", "IndoPak எழுத்துரு", "IndoPak உரையில் தேவையற்ற புள்ளி வட்டம் இனி தெரியாது."],
  ] },
  { date: "18 Nov", items: [
    ["New", "Reading pages for every Surah", "Read any Surah with its Arabic, Tamil and English text — and find it on Google.", "ஒவ்வொரு சூராவுக்கும் வாசிப்புப் பக்கங்கள்", "எந்த சூராவையும் அரபி, தமிழ், ஆங்கில உரையுடன் படியுங்கள் — Google-லும் கண்டுபிடிக்கலாம்."],
    ["Improved", "Reminders that show up", "12-hour time, and the notification now appears on screen.", "தெரியும் நினைவூட்டல்கள்", "12 மணி நேர வடிவம்; அறிவிப்பு இப்போது திரையில் தோன்றும்."],
    ["Improved", "A new greeting", "The home screen greets you in Arabic, in the Mushaf script.", "புதிய வாழ்த்து", "முகப்புத் திரை உங்களை முஸ்ஹஃப் எழுத்தில் அரபியில் வாழ்த்தும்."],
    ["Fixed", "Audio stops when you close the app", "And a lock-screen pause is no longer mistaken for a phone call.", "ஆப்பை மூடினால் ஒலி நிற்கும்", "lock-screen pause-ஐ இனி phone call என்று தவறாக எடுக்காது."],
    ["New", "HuDa logo in Google and notifications", "No more blank icon in search results and on your phone.", "Google-லும் அறிவிப்புகளிலும் HuDa லோகோ", "தேடல் முடிவுகளிலும் உங்கள் போனிலும் இனி வெற்று icon இல்லை."],
  ] },
  { date: "17 Nov", items: [
    ["New", "Feedback lantern", "Send feedback from inside the app, with a screenshot.", "கருத்து விளக்கு", "ஆப்பின் உள்ளிருந்தே screenshot-உடன் கருத்து அனுப்புங்கள்."],
    ["New", "First-visit tour", "A short guide to the home controls the first time you open HuDa.", "முதல் வருகை வழிகாட்டி", "HuDa-வை முதல்முறை திறக்கும்போது முகப்புக் கட்டுப்பாடுகளுக்கு ஒரு சிறு வழிகாட்டி."],
    ["Improved", "Video recording", "The HuDa logo as a faint watermark; the length shown before you record.", "வீடியோ பதிவு", "HuDa லோகோ மெல்லிய watermark-ஆக; பதிவு செய்யும் முன் நீளம் காட்டப்படும்."],
    ["Improved", "Player buttons", "Filled play and pause icons that are easier to see.", "Player பொத்தான்கள்", "எளிதாகத் தெரியும் நிரப்பப்பட்ட play, pause icons."],
  ] },
  { date: "15–16 Nov", items: [
    ["New", "Quran-reading reminders", "Pick a time in Settings › Reminders and HuDa will nudge you.", "குர்ஆன் ஓத நினைவூட்டல்கள்", "Settings › Reminders-ல் நேரத்தைத் தேர்ந்தெடுங்கள்; HuDa நினைவூட்டும்."],
    ["New", "Record a Surah as a video", "Preview, trim and share a recitation as a video.", "சூராவை வீடியோவாகப் பதிவுசெய்", "ஒரு ஓதலை வீடியோவாக முன்னோட்டமிட்டு, வெட்டி, பகிருங்கள்."],
    ["Fixed", "Word highlighting", "Words now light up for 266 ayat that were missing it.", "வார்த்தை ஒளிர்வு", "விடுபட்டிருந்த 266 ஆயத்களில் இப்போது வார்த்தைகள் ஒளிரும்."],
    ["Improved", "Faster media", "Recitations and scenes now load from HuDa’s own media address.", "வேகமான மீடியா", "ஓதல்களும் காட்சிகளும் இப்போது HuDa-வின் சொந்த மீடியா முகவரியிலிருந்து ஏறும்."],
  ] },
  { date: "13–14 Nov", items: [
    ["Improved", "Finding verses", "A topic chip in the search box, and verses listed in Mushaf order.", "வசனங்களைக் கண்டறிதல்", "தேடல் பெட்டியில் தலைப்பு chip; வசனங்கள் முஸ்ஹஃப் வரிசையில்."],
    ["Improved", "Scene brightness", "Dim the background image or video in Settings.", "காட்சி ஒளி", "Settings-ல் பின்னணிப் படம் அல்லது வீடியோவை மங்கச் செய்யுங்கள்."],
  ] },
  { date: "10–12 Nov", items: [
    ["New", "Meaning audio for the whole Quran", "The spoken meaning now covers every Surah.", "முழு குர்ஆனுக்கும் பொருள் ஒலி", "பொருள் ஒலி இப்போது ஒவ்வொரு சூராவையும் உள்ளடக்கும்."],
    ["New", "Surah names explained", "Each Surah is announced with what its name means, in your language.", "சூரா பெயர்களின் விளக்கம்", "ஒவ்வொரு சூராவும் அதன் பெயரின் பொருளுடன் உங்கள் மொழியில் அறிவிக்கப்படும்."],
    ["Improved", "Bismillah meaning", "Its meaning words highlight as they are read.", "பிஸ்மில்லாஹ் பொருள்", "அதன் பொருள் வார்த்தைகள் வாசிக்கப்படும்போது ஒளிரும்."],
    ["Fixed", "Meaning audio timing", "No more skipped, early or mid-ayah meanings.", "பொருள் ஒலி நேரம்", "இனி தவறிய, முன்கூட்டிய அல்லது ஆயத்தின் நடுவில் வரும் பொருள்கள் இல்லை."],
  ] },
  { date: "7 Nov", items: [
    ["Fixed", "Audio-only reciters", "The verse text now shows for every reciter.", "ஒலி மட்டும் உள்ள காரிகள்", "ஒவ்வொரு காரிக்கும் இப்போது வசன உரை தெரியும்."],
    ["Improved", "Accessibility", "Clearer labels on the playback-speed button.", "அணுகல்தன்மை", "playback-speed பொத்தானில் தெளிவான labels."],
  ] },
];

const COPY = {
  en: {
    eyebrow: "What's new", h1a: "Every improvement, ", h1b: "as it ships",
    lead: "HuDa changes a little almost every day. Here is what is new, what got better and what we fixed.",
    filterLbl: "Filter changes",
    months: { Dec: "December 2026", Nov: "November 2026" } as Record<string, string>,
    older: "Older changes are in the project's history. Have an idea? ", tell: "Tell us →",
    filters: { all: "All", New: "New", Improved: "Improved", Fixed: "Fixed" },
    tags: { New: "New", Improved: "Improved", Fixed: "Fixed" },
    count: (n: number) => `${n} ${n === 1 ? "change" : "changes"}`,
    date: (d: string) => d,
  },
  ta: {
    eyebrow: "புதியவை", h1a: "ஒவ்வொரு மேம்பாடும், ", h1b: "வெளியானவுடன்",
    lead: "HuDa கிட்டத்தட்ட ஒவ்வொரு நாளும் சிறிது மாறுகிறது. புதியவை, மேம்பட்டவை, சரிசெய்தவை இங்கே.",
    filterLbl: "மாற்றங்களை வடிகட்டு",
    months: { Dec: "டிசம்பர் 2026", Nov: "நவம்பர் 2026" } as Record<string, string>,
    older: "பழைய மாற்றங்கள் திட்ட வரலாற்றில் உள்ளன. ஏதாவது யோசனை உள்ளதா? ", tell: "சொல்லுங்கள் →",
    filters: { all: "அனைத்தும்", New: "புதியவை", Improved: "மேம்பாடுகள்", Fixed: "சரிசெய்தவை" },
    tags: { New: "புதியது", Improved: "மேம்பாடு", Fixed: "சரிசெய்தது" },
    count: (n: number) => `${n} ${n === 1 ? "மாற்றம்" : "மாற்றங்கள்"}`,
    date: (d: string) => d.replace("Nov", "நவ.").replace("Dec", "டிச."),
  },
};

const TAG_CLS: Record<Tag, string> = {
  New: "bg-primary-700 text-white",
  Improved: "bg-gold-300 text-primary-900",
  Fixed: "border border-sand-300 bg-sand-100 text-gold-600",
};

export function WhatsNewPage() {
  const { lang } = useSiteLang();
  const t = COPY[lang];
  const ta = lang === "ta";
  const [filter, setFilter] = useState<"all" | Tag>("all");

  const days = DAYS.map((d) => ({ date: d.date, items: d.items.filter((x) => filter === "all" || x[0] === filter) })).filter((d) => d.items.length > 0);
  // One heading per month: a day's date ends with its month ("31 Dec", "23–24 Nov").
  const months = [...new Set(days.map((d) => d.date.slice(-3)))].map((m) => ({ m, days: days.filter((d) => d.date.endsWith(m)) }));

  return (
    <>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="none" tone="light" />
      </div>

      <section className="relative overflow-hidden bg-primary-900 text-sand-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/103-al-asr.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <Wrap className="relative pb-[clamp(36px,5vw,52px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="mt-2.5 max-w-[780px] text-[clamp(34px,5vw,52px)] font-semibold leading-[1.12]">
            {t.h1a}
            <Accent className="text-gold-300">{t.h1b}</Accent>
          </h1>
          <p className="mt-3.5 max-w-[620px] text-base leading-[1.7] text-sand-300">{t.lead}</p>
          <div role="tablist" aria-label={t.filterLbl} className="mt-6 flex flex-wrap gap-2">
            {(["all", "New", "Improved", "Fixed"] as const).map((f) => {
              const sel = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={sel}
                  onClick={() => setFilter(f)}
                  className={`min-h-11 rounded-full px-[18px] text-sm ${sel ? "bg-gold-300 font-semibold text-primary-900" : "border border-white/25 bg-white/10 font-medium text-sand-100 backdrop-blur-sm"}`}
                >
                  {t.filters[f]}
                </button>
              );
            })}
          </div>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(40px,6vw,64px)]">
        {months.map((group) => (
          <section key={group.m} className="mt-12 first:mt-0">
            <h2 className="mb-6 mt-0 text-[clamp(22px,2.6vw,28px)] font-semibold text-primary-900">{t.months[group.m] ?? group.m}</h2>
            <div className="flex flex-col gap-7">
              {group.days.map((d) => (
                <div key={d.date} className="grid grid-cols-1 gap-2.5 min-[641px]:grid-cols-[150px_minmax(0,1fr)] min-[641px]:gap-7">
                  <div className="self-start min-[641px]:sticky min-[641px]:top-[calc(var(--site-nav-h,105px)+20px)]">
                    <div className="text-[15px] font-semibold text-primary-900">{t.date(d.date)}</div>
                    <div className="text-[12px] text-[#5a625e]">{t.count(d.items.length)}</div>
                  </div>
                  <ul className="relative m-0 flex list-none flex-col gap-2.5 border-l-2 border-primary-100 p-0 pl-5">
                    <li aria-hidden="true" className="absolute -left-[8px] -top-[6px] h-3.5 w-3.5 rounded-full border-[3px] border-sand-50 bg-primary-600 shadow-[0_0_0_1px_theme(colors.primary.100)]" />
                    {d.items.map((x) => (
                      <li key={x[1]} className="flex flex-wrap items-start gap-3.5 rounded-2xl border border-sand-200 bg-white px-[18px] py-4">
                        <span className={`flex-none rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-[.4px] ${TAG_CLS[x[0]]}`}>{t.tags[x[0]]}</span>
                        <span className="min-w-0 flex-[1_1_240px]">
                          <span className="block text-[15px] font-semibold text-primary-900">{ta ? x[3] : x[1]}</span>
                          <span className="mt-[3px] block text-sm leading-[1.6] text-[#5a625e]">{ta ? x[4] : x[2]}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="mb-0 mt-9 text-sm text-[#5a625e]">
          {t.older}
          <Link prefetch={false} href="/contact" className="font-semibold text-primary-700">
            {t.tell}
          </Link>
        </p>
      </Wrap>
    </>
  );
}
