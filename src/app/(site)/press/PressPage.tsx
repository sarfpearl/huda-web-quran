"use client";

import Image from "next/image";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";

const MASTER = "/Huda_Logo_Master.png";

const COPY = {
  en: {
    eyebrow: "Press kit", h1a: "Writing about HuDa? ", h1b: "Start here.",
    lead: "Logos, colours, type, screenshots and a short description you can use.",
    dlAll: "Download the logo (PNG)", logoAlt: "HuDa logo", eBoiler: "Boilerplate", hAbout: "About HuDa",
    approve: "[OWNER TO APPROVE] ",
    boiler: "HuDa is a free Quran app for the web, with Android and iOS coming soon. It recites the Quran word by word with 51 reciters, shows the meaning in 47 languages, and reads the meaning aloud in Tamil and English after each ayah.",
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
    sh1: "Player with word-by-word highlight", sh2: "Meaning language picker", sh3: "Reading mode",
  },
  ta: {
    eyebrow: "செய்தியாளர் தொகுப்பு", h1a: "HuDa பற்றி எழுதுகிறீர்களா? ", h1b: "இங்கிருந்து தொடங்குங்கள்.",
    lead: "நீங்கள் பயன்படுத்தக்கூடிய லோகோக்கள், நிறங்கள், எழுத்துருக்கள், screenshots, ஒரு சிறு விளக்கம்.",
    dlAll: "லோகோவைப் பதிவிறக்கு (PNG)", logoAlt: "HuDa லோகோ", eBoiler: "சுருக்க விளக்கம்", hAbout: "HuDa பற்றி",
    approve: "[உரிமையாளர் ஒப்புதல் தேவை] ",
    boiler: "HuDa இணையத்துக்கான இலவச குர்ஆன் ஆப்; Android, iOS விரைவில். 51 காரிகளுடன் குர்ஆனை வார்த்தை வார்த்தையாக ஓதுகிறது, 47 மொழிகளில் பொருளைக் காட்டுகிறது, ஒவ்வொரு ஆயத்துக்குப் பிறகும் தமிழிலும் English-லும் பொருளை வாசித்துக் காட்டுகிறது.",
    nameL: "பெயர்: ", siteL: "தளம்: ", hLogo: "லோகோ கோப்புகள்",
    logoNote: "லோகோவைச் சுற்றி இடம் விடுங்கள்; அதை நீட்டவோ, நிறம் மாற்றவோ, effects சேர்க்கவோ வேண்டாம்.",
    hColour: "Brand நிறங்கள்", hType: "எழுத்துருக்கள்",
    typeP: "இவை மட்டுமே. English-க்கு Poppins (முக்கிய வார்த்தைகளுக்கு Fraunces italic), அரபிக்கு Uthmani அல்லது IndoPak, தமிழுக்கு Noto Sans Tamil (சிறப்பிக்கப்பட்ட சொற்களுக்கு ATM 032 Bold).",
    popT: "Poppins · Fraunces Italic", popD: "English: தலைப்புகள், இடைமுகம்; முக்கிய வார்த்தைகளுக்கு Fraunces italic",
    uthD: "குர்ஆன் உரை; player-ல் தஜ்வீத் வண்ணங்களுடன், ஓதப்படும் வார்த்தை தங்க நிறத்தில்",
    indoD: "வாசகர்கள் தேர்ந்தெடுக்கக்கூடிய இரண்டாவது குர்ஆன் எழுத்து",
    tamD: "எல்லா தமிழ் உரைக்கும் Noto Sans Tamil · சிறப்பிக்கப்பட்ட சொற்களுக்கு ATM 032 Bold",
    hShots: "Screenshots", pressH: "செய்தியாளர் கேள்விகள்", pressP: "மேற்கோள்கள், விவரங்கள், படங்கள் — உதவ மகிழ்ச்சி.",
    copied: "நகலெடுக்கப்பட்டது", copyText: "உரையை நகலெடு", download: "பதிவிறக்கு",
    onLight: "வெளிர் பின்னணியில்", onDark: "அடர் பின்னணியில்", onGold: "தங்கப் பின்னணியில்",
    sh1: "வார்த்தை வார்த்தையாக ஒளிரும் player", sh2: "பொருள் மொழித் தேர்வு", sh3: "வாசிப்பு முறை",
  },
};

// [name, hex, background, text colour, use]
const COLORS: [string, string, string, string, string][] = [
  ["Deep Forest", "#0F2E25", "#0f2e25", "#f5f1e8", "Hero, footer"],
  ["HuDa Green", "#1A5140", "#1a5140", "#f5f1e8", "Buttons, links"],
  ["Emerald", "#1F664C", "#1f664c", "#f5f1e8", "Accents, icons"],
  ["Gold", "#D9B871", "#d9b871", "#0f2e25", "Highlights, CTA"],
  ["Antique Gold", "#A97C33", "#a97c33", "#fbf9f4", "Labels, numbers"],
  ["Sand", "#FBF9F4", "#fbf9f4", "#0f2e25", "Page background"],
  ["Linen", "#F5F1E8", "#f5f1e8", "#0f2e25", "Soft panels"],
  ["Ink", "#141716", "#141716", "#f5f1e8", "Body text"],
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
    { title: t.onLight, bg: "bg-sand-50" },
    { title: t.onDark, bg: "bg-primary-900" },
    { title: t.onGold, bg: "bg-gold-400" },
  ];

  return (
    <>
      <SiteNav active="none" tone="light" />
      <section className="bg-primary-900 text-sand-50">
        <Wrap className="flex flex-col gap-[clamp(24px,4vw,48px)] pb-[clamp(40px,6vw,64px)] pt-[clamp(44px,6vw,72px)] min-[901px]:flex-row min-[901px]:items-center">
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
          <div className="order-1 grid aspect-square w-[clamp(120px,14vw,168px)] flex-none place-items-center rounded-[32px] border border-white/[.14] bg-white/[.06] min-[901px]:order-2">
            <Image src="/brand-logo-192.png" alt={t.logoAlt} width={192} height={192} className="h-auto w-[72%]" priority />
          </div>
        </Wrap>
      </section>

      <Wrap className={sec}>
        <div className="flex flex-col gap-8 min-[901px]:flex-row">
          <div className="min-w-0 min-[901px]:w-[280px] min-[901px]:flex-none">
            <Eyebrow>{t.eBoiler}</Eyebrow>
            <h2 className={h2}>{t.hAbout}</h2>
          </div>
          <div className="min-w-0 flex-1 rounded-[22px] border border-sand-200 bg-white p-[clamp(22px,3vw,32px)]">
            <p className="m-0 text-[16px] leading-[1.75] text-[#2c322f]">
              <span className="font-semibold text-gold-600">{t.approve}</span>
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
        <Eyebrow tone="green">Logo</Eyebrow>
        <h2 className={h2}>{t.hLogo}</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 min-[901px]:grid-cols-3">
          {logos.map((l) => (
            <article key={l.title} className="flex flex-col overflow-hidden rounded-[22px] border border-sand-200 bg-white">
              <div className={`grid h-[180px] place-items-center ${l.bg}`}>
                <Image src="/brand-logo-192.png" alt="" width={96} height={96} className="h-24 w-24" />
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
        <p className="m-0 mt-3.5 text-[13px] text-[#5a625e]">{t.logoNote}</p>
      </Wrap>

      <Wrap className={sec}>
        <Eyebrow tone="green">Colour</Eyebrow>
        <h2 className={h2}>{t.hColour}</h2>
        <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {COLORS.map(([n, hex, bg, fg, use]) => (
            <div
              key={n}
              className="flex min-h-[150px] flex-col justify-end rounded-[20px] p-[18px]"
              style={{ background: bg, color: fg, border: `1px solid ${bg === "#fbf9f4" || bg === "#f5f1e8" ? "#e9e2d3" : "transparent"}` }}
            >
              <span className="text-[16px] font-semibold">{n}</span>
              <span className="my-1.5 block h-0.5 w-[18px] bg-current opacity-60" />
              <span className="font-mono text-[12px] opacity-85">{hex}</span>
              <span className="mt-1 text-[12px] opacity-75">{use}</span>
            </div>
          ))}
        </div>
      </Wrap>

      <Wrap className={sec}>
        <Eyebrow tone="green">Type</Eyebrow>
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
        <Eyebrow tone="green">Screens</Eyebrow>
        <h2 className={h2}>{t.hShots}</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 min-[901px]:grid-cols-3">
          {[t.sh1, t.sh2, t.sh3].map((s) => (
            <figure key={s} className="m-0 overflow-hidden rounded-[22px] border border-sand-200 bg-white">
              <div className="grid aspect-[16/10] place-items-center bg-primary-900 p-3 text-center text-[13px] text-[#d8cdb8]">
                <span>[Screenshot — {s}]</span>
              </div>
              <figcaption className="px-4 py-3.5 text-[14px] font-medium text-primary-900">{s}</figcaption>
            </figure>
          ))}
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
