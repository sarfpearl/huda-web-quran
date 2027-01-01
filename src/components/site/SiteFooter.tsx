"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT } from "@/lib/data/reciterCounts";

const COPY = {
  en: {
    blurb: "Read. Listen. Reflect. A free Quran app for the web — Android and iOS coming soon, in shā’ Allāh.",
    tagline: "Guidance for every moment",
    facts: [["114", "Surahs"], [`${RECITER_COUNT}`, "Reciters"], ["47", "Languages"]],
    open: "Open HuDa Web",
    cols: [
      { h: "Quran", links: [["All Surahs", "/quran"], ["Surah Ya-Sin", "/surah/36/read"], ["Ayat al-Kursi", "/ayah/ayat-al-kursi"], ["Reciters", "/reciters"], ["Languages", "/languages"]] },
      { h: "HuDa", links: [["Web Quran", "/web"], ["Mobile app", "/mobile-app"], ["Features", "/features"], ["What's new", "/whats-new"], ["Press kit", "/press"]] },
      { h: "Help", links: [["Learn", "/learn"], ["FAQ", "/faq"], ["Contact", "/contact"], ["Support HuDa", "/support"]] },
      { h: "About", links: [["About us", "/about"], ["Blog", "/blog"], ["Credits", "/credits"], ["Privacy & Terms", "/legal"]] },
    ],
  },
  ta: {
    blurb: "ஓதுங்கள். கேளுங்கள். சிந்தியுங்கள். இணையத்துக்கான இலவச குர்ஆன் ஆப் — Android, iOS விரைவில், இன் ஷா அல்லாஹ்.",
    tagline: "ஒவ்வொரு தருணத்திற்கும் வழிகாட்டுதல்",
    facts: [["114", "சூராக்கள்"], [`${RECITER_COUNT}`, "காரிகள்"], ["47", "மொழிகள்"]],
    open: "HuDa Web-ஐத் திற",
    cols: [
      { h: "குர்ஆன்", links: [["எல்லா சூராக்களும்", "/quran"], ["சூரா யாஸீன்", "/surah/36/read"], ["ஆயத்துல் குர்ஸி", "/ayah/ayat-al-kursi"], ["காரிகள்", "/reciters"], ["மொழிகள்", "/languages"]] },
      { h: "HuDa", links: [["இணைய குர்ஆன்", "/web"], ["மொபைல் ஆப்", "/mobile-app"], ["வசதிகள்", "/features"], ["புதியவை", "/whats-new"], ["ஊடகத் தொகுப்பு", "/press"]] },
      { h: "உதவி", links: [["கற்க", "/learn"], ["கேள்விகள்", "/faq"], ["தொடர்பு", "/contact"], ["HuDa-வை ஆதரிக்க", "/support"]] },
      { h: "பற்றி", links: [["எங்களைப் பற்றி", "/about"], ["வலைப்பதிவு", "/blog"], ["நன்றி", "/credits"], ["தனியுரிமை & விதிமுறைகள்", "/legal"]] },
    ],
  },
};

export function SiteFooter() {
  const { lang } = useSiteLang();
  const t = COPY[lang];
  return (
    <footer className="w-full bg-[#081b16] pb-8 pt-14 font-sans text-sand-300">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-11 lg:flex-row lg:justify-between lg:gap-12">
          {/* Below desktop: brand text left, numbers + button right whenever both fit (they wrap under it only on narrow phones). Desktop: one column beside the links. */}
          <div className="flex flex-wrap items-end justify-between gap-x-10 lg:max-w-[320px] lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:gap-0">
           <div className="min-w-[250px] max-w-[380px] flex-[1_1_250px] lg:flex-none">
            <Link prefetch={false} href="/" className="inline-flex items-center gap-2.5 text-sand-50 no-underline">
              <Image src="/brand-logo-96.png" alt="" width={36} height={36} />
              <span className="text-lg font-semibold">HuDa</span>
            </Link>
            <p className="mt-3 text-[13px] leading-relaxed">{t.blurb}</p>
            <p className="mt-1.5 text-[13px] text-gold-300">{t.tagline}</p>
           </div>
           <div className="flex flex-col items-start">
            <dl className="mt-5 flex gap-6">
              {t.facts.map(([n, l]) => (
                <div key={l} className="flex flex-col-reverse">
                  <dt className="text-[11.5px] text-sand-300/80">{l}</dt>
                  <dd className="m-0 text-xl font-semibold text-sand-50">{n}</dd>
                </div>
              ))}
            </dl>
            <Link prefetch={false} href="/web-quran" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-gold-400/60 px-4 text-[13px] font-semibold text-gold-300 no-underline hover:bg-white/5 hover:text-gold-200">
              {t.open} →
            </Link>
           </div>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-4 gap-y-11 text-[13px] sm:grid-cols-4 sm:gap-8 lg:max-w-[640px] lg:flex-1">
            {t.cols.map((c) => (
              <div key={c.h} className="flex flex-col gap-1">
                <span className="mb-1.5 text-[12px] font-semibold uppercase tracking-[1.5px] text-gold-300">{c.h}</span>
                {c.links.map(([label, href]) => (
                  <Link prefetch={false} key={href} href={href} className="inline-flex min-h-10 items-center text-sand-300 no-underline hover:text-white">
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-2.5 border-t border-white/10 pt-5 text-[12px]">
          <span>© HuDa Guidance · hudaguidance.com</span>
          <a href="mailto:huda.sarf@gmail.com" className="text-sand-300">
            huda.sarf@gmail.com
          </a>
        </div>
      </div>
    </footer>
  );
}
