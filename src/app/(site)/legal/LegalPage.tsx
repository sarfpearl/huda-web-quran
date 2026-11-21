"use client";

import { useEffect, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Eyebrow, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";

const COPY = {
  en: {
    eyebrow: "Legal", h1: "Privacy & Terms",
    lead: "Plain words on what HuDa keeps, what it doesn't, and the terms for using it. Last updated: [DATE].",
    docLbl: "Document", privacy: "Privacy Policy", terms: "Terms of Use",
    contents: "Contents", applies: "Applies to hudaguidance.com and the HuDa apps.", taNote: "",
  },
  ta: {
    eyebrow: "சட்டத் தகவல்", h1: "தனியுரிமை & விதிமுறைகள்",
    lead: "HuDa எதைச் சேமிக்கிறது, எதைச் சேமிப்பதில்லை, அதைப் பயன்படுத்துவதற்கான விதிமுறைகள் — எளிய சொற்களில். கடைசியாகப் புதுப்பித்தது: [தேதி].",
    docLbl: "ஆவணம்", privacy: "தனியுரிமைக் கொள்கை", terms: "பயன்பாட்டு விதிமுறைகள்",
    contents: "உள்ளடக்கம்", applies: "hudaguidance.com மற்றும் HuDa ஆப்களுக்குப் பொருந்தும்.",
    taNote: "",
  },
};

// [English title, Tamil title, English body, Tamil body]
const PRIVACY: [string, string, string, string][] = [
  ["What stays on your device", "உங்கள் சாதனத்தில் இருப்பவை",
    "Your bookmarks, last-read place and settings (reciter, language, text size) are saved in your browser on your own device. They are not sent to us. You do not need an account to use HuDa.",
    "உங்கள் புத்தகக்குறிகள், கடைசியாகப் படித்த இடம், அமைப்புகள் (காரி, மொழி, எழுத்து அளவு) உங்கள் சாதனத்தின் browser-இலேயே சேமிக்கப்படும். அவை எங்களுக்கு அனுப்பப்படுவதில்லை. HuDa-வைப் பயன்படுத்த கணக்கு தேவையில்லை."],
  ["Reminders", "நினைவூட்டல்கள்",
    "If you turn on reading reminders, your browser gives us a push subscription, with your time zone and app language, so we can send the notification at the time you chose. Turning reminders off removes it.",
    "படிப்பு நினைவூட்டல்களை இயக்கினால், நீங்கள் தேர்ந்த நேரத்தில் அறிவிப்பு அனுப்ப உங்கள் browser ஒரு push subscription-ஐ, உங்கள் நேர மண்டலம், மொழியுடன் எங்களுக்குத் தரும். நினைவூட்டல்களை நிறுத்தினால் அது நீக்கப்படும்."],
  ["Feedback and messages", "கருத்துகள் & செய்திகள்",
    "When you send feedback or write to us, we keep your message, and any screenshot or email you include, so we can reply and fix things.",
    "நீங்கள் கருத்து அனுப்பினாலோ எங்களுக்கு எழுதினாலோ, பதில் அளிக்கவும் சரிசெய்யவும் உங்கள் செய்தியையும், சேர்த்த screenshot அல்லது மின்னஞ்சலையும் வைத்திருப்போம்."],
  ["Cookies and storage", "Cookies & சேமிப்பு",
    "HuDa uses no advertising or tracking cookies. It uses your browser's own storage for your settings and bookmarks, and a cache so pages open faster and work offline. Visits are counted with privacy-friendly analytics that do not use cookies.",
    "HuDa விளம்பர அல்லது கண்காணிப்பு cookies எதையும் பயன்படுத்துவதில்லை. உங்கள் அமைப்புகளுக்கும் புத்தகக்குறிகளுக்கும் browser சேமிப்பையும், பக்கங்கள் வேகமாகவும் இணையமின்றியும் திறக்க cache-ஐயும் பயன்படுத்துகிறது. வருகைகள் cookies இல்லாத, தனியுரிமைக்கு மதிப்பளிக்கும் analytics மூலம் எண்ணப்படுகின்றன."],
  ["Services we rely on", "நாங்கள் சார்ந்திருக்கும் சேவைகள்",
    "The site is hosted on Vercel, which also gives us anonymous visit counts. Recitations, images and videos are delivered from Cloudflare. Feedback messages and reminder subscriptions are stored with Supabase. Each receives only what it needs to do that job.",
    "இந்தத் தளம் Vercel-இல் இயங்குகிறது; அதுவே பெயரில்லா வருகை எண்ணிக்கையையும் தருகிறது. ஓதல்கள், படங்கள், வீடியோக்கள் Cloudflare வழியாக வருகின்றன. கருத்துச் செய்திகளும் நினைவூட்டல் subscription-களும் Supabase-இல் சேமிக்கப்படுகின்றன. ஒவ்வொன்றும் தன் வேலைக்குத் தேவையானதை மட்டுமே பெறுகிறது."],
  ["Children", "குழந்தைகள்",
    "HuDa has no accounts and no ads, and is meant for all ages. We do not knowingly collect personal information from children. If a child has sent us a message, a parent can write to us and we will delete it.",
    "HuDa-வில் கணக்குகளும் விளம்பரங்களும் இல்லை; எல்லா வயதினருக்கும் ஏற்றது. குழந்தைகளிடமிருந்து தெரிந்தே தனிப்பட்ட தகவல் எதையும் சேகரிப்பதில்லை. ஒரு குழந்தை எங்களுக்குச் செய்தி அனுப்பியிருந்தால், பெற்றோர் எழுதினால் அதை நீக்குவோம்."],
  ["Contact", "தொடர்பு", "Questions about privacy: huda.sarf@gmail.com.", "தனியுரிமை பற்றிய கேள்விகள்: huda.sarf@gmail.com."],
];
const TERMS: [string, string, string, string][] = [
  ["Using HuDa", "HuDa-வைப் பயன்படுத்துதல்",
    "HuDa is free to use for reading and listening to the Quran. Please use it with respect, and do not misuse the site — for example by trying to break it, overload it, or copy its media in bulk.",
    "குர்ஆனைப் படிக்கவும் கேட்கவும் HuDa இலவசம். மரியாதையுடன் பயன்படுத்துங்கள்; தளத்தை உடைக்க, அதிக சுமை ஏற்ற, அல்லது அதன் media-வை மொத்தமாக நகலெடுக்க முயல்வது போன்ற தவறான பயன்பாடு வேண்டாம்."],
  ["The Quran text and translations", "குர்ஆன் உரையும் மொழிபெயர்ப்புகளும்",
    "Translations are the work of their translators and are shown unchanged, with credit on the Credits page.",
    "மொழிபெயர்ப்புகள் அவற்றின் மொழிபெயர்ப்பாளர்களின் உழைப்பு; மாற்றமின்றிக் காட்டப்படுகின்றன. நன்றிகள் “நன்றிகள்” பக்கத்தில்."],
  ["Recitations", "ஓதல்கள்",
    "Recitations belong to their reciters and sources, credited on the Credits page.",
    "ஓதல்கள் அவற்றின் காரிகளுக்கும் மூலங்களுக்கும் உரியவை; “நன்றிகள்” பக்கத்தில் குறிப்பிடப்பட்டுள்ளன."],
  ["Gifts and support", "நன்கொடைகள் & ஆதரவு",
    "Support is voluntary and does not unlock anything. Gifts are not normally refunded; if you gave by mistake, write to us and we will look at it.",
    "ஆதரவு விருப்பத்தின் பேரில்; அது எதையும் கூடுதலாகத் திறக்காது. நன்கொடைகள் பொதுவாகத் திருப்பித் தரப்படுவதில்லை; தவறுதலாகக் கொடுத்திருந்தால் எங்களுக்கு எழுதுங்கள், பார்க்கிறோம்."],
  ["Changes to HuDa", "HuDa-வில் மாற்றங்கள்",
    "HuDa keeps improving, so features may change. If these terms change, the new version will be posted on this page.",
    "HuDa தொடர்ந்து மேம்படுவதால் வசதிகள் மாறலாம். இந்த விதிமுறைகள் மாறினால், புதிய பதிப்பு இந்தப் பக்கத்தில் வெளியிடப்படும்."],
  ["Limits", "வரம்புகள்",
    "We work hard to keep the text, translations and audio correct and the site online, but HuDa is offered as it is, without guarantees. If you find a mistake, please tell us so we can fix it.",
    "உரை, மொழிபெயர்ப்பு, ஒலி சரியாக இருக்கவும் தளம் இயங்கவும் கடுமையாக உழைக்கிறோம்; ஆனாலும் HuDa உத்தரவாதம் இன்றி, உள்ளபடியே வழங்கப்படுகிறது. தவறு கண்டால் சொல்லுங்கள், சரிசெய்வோம்."],
  ["Contact", "தொடர்பு", "Questions about these terms: huda.sarf@gmail.com.", "இந்த விதிமுறைகள் பற்றிய கேள்விகள்: huda.sarf@gmail.com."],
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
  const sections = (p ? PRIVACY : TERMS).map((s, i) => ({ n: i + 1, title: ta ? s[1] : s[0], body: ta ? s[3] : s[2], id: `${p ? "p" : "t"}${i + 1}` }));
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
                <p lang={ta ? "ta" : "en"} className="m-0 mt-2.5 break-words text-[15px] leading-[1.75] text-[#2c322f]">
                  {s.body}
                </p>
              </section>
            ))}
          </article>
        </div>
      </Wrap>
    </>
  );
}
