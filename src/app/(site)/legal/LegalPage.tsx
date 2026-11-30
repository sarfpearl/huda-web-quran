"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Eyebrow, Wrap } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";

const COPY = {
  en: {
    eyebrow: "Legal",
    h1: "Privacy & Terms",
    lead: "Plain words on what HuDa keeps, what it doesn't, and the terms for using it.",
    updated: "Last updated: 25 November 2026",
    docLbl: "Document",
    privacy: "Privacy Policy",
    terms: "Terms of Use",
    privacyShort: "Privacy Policy",
    termsShort: "Terms of Use",
    contents: "Contents",
    applies: "Applies to hudaguidance.com and the HuDa apps.",
  },
  ta: {
    eyebrow: "சட்டத் தகவல்",
    h1: "தனியுரிமை & விதிமுறைகள்",
    lead: "HuDa எதைச் சேமிக்கிறது, எதைச் சேமிப்பதில்லை, அதைப் பயன்படுத்துவதற்கான விதிமுறைகள் — எளிய சொற்களில்.",
    updated: "கடைசியாகப் புதுப்பித்தது: 25 நவம்பர் 2026",
    docLbl: "ஆவணம்",
    privacy: "தனியுரிமைக் கொள்கை",
    terms: "பயன்பாட்டு விதிமுறைகள்",
    privacyShort: "தனியுரிமை",
    termsShort: "விதிமுறைகள்",
    contents: "உள்ளடக்கம்",
    applies: "hudaguidance.com மற்றும் HuDa ஆப்களுக்குப் பொருந்தும்.",
  },
};

// [English title, Tamil title, English body, Tamil body]
// Keep in step with the login code on main (src/lib/auth/*, supabase user_sync + delete_my_account).
const PRIVACY: [string, string, string, string][] = [
  [
    "What stays on your device",
    "உங்கள் சாதனத்தில் இருப்பவை",
    "You can read and listen to the whole Quran without an account. Your bookmarks, last-read place and settings (reciter, language, text size and similar) are saved in your own browser and are not sent to us. Your city for prayer times always stays on your device.",
    "கணக்கு இல்லாமலே முழுக் குர்ஆனையும் படிக்கலாம், கேட்கலாம். உங்கள் புத்தகக்குறிகள், கடைசியாகப் படித்த இடம், அமைப்புகள் (காரி, மொழி, எழுத்து அளவு போன்றவை) உங்கள் browser-இலேயே சேமிக்கப்படும்; எங்களுக்கு அனுப்பப்படுவதில்லை. தொழுகை நேரத்துக்கான உங்கள் ஊர் எப்போதும் உங்கள் சாதனத்திலேயே இருக்கும்.",
  ],
  [
    "Signing in (optional)",
    "உள்நுழைதல் (விருப்பம்)",
    "You can sign in with Google or with a link sent to your email. With Google, Google shares your name, email address and profile picture with HuDa. We then keep your email, name, picture, how you signed in, and your bookmarks, last-read place and settings with Supabase, so they follow you to every device. We never ask for or see your Google password, contacts, files or anything else in your Google account, we do not store your location, and listening statistics are never linked to your account.",
    "Google மூலமாகவோ, உங்கள் மின்னஞ்சலுக்கு அனுப்பப்படும் link மூலமாகவோ உள்நுழையலாம். Google மூலம் உள்நுழைந்தால், உங்கள் பெயர், மின்னஞ்சல் முகவரி, profile படம் ஆகியவற்றை Google, HuDa-வுடன் பகிரும். பிறகு உங்கள் மின்னஞ்சல், பெயர், படம், எப்படி உள்நுழைந்தீர்கள் என்பது, உங்கள் புத்தகக்குறிகள், கடைசியாகப் படித்த இடம், அமைப்புகள் ஆகியவற்றை, எல்லாச் சாதனங்களிலும் உங்களைப் பின்தொடர Supabase-இல் வைத்திருப்போம். உங்கள் Google கடவுச்சொல், தொடர்புகள், கோப்புகள் அல்லது Google கணக்கில் உள்ள வேறு எதையும் கேட்பதுமில்லை, பார்ப்பதுமில்லை; உங்கள் இருப்பிடத்தைச் சேமிப்பதில்லை; கேட்டல் புள்ளிவிவரங்கள் உங்கள் கணக்குடன் ஒருபோதும் இணைக்கப்படுவதில்லை.",
  ],
  [
    "How we use your information",
    "உங்கள் தகவலை எப்படிப் பயன்படுத்துகிறோம்",
    "We use your name, email and picture only to sign you in, show who is signed in, and keep your bookmarks and settings in sync. We never sell, rent or share your personal information, and never use it for advertising. It goes only to the services listed below that run HuDa for us, or where the law requires it. HuDa's use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.",
    "உங்கள் பெயர், மின்னஞ்சல், படம் ஆகியவற்றை உங்களை உள்நுழையச் செய்ய, யார் உள்நுழைந்துள்ளார் எனக் காட்ட, உங்கள் புத்தகக்குறிகளையும் அமைப்புகளையும் ஒத்திசைக்க மட்டுமே பயன்படுத்துகிறோம். உங்கள் தனிப்பட்ட தகவலை ஒருபோதும் விற்பதோ, வாடகைக்கு விடுவதோ, பிறருடன் பகிர்வதோ இல்லை; விளம்பரத்துக்கும் பயன்படுத்துவதில்லை. HuDa-வை எங்களுக்காக இயக்கும் கீழே உள்ள சேவைகளுக்கு மட்டுமே, அல்லது சட்டம் கோரும்போது மட்டுமே அது செல்லும். Google API-களிலிருந்து பெறும் தகவலை HuDa பயன்படுத்துவது, Limited Use விதிகள் உட்பட Google API Services User Data Policy-யைப் பின்பற்றுகிறது.",
  ],
  [
    "Deleting your account and data",
    "உங்கள் கணக்கையும் தரவையும் நீக்குதல்",
    "In HuDa Web, open Settings › Account › Delete account. This removes your account and everything stored with it on our servers straight away. You can also email huda.sarf@gmail.com from the address you signed in with, and we will delete it all within 30 days and reply to confirm. Signing out removes your account from that device. What is saved only in your browser stays until you clear this site's data there.",
    "HuDa Web-இல் அமைப்புகள் › கணக்கு › “கணக்கை நீக்கு” என்பதைத் திறங்கள். எங்கள் server-இல் உள்ள உங்கள் கணக்கும் அதனுடன் சேமித்த அனைத்தும் உடனே நீங்கும். அல்லது, நீங்கள் உள்நுழைந்த மின்னஞ்சல் முகவரியிலிருந்து huda.sarf@gmail.com-க்கு எழுதினால், 30 நாட்களுக்குள் அனைத்தையும் நீக்கி, உறுதிசெய்து பதில் அனுப்புவோம். Sign out செய்தால் அந்தச் சாதனத்திலிருந்து உங்கள் கணக்கு நீங்கும். உங்கள் browser-இல் மட்டும் உள்ளவை, அங்கே இந்தத் தளத்தின் data-வை அழிக்கும் வரை இருக்கும்.",
  ],
  [
    "Counts, comments and feedback",
    "எண்ணிக்கைகள், கருத்துரைகள் & கருத்துகள்",
    "To show view counts and live listeners, and to stop spam, HuDa uses a random browser id that is not linked to your name or email. Comments, likes and feedback you send are stored with that id, with any screenshot or email you include, so we can reply and fix things. For limits against abuse we keep a one-way hash of your IP address, never the address itself.",
    "பார்வை எண்ணிக்கை, நேரலையில் கேட்பவர்கள் ஆகியவற்றைக் காட்டவும் spam-ஐத் தடுக்கவும், உங்கள் பெயருடனோ மின்னஞ்சலுடனோ இணைக்கப்படாத ஒரு random browser id-ஐ HuDa பயன்படுத்துகிறது. நீங்கள் அனுப்பும் கருத்துரைகள், likes, கருத்துகள் — நீங்கள் சேர்க்கும் screenshot அல்லது மின்னஞ்சலுடன் — பதில் அளிக்கவும் சரிசெய்யவும் அந்த id-உடன் சேமிக்கப்படும். தவறான பயன்பாட்டைத் தடுக்க உங்கள் IP முகவரியின் one-way hash-ஐ மட்டும் வைத்திருப்போம்; முகவரியையே அல்ல.",
  ],
  [
    "Reminders",
    "நினைவூட்டல்கள்",
    "If you turn on reading reminders, your browser gives us a push subscription, with the times you picked, your time zone and app language, so we can send the notification at the time you chose. Turning reminders off removes it.",
    "படிப்பு நினைவூட்டல்களை இயக்கினால், நீங்கள் தேர்ந்த நேரத்தில் அறிவிப்பு அனுப்ப உங்கள் browser ஒரு push subscription-ஐ, நீங்கள் தேர்ந்த நேரங்கள், உங்கள் நேர மண்டலம், மொழியுடன் எங்களுக்குத் தரும். நினைவூட்டல்களை நிறுத்தினால் அது நீக்கப்படும்.",
  ],
  [
    "Cookies and storage",
    "Cookies & சேமிப்பு",
    "HuDa uses no advertising or tracking cookies. It uses your browser's own storage for your settings, bookmarks and, if you sign in, your sign-in session, and a cache so pages open faster and work offline. Visits are counted with privacy-friendly analytics that do not use cookies.",
    "HuDa விளம்பர அல்லது கண்காணிப்பு cookies எதையும் பயன்படுத்துவதில்லை. உங்கள் அமைப்புகள், புத்தகக்குறிகள், உள்நுழைந்திருந்தால் உங்கள் sign-in session ஆகியவற்றுக்கு browser சேமிப்பையும், பக்கங்கள் வேகமாகவும் இணையமின்றியும் திறக்க cache-ஐயும் பயன்படுத்துகிறது. வருகைகள் cookies இல்லாத, தனியுரிமைக்கு மதிப்பளிக்கும் analytics மூலம் எண்ணப்படுகின்றன.",
  ],
  [
    "Services we rely on",
    "நாங்கள் சார்ந்திருக்கும் சேவைகள்",
    "Supabase keeps accounts, sign-in, synced bookmarks and settings, comments, feedback and reminder subscriptions. Vercel hosts the site and gives us anonymous visit counts. Cloudflare delivers recitations, images and videos. Google handles “Sign in with Google”. Support gifts (UPI or Ko-fi) happen on those services; HuDa never sees your payment details. Each receives only what it needs to do that job.",
    "கணக்குகள், உள்நுழைவு, ஒத்திசைந்த புத்தகக்குறிகள், அமைப்புகள், கருத்துரைகள், கருத்துகள், நினைவூட்டல் subscription-கள் Supabase-இல் சேமிக்கப்படுகின்றன. இந்தத் தளம் Vercel-இல் இயங்குகிறது; அதுவே பெயரில்லா வருகை எண்ணிக்கையையும் தருகிறது. ஓதல்கள், படங்கள், வீடியோக்கள் Cloudflare வழியாக வருகின்றன. “Google மூலம் உள்நுழை” என்பதை Google கையாளுகிறது. நன்கொடைகள் (UPI அல்லது Ko-fi) அந்தச் சேவைகளிலேயே நடக்கின்றன; உங்கள் பண விவரங்களை HuDa பார்ப்பதில்லை. ஒவ்வொன்றும் தன் வேலைக்குத் தேவையானதை மட்டுமே பெறுகிறது.",
  ],
  [
    "Children",
    "குழந்தைகள்",
    "HuDa has no ads, an account is never needed, and it is meant for all ages. We do not knowingly collect personal information from children. If a child has signed in or sent us a message, a parent can write to us and we will delete it.",
    "HuDa-வில் விளம்பரங்கள் இல்லை, கணக்கு ஒருபோதும் தேவையில்லை; எல்லா வயதினருக்கும் ஏற்றது. குழந்தைகளிடமிருந்து தெரிந்தே தனிப்பட்ட தகவல் எதையும் சேகரிப்பதில்லை. ஒரு குழந்தை உள்நுழைந்திருந்தாலோ செய்தி அனுப்பியிருந்தாலோ, பெற்றோர் எழுதினால் அதை நீக்குவோம்.",
  ],
  [
    "Changes to this policy",
    "இந்தக் கொள்கையில் மாற்றங்கள்",
    "If this policy changes, the new version will be posted on this page with a new “Last updated” date.",
    "இந்தக் கொள்கை மாறினால், புதிய “கடைசியாகப் புதுப்பித்தது” தேதியுடன் புதிய பதிப்பு இந்தப் பக்கத்தில் வெளியிடப்படும்.",
  ],
  [
    "Contact",
    "தொடர்பு",
    "Questions about privacy: huda.sarf@gmail.com, or the feedback lantern in HuDa Web.",
    "தனியுரிமை பற்றிய கேள்விகள்: huda.sarf@gmail.com, அல்லது HuDa Web-இல் உள்ள feedback lantern.",
  ],
];
const TERMS: [string, string, string, string][] = [
  [
    "Using HuDa",
    "HuDa-வைப் பயன்படுத்துதல்",
    "HuDa is free to use for reading and listening to the Quran. Please use it with respect, and do not misuse the site — for example by trying to break it, overload it, or copy its media in bulk.",
    "குர்ஆனைப் படிக்கவும் கேட்கவும் HuDa இலவசம். மரியாதையுடன் பயன்படுத்துங்கள்; தளத்தை உடைக்க, அதிக சுமை ஏற்ற, அல்லது அதன் media-வை மொத்தமாக நகலெடுக்க முயல்வது போன்ற தவறான பயன்பாடு வேண்டாம்.",
  ],
  [
    "The Quran text and translations",
    "குர்ஆன் உரையும் மொழிபெயர்ப்புகளும்",
    "Translations are the work of their translators and are shown unchanged, with credit on the Credits page.",
    "மொழிபெயர்ப்புகள் அவற்றின் மொழிபெயர்ப்பாளர்களின் உழைப்பு; மாற்றமின்றிக் காட்டப்படுகின்றன. நன்றிகள் “நன்றிகள்” பக்கத்தில்.",
  ],
  [
    "Recitations",
    "ஓதல்கள்",
    "Recitations belong to their reciters and sources, credited on the Credits page.",
    "ஓதல்கள் அவற்றின் காரிகளுக்கும் மூலங்களுக்கும் உரியவை; “நன்றிகள்” பக்கத்தில் குறிப்பிடப்பட்டுள்ளன.",
  ],
  [
    "Gifts and support",
    "நன்கொடைகள் & ஆதரவு",
    "Support is voluntary and does not unlock anything. Gifts are not normally refunded; if you gave by mistake, write to us and we will look at it.",
    "ஆதரவு விருப்பத்தின் பேரில்; அது எதையும் கூடுதலாகத் திறக்காது. நன்கொடைகள் பொதுவாகத் திருப்பித் தரப்படுவதில்லை; தவறுதலாகக் கொடுத்திருந்தால் எங்களுக்கு எழுதுங்கள், பார்க்கிறோம்.",
  ],
  [
    "Changes to HuDa",
    "HuDa-வில் மாற்றங்கள்",
    "HuDa keeps improving, so features may change. If these terms change, the new version will be posted on this page.",
    "HuDa தொடர்ந்து மேம்படுவதால் வசதிகள் மாறலாம். இந்த விதிமுறைகள் மாறினால், புதிய பதிப்பு இந்தப் பக்கத்தில் வெளியிடப்படும்.",
  ],
  [
    "Limits",
    "வரம்புகள்",
    "We work hard to keep the text, translations and audio correct and the site online, but HuDa is offered as it is, without guarantees. If you find a mistake, please tell us so we can fix it.",
    "உரை, மொழிபெயர்ப்பு, ஒலி சரியாக இருக்கவும் தளம் இயங்கவும் கடுமையாக உழைக்கிறோம்; ஆனாலும் HuDa உத்தரவாதம் இன்றி, உள்ளபடியே வழங்கப்படுகிறது. தவறு கண்டால் சொல்லுங்கள், சரிசெய்வோம்.",
  ],
  [
    "Contact",
    "தொடர்பு",
    "Questions about these terms: huda.sarf@gmail.com.",
    "இந்த விதிமுறைகள் பற்றிய கேள்விகள்: huda.sarf@gmail.com.",
  ],
];

type Doc = "privacy" | "terms";

const MAIL = "huda.sarf@gmail.com";
/** Turns the contact address inside a body into a mailto link. */
function withMail(body: string) {
  return body.split(MAIL).flatMap((part, i) =>
    i === 0
      ? [part]
      : [
          <a
            key={i}
            href={`mailto:${MAIL}`}
            className="font-medium text-primary-700 underline underline-offset-2 hover:text-primary-900"
          >
            {MAIL}
          </a>,
          part,
        ],
  );
}

/** Below this width the contents become a sticky chip row under the tabs (owner 2026-11-25). */
const WIDE = "(min-width: 901px)";

export function LegalPage() {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const [doc, setDoc] = useState<Doc>("privacy");
  const [active, setActive] = useState("");
  const [hdr, setHdr] = useState(0); // height of the site header once it is fixed
  const barRef = useRef<HTMLDivElement>(null); // the phone's sticky tabs + chips
  const chipsRef = useRef<HTMLDivElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const jumpRef = useRef(0);

  const p = doc === "privacy";
  const sections = (p ? PRIVACY : TERMS).map((s, i) => ({
    n: i + 1,
    title: ta ? s[1] : s[0],
    body: ta ? s[3] : s[2],
    id: `${p ? "p" : "t"}${i + 1}`,
  }));

  /** Distance from the viewport top at which a section heading should land. */
  const offset = useCallback(() => {
    const wide = window.matchMedia(WIDE).matches;
    const bar = !wide && barRef.current ? barRef.current.offsetHeight : 0;
    const h =
      (document.querySelector("[data-site-bar]") as HTMLElement | null)
        ?.offsetHeight ?? 0;
    return h + bar + 16;
  }, []);

  /*
   * The last few sections can't scroll up to the top: the page ends first (no
   * empty space is added, owner 2026-11-25). So over the final stretch of
   * scrolling (as long as the last heading stays short of the top) —
   * the line that decides the current section slides down with the scroll,
   * from its usual place to the last heading. Each of those sections then gets
   * its turn, and the last one is lit exactly at the bottom of the page.
   */
  const geo = useCallback(() => {
    const off = offset();
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const secs = articleRef.current?.querySelectorAll("section");
    const last = secs && secs.length ? secs[secs.length - 1] : null;
    const lastTop = last ? last.getBoundingClientRect().top + window.scrollY : 0;
    const slack = Math.max(0, lastTop - maxY - off);
    // The stretch starts `slack` px before the end, or at the very top on a short page.
    const start = Math.max(0, maxY - slack);
    const k = maxY > start ? slack / (maxY - start) : 0; // how fast the line slides
    return { off, maxY, start, k };
  }, [offset]);

  const goTo = useCallback(
    (id: string, smooth = true) => {
      const el = document.getElementById(id);
      if (!el) return;
      const target = () => {
        const { off, maxY, start, k } = geo();
        const top = el.getBoundingClientRect().top + window.scrollY;
        let y = top - off;
        // In the final stretch: where the sliding line meets this heading.
        if (k > 0 && y > start) y = (top - off + start * k) / (1 + k) + 1;
        return Math.min(maxY, Math.max(0, y));
      };
      window.scrollTo({ top: target(), behavior: smooth ? "smooth" : "auto" });
      // The site header turns fixed (and a little shorter) once the page scrolls,
      // so land once more after the scroll settles.
      const mine = ++jumpRef.current; // a newer jump cancels this one's settle
      const settle = () => {
        if (mine !== jumpRef.current) return;
        const y = target();
        if (Math.abs(y - window.scrollY) > 2) window.scrollTo({ top: y });
      };
      window.addEventListener("scrollend", settle, { once: true });
      setTimeout(settle, smooth ? 1500 : 150);
      history.replaceState(null, "", `#${id}`);
      setActive(id);
    },
    [geo],
  );

  // /legal#terms (or a #t3 section link) opens the Terms tab; #p4 / #t3 scroll there.
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (/^t(erms|\d)/.test(h)) setDoc("terms");
    if (!/^[pt]\d+$/.test(h)) return;
    // Twice: the second lands it after the site header has turned fixed.
    const a = setTimeout(() => goTo(h, false), 120);
    const z = setTimeout(() => goTo(h, false), 600);
    return () => {
      clearTimeout(a);
      clearTimeout(z);
    };
  }, [goTo]);

  // Header height (for the sticky offsets) and which section is in view.
  useLayoutEffect(() => {
    const measure = () => {
      const h =
        (document.querySelector("[data-site-bar]") as HTMLElement | null)
          ?.offsetHeight ?? 0;
      setHdr(h);
    };
    const spy = () => {
      const { off, start, k } = geo();
      const y = window.scrollY;
      const line = off + 8 + (k > 0 && y > start ? (y - start) * k : 0);
      let cur = sections[0].id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= line) cur = s.id;
      }
      setActive(cur);
    };
    measure();
    spy();
    const onResize = () => {
      measure();
      spy();
    };
    // The header's height changes once it turns fixed, so re-measure while scrolling too.
    window.addEventListener("scroll", onResize, { passive: true });
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(onResize);
    if (articleRef.current) ro.observe(articleRef.current);
    const siteBar = document.querySelector("[data-site-bar]");
    if (siteBar) ro.observe(siteBar);
    return () => {
      window.removeEventListener("scroll", onResize);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, lang, geo]);

  // Keep the active chip in view in the phone's chip row (sideways only; the page itself doesn't move).
  useEffect(() => {
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  const pick = (d: Doc) => {
    if (d === doc) return;
    setDoc(d);
    history.replaceState(
      null,
      "",
      d === "terms" ? "#terms" : window.location.pathname,
    );
    // Start the other document at its top if the reader had scrolled into this one.
    const a = articleRef.current;
    if (a) {
      const y = a.getBoundingClientRect().top + window.scrollY - offset();
      if (window.scrollY > y) window.scrollTo({ top: y });
    }
  };

  const tab = (on: boolean) =>
    `min-h-10 flex-1 cursor-pointer whitespace-nowrap rounded-full border-0 px-3 py-2 text-center text-[13px] leading-[1.2] sm:min-h-11 sm:flex-none sm:px-[18px] sm:text-[14px] ${
      on
        ? "bg-primary-700 font-semibold text-white"
        : "bg-transparent font-medium text-primary-700 hover:bg-sand-100"
    }`;
  const tabs = (cls: string) => (
    <div
      role="tablist"
      aria-label={t.docLbl}
      className={`flex rounded-[28px] border border-sand-200 bg-white p-1 ${cls}`}
    >
      <button
        type="button"
        role="tab"
        aria-selected={p}
        onClick={() => pick("privacy")}
        className={tab(p)}
      >
        <span className="sm:hidden">{t.privacyShort}</span>
        <span className="hidden sm:inline">{t.privacy}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={!p}
        onClick={() => pick("terms")}
        className={tab(!p)}
      >
        <span className="sm:hidden">{t.termsShort}</span>
        <span className="hidden sm:inline">{t.terms}</span>
      </button>
    </div>
  );
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    goTo(id);
  };

  return (
    <>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="none" tone="light" />
      </div>

      <section className="relative overflow-hidden bg-primary-900 text-sand-100">
        {/* Surah al-Hujurat's artwork: the Surah that says "do not spy" (49:12). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mediaUrl("/assets/images/surah/049-al-hujurat.webp?v=1")}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <Wrap className="relative pb-[clamp(32px,5vw,48px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-2.5 text-[clamp(32px,4.6vw,52px)] font-semibold leading-[1.12] text-white">
            {t.h1}
          </h1>
          <p className="m-0 mt-3 max-w-[620px] text-[15px] leading-[1.7] text-sand-300 sm:text-base">
            {t.lead}
          </p>
          <p className="m-0 mt-2 text-[13px] font-medium text-gold-300">
            {t.updated}
          </p>
          {tabs("mt-6 hidden w-max min-[901px]:flex")}
        </Wrap>
      </section>

      <div>
        {/* Phone / tablet: the tabs and the contents stay under the header while the page scrolls. */}
        <div
          ref={barRef}
          style={{ top: hdr }}
          className="sticky z-40 border-b border-sand-200 bg-sand-50/95 backdrop-blur-md min-[901px]:hidden"
        >
          <Wrap className="pb-2 pt-2.5">
            {tabs("w-full")}
            <nav
              aria-label={t.contents}
              className="relative -mx-4 mt-2 sm:-mx-6"
            >
              <div
                ref={chipsRef}
                className="flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden"
              >
                {sections.map((s) => {
                  const on = s.id === active;
                  return (
                    <a
                      key={s.id}
                      href={`#${s.id}`}
                      data-id={s.id}
                      onClick={jump(s.id)}
                      aria-current={on ? "location" : undefined}
                      className={`flex min-h-9 flex-none items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13px] no-underline ${
                        on
                          ? "border-primary-100 bg-primary-50 font-semibold text-primary-800"
                          : "border-sand-200 bg-white text-[#2c322f]"
                      }`}
                    >
                      <span className="font-semibold tabular-nums text-gold-600">
                        {s.n}
                      </span>
                      {s.title}
                    </a>
                  );
                })}
              </div>
            </nav>
          </Wrap>
        </div>

        <Wrap className="pb-[clamp(56px,8vw,96px)] pt-[clamp(24px,5vw,52px)]">
          <div className="flex flex-col items-start gap-10 min-[901px]:flex-row">
            <nav
              aria-label={t.contents}
              style={{
                top: hdr + 20,
                maxHeight: `calc(100vh - ${hdr + 40}px)`,
              }}
              className="sticky hidden w-[270px] flex-none self-start overflow-y-auto rounded-[20px] border border-sand-200 bg-white p-3.5 min-[901px]:block"
            >
              <div className="px-4 py-1.5 text-[12px] font-semibold uppercase tracking-[1.5px] text-gold-600">
                {t.contents}
              </div>
              <ol className="m-0 list-none p-0">
                {sections.map((s) => {
                  const on = s.id === active;
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        onClick={jump(s.id)}
                        aria-current={on ? "location" : undefined}
                        className={`flex min-h-10 items-center gap-2 rounded-xl px-4 py-1.5 text-[14px] leading-[1.35] no-underline ${
                          on
                            ? "bg-primary-50 font-semibold text-primary-800"
                            : "text-[#2c322f] hover:bg-sand-100"
                        }`}
                      >
                        <span className="w-[20px] flex-none font-semibold tabular-nums text-gold-600">
                          {s.n}
                        </span>
                        {s.title}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* The room after the last section sits inside this column, so the
                sticky contents stay in view down to the very end. */}
            <div className="w-full min-w-0 flex-1">
            <article
              ref={articleRef}
              role="tabpanel"
              aria-label={p ? t.privacy : t.terms}
              className="w-full rounded-[24px] border border-sand-200 bg-white px-[18px] py-6 sm:p-[clamp(24px,4vw,44px)]"
            >
              <h2 className="m-0 text-[clamp(24px,3vw,30px)] font-semibold text-primary-900">
                {p ? t.privacy : t.terms}
              </h2>
              <p className="m-0 mt-2 text-[14px] text-[#5a625e]">{t.applies}</p>
              {sections.map((s) => (
                <section
                  key={s.id}
                  id={s.id}
                  className="mt-7 border-t border-sand-100 pt-7"
                >
                  <h3 className="m-0 text-[19px] font-semibold text-primary-900">
                    <span className="text-gold-600">{s.n}.</span> {s.title}
                  </h3>
                  <p
                    lang={ta ? "ta" : "en"}
                    className="m-0 mt-2.5 break-words text-[15px] leading-[1.75] text-[#2c322f]"
                  >
                    {withMail(s.body)}
                  </p>
                </section>
              ))}
            </article>
            </div>
          </div>
        </Wrap>
      </div>
    </>
  );
}
