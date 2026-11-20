"use client";

import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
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
    tamNote: "Noto Sans Tamil (Google, SIL Open Font License) — Tamil text · ATM 032 Bold (Bharathi Puthakalayam, Creative Commons, via neechalkaran tamilfonts) — highlighted Tamil words",
    fraunces: "Undercase Type · SIL Open Font License — the italic accent words in English headings",
    eDesign: "Design", hIcons: "Icons and images", scenes: "Background scenes and artwork",
    scenesP: "[OWNER TO CONFIRM — sources and licences of the background videos and artwork.]",
    fixH: "Missing someone, or a credit is wrong?", fixP1: "Write to ", fixP2: " and we will correct it.",
    tTr: "Translations", tRec: "Reciters", tFonts: "Fonts", tIcons: "Icons and images", tFix: "Report a credit",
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
    tamNote: "Noto Sans Tamil (Google, SIL OFL) — தமிழ் உரைக்கு · ATM 032 Bold (பாரதி புத்தகாலயம், Creative Commons, neechalkaran tamilfonts வழியாக) — சிறப்பிக்கப்பட்ட சொற்களுக்கு",
    fraunces: "Undercase Type · SIL Open Font License — ஆங்கிலத் தலைப்புகளில் சாய்வான சிறப்புச் சொற்களுக்கு",
    eDesign: "வடிவமைப்பு", hIcons: "Icons & படங்கள்", scenes: "பின்னணிக் காட்சிகள் & ஓவியங்கள்",
    scenesP: "[உரிமையாளர் உறுதிப்படுத்த வேண்டும் — பின்னணி வீடியோக்கள், ஓவியங்களின் மூலங்கள், உரிமங்கள்.]",
    fixH: "யாரையாவது விட்டுவிட்டோமா, அல்லது நன்றிக் குறிப்பு தவறா?", fixP1: "எழுதுங்கள்: ", fixP2: " — சரிசெய்வோம்.",
    tTr: "மொழிபெயர்ப்புகள்", tRec: "காரிகள்", tFonts: "எழுத்துருக்கள்", tIcons: "Icons & படங்கள்", tFix: "நன்றிக் குறிப்பைத் தெரிவி",
  },
};

const INDOPAK_CREDIT =
  "AlQuran IndoPak font by QuranWBW (Ayman Siddiqui), used with permission · © Al Qalam © Ghandhara © KFGQPC © Ayman Siddiqui · Credits: Abdul Majeed Khan, Arif Karim, Shakir-ul-Qadree, Jawad · IndoPak Quran text: QuranWBW, via Quran.com";

const RECITERS = ["Abdul Basit Abdul Samad", "Abdul Rahman Al-Sudais", "Abdul Rashid Sufi", "Abdulaziz Az-Zahrani", "Abdullah Al-Juhani", "Abdullah Al-Khalaf", "Abdullah Al-Mousa", "Abdullah Basfar", "Abdulrahman Al-Ossi", "Abu Bakr Al-Shatri", "Adel Rayan", "Ahmad Al-Nufais", "Ahmed Al-Ajmi", "Al-Zain Mohamed Ahmed", "Ali Al-Hudhaifi", "Ali Jaber", "Bandar Balila", "Fares Abbad", "Ghassan Al-Shorbaji", "Hassan Mohamed Saleh", "Hatem Fareed", "Hazaa Al-Balushi", "Ibrahim Al-Akhdar", "Idris Abkar", "Khalid Al-Jalil", "Khalifa Al-Tunaiji", "Maher Al-Muaiqly", "Mahmoud Ali Al-Banna", "Mahmoud Khalil Al-Hosary", "Mansour Al-Salmi", "Mishari Al-Afasy", "Mohamed Al-Luhaydan", "Mohamed Ayoub", "Mohamed Hadi Toure", "Mohamed Refaat", "Mohammad Al-Tablawi", "Mohammed Al-Barrak", "Muhammad Al-Muhaisni", "Muhammad Jibril", "Nasser Al-Qatami", "Noreen Mohamed Siddiq", "Omar Hisham Al-Arabi", "Peshawa Al-Kurdi", "Raad Al-Kurdi", "Saad Al-Ghamdi", "Salah Bukhatir", "Saud Al-Shuraim", "Siddiq Al-Minshawi", "Wadih Al-Yamani", "Yasin Al-Jazairi", "Yasser Al-Dosari"];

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
  const h2 = "m-0 mt-2.5 text-[clamp(26px,3.6vw,36px)] font-semibold leading-[1.15] text-primary-900";
  const p = "m-0 mt-2.5 text-[15px] leading-[1.7] text-[#5a625e]";

  return (
    <>
      <SiteNav active="none" tone="light" />
      <section className="border-b border-sand-200 bg-sand-100">
        <Wrap className="pb-[clamp(36px,5vw,52px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-2.5 max-w-[820px] text-[clamp(34px,5vw,52px)] font-semibold leading-[1.12] text-primary-900">
            {t.h1a}
            <Accent className="text-gold-600">{t.h1b}</Accent>
          </h1>
          <p className="m-0 mt-3.5 max-w-[660px] text-[16px] leading-[1.7] text-[#5a625e]">{t.lead}</p>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(36px,5vw,56px)]">
        <div className="flex flex-col items-start gap-10 min-[901px]:flex-row">
          <nav
            aria-label={t.onPage}
            className="flex w-full flex-row flex-wrap gap-1 self-stretch rounded-[20px] border border-sand-200 bg-white p-3 min-[901px]:sticky min-[901px]:top-5 min-[901px]:w-[240px] min-[901px]:flex-none min-[901px]:flex-col min-[901px]:gap-0 min-[901px]:self-start"
          >
            {toc.map(([label, href]) => (
              <a
                key={href}
                href={href}
                className="flex min-h-11 items-center rounded-xl bg-sand-100 px-3 text-[14px] text-[#2c322f] no-underline hover:bg-sand-200 min-[901px]:bg-transparent min-[901px]:hover:bg-sand-100"
              >
                {label}
              </a>
            ))}
          </nav>

          <main className="flex min-w-0 flex-1 flex-col gap-[clamp(44px,6vw,64px)]">
            <section id="translations" className="scroll-mt-6">
              <Eyebrow tone="green">{t.eMeaning}</Eyebrow>
              <h2 className={h2}>{t.hTr}</h2>
              <p className={p}>
                {t.trP}
                <a href="https://quranenc.com" className={A}>QuranEnc</a>
                {t.trRowwad}
                <a href="https://quran.com" className={A}>Quran.com</a>
                {t.trAnd}
                <a href="https://tanzil.net/trans/" className={A}>Tanzil</a>.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-3">
                {TR.map((r) => (
                  <div key={r.id} className="flex min-w-0 flex-col gap-0.5 rounded-[14px] border border-sand-200 bg-white px-3 py-2.5 sm:px-3.5 sm:py-3">
                    <span className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span lang={r.id} dir="auto" className="min-w-0 truncate text-[15px] font-semibold text-primary-900" style={r.font ? { fontFamily: r.font } : undefined}>
                        {r.label}
                      </span>
                      <span className={`flex-none rounded-full px-2 py-[3px] text-[10px] font-semibold ${SRC_STYLE[r.src]}`}>{r.src}</span>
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

            <section id="reciters" className="scroll-mt-6">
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

            <section id="type" className="scroll-mt-6">
              <Eyebrow tone="green">{t.eType}</Eyebrow>
              <h2 className={h2}>{t.hFonts}</h2>
              <div className="mt-5 grid grid-cols-1 gap-3.5 min-[901px]:grid-cols-3">
                <article className={dark}>
                  <p lang="ar" dir="rtl" className="m-0 text-right font-arabic text-[34px] leading-[1.6] text-[#fcd34d]">
                    بِسْمِ ٱللَّهِ
                  </p>
                  <div className="mt-2 font-semibold">KFGQPC Uthmanic Script HAFS</div>
                  <div className="text-[13px] text-[#d8cdb8]">King Fahd Glorious Quran Printing Complex</div>
                </article>
                <article className={card}>
                  <div className="text-[34px] font-semibold leading-[1.3] text-primary-900">Aa</div>
                  <div className="mt-2 font-semibold text-primary-900">Poppins</div>
                  <div className="text-[13px] text-[#5a625e]">Indian Type Foundry · SIL Open Font License</div>
                </article>
                <article className={card}>
                  <div className="font-site-accent text-[34px] italic leading-[1.3] text-gold-600">Aa</div>
                  <div className="mt-2 font-semibold text-primary-900">Fraunces Italic</div>
                  <div className="text-[13px] text-[#5a625e]">{t.fraunces}</div>
                </article>
                <article className={dark}>
                  <GlyphAyah surah={1} ayah={1} text="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" active={0} className="text-right text-[28px] leading-[1.9]" />
                  <div className="mt-2 font-semibold">King Fahd Complex QPC v4 Tajweed page fonts (COLR)</div>
                  <div className="text-[13px] text-[#d8cdb8]">{t.tajNote}</div>
                </article>
                <article className={card}>
                  <div lang="ta" className="font-site-tamil text-[26px] leading-[1.5] text-primary-900">
                    ஒவ்வொரு <span className="font-site-tamil-accent">தருணத்திற்கும்</span>
                  </div>
                  <div className="mt-2 font-semibold text-primary-900">Noto Sans Tamil · ATM 032 Bold</div>
                  <div className="text-[13px] text-[#5a625e]">{t.tamNote}</div>
                </article>
                <article className={card}>
                  <div className="text-[30px] font-semibold leading-[1.4] text-primary-900">
                    <span lang="hi">आ</span> <span lang="bn">ক</span> <span lang="ml">മ</span>
                  </div>
                  <div className="mt-2 font-semibold text-primary-900">Noto fonts</div>
                  <div className="text-[13px] text-[#5a625e]">{t.noto}</div>
                </article>
                <article className={`${dark} min-[901px]:col-span-3`}>
                  <p lang="ar" dir="rtl" className="m-0 text-right text-[28px] leading-[2] text-white" style={{ fontFamily: "'IndoPak', serif" }}>
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ
                  </p>
                  <div className="mt-2 font-semibold">AlQuran IndoPak (QuranWBW)</div>
                  <div className="text-[13px] text-[#d8cdb8]">{INDOPAK_CREDIT}</div>
                </article>
              </div>
            </section>

            <section id="tools" className="scroll-mt-6">
              <Eyebrow tone="green">{t.eDesign}</Eyebrow>
              <h2 className={h2}>{t.hIcons}</h2>
              <div className="mt-5 grid grid-cols-1 gap-3.5 min-[901px]:grid-cols-3">
                <article className={card}>
                  <SiteIcon name="grid" className="h-7 w-7 text-primary-600" />
                  <div className="mt-2.5 font-semibold text-primary-900">Hugeicons — free set</div>
                  <div className="text-[13px] text-[#5a625e]">MIT License</div>
                </article>
                <article className={`${card} min-[901px]:col-span-2`}>
                  <SiteIcon name="image" className="h-7 w-7 text-primary-600" />
                  <div className="mt-2.5 font-semibold text-primary-900">{t.scenes}</div>
                  <div className="text-[13px] text-[#5a625e]">{t.scenesP}</div>
                </article>
              </div>
            </section>

            <section id="fix" className="scroll-mt-6 rounded-[22px] bg-[#eef6f1] p-[clamp(22px,3vw,30px)]">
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
