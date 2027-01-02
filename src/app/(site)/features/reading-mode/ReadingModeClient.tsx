// @ts-nocheck — ported from the approved design canvas (Feature-Reading-Mode.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { Fragment, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { ReadingDemo } from "@/components/site/ReadingDemo";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT } from "@/lib/data/reciterCounts";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.two-col{display:flex;gap:24px}\n.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .g4{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .two-col > *{flex:none!important;width:100%;box-sizing:border-box}\n .g3{grid-template-columns:minmax(0,1fr)}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .g2{grid-template-columns:minmax(0,1fr)}\n .frame-stage{height:300px!important}\n .frame-ar{font-size:30px!important}\n .card-pad{padding:26px 22px!important}\n}\n.fcard{transition:border-color .2s,transform .2s}\n.fcard:hover{border-color:#aed7c1;transform:translateY(-3px)}\n.legend{display:flex;justify-content:center;gap:10px 18px;flex-wrap:wrap}\n.pill{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#d8cdb8}\n.step-n{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#1a5140;color:#fff;font-weight:600;flex:none}\n@media (max-width:640px){\n .demo-ar{font-size:30px!important}\n .mushaf-ar{font-size:26px!important}\n}\n[lang=\"ta\"] .hero-h1{font-size:clamp(28px,3.4vw,40px)!important;line-height:1.3!important;letter-spacing:0!important}\n[lang=\"ta\"] .hero-acc{font-style:normal!important}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {  var l = 'en'; try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {} this.state = { lang: l === 'ta' ? 'ta' : 'en' }; 
  }).call(o, {});
  return o.state || {};
}

// The Mushaf's last page, 604: Al-Ikhlas, Al-Falaq, An-Nas (owner 2026-11-23: not Al-Fatihah everywhere).
const RM_PAGE = [{ surah: 112, from: 1, to: 4 }, { surah: 113, from: 1, to: 5 }, { surah: 114, from: 1, to: 6 }];
/** Page 604 recited by Abdur-Rahman As-Sudais as one clip; [seconds, surah, ayah, word] for every word, by forced alignment. */
const RM_RECITATION = { src: "/home/audio/rm-604.mp3", times: [[0.06, 112, 1, 0], [0.48, 112, 1, 1], [0.9, 112, 1, 2], [1.94, 112, 1, 3], [3.2, 112, 2, 0], [4.28, 112, 2, 1], [5.66, 112, 3, 0], [6.1, 112, 3, 1], [6.72, 112, 3, 2], [7.36, 112, 3, 3], [8.36, 112, 4, 0], [8.98, 112, 4, 1], [9.7, 112, 4, 2], [10.48, 112, 4, 3], [11.56, 112, 4, 4], [13.54, 113, 1, 0], [13.92, 113, 1, 1], [14.68, 113, 1, 2], [15.66, 113, 1, 3], [16.52, 113, 2, 0], [17.26, 113, 2, 1], [17.84, 113, 2, 2], [18.28, 113, 2, 3], [19.48, 113, 3, 0], [20.38, 113, 3, 1], [21.04, 113, 3, 2], [22.2, 113, 3, 3], [22.86, 113, 3, 4], [24.04, 113, 4, 0], [24.96, 113, 4, 1], [25.36, 113, 4, 2], [27.6, 113, 4, 3], [27.94, 113, 4, 4], [28.9, 113, 5, 0], [30.14, 113, 5, 1], [30.86, 113, 5, 2], [32.42, 113, 5, 3], [33.28, 113, 5, 4], [35.24, 114, 1, 0], [35.62, 114, 1, 1], [36.48, 114, 1, 2], [37.52, 114, 1, 3], [38.66, 114, 2, 0], [39.38, 114, 2, 1], [40.74, 114, 3, 0], [41.66, 114, 3, 1], [44.44, 114, 4, 0], [45.34, 114, 4, 1], [46.14, 114, 4, 2], [47.38, 114, 4, 3], [50.56, 114, 5, 0], [51.36, 114, 5, 1], [52.44, 114, 5, 2], [52.88, 114, 5, 3], [53.76, 114, 5, 4], [55.5, 114, 6, 0], [55.94, 114, 6, 1], [57.66, 114, 6, 2]] as [number, number, number, number][] };

export default function ReadingModeClient() {
  const { lang, setLang } = useSiteLang();
  const [st, setSt] = useState<any>(initialState);
  usePageFonts([1]);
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
    var D = { en: {"r1": "Features", "r2": "Reading mode", "r3": "Feature · Read", "r4": "The whole Surah,", "r5": "like a Mushaf page", "r6": "Switch to Reading mode and the Surah appears page by page, the way it is printed in the Madinah Mushaf — in Uthmani or IndoPak script, with Tajweed colours and the waqf (stop) signs. The ayah being recited stays lit, and the page follows the reciter.", "r7": "Try it in HuDa Web", "r8": "Step-by-step guide", "r9": "Al-Ikhlas, Al-Falaq, An-Nas · page 604 · reading by yourself", "r10": "How it works", "r11": "Three things to know", "r12": "Page by page", "r13": "The text follows the 604 Madinah Mushaf pages, with a Surah banner where each Surah begins and the page number at the foot of each page.", "r14": "The recited ayah stays lit", "r15": "While audio plays, the ayah being recited glows gold and the page scrolls along with it.", "r16": "Pick up where you stopped", "r17": "\"Continue reading\" takes you back to your last place; bookmarks show on the page.", "r18": "Where to find it", "r19": "The controls, by name", "r20": "These are the exact labels you will see in HuDa.", "r21": "Reading mode", "r22": "The book button in the top bar", "r23": "Exit reading mode", "r24": "The same button again", "r25": "Continue reading", "r26": "Appears at the top when you have a last place", "r27": "Text size", "r28": "Eight sizes — bigger or smaller Arabic", "r29": "More in HuDa", "r30": "Other features", "r31": "Every feature →", "r32": "Word by word", "r33": "Each word lights up gold as it is recited.", "r34": "Meaning, spoken", "r35": "Hear the meaning after every ayah.", "r36": `${RECITER_COUNT} reciters`, "r37": "Meet every voice in HuDa.", "r38": "47 languages", "r39": "Read the meaning in your language.", "r40": "Show only the text", "r41": "The ⤢ button in reading mode — tap again for the controls"}, ta: {"r1": "வசதிகள்", "r2": "வாசிப்பு முறை", "r3": "வசதி · படிக்க", "r4": "முழு சூராவும்,", "r5": "முஸ்ஹஃப் பக்கம் போல", "r6": "வாசிப்பு முறைக்கு மாறினால், மதீனா முஸ்ஹஃபில் அச்சிடப்பட்டிருப்பது போலவே சூரா பக்கம் பக்கமாகத் தோன்றும் — உஸ்மானி அல்லது இந்தோபாக் எழுத்தில், தஜ்வீத் நிறங்களுடனும் வக்ஃப் (நிறுத்தல்) குறிகளுடனும். ஓதப்படும் ஆயத் ஒளிர்ந்தபடி இருக்கும்; பக்கம் காரியைப் பின்தொடரும்.", "r7": "HuDa Web-இல் முயன்று பாருங்கள்", "r8": "படிப்படியான வழிகாட்டி", "r9": "அல்-இக்லாஸ், அல்-ஃபலக், அந்-நாஸ் · பக்கம் 604 · நீங்களே வாசிக்கும்போது", "r10": "எப்படி வேலை செய்கிறது", "r11": "தெரிந்துகொள்ள மூன்று விஷயங்கள்", "r12": "பக்கம் பக்கமாக", "r13": "உரை மதீனா முஸ்ஹஃபின் 604 பக்கங்களைப் பின்பற்றுகிறது; ஒவ்வொரு சூரா தொடங்கும் இடத்தில் சூரா பட்டை, ஒவ்வொரு பக்கத்தின் அடியிலும் பக்க எண்.", "r14": "ஓதப்படும் ஆயத் ஒளிரும்", "r15": "ஒலி ஓடும்போது, ஓதப்படும் ஆயத் தங்க நிறத்தில் ஒளிரும்; பக்கமும் அதனுடன் நகரும்.", "r16": "நிறுத்திய இடத்திலிருந்து தொடருங்கள்", "r17": "\"தொடர்ந்து ஓதுக\" உங்களைக் கடைசி இடத்துக்கு அழைத்துச் செல்லும்; bookmarks பக்கத்திலேயே தெரியும்.", "r18": "எங்கே காணலாம்", "r19": "கட்டுப்பாடுகள், பெயருடன்", "r20": "HuDa-வில் நீங்கள் பார்க்கும் அதே பெயர்கள் இவை.", "r21": "வாசிப்பு முறை", "r22": "மேல் பட்டையில் உள்ள புத்தக பொத்தான்", "r23": "வாசிப்பு முறையிலிருந்து வெளியேறு", "r24": "அதே பொத்தான் மீண்டும்", "r25": "தொடர்ந்து ஓதுக", "r26": "கடைசி இடம் இருந்தால் மேலே தோன்றும்", "r27": "எழுத்து அளவு", "r28": "அமைப்புகள் — அரபியைப் பெரிதாக்க அல்லது சிறிதாக்க", "r29": "HuDa-வில் இன்னும்", "r30": "மற்ற வசதிகள்", "r31": "எல்லா வசதிகளும் →", "r32": "வார்த்தைக்கு வார்த்தை", "r33": "ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.", "r34": "பொருள், ஒலியாக", "r35": "ஒவ்வொரு ஆயத்துக்குப் பிறகும் அதன் பொருளைக் கேளுங்கள்.", "r36": `${RECITER_COUNT} காரிகள்`, "r37": "HuDa-வின் ஒவ்வொரு குரலையும் அறிந்துகொள்ளுங்கள்.", "r38": "47 மொழிகள்", "r39": "உங்கள் மொழியில் பொருளைப் படியுங்கள்.", "r40": "எழுத்தை மட்டும் காட்டு", "r41": "வாசிப்பு முறையில் ⤢ பொத்தான் — மீண்டும் தொட்டால் கட்டுப்பாடுகள் வரும்"} };
    var T = Object.assign({}, D[lang]);
    var out = { lang: lang, setLang: function (v) { self.setState({ lang: v === 'ta' ? 'ta' : 'en' }); } };
    out.t = T;
    return out;
  
  }).call(self);
  return (
    <div lang={lang}>
      <style>{PAGE_CSS}</style>
      <div lang={v.lang} style={css("font-family:var(--font-poppins),var(--font-site-tamil),system-ui,sans-serif;color:#141716;background:#fbf9f4;width:100%;overflow-x:hidden")}>

{/* HERO */}
<section style={css("position:relative;overflow:hidden;background:#081b16;color:#fbf9f4")}>
  <img src={M("/assets/images/surah/002-al-baqarah.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.4")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.6) 0%,rgba(8,27,22,.45) 35%,rgba(8,27,22,.95) 85%,#081b16 100%)")}></div>
  <div style={css("position:relative")}>
    <SiteNav active="features" tone="dark" />
  </div>
  <div className="wrap" style={css("position:relative;padding-top:clamp(28px,5vw,56px);padding-bottom:clamp(56px,8vw,90px)")}>
    <nav aria-label="Breadcrumb" style={css("font-size:13px;color:#d8cdb8;margin-bottom:22px")}><a href="/features" style={css("color:#d8cdb8")}>{v.t.r1}</a> › <span style={css("color:#fff")}>{v.t.r2}</span></nav>
    <div className="two-col" style={css("gap:48px;align-items:center")}>
      <div style={css("flex:1 1 0;min-width:0")}>
        <p className="eyebrow" style={css("color:#e8d19a")}>{v.t.r3}</p>
        <h1 className="hero-h1" style={css("margin:16px 0 0;font-size:clamp(34px,5.4vw,58px);line-height:1.08;font-weight:600;letter-spacing:-1px")}>{v.t.r4} <span className="hero-acc" style={css("font-style:italic;color:#e8d19a")}>{v.t.r5}</span></h1>
        <p style={css("margin:18px 0 0;font-size:clamp(15px,1.6vw,18px);line-height:1.65;color:#e9e2d3;max-width:520px")}>{v.t.r6}</p>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:28px")}>
          <a href="/web-quran" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:15px 26px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" /></svg>{v.t.r7}</a>
          <a href="/learn" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);color:#fbf9f4;text-decoration:none;font-weight:500;padding:15px 24px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>{v.t.r8}</a>
        </div>
      </div>
      <div style={css("flex:1 1 0;min-width:0;width:100%")}><div style={css("border-radius:24px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 40px 90px rgba(0,0,0,.55);background:#0f2e25;position:relative")}>
          <ReadingDemo ranges={RM_PAGE} lang={v.lang === "ta" ? "ta" : "en"} recitation={RM_RECITATION}>
            {(mode: string) => (
              <p style={css(`margin:0;padding:${mode === "follow" ? "16px 108px 18px 16px;text-align:left" : "16px 16px 18px;text-align:center"};font-size:12px;color:#d8cdb8`)}>
                {mode === "follow" ? (v.lang === "ta" ? "அல்-இக்லாஸ், அல்-ஃபலக், அந்-நாஸ் · பக்கம் 604 · அஸ்-ஸுதைஸ்" : "Al-Ikhlas, Al-Falaq, An-Nas · page 604 · As-Sudais") : v.t.r9}
              </p>
            )}
          </ReadingDemo>
        </div></div>
    </div>
  </div>
</section>

{/* HOW IT WORKS */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <p className="eyebrow" style={css("color:#1f664c")}>{v.t.r10}</p>
  <h2 className="h2">{v.t.r11}</h2>
  <div className="g3" style={css("margin-top:28px")}><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">1</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.r12}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.r13}</span>
        </article><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">2</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.r14}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.r15}</span>
        </article><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">3</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.r16}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.r17}</span>
        </article></div>
</section>

{/* WHERE TO FIND IT */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div className="two-col" style={css("gap:40px")}>
    <div style={css("flex:0 0 320px;min-width:0")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.r18}</p>
      <h2 className="h2">{v.t.r19}</h2>
      <p style={css("margin:12px 0 0;font-size:15px;line-height:1.7;color:#5a625e")}>{v.t.r20}</p>
    </div>
    <ul style={css("flex:1 1 0;min-width:0;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px")}><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M17.5055 2.01874C12.8289 2.83455 12 7.5 12 7.5V22C12 22 12.8867 17.1272 18.0004 16.5588C18.5493 16.4978 19 16.0576 19 15.5058V3.39309C19 2.5654 18.3216 1.87638 17.5055 2.01874Z" /><path d="M5.33333 5.00001C7.79379 4.99657 10.1685 5.88709 12 7.5V22C10.1685 20.3871 7.79379 19.4966 5.33333 19.5C3.77132 19.5 2.99032 19.5 2.64526 19.2792C2.4381 19.1466 2.35346 19.0619 2.22086 18.8547C2 18.5097 2 17.8941 2 16.6629V8.40322C2 6.97543 2 6.26154 2.54874 5.68286C3.09748 5.10418 3.65923 5.07432 4.78272 5.0146C4.965 5.00491 5.14858 5.00001 5.33333 5.00001Z" /><path d="M12 22.001C13.8315 20.3881 16.2062 19.4976 18.6667 19.501C20.2287 19.501 21.0097 19.501 21.3547 19.2802C21.5619 19.1476 21.6465 19.0629 21.7791 18.8558C22 18.5107 22 17.8951 22 16.6639V8.40424C22 6.97645 22 6.26256 21.4513 5.68388C20.9025 5.1052 20.1235 5.05972 19 5" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r21}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.r22}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M17.5055 2.01874C12.8289 2.83455 12 7.5 12 7.5V22C12 22 12.8867 17.1272 18.0004 16.5588C18.5493 16.4978 19 16.0576 19 15.5058V3.39309C19 2.5654 18.3216 1.87638 17.5055 2.01874Z" /><path d="M5.33333 5.00001C7.79379 4.99657 10.1685 5.88709 12 7.5V22C10.1685 20.3871 7.79379 19.4966 5.33333 19.5C3.77132 19.5 2.99032 19.5 2.64526 19.2792C2.4381 19.1466 2.35346 19.0619 2.22086 18.8547C2 18.5097 2 17.8941 2 16.6629V8.40322C2 6.97543 2 6.26154 2.54874 5.68286C3.09748 5.10418 3.65923 5.07432 4.78272 5.0146C4.965 5.00491 5.14858 5.00001 5.33333 5.00001Z" /><path d="M12 22.001C13.8315 20.3881 16.2062 19.4976 18.6667 19.501C20.2287 19.501 21.0097 19.501 21.3547 19.2802C21.5619 19.1476 21.6465 19.0629 21.7791 18.8558C22 18.5107 22 17.8951 22 16.6639V8.40424C22 6.97645 22 6.26256 21.4513 5.68388C20.9025 5.1052 20.1235 5.05972 19 5" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r23}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.r24}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M4.5 18.212V8.23515C4.5 5.53157 4.5 4.17979 5.32376 3.33989C6.14752 2.5 7.47335 2.5 10.125 2.5H13.875C16.5267 2.5 17.8525 2.5 18.6762 3.33989C19.5 4.17979 19.5 5.53158 19.5 8.23515V18.212C19.5 20.1274 19.5 21.0852 18.8987 21.4076C18.2975 21.7301 17.5234 21.1875 15.9753 20.1024L14.1245 18.805C13.0964 18.0843 12.5824 17.724 12 17.724C11.4176 17.724 10.9036 18.0843 9.87552 18.805L8.02469 20.1024C6.47657 21.1875 5.70252 21.7301 5.10126 21.4076C4.5 21.0852 4.5 20.1274 4.5 18.212Z" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r25}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.r26}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M15 21.001H9 M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r27}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.r28}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M8 3.1s-4-.36-4.61.29C2.74 4.03 3.1 8 3.1 8M8 20.9s-4 .36-4.61-.29C2.74 19.97 3.1 16 3.1 16M16 3.1s3.97-.36 4.61.29c.65.64.29 4.61.29 4.61M16 20.9s3.97.36 4.61-.29c.65-.64.29-4.61.29-4.61M14.01 10l6.05-6.05M10 14l-6.36 6.38M10 10 3.84 3.86M13.98 14l6.55 6.5" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r40}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.r41}</span>
        </li></ul>
  </div>
</section>

{/* OTHER FEATURES */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap")}>
    <div><p className="eyebrow" style={css("color:#1f664c")}>{v.t.r29}</p><h2 className="h2">{v.t.r30}</h2></div>
    <a href="/features" style={css("font-weight:600;display:inline-flex;min-height:44px;align-items:center")}>{v.t.r31}</a>
  </div>
  <div className="g2" style={css("margin-top:26px;gap:12px")}><a className="fcard" href="/features/word-by-word" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M15 21.001H9 M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r32}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.r33}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/features/meaning-audio" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z M12 8V16 M9 10V14 M6 11V13 M15 10V14 M18 11V13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r34}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.r35}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/reciters" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5 M15.2495 9.25C15.2495 11.0449 13.7944 12.5 11.9995 12.5C10.2046 12.5 8.74952 11.0449 8.74952 9.25C8.74952 7.45507 10.2046 6 11.9995 6C13.7944 6 15.2495 7.45507 15.2495 9.25Z M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235 M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235 M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13 M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r36}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.r37}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/languages" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z M21 15H3 M21 9H3" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.r38}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.r39}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a></div>
</section>


</div>
    </div>
  );
}
