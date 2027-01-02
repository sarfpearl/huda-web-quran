"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, ButtonLink, Eyebrow, H2, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { qrMatrix } from "@/lib/qr";
import { SUPPORT_KOFI_URL, SUPPORT_UPI_ID, UPI_AMOUNTS, kofiConfigured, upiConfigured, upiLink } from "@/lib/support";

const COPY = {
  en: {
    eyebrow: "Support HuDa", h1a: "Help keep HuDa ", h1b: "free for everyone",
    lead: "HuDa has no paywall. If it has helped you, you can help it reach the next person — with a gift, a share, or a dua.",
    giveUpi: "Give with UPI", otherWays: "Other ways to help",
    whereEy: "Where it goes", whereH: "What it takes to keep HuDa running",
    upiTag: "India · UPI", upiH: "Give with any UPI app",
    upiP: "Scan the code with Google Pay, PhonePe, Paytm or your bank app, or copy the UPI ID. Any amount helps.",
    amount: "Amount", yourChoice: "Your choice", payApp: "Pay with a UPI app", upiId: "UPI ID", notSet: "Not set up yet",
    noFee: "Straight to the bank account, no fee.", scan: "Scan with any UPI app",
    kofiTag: "Outside India · coming soon", kofiP: "A way to give by card from anywhere is on its way, in shā’ Allāh.", soon: "Coming soon", kofiGo: "Give on Ko-fi",
    noMoney: "No money needed", otherH: "Other ways to help",
    giftH: "How your gift is used",
    giftP: "Every gift goes to the costs above — hosting, media storage and new meaning audio — and nothing else. HuDa stays free and ad-free either way, and giving never unlocks anything.",
    copied: "Copied", copyUpi: "Copy UPI ID",
    why: [
      ["computer", "Hosting the site", "Keeping hudaguidance.com fast and online, day and night."],
      ["wave", "Audio and media", "Storing and serving the recitations, meaning audio and background scenes."],
      ["globe", "New languages", "Preparing the spoken meaning in more languages, one at a time, in shā’ Allāh."],
    ],
    ways: [
      ["share", "Share HuDa", "Send a Surah or an ayah to family and friends — the link opens right on it.", "Copy the HuDa link\u00a0→", "copy"],
      ["flag", "Report a mistake", "Spotted a wrong word, a timing slip or a broken page? Tell us and we will fix it.", "Write to us\u00a0→", "/contact"],
      ["heart", "Make a dua", "Remember the people who make and use HuDa in your prayers.", "Read a dua from the Quran\u00a0→", "/ayah/dua-of-yunus"],
    ],
    linkCopied: "Link copied ✓",
  },
  ta: {
    eyebrow: "HuDa-வுக்கு ஆதரவு", h1a: "HuDa-வை ", h1b: "அனைவருக்கும் இலவசமாக வைத்திருக்க உதவுங்கள்",
    lead: "HuDa-வில் கட்டணச் சுவர் இல்லை. அது உங்களுக்கு உதவியிருந்தால், அடுத்தவரை அது சென்றடைய நீங்கள் உதவலாம் — ஒரு நன்கொடை, ஒரு பகிர்வு, அல்லது ஒரு துஆ மூலம்.",
    giveUpi: "UPI மூலம் வழங்குங்கள்", otherWays: "உதவ வேறு வழிகள்",
    whereEy: "எதற்குச் செல்கிறது", whereH: "HuDa இயங்க என்ன தேவை",
    upiTag: "இந்தியா · UPI", upiH: "எந்த UPI ஆப்பிலும் வழங்கலாம்",
    upiP: "Google Pay, PhonePe, Paytm அல்லது உங்கள் வங்கி ஆப்பில் QR-ஐ ஸ்கேன் செய்யுங்கள், அல்லது UPI ID-ஐ நகலெடுங்கள். எந்தத் தொகையும் உதவும்.",
    amount: "தொகை", yourChoice: "உங்கள் விருப்பம்", payApp: "UPI ஆப்பில் செலுத்து", upiId: "UPI ID", notSet: "இன்னும் அமைக்கப்படவில்லை",
    noFee: "நேரடியாக வங்கிக் கணக்கிற்கு, கட்டணம் இல்லை.", scan: "எந்த UPI ஆப்பிலும் ஸ்கேன் செய்யுங்கள்",
    kofiTag: "இந்தியாவுக்கு வெளியே · விரைவில்", kofiP: "எங்கிருந்தும் கார்டு மூலம் வழங்கும் வசதி விரைவில் வரும், இன் ஷா அல்லாஹ்.", soon: "விரைவில்", kofiGo: "Ko-fi-ல் வழங்குங்கள்",
    noMoney: "பணம் தேவையில்லை", otherH: "உதவ வேறு வழிகள்",
    giftH: "உங்கள் நன்கொடை எப்படிப் பயன்படுகிறது",
    giftP: "ஒவ்வொரு நன்கொடையும் மேலே உள்ள செலவுகளுக்கே — hosting, media சேமிப்பு, புதிய பொருள் ஒலி — வேறு எதற்கும் இல்லை. எப்படியிருந்தாலும் HuDa இலவசமாகவும் விளம்பரமின்றியும் இருக்கும்; நன்கொடை எதையும் கூடுதலாகத் திறக்காது.",
    copied: "நகலெடுக்கப்பட்டது", copyUpi: "UPI ID-ஐ நகலெடு",
    why: [
      ["computer", "தளத்தை இயக்குவது", "hudaguidance.com-ஐ இரவு பகலாக வேகமாகவும் தொடர்ந்தும் இயங்க வைப்பது."],
      ["wave", "ஒலி & மீடியா", "ஓதல்கள், பொருள் ஒலி, பின்னணிக் காட்சிகளைச் சேமித்து வழங்குவது."],
      ["globe", "புதிய மொழிகள்", "மேலும் பல மொழிகளில் பொருள் ஒலியை ஒவ்வொன்றாகத் தயாரிப்பது."],
    ],
    ways: [
      ["share", "HuDa-வைப் பகிருங்கள்", "ஒரு சூராவையோ ஆயத்தையோ குடும்பத்தினருக்கும் நண்பர்களுக்கும் அனுப்புங்கள் — இணைப்பு நேரடியாக அங்கேயே திறக்கும்.", "HuDa இணைப்பை நகலெடு\u00a0→", "copy"],
      ["flag", "பிழையைத் தெரிவியுங்கள்", "தவறான வார்த்தை, நேரப் பிழை அல்லது வேலை செய்யாத பக்கத்தைப் பார்த்தீர்களா? சொல்லுங்கள், சரிசெய்வோம்.", "எங்களுக்கு எழுதுங்கள்\u00a0→", "/contact"],
      ["heart", "துஆ செய்யுங்கள்", "HuDa-வை உருவாக்குபவர்களையும் பயன்படுத்துபவர்களையும் உங்கள் துஆக்களில் நினைவுகூருங்கள்.", "குர்ஆனிலிருந்து ஒரு துஆவைப் படியுங்கள்\u00a0→", "/ayah/dua-of-yunus"],
    ],
    linkCopied: "இணைப்பு நகலெடுக்கப்பட்டது ✓",
  },
};

function QrCode({ text }: { text: string }) {
  const path = useMemo(() => {
    const m = qrMatrix(text);
    let d = "";
    m.forEach((row, y) => row.forEach((dark, x) => dark && (d += `M${x + 4} ${y + 4}h1v1h-1z`)));
    return { d, size: m.length + 8 };
  }, [text]);
  return (
    <svg viewBox={`0 0 ${path.size} ${path.size}`} className="h-full w-full" shapeRendering="crispEdges" role="img" aria-label="UPI QR">
      <rect width={path.size} height={path.size} fill="#fbf9f4" />
      <path d={path.d} fill="#0e100f" />
    </svg>
  );
}

export function SupportPage() {
  const t = useCopy(COPY);
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [amount, setAmount] = useState<number | null>(null);
  const [handheld, setHandheld] = useState(false);
  const upiReady = upiConfigured();
  const kofiReady = kofiConfigured();
  const link = upiReady ? upiLink(amount ?? undefined) : "";

  useEffect(() => {
    const ua = navigator.userAgent;
    setHandheld(/Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1));
  }, []);

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_UPI_ID);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };
  const ta = useTamilClass();
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText("https://www.hudaguidance.com");
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className={ta}>
      <SiteNav active="none" tone="light" />

      {/* Hero */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/057-al-hadid.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-80" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.55),rgba(15,46,37,.85))]" />
        <Wrap className="relative py-[clamp(48px,7vw,84px)] text-center">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="mx-auto mt-3.5 max-w-[820px] text-[clamp(34px,5.4vw,56px)] font-semibold leading-[1.12] tracking-[-.5px]">
            {t.h1a}
            <Accent className="text-gold-300">{t.h1b}</Accent>
          </h1>
          <p className="mx-auto mt-[18px] max-w-[620px] text-[clamp(15px,1.6vw,18px)] leading-[1.65] text-sand-200">{t.lead}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href="#give" tone="gold">{t.giveUpi}</ButtonLink>
            <ButtonLink href="#other" tone="ghostDark">{t.otherWays}</ButtonLink>
          </div>
        </Wrap>
      </section>

      {/* Why it costs */}
      <Wrap className="pt-[clamp(56px,8vw,96px)]">
        <Eyebrow className="text-center">{t.whereEy}</Eyebrow>
        <H2 className="mx-auto max-w-[720px] text-center">{t.whereH}</H2>
        <div className="mt-9 grid grid-cols-1 gap-4 min-[901px]:grid-cols-3">
          {t.why.map(([icon, h, b]) => (
            <article key={h} className="rounded-[22px] border border-sand-200 bg-white p-[26px]">
              <div className="grid h-12 w-12 place-items-center rounded-[14px] bg-primary-50 text-primary-700">
                <SiteIcon name={icon} size={24} />
              </div>
              <h3 className="mb-1.5 mt-4 text-lg font-semibold text-primary-900">{h}</h3>
              <p className="m-0 text-sm leading-[1.65] text-[#5a625e]">{b}</p>
            </article>
          ))}
        </div>
      </Wrap>

      {/* Give */}
      <Wrap className="pt-[clamp(56px,8vw,96px)]">
        <div id="give" className="scroll-mt-[128px] flex flex-col gap-6 min-[901px]:flex-row">
          <article className="flex min-w-0 flex-1 flex-wrap items-center gap-7 rounded-[26px] bg-primary-900 p-[26px_20px] text-sand-100 sm:p-10">
            <div className="min-w-0 flex-[1_1_260px]">
              <span className="inline-flex rounded-full bg-primary-500 px-3 py-1.5 text-[12px] font-semibold text-white">{t.upiTag}</span>
              <h2 className="mb-2 mt-4 text-[clamp(24px,3vw,30px)] font-semibold text-sand-50">{t.upiH}</h2>
              <p className="m-0 text-[15px] leading-[1.7] text-sand-300">{t.upiP}</p>

              <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-[.14em] text-sand-300/70">{t.amount}</p>
              <div className="flex flex-wrap gap-1.5">
                {[null, ...UPI_AMOUNTS].map((a) => (
                  <button
                    key={a ?? "any"}
                    type="button"
                    aria-pressed={amount === a}
                    onClick={() => setAmount(a)}
                    className={`min-h-10 rounded-full border px-3.5 text-[13px] tabular-nums ${amount === a ? "border-gold-300/70 bg-gold-300/15 text-gold-300" : "border-white/15 bg-white/[0.04] text-sand-200 hover:bg-white/10"}`}
                  >
                    {a === null ? t.yourChoice : `₹${a}`}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span dir="ltr" className="rounded-xl border border-dashed border-white/35 bg-white/[0.08] px-4 py-3 font-mono text-[15px]">
                  {upiReady ? SUPPORT_UPI_ID : t.notSet}
                </span>
                <button
                  type="button"
                  onClick={copyUpi}
                  disabled={!upiReady}
                  className="min-h-[46px] rounded-full bg-gold-400 px-[18px] text-sm font-semibold text-primary-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copied ? t.copied : t.copyUpi}
                </button>
              </div>
              {handheld && upiReady && (
                <a href={link} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-gold-300 px-5 text-sm font-bold text-primary-900 no-underline">
                  <SiteIcon name="gift" size={18} />
                  {t.payApp}
                </a>
              )}
              <p className="mt-3.5 text-[12px] text-primary-200">{t.noFee}</p>
            </div>
            <div className="mx-auto aspect-square w-full max-w-[220px] flex-none overflow-hidden rounded-[20px] border-[6px] border-gold-400 bg-sand-50 min-[641px]:w-[200px]">
              {upiReady ? (
                <QrCode text={link} />
              ) : (
                <div role="img" aria-label="UPI QR" className="grid h-full w-full place-items-center p-4 text-center text-[12px] text-[#5a625e]">
                  [UPI QR] · {t.notSet}
                </div>
              )}
            </div>
            {upiReady && <p className="sr-only">{t.scan}</p>}
          </article>

          <article className="flex min-w-0 flex-col rounded-[26px] border border-sand-200 bg-white p-[26px_20px] sm:p-10 min-[901px]:flex-[0_1_380px]">
            <span className="inline-flex self-start rounded-full bg-sand-100 px-3 py-1.5 text-[12px] font-semibold text-gold-600">{t.kofiTag}</span>
            <h2 className="mb-2 mt-4 text-[clamp(24px,3vw,30px)] font-semibold text-primary-900">Ko-fi</h2>
            <p className="m-0 text-[15px] leading-[1.7] text-[#5a625e]">{t.kofiP}</p>
            <div className="mt-auto pt-6">
              {kofiReady ? (
                <a href={SUPPORT_KOFI_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-primary-700 px-5 text-sm font-semibold text-white no-underline">
                  <SiteIcon name="coffee" size={18} />
                  {t.kofiGo}
                </a>
              ) : (
                <span aria-disabled="true" className="inline-flex min-h-[46px] items-center rounded-full border border-sand-300 px-5 text-sm font-semibold text-[#5a625e]">
                  {t.soon}
                </span>
              )}
            </div>
          </article>
        </div>
      </Wrap>

      {/* Other ways */}
      <Wrap className="pt-[clamp(56px,8vw,96px)]">
        <div id="other" className="scroll-mt-[128px]">
          <Eyebrow tone="green">{t.noMoney}</Eyebrow>
          <H2>{t.otherH}</H2>
        </div>
        <div className="mt-[30px] grid grid-cols-1 gap-[18px] min-[901px]:grid-cols-3">
          {t.ways.map(([icon, h, b, cta, href]) => (
            <article key={h} className="flex flex-col rounded-[22px] border border-sand-200 bg-white p-[26px]">
              <span className="text-primary-600">
                <SiteIcon name={icon} size={26} />
              </span>
              <h3 className="mb-1.5 mt-3.5 text-lg font-semibold text-primary-900">{h}</h3>
              <p className="mb-[18px] mt-0 text-sm leading-[1.65] text-[#5a625e]">{b}</p>
              {href === "copy" ? (
                <button type="button" onClick={copyLink} className="mt-auto inline-flex min-h-11 items-center self-start text-sm font-semibold text-primary-700">
                  {linkCopied ? t.linkCopied : cta}
                </button>
              ) : (
                <Link prefetch={false} href={href} className="mt-auto inline-flex min-h-11 items-center text-sm font-semibold text-primary-700">
                  {cta}
                </Link>
              )}
            </article>
          ))}
        </div>
      </Wrap>

      {/* Transparency */}
      <Wrap className="py-[clamp(56px,8vw,96px)]">
        <div className="flex flex-wrap items-start gap-6 rounded-[26px] bg-sand-100 p-[26px_20px] sm:p-10">
          <span className="text-gold-600">
            <SiteIcon name="info" size={34} />
          </span>
          <div className="min-w-0 flex-[1_1_280px]">
            <h2 className="m-0 text-[clamp(22px,2.6vw,26px)] font-semibold text-primary-900">{t.giftH}</h2>
            <p className="mb-0 mt-2.5 text-[15px] leading-[1.7] text-[#5a625e]">{t.giftP}</p>
          </div>
        </div>
      </Wrap>
    </div>
  );
}
