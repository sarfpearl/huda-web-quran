"use client";

import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap } from "@/components/site/ui";
import { useEffect, useState } from "react";
import { useCopy } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { TRANSLATIONS } from "@/lib/data/translations";

const COPY = {
  en: {
    eyebrow: "Credits", h1a: "HuDa stands on ", h1b: "the work of many",
    lead: "The translators, reciters, typefaces and tools that make HuDa possible. May Allah reward them all.",
    onPage: "On this page", eMeaning: "Meaning", hTr: "Translations",
    trP: "One translation per language, shown unchanged. Sources: ", trAnd: ", and ", trRowwad: " (King Fahd Complex and Rowwad Translation Center), ",
    tanzil: "Translations from Tanzil are used under its terms: free for non-commercial use, unchanged, with a link back to ",
    eRec: "Recitation", hRec: "Reciters", recP: "Recitations are streamed from ", recList: " Reciter list: ", recWt: " Word timings: ",
    eType: "Typefaces", hFonts: "Fonts",
    noto: "Google · SIL Open Font License — for the other meaning languages (Devanagari, Bengali, Malayalam and more)",
    tajNote: "Tajweed colours, as used on Quran.com",
    tamNote1: "Noto Sans Tamil (Google, SIL Open Font License) — Tamil text · ATM 032 Bold (Bharathi Puthakalayam, Creative Commons, via ", tamNote2: ") — highlighted Tamil words",
    viaApi: " Texts are fetched through ",
    prayer: "Prayer times", prayerP: "worked out on your device · Batoul Apps · MIT License",
    fraunces: "Undercase Type · SIL Open Font License — the italic accent words in English headings",
    tagNote: "The tag on each card names where that translation's text comes from.", srcTip: "Text source: ",
    voice: "Meaning audio voices", voiceP: "The voices that read each ayah's meaning in Tamil, English, Hindi, Urdu, Bengali and Indonesian are generated with Google Gemini text-to-speech.",
    eDesign: "Design", hIcons: "Icons, images and tools", scenes: "Background scenes and artwork",
    scenesP: "The background scenes and Surah artwork were made for HuDa.",
    fixH: "Missing someone, or a credit is wrong?", fixP1: "Write to ", fixP2: " and we will correct it.",
    tTr: "Translations", tRec: "Reciters", tFonts: "Fonts", tIcons: "Icons, images and tools", tFix: "Report a credit",
  },
  ta: {
    eyebrow: "நன்றி", h1a: "HuDa நிற்பது ", h1b: "பலரின் உழைப்பின் மீது",
    lead: "HuDa-வைச் சாத்தியமாக்கிய மொழிபெயர்ப்பாளர்கள், காரிகள், எழுத்துருக்கள், கருவிகள். அல்லாஹ் அவர்கள் அனைவருக்கும் நற்கூலி வழங்குவானாக.",
    onPage: "இந்தப் பக்கத்தில்", eMeaning: "பொருள்", hTr: "மொழிபெயர்ப்புகள்",
    trP: "ஒவ்வொரு மொழிக்கும் ஒரு மொழிபெயர்ப்பு, மாற்றமின்றிக் காட்டப்படுகிறது. மூலங்கள்: ", trAnd: ", ", trRowwad: " (King Fahd Complex, Rowwad Translation Center), ",
    tanzil: "Tanzil மொழிபெயர்ப்புகள் அதன் விதிமுறைகளின்படி பயன்படுத்தப்படுகின்றன: வணிக நோக்கமற்ற பயன்பாட்டுக்கு இலவசம், மாற்றமின்றி, இந்த இணைப்புடன்: ",
    eRec: "ஓதல்", hRec: "காரிகள்", recP: "ஓதல்கள் இங்கிருந்து ஒலிபரப்பப்படுகின்றன: ", recList: " காரிகள் பட்டியல்: ", recWt: " வார்த்தை நேரங்கள்: ",
    eType: "எழுத்துருக்கள்", hFonts: "எழுத்துருக்கள்",
    noto: "Google · SIL Open Font License — மற்ற பொருள் மொழிகளுக்கு (தேவநாகரி, வங்காளம், மலையாளம் மற்றும் பல)",
    tajNote: "Quran.com-ல் உள்ளதைப் போல தஜ்வீத் வண்ணங்கள்",
    tamNote1: "Noto Sans Tamil (Google, SIL OFL) — தமிழ் உரைக்கு · ATM 032 Bold (பாரதி புத்தகாலயம், Creative Commons, ", tamNote2: " வழியாக) — சிறப்பிக்கப்பட்ட சொற்களுக்கு",
    viaApi: " உரைகள் இதன் வழியாகப் பெறப்படுகின்றன: ",
    prayer: "தொழுகை நேரங்கள்", prayerP: "உங்கள் சாதனத்திலேயே கணக்கிடப்படுகின்றன · Batoul Apps · MIT License",
    fraunces: "Undercase Type · SIL Open Font License — ஆங்கிலத் தலைப்புகளில் சாய்வான சிறப்புச் சொற்களுக்கு",
    tagNote: "ஒவ்வொரு அட்டையிலும் உள்ள சிறு குறி, அந்த மொழிபெயர்ப்பு உரை எங்கிருந்து பெறப்பட்டது என்பதைக் காட்டுகிறது.", srcTip: "உரை மூலம்: ",
    voice: "பொருள் ஒலிக் குரல்கள்", voiceP: "ஒவ்வொரு ஆயத்தின் பொருளையும் தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் ஆகிய மொழிகளில் வாசிக்கும் குரல்கள் Google Gemini text-to-speech மூலம் உருவாக்கப்பட்டவை.",
    eDesign: "வடிவமைப்பு", hIcons: "Icons, படங்கள் & கருவிகள்", scenes: "பின்னணிக் காட்சிகள் & ஓவியங்கள்",
    scenesP: "பின்னணிக் காட்சிகளும் சூரா ஓவியங்களும் HuDa-வுக்காக உருவாக்கப்பட்டவை.",
    fixH: "யாரையாவது விட்டுவிட்டோமா, அல்லது நன்றிக் குறிப்பு தவறா?", fixP1: "எழுதுங்கள்: ", fixP2: " — சரிசெய்வோம்.",
    tTr: "மொழிபெயர்ப்புகள்", tRec: "காரிகள்", tFonts: "எழுத்துருக்கள்", tIcons: "Icons, படங்கள் & கருவிகள்", tFix: "நன்றிக் குறிப்பைத் தெரிவி",
  },
};

const INDOPAK_CREDIT =
  "AlQuran IndoPak font by QuranWBW (Ayman Siddiqui), used with permission · © Al Qalam © Ghandhara © KFGQPC © Ayman Siddiqui · Credits: Abdul Majeed Khan, Arif Karim, Shakir-ul-Qadree, Jawad · IndoPak Quran text: QuranWBW, via Quran.com";

const RECITERS = ["Abdul Basit Abdul Samad", "Abdul Rahman Al-Sudais", "Abdul Rashid Sufi", "Abdulaziz Az-Zahrani", "Abdullah Al-Juhani", "Abdullah Al-Khalaf", "Abdullah Al-Mousa", "Abdullah Basfar", "Abdulrahman Al-Ossi", "Abu Bakr Al-Shatri", "Adel Rayan", "Ahmad Al-Nufais", "Ahmed Al-Ajmi", "Al-Zain Mohamed Ahmed", "Ali Al-Hudhaifi", "Ali Jaber", "Bandar Balila", "Fares Abbad", "Ghassan Al-Shorbaji", "Hassan Mohamed Saleh", "Hatem Fareed", "Hazaa Al-Balushi", "Ibrahim Al-Akhdar", "Idris Abkar", "Khalid Al-Jalil", "Khalifa Al-Tunaiji", "Maher Al-Muaiqly", "Mahmoud Ali Al-Banna", "Mahmoud Khalil Al-Hosary", "Mansour Al-Salmi", "Mishari Al-Afasy", "Mohamed Al-Luhaydan", "Mohamed Ayoub", "Mohamed Hadi Toure", "Mohamed Refaat", "Mohammad Al-Tablawi", "Mohammed Al-Barrak", "Muhammad Al-Muhaisni", "Muhammad Jibril", "Nasser Al-Qatami", "Noreen Mohamed Siddiq", "Omar Hisham Al-Arabi", "Peshawa Al-Kurdi", "Raad Al-Kurdi", "Saad Al-Ghamdi", "Salah Bukhatir", "Saud Al-Shuraim", "Siddiq Al-Minshawi", "Wadih Al-Yamani", "Yasin Al-Jazairi", "Yasser Al-Dosari"];

const SRC_URL = { Tanzil: "https://tanzil.net/trans/", QuranEnc: "https://quranenc.com", "Quran.com": "https://quran.com" } as const;

const SRC_STYLE = {
  Tanzil: "bg-sand-100 text-gold-600",
  QuranEnc: "bg-[#eef6f1] text-primary-700",
  "Quran.com": "bg-sand-200 text-[#2c322f]",
} as const;

/** One row per meaning language, straight from the app's own list (src/lib/data/translations.ts). */
const TR = TRANSLATIONS.map((t) => {
  const src = t.edition.startsWith("quranenc:") ? "QuranEnc" : t.edition.startsWith("qurancom:") ? "Quran.com" : "Tanzil";
  const who = t.hint.includes(" · ") ? t.hint.split(" · ").slice(1).join(" · ") : t.hint;
  return { id: t.id, label: t.label, who, src: src as keyof typeof SRC_STYLE, font: t.font };
});

const A = "font-semibold text-primary-700 hover:text-primary-900";
const card = "rounded-[18px] border border-sand-200 bg-white p-[22px]";
const dark = "rounded-[18px] bg-primary-900 p-[22px] text-sand-100";

export function CreditsPage() {
  const t = useCopy(COPY);
  const toc: [string, string][] = [
    [t.tTr, "#translations"],
    [t.tRec, "#reciters"],
    [t.tFonts, "#type"],
    [t.tIcons, "#tools"],
    [t.tFix, "#fix"],
  ];
  // Highlight the section being read in the side menu.
  const [active, setActive] = useState("translations");
  // The site header (date / prayer bar + nav) stays fixed on scroll: the side
  // menu and the jump targets sit just below it, not behind it.
  const [hdr, setHdr] = useState(0);
  useEffect(() => {
    const bar = document.querySelector("[data-site-bar]") as HTMLElement | null;
    if (!bar) return;
    const measure = () => setHdr(bar.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const ids = ["translations", "reciters", "type", "tools", "fix"];
    const onScroll = () => {
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < hdr + 80) cur = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hdr]);
  const h2 = "m-0 mt-2.5 text-[clamp(26px,3.6vw,36px)] font-semibold leading-[1.15] text-primary-900";
  const p = "m-0 mt-2.5 text-[15px] leading-[1.7] text-[#5a625e]";

  return (
    <>
      <SiteNav active="none" tone="light" />
      <section className="relative overflow-hidden bg-primary-900 text-sand-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/014-ibrahim.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-[50%_40%] opacity-40" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,27,22,.85)_0%,rgba(8,27,22,.45)_60%,rgba(8,27,22,.2)_100%)]" />
        <Wrap className="relative pb-[clamp(36px,5vw,52px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-2.5 max-w-[820px] text-[clamp(34px,5vw,52px)] font-semibold leading-[1.12]">
            {t.h1a}
            <Accent className="text-gold-300">{t.h1b}</Accent>
          </h1>
          <p className="m-0 mt-3.5 max-w-[660px] text-[16px] leading-[1.7] text-sand-300">{t.lead}</p>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(36px,5vw,56px)]">
        <div className="flex flex-col items-start gap-10 min-[901px]:flex-row" style={{ "--hdr": `${hdr}px` } as React.CSSProperties}>
          <nav
            aria-label={t.onPage}
            className="flex w-full flex-row flex-wrap gap-1 self-stretch rounded-[20px] border border-sand-200 bg-white p-3 min-[901px]:sticky min-[901px]:top-[calc(var(--hdr)+20px)] min-[901px]:w-[240px] min-[901px]:flex-none min-[901px]:flex-col min-[901px]:gap-0 min-[901px]:self-start"
          >
            {toc.map(([label, href]) => (
              <a
                key={href}
                href={href}
                aria-current={active === href.slice(1) ? "location" : undefined}
                className="flex min-h-11 items-center rounded-xl bg-sand-100 px-3 text-[14px] text-[#2c322f] no-underline hover:bg-sand-200 [&[aria-current]]:font-semibold [&[aria-current]]:text-primary-700 min-[901px]:bg-transparent min-[901px]:hover:bg-sand-100 min-[901px]:[&[aria-current]]:bg-[#eef6f1]"
              >
                {label}
              </a>
            ))}
          </nav>

          <main className="flex min-w-0 flex-1 flex-col gap-[clamp(44px,6vw,64px)]">
            <section id="translations" className="scroll-mt-[calc(var(--hdr)+24px)]">
              <Eyebrow tone="green">{t.eMeaning}</Eyebrow>
              <h2 className={h2}>{t.hTr}</h2>
              <p className={p}>
                {t.trP}
                <a href="https://quranenc.com" className={A}>QuranEnc</a>
                {t.trRowwad}
                <a href="https://quran.com" className={A}>Quran.com</a>
                {t.trAnd}
                <a href="https://tanzil.net/trans/" className={A}>Tanzil</a>.{t.viaApi}
                <a href="https://alquran.cloud" className={A}>alquran.cloud</a>.
              </p>
              <p className="m-0 mt-2 text-[13px] leading-[1.6] text-[#5a625e]">{t.tagNote}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-3">
                {TR.map((r) => (
                  <div key={r.id} className="flex min-w-0 flex-col gap-0.5 rounded-[14px] border border-sand-200 bg-white px-3 py-2.5 sm:px-3.5 sm:py-3">
                    <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span lang={r.id} dir="auto" className="min-w-0 break-words text-[15px] font-semibold text-primary-900" style={r.font ? { fontFamily: r.font } : undefined}>
                        {r.label}
                      </span>
                      <a
                        href={SRC_URL[r.src]}
                        data-tip={t.srcTip + r.src}
                        aria-label={t.srcTip + r.src}
                        className={`relative before:absolute before:left-1/2 before:top-1/2 before:h-11 before:w-11 before:-translate-x-1/2 before:-translate-y-1/2 before:content-[''] flex-none rounded-full px-2 py-[3px] text-[11px] font-semibold no-underline hover:opacity-80 ${SRC_STYLE[r.src]}`}
                      >
                        {r.src}
                      </a>
                    </span>
                    <span className="text-[13px] leading-[1.45] text-[#5a625e]">{r.who}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-start gap-3 rounded-2xl bg-sand-100 px-4 py-3.5">
                <SiteIcon name="info" className="mt-0.5 h-5 w-5 flex-none text-gold-600" />
                <p className="m-0 text-[13px] leading-[1.6] text-[#2c322f]">
                  {t.tanzil}
                  <a href="https://tanzil.net/trans/" className={A}>tanzil.net/trans</a>.
                </p>
              </div>
            </section>

            <section id="reciters" className="scroll-mt-[calc(var(--hdr)+24px)]">
              <Eyebrow tone="green">{t.eRec}</Eyebrow>
              <h2 className={h2}>{t.hRec}</h2>
              <p className={p}>
                {t.recP}
                <a href="https://quranicaudio.com" className={A}>QuranicAudio</a> · <a href="https://everyayah.com" className={A}>EveryAyah</a> ·{" "}
                <a href="https://mp3quran.net" className={A}>MP3Quran</a>.{t.recList}
                <a href="https://surahquran.com" className={A}>SurahQuran.com</a>.{t.recWt}
                <a href="https://quran.com" className={A}>Quran.com</a>.
              </p>
              <ul className="m-0 mt-5 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-3 lg:grid-cols-4">
                {RECITERS.map((r) => (
                  <li key={r} className="flex min-h-11 items-center rounded-xl border border-sand-200 bg-white px-3 py-2.5 text-[13px] text-[#2c322f]">
                    {r}
                  </li>
                ))}
              </ul>
            </section>

            <section id="type" className="scroll-mt-[calc(var(--hdr)+24px)]">
              <Eyebrow tone="green">{t.eType}</Eyebrow>
              <h2 className={h2}>{t.hFonts}</h2>
              <div className="mt-5 grid grid-cols-1 gap-3.5 min-[901px]:grid-cols-3">
                <article className={dark}>
                  <p lang="ar" dir="rtl" className="m-0 text-right font-arabic text-[28px] leading-[1.9] text-[#fcd34d]">
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </p>
                  <div className="mt-2 font-semibold"><a href="https://qurancomplex.gov.sa" className="hover:underline underline-offset-2">KFGQPC Uthmanic Script HAFS</a></div>
                  <div className="text-[13px] text-[#d8cdb8]">King Fahd Glorious Quran Printing Complex</div>
                </article>
                <article className={card}>
                  <div className="text-[34px] font-semibold leading-[1.3] text-primary-900">Aa</div>
                  <div className="mt-2 font-semibold text-primary-900"><a href="https://fonts.google.com/specimen/Poppins" className="hover:underline underline-offset-2">Poppins</a></div>
                  <div className="text-[13px] text-[#5a625e]">Indian Type Foundry · SIL Open Font License</div>
                </article>
                <article className={card}>
                  <div className="font-site-accent text-[34px] italic leading-[1.3] text-gold-600">Aa</div>
                  <div className="mt-2 font-semibold text-primary-900"><a href="https://fonts.google.com/specimen/Fraunces" className="hover:underline underline-offset-2">Fraunces Italic</a></div>
                  <div className="text-[13px] text-[#5a625e]">{t.fraunces}</div>
                </article>
                <article className={dark}>
                  <GlyphAyah surah={1} ayah={1} text="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" className="text-right text-[28px] leading-[1.9]" />
                  <div className="mt-2 font-semibold"><a href="https://quran.com" className="hover:underline underline-offset-2">King Fahd Complex QPC v4 Tajweed page fonts (COLR)</a></div>
                  <div className="text-[13px] text-[#d8cdb8]">{t.tajNote}</div>
                </article>
                <article className={card}>
                  <div lang="ta" className="font-site-tamil text-[26px] leading-[1.5] text-primary-900">
                    ஒவ்வொரு <span className="font-site-tamil-accent">தருணத்திற்கும்</span>
                  </div>
                  <div className="mt-2 font-semibold text-primary-900"><a href="https://fonts.google.com/noto/specimen/Noto+Sans+Tamil" className="hover:underline underline-offset-2">Noto Sans Tamil</a> · ATM 032 Bold</div>
                  <div className="text-[13px] text-[#5a625e]">
                    {t.tamNote1}
                    <a href="https://oss.neechalkaran.com/tamilfonts/" className={A}>neechalkaran tamilfonts</a>
                    {t.tamNote2}
                  </div>
                </article>
                <article className={card}>
                  <div className="text-[30px] font-semibold leading-[1.4] text-primary-900">
                    <span lang="hi">आ</span> <span lang="bn">ক</span> <span lang="ml">മ</span>
                  </div>
                  <div className="mt-2 font-semibold text-primary-900"><a href="https://fonts.google.com/noto" className="hover:underline underline-offset-2">Noto fonts</a></div>
                  <div className="text-[13px] text-[#5a625e]">{t.noto}</div>
                </article>
                <article className={`${dark} min-[901px]:col-span-3`}>
                  <p lang="ar" dir="rtl" className="m-0 text-right text-[28px] leading-[2] text-white" style={{ fontFamily: "'IndoPak', serif" }}>
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ
                  </p>
                  <div className="mt-2 font-semibold"><a href="https://quranwbw.com" className="hover:underline underline-offset-2">AlQuran IndoPak (QuranWBW)</a></div>
                  <div className="text-[13px] text-[#d8cdb8]">{INDOPAK_CREDIT}</div>
                </article>
              </div>
            </section>

            <section id="tools" className="scroll-mt-[calc(var(--hdr)+24px)]">
              <Eyebrow tone="green">{t.eDesign}</Eyebrow>
              <h2 className={h2}>{t.hIcons}</h2>
              <div className="mt-5 grid grid-cols-1 gap-3.5 min-[701px]:grid-cols-2">
                <article className={card}>
                  <SiteIcon name="grid" className="h-7 w-7 text-primary-600" />
                  <div className="mt-2.5 font-semibold text-primary-900"><a href="https://hugeicons.com" className="hover:underline underline-offset-2">Hugeicons — free set</a></div>
                  <div className="text-[13px] text-[#5a625e]">MIT License</div>
                </article>
                <article className={card}>
                  <SiteIcon name="adzan" className="h-7 w-7 text-primary-600" />
                  <div className="mt-2.5 font-semibold text-primary-900">{t.prayer}</div>
                  <div className="text-[13px] text-[#5a625e]">
                    <a href="https://github.com/batoulapps/adhan-js" className={A}>adhan-js</a>
                    {" — "}
                    {t.prayerP}
                  </div>
                </article>
                <article className={card}>
                  <SiteIcon name="image" className="h-7 w-7 text-primary-600" />
                  <div className="mt-2.5 font-semibold text-primary-900">{t.scenes}</div>
                  <div className="text-[13px] text-[#5a625e]">{t.scenesP}</div>
                </article>
                <article className={card}>
                  <SiteIcon name="voice" className="h-7 w-7 text-primary-600" />
                  <div className="mt-2.5 font-semibold text-primary-900">{t.voice}</div>
                  <div className="text-[13px] text-[#5a625e]">{t.voiceP}</div>
                </article>
              </div>
            </section>

            <section id="fix" className="scroll-mt-[calc(var(--hdr)+24px)] rounded-[22px] bg-[#eef6f1] p-[clamp(22px,3vw,30px)]">
              <h2 className="m-0 text-[clamp(20px,2.4vw,24px)] font-semibold text-primary-900">{t.fixH}</h2>
              <p className="m-0 mt-2 text-[15px] leading-[1.7] text-[#2c322f]">
                {t.fixP1}
                <a href="mailto:huda.sarf@gmail.com" className={`${A} break-all`}>huda.sarf@gmail.com</a>
                {t.fixP2}
              </p>
            </section>
          </main>
        </div>
      </Wrap>
    </>
  );
}
