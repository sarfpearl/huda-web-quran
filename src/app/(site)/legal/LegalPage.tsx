"use client";

import { useEffect, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Eyebrow, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";

const COPY = {
  en: {
    eyebrow: "Legal", h1: "Privacy & Terms",
    lead: "Plain words on what HuDa keeps, what it doesn't, and the terms for using it. Last updated: [DATE].",
    draft: "[DRAFT — to be reviewed before publishing]", docLbl: "Document", privacy: "Privacy Policy", terms: "Terms of Use",
    contents: "Contents", applies: "Applies to hudaguidance.com and the HuDa apps.", taNote: "",
  },
  ta: {
    eyebrow: "சட்டத் தகவல்", h1: "தனியுரிமை & விதிமுறைகள்",
    lead: "HuDa எதைச் சேமிக்கிறது, எதைச் சேமிப்பதில்லை, அதைப் பயன்படுத்துவதற்கான விதிமுறைகள் — எளிய சொற்களில். கடைசியாகப் புதுப்பித்தது: [தேதி].",
    draft: "[வரைவு — வெளியிடும் முன் சரிபார்க்கப்பட வேண்டும்]", docLbl: "ஆவணம்", privacy: "தனியுரிமைக் கொள்கை", terms: "பயன்பாட்டு விதிமுறைகள்",
    contents: "உள்ளடக்கம்", applies: "hudaguidance.com மற்றும் HuDa ஆப்களுக்குப் பொருந்தும்.",
    taNote: "[தமிழ் மொழிபெயர்ப்பு — வெளியிடும் முன் சேர்க்கப்படும்]",
  },
};

// [English title, Tamil title, body (English only until the owner's text is final)]
const PRIVACY: [string, string, string][] = [
  ["What stays on your device", "உங்கள் சாதனத்தில் இருப்பவை", "Your bookmarks, last-read place and settings (reciter, language, text size) are saved in your browser on your own device. They are not sent to us."],
  ["Reminders", "நினைவூட்டல்கள்", "If you turn on reading reminders, your browser gives us a push subscription so we can send the notification at the time you chose. Turning reminders off removes it."],
  ["Feedback and messages", "கருத்துகள் & செய்திகள்", "When you send feedback or write to us, we keep your message, and any screenshot or email you include, so we can reply and fix things."],
  ["Cookies", "Cookies", "[Describe any cookies or similar storage used, and why.]"],
  ["Services we rely on", "நாங்கள் சார்ந்திருக்கும் சேவைகள்", "The site is hosted by a web host, and recitations and images are delivered from a media CDN. [List providers and what each receives.]"],
  ["Children", "குழந்தைகள்", "[Describe how HuDa treats use by children.]"],
  ["Contact", "தொடர்பு", "Questions about privacy: huda.sarf@gmail.com."],
];
const TERMS: [string, string, string][] = [
  ["Using HuDa", "HuDa-வைப் பயன்படுத்துதல்", "HuDa is free to use for reading and listening to the Quran. [Describe acceptable use.]"],
  ["The Quran text and translations", "குர்ஆன் உரையும் மொழிபெயர்ப்புகளும்", "Translations are the work of their translators and are shown unchanged, with credit on the Credits page."],
  ["Recitations", "ஓதல்கள்", "Recitations belong to their reciters and sources, credited on the Credits page."],
  ["Gifts and support", "நன்கொடைகள் & ஆதரவு", "Support is voluntary and does not unlock anything. [Describe refunds, if any.]"],
  ["Changes to HuDa", "HuDa-வில் மாற்றங்கள்", "[Describe how the service and these terms may change.]"],
  ["Limits", "வரம்புகள்", "[Describe limits of liability in plain words.]"],
  ["Contact", "தொடர்பு", "Questions about these terms: huda.sarf@gmail.com."],
];

type Doc = "privacy" | "terms";

export function LegalPage() {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const [doc, setDoc] = useState<Doc>("privacy");

  // /legal#terms (or a #t3 section link) opens the Terms tab.
  useEffect(() => {
    if (/^#t(erms|\d)/.test(window.location.hash)) setDoc("terms");
  }, []);

  const p = doc === "privacy";
  const sections = (p ? PRIVACY : TERMS).map((s, i) => ({ n: i + 1, title: ta ? s[1] : s[0], body: s[2], id: `${p ? "p" : "t"}${i + 1}` }));
  const tab = (on: boolean) =>
    `min-h-11 flex-1 cursor-pointer rounded-full border-0 px-[18px] py-2.5 text-center text-[14px] leading-[1.3] ${
      on ? "bg-primary-700 font-semibold text-white" : "bg-transparent font-medium text-primary-700 hover:bg-sand-100"
    }`;

  return (
    <>
      <SiteNav active="none" tone="light" />
      <section className="border-b border-sand-200 bg-sand-100">
        <Wrap className="pb-[clamp(32px,5vw,44px)] pt-[clamp(40px,6vw,60px)]">
          <Eyebrow>{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-2.5 text-[clamp(32px,4.6vw,48px)] font-semibold leading-[1.12] text-primary-900">{t.h1}</h1>
          <p className="m-0 mt-3 max-w-[620px] text-[15px] leading-[1.7] text-[#5a625e]">{t.lead}</p>
          <div className="mt-3.5 inline-flex items-center gap-2 rounded-xl border border-dashed border-[#c69749] bg-white px-3.5 py-2 text-[13px] font-semibold text-gold-600">
            {t.draft}
          </div>
          <div role="tablist" aria-label={t.docLbl} className="mt-[22px] flex w-max max-w-full rounded-[28px] border border-sand-200 bg-white p-1">
            <button type="button" role="tab" aria-selected={p} onClick={() => setDoc("privacy")} className={tab(p)}>
              {t.privacy}
            </button>
            <button type="button" role="tab" aria-selected={!p} onClick={() => setDoc("terms")} className={tab(!p)}>
              {t.terms}
            </button>
          </div>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(32px,5vw,52px)]">
        <div className="flex flex-col items-start gap-10 min-[901px]:flex-row">
          <nav
            aria-label={t.contents}
            className="w-full self-stretch rounded-[20px] border border-sand-200 bg-white p-3.5 min-[901px]:sticky min-[901px]:top-5 min-[901px]:w-[260px] min-[901px]:flex-none min-[901px]:self-start"
          >
            <div className="px-2.5 py-1.5 text-[12px] font-semibold uppercase tracking-[1.5px] text-gold-600">{t.contents}</div>
            <ol className="m-0 flex list-none flex-wrap gap-1 p-0 min-[901px]:block">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="flex min-h-11 items-center gap-2.5 rounded-xl bg-sand-100 px-2.5 text-[14px] text-[#2c322f] no-underline hover:bg-sand-200 min-[901px]:bg-transparent min-[901px]:hover:bg-sand-100"
                  >
                    <span className="w-[18px] font-semibold text-gold-600">{s.n}</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article role="tabpanel" aria-label={p ? t.privacy : t.terms} className="w-full min-w-0 flex-1 rounded-[24px] border border-sand-200 bg-white px-[18px] py-6 sm:p-[clamp(24px,4vw,44px)]">
            <h2 className="m-0 text-[clamp(24px,3vw,30px)] font-semibold text-primary-900">{p ? t.privacy : t.terms}</h2>
            <p className="m-0 mt-2 text-[14px] text-[#5a625e]">{t.applies}</p>
            {sections.map((s) => (
              <section key={s.id} id={s.id} className="mt-7 scroll-mt-6 border-t border-sand-100 pt-7">
                <h3 className="m-0 text-[19px] font-semibold text-primary-900">
                  <span className="text-gold-600">{s.n}.</span> {s.title}
                </h3>
                <p lang="en" className="m-0 mt-2.5 break-words text-[15px] leading-[1.75] text-[#2c322f]">
                  {s.body}
                </p>
                {t.taNote && <p className="m-0 mt-2 text-[13px] text-primary-600">{t.taNote}</p>}
                <p className="m-0 mt-2 text-[12px] font-semibold text-gold-600">{t.draft}</p>
              </section>
            ))}
          </article>
        </div>
      </Wrap>
    </>
  );
}
