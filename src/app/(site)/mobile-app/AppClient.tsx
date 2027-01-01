// @ts-nocheck — ported from the approved design canvas (App.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { submitLaunchNotify } from "@/lib/site/notify";
import { Fragment, useEffect, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.two-col{display:flex;gap:24px}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.hero-row{display:flex;gap:56px;align-items:center}\n.phones{position:relative;flex:0 0 420px;height:600px}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .hero-row{gap:32px}\n .phones{flex-basis:360px}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .two-col > *{flex:none!important;width:100%;box-sizing:border-box}\n .g3{grid-template-columns:minmax(0,1fr)}\n .hero-row{flex-direction:column}\n .phones{flex:none;width:100%;max-width:420px;height:560px}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .card-pad{padding:26px 22px!important}\n .phones{height:520px}\n .phone-back{display:none!important}\n .phone-front{left:50%!important;transform:translateX(-50%) rotate(0deg)!important}\n}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {  var l = 'en'; try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {} this.state = { lang: l === 'ta' ? 'ta' : 'en' }; 
  }).call(o, {});
  return o.state || {};
}

/*
 * The app's prayer flow in one upright phone (owner 2026-11-23: not two tilted phones):
 * the three screens from the app's design (Figma "Huda Right Guidance") take turns —
 * it asks, you say where you prayed, it is recorded — with the three steps below,
 * each of which can be tapped. Still for visitors who prefer reduced motion.
 */
const FLOW = [
  { src: "/app/app-fajr.webp", en: "It asks", ta: "கேட்கும்", altEn: "The Fajr countdown, asking whether you prayed", altTa: "ஃபஜ்ர் நேரம் முடியும் வரை கணக்கு, தொழுதீர்களா என்று கேட்கும்" },
  { src: "/app/app-where.webp?v=2", en: "Where you prayed", ta: "எங்கே தொழுதீர்கள்", altEn: "Choosing where you prayed: home or masjid", altTa: "எங்கே தொழுதீர்கள்: வீடு அல்லது மஸ்ஜித்" },
  { src: "/app/app-done.webp", en: "Recorded", ta: "பதிவானது", altEn: "Alhamdulillah, your prayer has been recorded", altTa: "அல்ஹம்துலில்லாஹ், உங்கள் தொழுகை பதிவானது" },
];
/** Four screens of the app being built (simulator screenshots from the HuDa Right project). */
const INSIDE = [
  { src: "/app/real-schedule.webp", enT: "Daily schedule", taT: "தினசரி அட்டவணை", en: "Every prayer time of the day, each with its own reminder.", ta: "அன்றைய எல்லா தொழுகை நேரங்களும், ஒவ்வொன்றுக்கும் நினைவூட்டல்." },
  { src: "/app/real-qada.webp", enT: "Missed a prayer?", taT: "தொழுகை தவறியதா?", en: "It offers a Qada reminder, so it is not forgotten.", ta: "கழா நினைவூட்டல் தரும், அதனால் மறந்துபோகாது." },
  { src: "/app/real-fasting.webp", enT: "Fasting days", taT: "நோன்பு நாட்கள்", en: "Sahar and the fasting days of the Hijri month.", ta: "ஸஹர் நேரமும் ஹிஜ்ரி மாதத்தின் நோன்பு நாட்களும்." },
  { src: "/app/real-track.webp", enT: "Track every salah", taT: "ஒவ்வொரு தொழுகையும்", en: "Fard, Sunnah and Nafl, ticked off one by one.", ta: "ஃபர்ள், சுன்னத், நஃபில் — ஒவ்வொன்றாகக் குறிக்கலாம்." },
];

/** The app is still being built: every screen shown here is an early prototype (owner 2026-11-23). */
const PROTO = {
  en: { tag: "Prototype", note: "Early preview, not the final app — the screens will change as we build it." },
  ta: { tag: "முன்மாதிரி", note: "இது ஆரம்ப முன்னோட்டம், இறுதி ஆப் அல்ல — உருவாக்கும்போது திரைகள் மாறும்." },
};

function ProtoNote({ ta, light = false }: { ta: boolean; light?: boolean }) {
  const t = PROTO[ta ? "ta" : "en"];
  return (
    <p className={`proto ${light ? "proto-light" : ""}`}>
      <span className="proto-tag">{t.tag}</span>
      {t.note}
    </p>
  );
}

/** The questions, one open at a time (owner 2026-11-23): opening one closes the other. */
function QAList({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <>
      {items.map((q, n) => (
        <details key={n} className="qa" open={open === n}>
          <summary
            onClick={(e) => {
              e.preventDefault();
              setOpen(open === n ? -1 : n);
            }}
          >
            <span className="qa-n">{String(n + 1).padStart(2, "0")}</span>
            <span style={{ flex: 1, minWidth: 0 }}>{q.q}</span>
            <span className="qa-ic" aria-hidden="true">+</span>
          </summary>
          <p style={{ margin: 0, padding: "0 22px 20px 74px", fontSize: 15, lineHeight: 1.7, color: "#5a625e" }}>{q.a}</p>
        </details>
      ))}
    </>
  );
}

function AppFlow({ ta, label }: { ta: boolean; label: string }) {
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held || (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % FLOW.length), 3200);
    return () => window.clearInterval(t);
  }, [held]);
  return (
    <div className="phones flow" aria-label={label}>
      <div className="flow-phone">
        {FLOW.map((f, n) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f.src} src={f.src} alt={n === i ? (ta ? f.altTa : f.altEn) : ""} aria-hidden={n !== i} width={390} height={844} style={{ opacity: n === i ? 1 : 0 }} />
        ))}
      </div>
      <ol className="flow-steps">
        {FLOW.map((f, n) => (
          <li key={f.src}>
            <button type="button" aria-pressed={n === i} onClick={() => { setI(n); setHeld(true); }} className={n === i ? "on" : ""}>
              <span className="flow-n">{n + 1}</span>
              {ta ? f.ta : f.en}
            </button>
          </li>
        ))}
      </ol>
      <ProtoNote ta={ta} />
    </div>
  );
}

export default function AppClient() {
  const { lang, setLang } = useSiteLang();
  const [st, setSt] = useState<any>(initialState);
  usePageFonts([]);
  const self: any = {
    props: {},
    state: { ...st, lang },
    setState(p: any) {
      if (p && "lang" in p) setLang(p.lang);
      setSt((s: any) => ({ ...s, ...p }));
    },
  };
  const v: any = (function (this: any) {
    var self = this;
    var lang = this.state.lang, ta = lang === 'ta';
    var I = {"computer": "M14 21H16M14 21C13.1716 21 12.5 20.3284 12.5 19.5V17L12 17M14 21H10M10 21H8M10 21C10.8284 21 11.5 20.3284 11.5 19.5V17L12 17M12 17V21 M16 3H8C5.17157 3 3.75736 3 2.87868 3.87868C2 4.75736 2 6.17157 2 9V11C2 13.8284 2 15.2426 2.87868 16.1213C3.75736 17 5.17157 17 8 17H16C18.8284 17 20.2426 17 21.1213 16.1213C22 15.2426 22 13.8284 22 11V9C22 6.17157 22 4.75736 21.1213 3.87868C20.2426 3 18.8284 3 16 3Z", "location": "M13.6177 21.367C13.1841 21.773 12.6044 22 12.0011 22C11.3978 22 10.8182 21.773 10.3845 21.367C6.41302 17.626 1.09076 13.4469 3.68627 7.37966C5.08963 4.09916 8.45834 2 12.0011 2C15.5439 2 18.9126 4.09916 20.316 7.37966C22.9082 13.4393 17.599 17.6389 13.6177 21.367Z M15.5 11C15.5 12.933 13.933 14.5 12 14.5C10.067 14.5 8.5 12.933 8.5 11C8.5 9.067 10.067 7.5 12 7.5C13.933 7.5 15.5 9.067 15.5 11Z", "clock": "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M12 8V12L14 14", "checkCircle": "M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z M8 12.5L10.5 15L16 9", "bell": "M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18 M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z", "kaaba": "M3 22V5.9907C3 5.25783 3 4.8914 3.20387 4.62261C3.40774 4.35383 3.76006 4.25575 4.46471 4.0596L11.4647 2.11106C11.7307 2.03702 11.8637 2 12 2C12.1363 2 12.2693 2.03702 12.5353 2.11106L19.5353 4.0596C20.2399 4.25575 20.5923 4.35383 20.7961 4.62261C21 4.8914 21 5.25783 21 5.9907V22 M2 22H22 M3 9L11.5661 7.04882C11.8519 6.98373 12.1481 6.98373 12.4339 7.04882L21 9 M19.65 12.7L21 13M15.6 11.8L16.5 12M12.9 11.2L12 11L11.1 11.2M4.35 12.7L3 13M8.4 11.8L7.5 12 M12 7V22", "calendar": "M16 2V6M8 2V6 M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z M3 10H21 M12.1258 14H12.0008M12.1258 18H12.0008M7.625 14H7.5M7.625 18H7.5M16.625 14H16.5M12.2508 14C12.2508 14.1381 12.1389 14.25 12.0008 14.25C11.8628 14.25 11.7508 14.1381 11.7508 14C11.7508 13.8619 11.8628 13.75 12.0008 13.75C12.1389 13.75 12.2508 13.8619 12.2508 14ZM12.2508 18C12.2508 18.1381 12.1389 18.25 12.0008 18.25C11.8628 18.25 11.7508 18.1381 11.7508 18C11.7508 17.8619 11.8628 17.75 12.0008 17.75C12.1389 17.75 12.2508 17.8619 12.2508 18ZM7.75 14C7.75 14.1381 7.63807 14.25 7.5 14.25C7.36193 14.25 7.25 14.1381 7.25 14C7.25 13.8619 7.36193 13.75 7.5 13.75C7.63807 13.75 7.75 13.8619 7.75 14ZM7.75 18C7.75 18.1381 7.63807 18.25 7.5 18.25C7.36193 18.25 7.25 18.1381 7.25 18C7.25 17.8619 7.36193 17.75 7.5 17.75C7.63807 17.75 7.75 17.8619 7.75 18ZM16.75 14C16.75 14.1381 16.6381 14.25 16.5 14.25C16.3619 14.25 16.25 14.1381 16.25 14C16.25 13.8619 16.3619 13.75 16.5 13.75C16.6381 13.75 16.75 13.8619 16.75 14Z", "quran": "M19.6475 5.43668L18.9895 4.39419C18.6252 3.81704 18.443 3.52846 18.2044 3.50178C17.9657 3.4751 17.6993 3.74896 17.1664 4.29667C15.4443 6.06689 13.7221 5.80537 12 8.98839C10.2779 5.80537 8.55571 6.06689 6.83356 4.29667C6.30071 3.74896 6.03429 3.4751 5.79565 3.50178C5.557 3.52846 5.37485 3.81704 5.01054 4.39419L4.35251 5.43668C4.09827 5.83945 3.97115 6.04084 4.00553 6.2528C4.03991 6.46476 4.22324 6.60998 4.58991 6.90042L10.7724 11.7977C11.3634 12.2659 11.659 12.5 12 12.5C12.341 12.5 12.6366 12.2659 13.2276 11.7977L19.4101 6.90042C19.7768 6.60998 19.9601 6.46476 19.9945 6.2528C20.0288 6.04084 19.9017 5.83945 19.6475 5.43668Z M22 8.5L6 20.5V15.8043M2 8.5L18 20.5V15.8043", "wifiOff": "M8.5 14.5C9.62137 13.3944 10.9643 12.887 12.5 13.0212 M18.5 11.5C17.0073 10.1794 15.2848 9.27433 13.5 9.00012 M5.5 11.4999C6.59299 10.5891 7.778 9.91296 9 9.49989 M22 8.49989C18.0717 5.18273 13.7362 3.92879 9.5 4.73808 M2 8.5C3.22409 7.46632 4.5 6.5 5.5 6 M10.5 18a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M2 2L22 22", "user": "M20 21.0001C19.713 17.269 16.7289 14.3151 12.995 14.0662L12 13.9999C11.6446 14.0096 11.3134 14.0225 11.0008 14.0378C7.3 14.2192 4.28417 17.3057 4 21.0001 M8 6.99988a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z", "book": "M7.99978 3.5H6.60021C4.43183 3.5 3.34764 3.5 2.67399 4.17362C2.00034 4.84724 2.00029 5.93144 2.00021 8.09982L2 13.3998C1.99992 15.5684 1.99987 16.6526 2.67353 17.3263C3.34719 18 4.43146 18 6.6 18H8.95042C10.4329 18 11.7092 19.0464 11.9999 20.5V5.5C11.0556 4.24097 9.99989 3.5 7.99978 3.5Z M16.0001 3.5H17.3997C19.5681 3.5 20.6523 3.5 21.3259 4.17362C21.9996 4.84724 21.9996 5.93144 21.9997 8.09982L21.9999 13.3998C22 15.5684 22 16.6526 21.3264 17.3263C20.6527 18 19.5684 18 17.3999 18H15.0495C13.567 18 12.2907 19.0464 12 20.5V5.5C12.9443 4.24097 14 3.5 16.0001 3.5Z", "repeat": "M16.3884 3L17.3913 3.97574C17.8393 4.41165 18.0633 4.62961 17.9844 4.81481C17.9056 5 17.5888 5 16.9552 5H9.19422C5.22096 5 2 8.13401 2 12C2 13.4872 2.47668 14.8662 3.2895 16 M7.61156 21L6.60875 20.0243C6.16074 19.5883 5.93673 19.3704 6.01557 19.1852C6.09441 19 6.4112 19 7.04478 19H14.8058C18.779 19 22 15.866 22 12C22 10.5128 21.5233 9.13383 20.7105 8", "sun": "M17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12Z M12 2V3.5M12 20.5V22M19.0708 19.0713L18.0101 18.0106M5.98926 5.98926L4.9286 4.9286M22 12H20.5M3.5 12H2M19.0713 4.92871L18.0106 5.98937M5.98975 18.0107L4.92909 19.0714", "sparkles": "M15 2L15.5387 4.39157C15.9957 6.42015 17.5798 8.00431 19.6084 8.46127L22 9L19.6084 9.53873C17.5798 9.99569 15.9957 11.5798 15.5387 13.6084L15 16L14.4613 13.6084C14.0043 11.5798 12.4202 9.99569 10.3916 9.53873L8 9L10.3916 8.46127C12.4201 8.00431 14.0043 6.42015 14.4613 4.39158L15 2Z M7 12L7.38481 13.7083C7.71121 15.1572 8.84275 16.2888 10.2917 16.6152L12 17L10.2917 17.3848C8.84275 17.7112 7.71121 18.8427 7.38481 20.2917L7 22L6.61519 20.2917C6.28879 18.8427 5.15725 17.7112 3.70827 17.3848L2 17L3.70827 16.6152C5.15725 16.2888 6.28879 15.1573 6.61519 13.7083L7 12Z", "mosque": "M8.65309 9C5.18214 5.5 10.5125 3.75 12 2C13.4875 3.75 18.8179 5.5 15.3469 9H8.65309Z M18 12V11C18 10.0572 18 9.58579 17.7071 9.29289C17.4142 9 16.9428 9 16 9H8C7.05719 9 6.58579 9 6.29289 9.29289C6 9.58579 6 10.0572 6 11V12 M17 12H7C5.58579 12 4.87868 12 4.43934 12.4393C4 12.8787 4 13.5858 4 15V19C4 20.4142 4 21.1213 4.43934 21.5607C4.87868 22 5.58579 22 7 22H17C18.4142 22 19.1213 22 19.5607 21.5607C20 21.1213 20 20.4142 20 19V15C20 13.5858 20 12.8787 19.5607 12.4393C19.1213 12 18.4142 12 17 12Z M9.50009 22V19C9.48279 16 12 15 12 15C12 15 14.5172 16 14.4999 19V22", "check": "M5 14L8.5 17.5L19 6.5", "speed": "M13.5 13L17 9M14 15C14 16.1046 13.1046 17 12 17C10.8954 17 10 16.1046 10 15C10 13.8954 10.8954 13 12 13C13.1046 13 14 13.8954 14 15Z M6 12C6 8.68629 8.68629 6 12 6C13.0929 6 14.1175 6.29218 15 6.80269 M2.50006 12.0001C2.50006 7.52172 2.50006 5.28255 3.8913 3.8913C5.28255 2.50006 7.52172 2.50006 12.0001 2.50006C16.4784 2.50006 18.7176 2.50006 20.1088 3.8913C21.5001 5.28255 21.5001 7.52172 21.5001 12.0001C21.5001 16.4784 21.5001 18.7176 20.1088 20.1088C18.7176 21.5001 16.4784 21.5001 12.0001 21.5001C7.52172 21.5001 5.28255 21.5001 3.8913 20.1088C2.50006 18.7176 2.50006 16.4784 2.50006 12.0001Z", "home": "M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6247 7.49628 18.2976 6.46411L16.2976 4.90855C14.2331 3.30285 13.2009 2.5 12 2.5C10.7991 2.5 9.76689 3.30285 7.70242 4.90855L5.70241 6.46411C4.37533 7.49628 3.71179 8.01237 3.3559 8.74005C3 9.46773 3 10.3083 3 11.9896Z", "heart": "M2 8.69444C2 13.0348 7.58942 17.858 10.4107 19.9677C11.3601 20.6776 12.6399 20.6776 13.5893 19.9677C16.4106 17.858 22 13.0348 22 8.69444C22 5.82563 19.8947 3.5 17 3.5C15.5 3.5 14 4 12 6C10 4 8.5 3.5 7 3.5C4.10526 3.5 2 5.82563 2 8.69444Z"};
    var Tx = {
      en: {
        badge: 'Coming soon · Android & iOS', heroAccent: 'your daily prayer companion',
        heroBody: 'Everything in HuDa Web, plus a companion for your whole day: prayer times by your masjid or your own, Qada for missed prayers, tracking, Tasbih, Quran memorisation and a Noorani Qaida course — even offline.',
        soon: 'Coming soon', emailLabel: 'Email for launch news', notify: 'Tell me when it’s out', notifyNote: 'One email on launch day. Nothing else.',
        sampleScreens: 'Sample app screens', qibla: 'Qibla', qiblaNote: 'Sample · direction from your location',
        iqamah: 'Iqamah reminder', iqamahNote: '10 min before · sample', sampleScreen: 'Sample screen', hijriCity: '[Hijri date] · [City]',
        nextAsr: 'Next · Asr', sampleCountdown: 'sample countdown',
        inApp: 'In the app', builtA: 'Everything for the day’s ', builtB: 'five prayers', builtC: ' — and the Quran',
        builtLead: 'These are built and being tested now. The app opens to your next prayer.',
        later: 'Coming later', plannedTitle: 'Planned, not built yet', planned: 'Planned',
        webOrApp: 'Web or app?', twoA: 'Two HuDas, ', twoB: 'one purpose', appCol: 'HuDa – Right Guidance app', web: 'Web', app: 'App',
        useWeb: 'Use HuDa Web now', aboutApp: 'About the app', qEyebrow: 'Questions', qLead: 'Short answers about the HuDa – Right Guidance app. Something else on your mind? Write to us.', askUs: 'Ask us'
      },
      ta: {
        badge: 'விரைவில் · Android & iOS', heroAccent: 'உங்கள் தினசரி தொழுகைத் துணை',
        heroBody: 'HuDa Web-ல் உள்ள அனைத்தும், அதோடு உங்கள் நாள் முழுவதற்குமான துணை: உங்கள் பள்ளிவாசல் அல்லது நீங்கள் அமைக்கும் தொழுகை நேரங்கள், தவறிய தொழுகைகளுக்குக் கழா, பதிவுகள், தஸ்பீஹ், குர்ஆன் மனனம், நூரானி காயிதா பாடம் — இணையம் இல்லாதபோதும்.',
        soon: 'விரைவில்', emailLabel: 'வெளியீட்டுச் செய்திக்கான மின்னஞ்சல்', notify: 'வெளியானதும் எனக்குச் சொல்லுங்கள்', notifyNote: 'வெளியீட்டு நாளில் ஒரு மின்னஞ்சல் மட்டும். வேறு எதுவும் இல்லை.',
        sampleScreens: 'மாதிரி app திரைகள்', qibla: 'கிப்லா', qiblaNote: 'மாதிரி · உங்கள் இடத்திலிருந்து திசை',
        iqamah: 'இகாமத் நினைவூட்டல்', iqamahNote: '10 நிமிடம் முன் · மாதிரி', sampleScreen: 'மாதிரித் திரை', hijriCity: '[ஹிஜ்ரி தேதி] · [ஊர்]',
        nextAsr: 'அடுத்து · அஸ்ர்', sampleCountdown: 'மாதிரி கவுண்ட்டவுன்',
        inApp: 'App-ல் உள்ளவை', builtA: 'ஒரு நாளின் ', builtB: 'ஐந்து தொழுகைகளுக்கும்', builtC: ' தேவையானவை — குர்ஆனுடன்',
        builtLead: 'இவை உருவாக்கப்பட்டு இப்போது சோதிக்கப்படுகின்றன. App உங்கள் அடுத்த தொழுகையுடன் திறக்கும்.',
        later: 'பின்னர் வருபவை', plannedTitle: 'திட்டமிடப்பட்டவை, இன்னும் உருவாக்கப்படவில்லை', planned: 'திட்டம்',
        webOrApp: 'Web-ஆ, app-ஆ?', twoA: 'இரண்டு HuDa, ', twoB: 'ஒரே நோக்கம்', appCol: 'HuDa – Right Guidance app', web: 'Web', app: 'App',
        useWeb: 'இப்போதே HuDa Web பயன்படுத்துங்கள்', aboutApp: 'App பற்றி', qEyebrow: 'கேள்விகள்', qLead: 'HuDa – Right Guidance ஆப் பற்றிய சுருக்கமான பதில்கள். வேறு கேள்வி இருந்தால் எங்களுக்கு எழுதுங்கள்.', askUs: 'எங்களிடம் கேளுங்கள்'
      }
    }[lang];
    var dot = function (state) {
      if (state === 'done') return 'width:20px;height:20px;border-radius:50%;background:#2f8060;color:#fff;display:grid;place-items:center';
      if (state === 'next') return 'width:20px;height:20px;border-radius:50%;border:1.5px solid #d9b871;color:#d9b871;display:grid;place-items:center;box-sizing:border-box';
      return 'width:20px;height:20px;border-radius:50%;border:1.5px solid rgba(255,255,255,.3);color:transparent;display:grid;place-items:center;box-sizing:border-box';
    };
    var pn = ta ? ['ஃபஜ்ர்', 'லுஹ்ர்', 'அஸ்ர்', 'மஃக்ரிப்', 'இஷா'] : ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    var prayers = [[pn[0], 'done'], [pn[1], 'done'], [pn[2], 'next'], [pn[3], ''], [pn[4], '']].map(function (p) {
      return { n: p[0], dot: dot(p[1]), icon: p[1] === 'next' ? I.clock : I.check };
    });
    var tabs = [I.quran, I.speed, I.home, I.kaaba, I.heart].map(function (ic, i) {
      return { icon: ic, style: 'width:36px;height:36px;border-radius:12px;display:grid;place-items:center;' + (i === 2 ? 'background:#d9b871;color:#0f2e25' : 'color:#d8cdb8') };
    });
    var TT = ['#d6ebe0', '#e8d19a', '#f5f1e8', '#aed7c1', '#e9e2d3', '#eef6f1'];
    var built = (ta ? [
      { title: "HuDa Web-ல் உள்ள அனைத்தும்", body: `${RECITER_COUNT} காரிகள் (${WORD_SYNC_RECITER_COUNT} பேருக்கு வார்த்தைக்கு வார்த்தை ஒளிர்வு), தஜ்வீத் நிறங்கள், 47 மொழிகளில் பொருள், பொருள் ஒலி.`, icon: I.quran },
      { title: "குர்ஆன் மனனம்", body: "சூராக்களை மனப்பாடம் செய்ய உதவும் ஹிஃப்ழ் கருவிகள்.", icon: I.repeat },
      { title: "குர்ஆன் ஓதக் கற்க", body: "அரபி எழுத்துகளிலிருந்து தொடங்கும் நூரானி காயிதா பாணி பாடம்.", icon: I.book },
      { title: "தொழுகை நேரங்கள்", body: "உங்கள் பள்ளிவாசலின் நேரம், உங்கள் இருப்பிடம், அல்லது நீங்களே அமைக்கும் நேரம்.", icon: I.mosque },
      { title: "உங்கள் தினசரி தொழுகைப் பயணம்", body: "அடுத்த தொழுகைக்கு நேரடி கவுண்ட்டவுன், பின் அதற்கடுத்தது — தஹஜ்ஜுத் உட்பட.", icon: I.clock },
      { title: "கழா — தவறிய தொழுகைகள்", body: "தொழ முடியாமல் போன தொழுகை கழா பட்டியலுக்குச் செல்லும்; பின்னர் வேறு நேரத்தில் தொழுது முடிக்கலாம்.", icon: I.checkCircle },
      { title: "பதிவுகள்", body: "தொழுகை, தஸ்பீஹ் எண்ணிக்கை, ஹஜ், உம்ரா — அனைத்தும் ஒரே இடத்தில்.", icon: I.speed },
      { title: "தஸ்பீஹ்", body: "பல வகையான திக்ர்கள், அதோடு நீங்களே சேர்க்கும் தஸ்பீஹ்.", icon: I.sparkles },
      { title: "அதான், இகாமத் நினைவூட்டல்கள்", body: "இகாமத்துக்கு முன் நினைவூட்டல், தினசரி / வாராந்திர / மாதாந்திர நாட்காட்டி, உங்கள் நேரத்தை அமைக்கலாம்.", icon: I.bell },
      { title: "கிப்லா திசைகாட்டி", body: "நீங்கள் நிற்கும் இடத்திலிருந்து கிப்லாவைக் காட்டும்.", icon: I.kaaba },
      { title: "ஹிஜ்ரி தேதி, நோன்பு நாட்கள்", body: "முகப்புத் திரையில் இன்றைய ஹிஜ்ரி தேதி; ஸஹர் கவுண்ட்டவுனுடன் நோன்பு நாள் அட்டை.", icon: I.calendar },
      { title: "Offline-லும், கணக்கு இல்லாமலும்", body: "இணையம் இல்லாமல் இயங்கும்; Guest-ஆகத் தொடங்கலாம் அல்லது உள்நுழையலாம்.", icon: I.wifiOff }
    ] : [
      { title: "Everything in HuDa Web", body: `${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlight, Tajweed colours, the meaning in 47 languages and spoken meaning.`, icon: I.quran },
      { title: "Memorise the Quran", body: "Hifz tools to help you learn Surahs by heart.", icon: I.repeat },
      { title: "Learn to read the Quran", body: "A Noorani Qaida–style course, starting from the Arabic letters.", icon: I.book },
      { title: "Prayer times", body: "By your masjid, by your location, or your own custom times.", icon: I.mosque },
      { title: "Your daily prayer journey", body: "A live countdown to the next prayer, then the next — Tahajjud included.", icon: I.clock },
      { title: "Qada for missed prayers", body: "A prayer you couldn’t pray goes to your Qada list, to make up at another time.", icon: I.checkCircle },
      { title: "Tracking", body: "Salah, tasbih counts, Hajj and Umrah — all in one place.", icon: I.speed },
      { title: "Tasbih", body: "Many kinds of dhikr, plus your own custom tasbih.", icon: I.sparkles },
      { title: "Athan & Iqamah reminders", body: "Alerts before Iqamah, a daily / weekly / monthly calendar, and your own times.", icon: I.bell },
      { title: "Qibla compass", body: "Points to the Qibla from where you stand.", icon: I.kaaba },
      { title: "Hijri date & fasting days", body: "Today’s Hijri date on the home screen, and a fasting-day card with the Sahar countdown.", icon: I.calendar },
      { title: "Offline, guest or signed in", body: "Works without the internet; start as a guest or sign in.", icon: I.wifiOff }
    ]).map(function (f, i) { f.tint = TT[i % TT.length]; return f; });
    var planned = ta ? [
      { title: "இலக்குகள், சாதனைகள்", body: "சிறிய தினசரி இலக்குகள், மென்மையாகக் கண்காணிக்கப்படும்.", icon: I.sparkles },
      { title: "Mac, Windows ஆப்", body: "பலர் கேட்டால், கணினிக்கும் HuDa app.", icon: I.computer }
    ] : [
      { title: "Goals & achievements", body: "Small daily goals, gently tracked.", icon: I.sparkles },
      { title: "Mac & Windows apps", body: "If enough people ask, HuDa on your computer too.", icon: I.computer }
    ];
    var cmp = ta ? [
      { k: "எதற்காக", web: "குர்ஆனைக் கேட்கவும் படிக்கவும்", app: "HuDa Web-ல் உள்ள அனைத்தும், அதோடு உங்கள் தொழுகை நாள்" },
      { k: "குர்ஆன்", web: `${RECITER_COUNT} காரிகள் (${WORD_SYNC_RECITER_COUNT} பேருக்கு வார்த்தைக்கு வார்த்தை ஒளிர்வு), தஜ்வீத் நிறங்கள், வாசிப்பு முறை`, app: "HuDa Web போலவே, அதோடு முஸ்ஹஃப், எழுத்து ஒலி" },
      { k: "பொருள்", web: "47 மொழிகள்; ஆறு மொழிகளில் பொருள் ஒலி", app: "HuDa Web போலவே" },
      { k: "மனனம்", web: "—", app: "சூராக்களை மனப்பாடம் செய்ய ஹிஃப்ழ் கருவிகள்" },
      { k: "கற்க", web: "—", app: "அரபி எழுத்துகளிலிருந்து நூரானி காயிதா பாணி பாடம்" },
      { k: "தொழுகை", web: "தொழுகை நேரங்கள், தினசரி நினைவூட்டல்", app: "பள்ளிவாசல் / இருப்பிடம் / உங்கள் நேரம்; கழா; இகாமத் நினைவூட்டல்கள்; கிப்லா" },
      { k: "பதிவுகள்", web: "—", app: "தொழுகை, தஸ்பீஹ் எண்ணிக்கை, ஹஜ், உம்ரா" },
      { k: "தஸ்பீஹ்", web: "—", app: "பல வகை திக்ர்கள், அதோடு உங்கள் சொந்த தஸ்பீஹ்" },
      { k: "இணையம் இல்லாமல்", web: "உலாவியிலிருந்து முகப்புத் திரையில் சேர்க்கலாம்", app: "Offline-ல் முதலில் சேமிக்கும்; இணையம் வந்ததும் ஒத்திசைக்கும்" },
      { k: "எங்கே", web: "எந்த உலாவியிலும், இன்றே", app: "Android & iOS — விரைவில், இன் ஷா அல்லாஹ் (பலர் கேட்டால் Mac, Windows)" }
    ] : [
      { k: "Made for", web: "Listening to and reading the Quran", app: "Everything in HuDa Web, plus your day of prayer" },
      { k: "Quran", web: `${RECITER_COUNT} reciters, ${WORD_SYNC_RECITER_COUNT} with word-by-word highlight, Tajweed colours, reading mode`, app: "Same as HuDa Web, plus the Mushaf and letter-by-letter audio" },
      { k: "Meaning", web: "47 languages; spoken meaning in six languages", app: "Same as HuDa Web" },
      { k: "Memorise", web: "—", app: "Hifz tools to learn Surahs by heart" },
      { k: "Learn", web: "—", app: "A Noorani Qaida–style course from the Arabic letters" },
      { k: "Prayer", web: "Prayer times and a daily reminder", app: "Times by masjid, location or your own; Qada; Iqamah reminders; Qibla" },
      { k: "Tracking", web: "—", app: "Salah, tasbih counts, Hajj and Umrah" },
      { k: "Tasbih", web: "—", app: "Many kinds of dhikr, plus your own" },
      { k: "Offline", web: "Add to your home screen from the browser", app: "Offline-first; syncs when online" },
      { k: "Where", web: "Any browser, today", app: "Android & iOS — coming soon, in shā’ Allāh (Mac & Windows later, if people ask)" }
    ];
    return {
      lang: lang, t: Tx,
      setLang: function (v) { self.setState({ lang: v === 'ta' ? 'ta' : 'en' }); },
      noop: function (e) { if (e && e.preventDefault) e.preventDefault(); },
      prayers: prayers, tabs: tabs, built: built, planned: planned, cmp: cmp,
      qs: ta ? [
        { q: 'இது HuDa Web போலவேதானா?', a: 'HuDa Web-ல் உள்ள அனைத்தும் இதில் உண்டு, அதோடு பள்ளிவாசல் / உங்கள் தொழுகை நேரங்கள், கழா, பதிவுகள், தஸ்பீஹ், மனனம், நூரானி காயிதா பாடம்.' },
        { q: 'App எப்போது வெளிவரும்?', a: 'இப்போது உருவாக்கி வருகிறோம்; தேதி இன்னும் முடிவாகவில்லை, ஆனால் விரைவில் வரும், இன் ஷா அல்லாஹ். மேலே உங்கள் மின்னஞ்சலைக் கொடுத்தால், வெளியீட்டு நாளில் எழுதுவோம்.' },
        { q: 'கணக்கு தேவையா?', a: 'இல்லை. Guest-ஆகத் தொடங்கலாம்; சாதனங்களுக்கு இடையே பதிவை வைத்திருக்க email, Google அல்லது தொலைபேசி எண் மூலம் உள்நுழையலாம்.' },
        { q: 'கட்டணம் உண்டா?', a: 'இல்லை. HuDa Web போலவே செயலியும் இலவசம், விளம்பரங்கள் இல்லை.' }
      ] : [
        { q: 'Is it the same as HuDa Web?', a: 'It has everything HuDa Web has, plus prayer times by your masjid or your own, Qada, tracking, Tasbih, memorisation and a Noorani Qaida course.' },
        { q: 'When will the app be out?', a: 'We are building it now and there is no fixed date yet, but it is coming soon, in shā’ Allāh. Leave your email above and we will write to you on launch day.' },
        { q: 'Do I need an account?', a: 'No. You can start in guest mode, or sign in with email, Google or your phone number to keep your log across devices.' },
        { q: 'Will it cost anything?', a: 'No. Like HuDa Web, the app is free and has no ads.' }
      ]
    };
  
  }).call(self);
  return (
    <div lang={lang}>
      <style>{PAGE_CSS}</style>
      <div lang={v.lang} style={css("font-family:var(--font-poppins),var(--font-site-tamil),system-ui,sans-serif;color:#141716;background:#fbf9f4;width:100%;overflow-x:hidden")}>
  <style>{`
    .feat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    .plan-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
    .cmp-row{display:grid;grid-template-columns:200px minmax(0,1fr) minmax(0,1fr);gap:0;border-top:1px solid #e9e2d3}
    .cmp-row > *{padding:16px 18px;box-sizing:border-box;min-width:0}
    .cmp-head{display:grid;grid-template-columns:200px minmax(0,1fr) minmax(0,1fr)}
    .cmp-head > *{padding:18px;box-sizing:border-box}
    .cmp-lbl{display:none}
    .phones.flow{height:auto!important;display:flex;flex-direction:column;align-items:center;gap:20px}
    .flow-phone{position:relative;width:270px;aspect-ratio:390/844;padding:10px;border-radius:44px;background:#141716;box-sizing:content-box;box-shadow:0 40px 90px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06)}
    .flow-phone img{position:absolute;inset:10px;width:calc(100% - 20px);height:calc(100% - 20px);object-fit:cover;border-radius:34px;transition:opacity .6s ease}
    .flow-steps{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
    .flow-steps button{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:6px 14px 6px 6px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#d8cdb8;font:inherit;font-size:13px;font-weight:600;cursor:pointer;transition:background .2s,color .2s}
    .flow-steps button.on{background:#d9b871;border-color:#d9b871;color:#0f2e25}
    .flow-n{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.12);font-size:12px}
    .flow-steps button.on .flow-n{background:#0f2e25;color:#e8d19a}
    @media (max-width:640px){.flow-phone{width:230px}}
    .proto{margin:0;display:flex;align-items:center;gap:10px;max-width:420px;font-size:12.5px;line-height:1.5;color:#d8cdb8;text-align:left}
    .proto-tag{flex:none;padding:4px 10px;border-radius:999px;border:1px dashed #d9b871;color:#e8d19a;font-size:11px;font-weight:700;letter-spacing:.5px;text-transform:uppercase}
    .proto-light{color:#5a625e}
    .proto-light .proto-tag{border-color:#a97c33;color:#a97c33}
    .inside{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(16px,2.4vw,28px)}
    .inside-phone{aspect-ratio:1206/2622;padding:6px;border-radius:30px;background:#141716;box-shadow:0 22px 44px rgba(15,46,37,.18);transition:transform .25s}
    .inside li:hover .inside-phone{transform:translateY(-4px)}
    .inside-phone img{display:block;width:100%;height:100%;object-fit:cover;border-radius:24px}
    .inside-t{margin:16px 0 0;font-size:16px;font-weight:600;color:#0f2e25}
    .inside-b{margin:4px 0 0;font-size:14px;line-height:1.6;color:#5a625e}
    @media (max-width:900px){.inside{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .qa-wrap{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(28px,5vw,64px);align-items:start}
    .qa-side{position:relative}
    .qa-phone{margin-top:32px;width:180px;height:390px;padding:7px;border-radius:30px;background:#141716;box-sizing:border-box;transform:rotate(-4deg);box-shadow:0 24px 50px rgba(15,46,37,.25)}
    .qa{background:#fff;border:1px solid #e9e2d3;border-radius:20px;transition:border-color .2s,box-shadow .2s}
    .qa:hover{border-color:#aed7c1}
    .qa[open]{border-color:#aed7c1;box-shadow:0 14px 30px rgba(15,46,37,.08)}
    .qa summary{list-style:none;display:flex;align-items:center;gap:16px;cursor:pointer;padding:18px 22px;font-weight:600;font-size:16px;line-height:1.45;color:#0f2e25}
    .qa summary::-webkit-details-marker{display:none}
    .qa-n{flex:none;display:inline-grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#eef6f1;color:#1a5140;font-size:13px;font-weight:700}
    .qa[open] .qa-n{background:#1a5140;color:#fff}
    .qa-ic{flex:none;display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;border:1px solid #d8cdb8;color:#1a5140;font-size:18px;line-height:1;transition:transform .2s}
    .qa[open] .qa-ic{transform:rotate(45deg)}
    @media (max-width:900px){.qa-wrap{grid-template-columns:minmax(0,1fr)}.qa-phone{display:none}}
    @media (max-width:640px){.qa summary{padding:16px;gap:12px}.qa p{padding:0 16px 18px 64px!important}}
    .chip{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:600;letter-spacing:.3px;padding:4px 10px;border-radius:999px;white-space:nowrap}
    @media (max-width:1024px){.feat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.plan-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media (max-width:760px){
      .cmp-head{display:none}
      .cmp-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-top:0;background:#fff;border:1px solid #e9e2d3;border-radius:18px;overflow:hidden;margin-top:10px}
      .cmp-row > :first-child{grid-column:1/-1;background:#f5f1e8;font-weight:600;padding:12px 16px}
      .cmp-row > *{padding:12px 16px}
      .cmp-lbl{display:block;font-size:11px;letter-spacing:1px;text-transform:uppercase;font-weight:600;margin-bottom:4px}
      .cmp-box{border:0!important;background:transparent!important}
    }
    @media (max-width:640px){.feat-grid{grid-template-columns:minmax(0,1fr)}.plan-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.plan-grid > :last-child{grid-column:1/-1}}
  `}</style>

{/* HERO */}
<section style={css("position:relative;overflow:hidden;background:#081b16;color:#fbf9f4")}>
  {/* Owner 2026-11-30: the scene could hardly be seen — a brighter one (Al-Insan), less dimmed. */}
  <img src={M("/assets/images/surah/076-al-insan.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.5")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(160deg,rgba(8,27,22,.35) 0%,rgba(8,27,22,.75) 60%,#081b16 100%)")}></div>
  <div style={css("position:relative")}>
    <SiteNav active="app" tone="dark" />
  </div>
  <div className="wrap" style={css("position:relative;padding-top:clamp(30px,5vw,56px);padding-bottom:clamp(56px,8vw,90px)")}>
    <div className="hero-row">
      <div style={css("flex:1 1 0;min-width:0")}>
        <span style={css("display:inline-flex;align-items:center;gap:8px;background:rgba(217,184,113,.18);border:1px solid rgba(217,184,113,.55);color:#e8d19a;font-size:12px;font-weight:600;padding:7px 14px;border-radius:999px")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M12 8V12L14 14" /></svg>{v.t.badge}</span>
        <h1 style={css("margin:18px 0 0;font-size:clamp(34px,5.4vw,58px);line-height:1.1;font-weight:600;letter-spacing:-1px")}>HuDa – Right Guidance: <span style={css("font-family:var(--font-site-accent),serif;font-style:italic;color:#e8d19a")}>{v.t.heroAccent}</span></h1>
        <p style={css("margin:18px 0 0;font-size:clamp(15px,1.6vw,18px);line-height:1.65;color:#e9e2d3;max-width:540px")}>{v.t.heroBody}</p>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:26px")}>
          <span style={css("display:inline-flex;align-items:center;gap:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.25);border-radius:16px;padding:10px 18px;color:#f5f1e8;min-height:56px;box-sizing:border-box;flex:1 1 170px;max-width:230px")}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M17.9405 12.4311C17.7073 13.3831 16.4665 14.0669 13.9848 15.4344C11.2857 16.9217 9.93612 17.6654 8.84297 17.3789C8.47274 17.2819 8.13174 17.1112 7.84541 16.8797C7 16.1963 7 14.7773 7 11.9394C7 9.10157 7 7.68264 7.84541 6.99915C8.13174 6.76766 8.47274 6.59704 8.84297 6.5C9.93612 6.21349 11.2857 6.95715 13.9848 8.44448C16.4665 9.81199 17.7073 10.4957 17.9405 11.4478C18.0198 11.7717 18.0198 12.1072 17.9405 12.4311Z M8 17L16 9.61432M8 7L16 14.3857 M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" /></svg>
            <span style={css("font-size:12px;line-height:1.3;color:#d8cdb8")}>Google Play<br /><b style={css("font-size:15px;font-weight:600;color:#fff")}>{v.t.soon}</b></span>
          </span>
          <span style={css("display:inline-flex;align-items:center;gap:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.25);border-radius:16px;padding:10px 18px;color:#f5f1e8;min-height:56px;box-sizing:border-box;flex:1 1 170px;max-width:230px")}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z M11 7L12 8.66667M17 17L13.4 11 M13 7L7 17 M6.5 14H12.5M17.5 14L15.5 14" /></svg>
            <span style={css("font-size:12px;line-height:1.3;color:#d8cdb8")}>App Store<br /><b style={css("font-size:15px;font-weight:600;color:#fff")}>{v.t.soon}</b></span>
          </span>
        </div>
        <form onSubmit={submitLaunchNotify} style={css("margin-top:24px;display:flex;gap:10px;flex-wrap:wrap;max-width:540px")}>
          <label htmlFor="app-email" style={css("position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)")}>{v.t.emailLabel}</label>
          <input id="app-email" type="email" placeholder="you@example.com" style={css("flex:1 1 220px;min-width:0;border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:13px 20px;font:inherit;font-size:15px;min-height:52px;box-sizing:border-box;background:rgba(255,255,255,.08);color:#fff")} />
          <button type="submit" style={css("flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;background:#d9b871;color:#0f2e25;font:inherit;font-weight:600;font-size:15px;padding:13px 24px;border-radius:999px;min-height:52px;cursor:pointer")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18 M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z" /></svg>{v.t.notify}</button>
        </form>
        <p style={css("margin:10px 0 0;font-size:12px;color:#d8cdb8")}>{v.t.notifyNote}</p>
      </div>

      {/* Phones: sample screens built in HTML */}
      <AppFlow ta={v.lang === "ta"} label={v.t.sampleScreens} />
    </div>
  </div>
</section>

{/* BUILT FEATURES */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <p className="eyebrow" style={css("color:#a97c33;text-align:center")}>{v.t.inApp}</p>
  <h2 className="h2" style={css("text-align:center;max-width:780px;margin-left:auto;margin-right:auto")}>{v.t.builtA}<span style={css("font-family:var(--font-site-accent),serif;font-style:italic;color:#a97c33")}>{v.t.builtB}</span>{v.t.builtC}</h2>
  <p style={css("margin:14px auto 0;max-width:640px;text-align:center;font-size:15px;line-height:1.7;color:#5a625e")}>{v.t.builtLead}</p>
  <div className="feat-grid" style={css("margin-top:36px")}>
    {(v.built || []).map((f: any, $index: number) => (<Fragment key={$index}>
      <article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:12px;box-sizing:border-box")}>
        <div style={css("display:flex;align-items:center;justify-content:space-between;gap:10px")}>
          <span style={css(`width:48px;height:48px;border-radius:15px;background:${f.tint};color:#0f2e25;display:grid;place-items:center;flex:none`)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={f.icon} /></svg>
          </span>
          <span className="chip" style={css("background:#eef6f1;color:#1f664c")}>{v.t.inApp}</span>
        </div>
        <h3 style={css("margin:0;font-size:18px;font-weight:600;color:#0f2e25;line-height:1.3")}>{f.title}</h3>
        <p style={css("margin:0;font-size:14px;line-height:1.65;color:#5a625e")}>{f.body}</p>
      </article>
    </Fragment>))}
  </div>
</section>

{/* PLANNED */}
<section className="wrap" style={css("padding-top:clamp(56px,7vw,88px)")}>
  <div style={css("background:#f5f1e8;border:1px solid #e9e2d3;border-radius:28px;padding:clamp(24px,4vw,40px)")}>
    <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap")}>
      <div>
        <p className="eyebrow" style={css("color:#a97c33")}>{v.t.later}</p>
        <h2 style={css("margin:8px 0 0;font-size:clamp(24px,3vw,32px);font-weight:600;color:#0f2e25")}>{v.t.plannedTitle}</h2>
      </div>
      <span className="chip" style={css("border:1px solid #c69749;color:#a97c33")}>{v.t.planned}</span>
    </div>
    <div className="plan-grid" style={css("margin-top:22px")}>
      {(v.planned || []).map((p: any, $index: number) => (<Fragment key={$index}>
        <div style={css("background:#fff;border:1px dashed #d8cdb8;border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:10px;box-sizing:border-box")}>
          <span style={css("width:40px;height:40px;border-radius:12px;background:#fbf9f4;color:#a97c33;display:grid;place-items:center")}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p.icon} /></svg>
          </span>
          <b style={css("font-size:15px;font-weight:600;color:#0f2e25;line-height:1.3")}>{p.title}</b>
          <span style={css("font-size:13px;line-height:1.55;color:#5a625e")}>{p.body}</span>
        </div>
      </Fragment>))}
    </div>
  </div>
</section>

{/* WEB VS APP */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <p className="eyebrow" style={css("color:#1f664c;text-align:center")}>{v.t.webOrApp}</p>
  <h2 className="h2" style={css("text-align:center;max-width:760px;margin-left:auto;margin-right:auto")}>{v.t.twoA}<span style={css("font-family:var(--font-site-accent),serif;font-style:italic;color:#1f664c")}>{v.t.twoB}</span></h2>
  <div className="cmp-box" style={css("margin-top:32px;background:#fff;border:1px solid #e9e2d3;border-radius:24px;overflow:hidden")}>
    <div className="cmp-head" style={css("background:#0f2e25;color:#f5f1e8;font-weight:600;font-size:15px")}>
      <span></span>
      <span style={css("display:flex;align-items:center;gap:10px")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e8d19a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 21H16M14 21C13.1716 21 12.5 20.3284 12.5 19.5V17L12 17M14 21H10M10 21H8M10 21C10.8284 21 11.5 20.3284 11.5 19.5V17L12 17M12 17V21 M16 3H8C5.17157 3 3.75736 3 2.87868 3.87868C2 4.75736 2 6.17157 2 9V11C2 13.8284 2 15.2426 2.87868 16.1213C3.75736 17 5.17157 17 8 17H16C18.8284 17 20.2426 17 21.1213 16.1213C22 15.2426 22 13.8284 22 11V9C22 6.17157 22 4.75736 21.1213 3.87868C20.2426 3 18.8284 3 16 3Z" /></svg>HuDa Web Quran</span>
      <span style={css("display:flex;align-items:center;gap:10px")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e8d19a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z" /></svg>{v.t.appCol}</span>
    </div>
    {(v.cmp || []).map((c: any, $index: number) => (<Fragment key={$index}>
      <div className="cmp-row">
        <span style={css("font-size:14px;font-weight:600;color:#0f2e25")}>{c.k}</span>
        <span style={css("font-size:14px;line-height:1.55;color:#2c322f")}><span className="cmp-lbl" style={css("color:#1f664c")}>{v.t.web}</span>{c.web}</span>
        <span style={css("font-size:14px;line-height:1.55;color:#2c322f;background:#fbf9f4")}><span className="cmp-lbl" style={css("color:#a97c33")}>{v.t.app}</span>{c.app}</span>
      </div>
    </Fragment>))}
  </div>
  <div style={css("display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:24px")}>
    <a href="/web-quran" style={css("display:inline-flex;align-items:center;gap:8px;background:#1a5140;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px;min-height:48px;box-sizing:border-box")}>{v.t.useWeb}
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18.5 12L4.99997 12 M13 18C13 18 19 13.5811 19 12C19 10.4188 13 6 13 6" /></svg></a>
  </div>
</section>

{/* QUESTIONS — redesigned (owner 2026-11-23: "too empty"): a sand band, the heading with a
    line, two ways onward and the app's "prayer recorded" screen on the left; numbered
    questions opening and closing on the right, the first one open. */}
<section style={css("background:#f5f1e8;border-top:1px solid #e9e2d3;margin-top:clamp(64px,8vw,100px)")}>
  {/* Inside the app: four screens from the app being built (HuDa Right simulator, 2026-11). */}
  <div className="wrap" style={css("padding-top:clamp(56px,7vw,90px)")}>
    <div style={css("display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 24px;margin-bottom:28px")}>
      <div>
        <p className="eyebrow" style={css("color:#a97c33")}>{v.lang === "ta" ? "ஆப்பின் உள்ளே" : "Inside the app"}</p>
        <h2 className="h2" style={css("font-size:clamp(26px,3vw,36px);line-height:1.2")}>{v.lang === "ta" ? "இப்போது உருவாகிக்கொண்டிருக்கிறது" : "Being built right now"}</h2>
      </div>
      <ProtoNote ta={v.lang === "ta"} light />
    </div>
    <ul className="inside">
      {INSIDE.map((x) => (
        <li key={x.src}>
          <div className="inside-phone">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.src} alt={v.lang === "ta" ? x.ta : x.en} width={560} height={1218} loading="lazy" />
          </div>
          <p className="inside-t">{v.lang === "ta" ? x.taT : x.enT}</p>
          <p className="inside-b">{v.lang === "ta" ? x.ta : x.en}</p>
        </li>
      ))}
    </ul>
  </div>
  <div className="wrap qa-wrap" style={css("padding-top:clamp(48px,6vw,80px);padding-bottom:clamp(56px,7vw,90px)")}>
    <div className="qa-side">
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.qEyebrow}</p>
      <h2 className="h2" style={css("font-size:clamp(28px,3.4vw,40px);line-height:1.15")}>{v.t.aboutApp}</h2>
      <p style={css("margin:14px 0 0;font-size:16px;line-height:1.7;color:#5a625e;max-width:420px")}>{v.t.qLead}</p>
      <div style={css("display:flex;gap:10px;flex-wrap:wrap;margin-top:24px")}>
        <a href="/web-quran" style={css("display:inline-flex;align-items:center;gap:8px;background:#1a5140;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:999px;min-height:46px;box-sizing:border-box")}>{v.t.useWeb} →</a>
        <a href="/contact" style={css("display:inline-flex;align-items:center;gap:8px;background:#fff;border:1px solid #d8cdb8;color:#0f2e25;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:999px;min-height:46px;box-sizing:border-box")}>{v.t.askUs}</a>
      </div>
    </div>
    <div style={css("display:flex;flex-direction:column;gap:12px;min-width:0")}>
      <QAList items={v.qs || []} />
    </div>
  </div>
</section>


</div>
    </div>
  );
}
