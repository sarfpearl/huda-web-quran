"use client";

import Image from "next/image";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { mediaUrl } from "@/lib/media";

const MASTER = "/Huda_Logo_Master.png";

const COPY = {
  en: {
    eyebrow: "Press kit", h1a: "Writing about HuDa? ", h1b: "Start here.",
    lead: "Logos, colours, type, screenshots and a short description you can use.",
    dlAll: "Download the logo (PNG)", logoAlt: "HuDa logo", eBoiler: "Boilerplate", hAbout: "About HuDa",
    aboutWhy: "A ready-made description of HuDa that writers can copy into an article as it is.",
    darkNote: "On dark backgrounds, add a soft gold glow behind the logo.",
    boiler: `HuDa is a free Quran app for the web, with Android and iOS coming soon, in shā’ Allāh. It has ${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} of them with word-by-word highlighting, shows the meaning in 47 languages, and reads the meaning aloud in Tamil, English, Hindi, Urdu, Bengali and Indonesian after each ayah.`,
    nameL: "Name: ", siteL: "Site: ", hLogo: "Logo files",
    logoNote: "Please keep space around the logo and don't stretch, recolour or add effects to it.",
    hColour: "Brand colours", hType: "Typography",
    typeP: "English in Poppins (Fraunces italic for accent words), Arabic in Uthmani or IndoPak, Tamil in Noto Sans Tamil (ATM 032 Bold for highlighted words).",
    popT: "Poppins · Fraunces Italic", popD: "English: headings, interface; Fraunces italic for accent words",
    uthD: "Quran text; in the player with Tajweed colours, recited word in gold",
    indoD: "The second Quran script readers can choose",
    tamD: "Noto Sans Tamil for all Tamil text (Google Fonts, OFL) · ATM 032 Bold for highlighted words",
    hShots: "Screenshots", pressH: "Press questions", pressP: "We're happy to help with quotes, details or images.",
    copied: "Copied", copyText: "Copy text", download: "Download",
    onLight: "On light", onDark: "On dark", onGold: "On gold",
    sh1: "Player with word-by-word highlight", sh2: "Meaning language picker", sh3: "Reading mode", sh4: "Reciter picker",
    eLogo: "Logo", eColour: "Colour", eType: "Type", eShots: "Screens",
    uses: ["Hero, footer", "Buttons, links", "Accents, icons", "Highlights, CTA", "Labels, numbers", "Page background", "Soft panels", "Body text"],
  },
  ta: {
    eyebrow: "செய்தியாளர் தொகுப்பு", h1a: "HuDa பற்றி எழுதுகிறீர்களா? ", h1b: "இங்கிருந்து தொடங்குங்கள்.",
    lead: "நீங்கள் பயன்படுத்தக்கூடிய லோகோக்கள், நிறங்கள், எழுத்துருக்கள், screenshots, ஒரு சிறு விளக்கம்.",
    dlAll: "லோகோவைப் பதிவிறக்கு (PNG)", logoAlt: "HuDa லோகோ", eBoiler: "சுருக்க விளக்கம்", hAbout: "HuDa பற்றி",
    aboutWhy: "கட்டுரை எழுதுபவர்கள் அப்படியே நகலெடுத்துப் பயன்படுத்தக்கூடிய, HuDa பற்றிய தயாரான சிறு விளக்கம்.",
    darkNote: "அடர் பின்னணியில் லோகோவுக்குப் பின்னால் மென்மையான தங்க ஒளி சேருங்கள்.",
    boiler: `HuDa இணையத்துக்கான இலவச குர்ஆன் ஆப்; Android, iOS விரைவில், இன் ஷா அல்லாஹ். ${RECITER_COUNT} காரிகளின் ஓதுதலைத் தருகிறது (அவர்களில் ${WORD_SYNC_RECITER_COUNT} பேருக்கு வார்த்தைக்கு வார்த்தை ஒளிர்வு), 47 மொழிகளில் பொருளைக் காட்டுகிறது, ஒவ்வொரு ஆயத்துக்குப் பிறகும் தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் ஆகிய மொழிகளில் பொருளை வாசித்துக் காட்டுகிறது.`,
    nameL: "பெயர்: ", siteL: "தளம்: ", hLogo: "லோகோ கோப்புகள்",
    logoNote: "லோகோவைச் சுற்றி இடம் விடுங்கள்; அதை நீட்டவோ, நிறம் மாற்றவோ, effects சேர்க்கவோ வேண்டாம்.",
    hColour: "Brand நிறங்கள்", hType: "எழுத்துருக்கள்",
    typeP: "English-க்கு Poppins (முக்கிய வார்த்தைகளுக்கு Fraunces italic), அரபிக்கு Uthmani அல்லது IndoPak, தமிழுக்கு Noto Sans Tamil (சிறப்பிக்கப்பட்ட சொற்களுக்கு ATM 032 Bold).",
    popT: "Poppins · Fraunces Italic", popD: "English: தலைப்புகள், இடைமுகம்; முக்கிய வார்த்தைகளுக்கு Fraunces italic",
    uthD: "குர்ஆன் உரை; player-ல் தஜ்வீத் வண்ணங்களுடன், ஓதப்படும் வார்த்தை தங்க நிறத்தில்",
    indoD: "வாசகர்கள் தேர்ந்தெடுக்கக்கூடிய இரண்டாவது குர்ஆன் எழுத்து",
    tamD: "எல்லா தமிழ் உரைக்கும் Noto Sans Tamil · சிறப்பிக்கப்பட்ட சொற்களுக்கு ATM 032 Bold",
    hShots: "Screenshots", pressH: "செய்தியாளர் கேள்விகள்", pressP: "மேற்கோள்கள், விவரங்கள், படங்கள் — உதவ மகிழ்ச்சி.",
    copied: "நகலெடுக்கப்பட்டது", copyText: "உரையை நகலெடு", download: "பதிவிறக்கு",
    onLight: "வெளிர் பின்னணியில்", onDark: "அடர் பின்னணியில்", onGold: "தங்கப் பின்னணியில்",
    sh1: "வார்த்தை வார்த்தையாக ஒளிரும் player", sh2: "பொருள் மொழித் தேர்வு", sh3: "வாசிப்பு முறை", sh4: "காரி தேர்வு",
    eLogo: "லோகோ", eColour: "நிறம்", eType: "எழுத்து", eShots: "திரைகள்",
    uses: ["முகப்புப் பகுதி, footer", "பொத்தான்கள், links", "சிறப்புக் கூறுகள், icons", "சிறப்பித்தல், CTA", "குறிச்சொற்கள், எண்கள்", "பக்கப் பின்னணி", "மென்மையான பகுதிகள்", "உரை"],
  },
};

// [name, hex, background, text colour]; use text is in COPY.uses
const COLORS: [string, string, string, string][] = [
  ["Deep Forest", "#0F2E25", "#0f2e25", "#f5f1e8"],
  ["HuDa Green", "#1A5140", "#1a5140", "#f5f1e8"],
  ["Emerald", "#1F664C", "#1f664c", "#f5f1e8"],
  ["Gold", "#D9B871", "#d9b871", "#0f2e25"],
  ["Antique Gold", "#A97C33", "#a97c33", "#fbf9f4"],
  ["Sand", "#FBF9F4", "#fbf9f4", "#0f2e25"],
  ["Linen", "#F5F1E8", "#f5f1e8", "#0f2e25"],
  ["Ink", "#141716", "#141716", "#f5f1e8"],
];

// [file, width, height] — the same screens the /web tour shows
const SHOTS: [string, number, number][] = [
  ["/web/tour-player.webp", 1280, 894],
  ["/web/tour-translation.webp", 1280, 971],
  ["/web/tour-reading.webp", 1280, 813],
  ["/web/tour-reciters.webp", 1280, 1095],
];

const h2 = "m-0 mt-2.5 text-[clamp(26px,3.6vw,36px)] font-semibold leading-[1.15] text-primary-900";
const sec = "pt-[clamp(48px,7vw,80px)]";

export function PressPage() {
  const t = useCopy(COPY);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(t.boiler);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the text stays selectable */
    }
  };

  const logos = [
    { title: t.onLight, bg: "bg-sand-50", tile: false },
    { title: t.onDark, bg: "bg-primary-900", tile: true },
    { title: t.onGold, bg: "bg-gold-400", tile: false },
  ];

  return (
    <>
      <SiteNav active="none" tone="light" />
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/068-al-qalam.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,46,37,.92)_0%,rgba(15,46,37,.78)_55%,rgba(15,46,37,.45)_100%)]" />
        <Wrap className="relative flex flex-col gap-[clamp(24px,4vw,48px)] pb-[clamp(40px,6vw,64px)] pt-[clamp(44px,6vw,72px)] min-[901px]:flex-row min-[901px]:items-center">
          <div className="order-2 min-w-0 flex-1 min-[901px]:order-1">
            <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
            <h1 className="m-0 mt-2.5 text-[clamp(34px,5vw,52px)] font-semibold leading-[1.12]">
              {t.h1a}
              <Accent className="text-gold-300">{t.h1b}</Accent>
            </h1>
            <p className="m-0 mt-3.5 max-w-[560px] text-[16px] leading-[1.7] text-[#d8cdb8]">{t.lead}</p>
            <a
              href={MASTER}
              download="HuDa-logo.png"
              className="mt-6 inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-gold-400 px-[22px] py-3.5 font-semibold text-primary-900 no-underline hover:bg-gold-300"
            >
              <SiteIcon name="download" className="h-[18px] w-[18px]" />
              {t.dlAll}
            </a>
          </div>
          <div className="order-1 grid aspect-square w-[clamp(120px,14vw,168px)] flex-none place-items-center rounded-[32px] border border-gold-400/30 bg-[radial-gradient(circle_at_50%_48%,rgba(217,184,113,.34)_0%,rgba(217,184,113,.12)_38%,rgba(15,46,37,0)_68%),linear-gradient(180deg,#0f2e25,#0f2e25)] shadow-[0_18px_40px_rgba(0,0,0,.45)] min-[901px]:order-2">
            <Image src={MASTER} alt={t.logoAlt} width={192} height={192} sizes="168px" className="h-auto w-[72%] [filter:drop-shadow(0_0_14px_rgba(217,184,113,.45))]" priority />
          </div>
        </Wrap>
      </section>

      <Wrap className={sec}>
        <div className="flex flex-col gap-8 min-[901px]:flex-row">
          <div className="min-w-0 min-[901px]:w-[280px] min-[901px]:flex-none">
            <Eyebrow>{t.eBoiler}</Eyebrow>
            <h2 className={h2}>{t.hAbout}</h2>
            <p className="m-0 mt-2.5 text-[14px] leading-[1.6] text-[#5a625e]">{t.aboutWhy}</p>
          </div>
          <div className="min-w-0 flex-1 rounded-[22px] border border-sand-200 bg-white p-[clamp(22px,3vw,32px)]">
            <p className="m-0 text-[16px] leading-[1.75] text-[#2c322f]">
              {t.boiler}
            </p>
            <div className="mt-[18px] flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={copy}
                aria-live="polite"
                className="min-h-11 cursor-pointer rounded-full border-0 bg-primary-700 px-[18px] py-[11px] text-[14px] font-semibold text-white hover:bg-primary-800"
              >
                {copied ? t.copied : t.copyText}
              </button>
              <span className="inline-flex flex-wrap items-center gap-x-1 text-[13px] text-[#5a625e]">
                {t.nameL}
                <b className="text-primary-900">HuDa</b>
                <span aria-hidden> · </span>
                {t.siteL}
                <b className="text-primary-900">hudaguidance.com</b>
              </span>
            </div>
          </div>
        </div>
      </Wrap>

      <Wrap className={sec}>
        <Eyebrow tone="green">{t.eLogo}</Eyebrow>
        <h2 className={h2}>{t.hLogo}</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 min-[901px]:grid-cols-3">
          {logos.map((l) => (
            <article key={l.title} className="flex flex-col overflow-hidden rounded-[22px] border border-sand-200 bg-white">
              <div className={`grid h-[180px] place-items-center ${l.bg}`}>
                {l.tile ? (
                  <span className="grid h-[150px] w-[150px] place-items-center rounded-full bg-[radial-gradient(circle_at_50%_48%,rgba(217,184,113,.34)_0%,rgba(217,184,113,.12)_38%,rgba(15,46,37,0)_68%)]">
                    <Image src={MASTER} alt="" width={96} height={96} sizes="96px" className="h-24 w-24 [filter:drop-shadow(0_0_14px_rgba(217,184,113,.45))]" />
                  </span>
                ) : (
                  <Image src={MASTER} alt="" width={96} height={96} sizes="96px" className="h-24 w-24" />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2.5 px-[18px] py-4">
                <span>
                  <span className="block font-semibold text-primary-900">{l.title}</span>
                  <span className="text-[12px] text-[#5a625e]">PNG · 4096 × 4096</span>
                </span>
                <a
                  href={MASTER}
                  download="HuDa-logo.png"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#d8cdb8] px-3.5 py-2 text-[13px] font-semibold text-primary-900 no-underline hover:bg-sand-100"
                >
                  <SiteIcon name="download" className="h-3.5 w-3.5" />
                  {t.download}
                </a>
              </div>
            </article>
          ))}
        </div>
        <p className="m-0 mt-3.5 text-[13px] text-[#5a625e]">{t.logoNote} {t.darkNote}</p>
      </Wrap>

      <Wrap className={sec}>
        <Eyebrow tone="green">{t.eColour}</Eyebrow>
        <h2 className={h2}>{t.hColour}</h2>
        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {COLORS.map(([n, hex, bg, fg], i) => (
            <div
              key={n}
              className="flex min-h-[150px] flex-col justify-end rounded-[20px] p-[18px]"
              style={{ background: bg, color: fg, border: `1px solid ${bg === "#fbf9f4" || bg === "#f5f1e8" ? "#e9e2d3" : "transparent"}` }}
            >
              <span className="text-[16px] font-semibold">{n}</span>
              <span className="my-1.5 block h-0.5 w-[18px] bg-current opacity-60" />
              <span className="font-mono text-[12px] opacity-85">{hex}</span>
              <span className="mt-1 text-[12px] opacity-75">{t.uses[i]}</span>
            </div>
          ))}
        </div>
      </Wrap>

      <Wrap className={sec}>
        <Eyebrow tone="green">{t.eType}</Eyebrow>
        <h2 className={h2}>{t.hType}</h2>
        <p className="m-0 mt-2.5 max-w-[640px] text-[15px] leading-[1.6] text-[#5a625e]">{t.typeP}</p>
        <div className="mt-6 grid grid-cols-1 gap-3.5 min-[901px]:grid-cols-2">
          <article className="flex flex-col gap-1.5 rounded-[20px] border border-sand-200 bg-white p-6">
            <div className="text-[40px] font-semibold leading-[1.2] text-primary-900">
              Aa <span className="font-site-accent italic text-gold-600">Aa</span>
            </div>
            <div className="mt-1.5 font-semibold text-primary-900">{t.popT}</div>
            <div className="text-[13px] text-[#5a625e]">{t.popD}</div>
          </article>
          <article className="flex flex-col gap-1.5 rounded-[20px] bg-primary-900 p-6 text-sand-100">
            <GlyphAyah surah={1} ayah={1} text="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" active={0} className="text-right text-[clamp(26px,3vw,32px)] leading-[1.9]" />
            <div className="font-semibold">Uthmani · KFGQPC Hafs</div>
            <div className="text-[13px] text-[#d8cdb8]">{t.uthD}</div>
          </article>
          <article className="flex flex-col gap-1.5 rounded-[20px] bg-primary-900 p-6 text-sand-100">
            <p lang="ar" dir="rtl" className="m-0 text-right text-[clamp(26px,3vw,32px)] leading-[2] text-white" style={{ fontFamily: "'IndoPak', serif" }}>
              بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ
            </p>
            <div className="font-semibold">IndoPak · Nastaleeq</div>
            <div className="text-[13px] text-[#d8cdb8]">{t.indoD}</div>
          </article>
          <article className="flex flex-col gap-1.5 rounded-[20px] border border-sand-200 bg-white p-6">
            <div lang="ta" className="font-site-tamil text-[clamp(22px,2.6vw,28px)] leading-[1.5] text-primary-900">
              ஒவ்வொரு தருணத்திற்கும் <span className="rounded-[.2em] bg-gold-400 px-[.25em] font-site-tamil-accent">வழிகாட்டுதல்</span>
            </div>
            <div className="font-semibold text-primary-900">Noto Sans Tamil · ATM 032 Bold</div>
            <div className="text-[13px] text-[#5a625e]">{t.tamD}</div>
          </article>
        </div>
      </Wrap>

      <Wrap className={sec}>
        <Eyebrow tone="green">{t.eShots}</Eyebrow>
        <h2 className={h2}>{t.hShots}</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SHOTS.map(([src, w, h], i) => {
            const s = [t.sh1, t.sh2, t.sh3, t.sh4][i];
            return (
              <figure key={src} className="m-0 flex flex-col overflow-hidden rounded-[22px] border border-sand-200 bg-white">
                <div className="aspect-[4/3] overflow-hidden">
                  <Image src={src} alt={s} width={w} height={h} sizes="(min-width: 640px) 50vw, 100vw" className="h-full w-full object-cover" />
                </div>
                <figcaption className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3">
                  <span className="text-[14px] font-medium text-primary-900">{s}</span>
                  <a
                    href={src}
                    download={`HuDa-${src.split("/").pop()}`}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#d8cdb8] px-3.5 py-2 text-[13px] font-semibold text-primary-900 no-underline hover:bg-sand-100"
                  >
                    <SiteIcon name="download" className="h-3.5 w-3.5" />
                    {t.download}
                  </a>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </Wrap>

      <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(48px,7vw,80px)]">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-[24px] bg-sand-100 p-[clamp(24px,4vw,40px)]">
          <div className="min-w-0">
            <h2 className="m-0 text-[clamp(22px,2.8vw,28px)] font-semibold text-primary-900">{t.pressH}</h2>
            <p className="m-0 mt-1.5 text-[15px] text-[#5a625e]">{t.pressP}</p>
          </div>
          <a
            href="mailto:huda.sarf@gmail.com"
            className="inline-flex min-h-12 items-center break-all rounded-full bg-primary-700 px-[22px] py-[13px] font-semibold text-white no-underline hover:bg-primary-800"
          >
            huda.sarf@gmail.com
          </a>
        </div>
      </Wrap>
    </>
  );
}
