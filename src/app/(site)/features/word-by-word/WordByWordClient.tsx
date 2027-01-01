// @ts-nocheck — ported from the approved design canvas (Feature-Word-by-Word.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { AyahDemo } from "@/components/site/AyahDemo";
import { Fragment, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.two-col{display:flex;gap:24px}\n.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .g4{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .two-col > *{flex:none!important;width:100%;box-sizing:border-box}\n .g3{grid-template-columns:minmax(0,1fr)}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .g2{grid-template-columns:minmax(0,1fr)}\n .frame-stage{height:300px!important}\n .frame-ar{font-size:30px!important}\n .card-pad{padding:26px 22px!important}\n}\n.fcard{transition:border-color .2s,transform .2s}\n.fcard:hover{border-color:#aed7c1;transform:translateY(-3px)}\n.legend{display:flex;justify-content:center;gap:10px 18px;flex-wrap:wrap}\n.pill{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#d8cdb8}\n.step-n{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#1a5140;color:#fff;font-weight:600;flex:none}\n@media (max-width:640px){\n .demo-ar{font-size:30px!important}\n .mushaf-ar{font-size:26px!important}\n}\n[lang=\"ta\"] .hero-h1{font-size:clamp(28px,3.4vw,40px)!important;line-height:1.3!important;letter-spacing:0!important}\n[lang=\"ta\"] .hero-acc{font-style:normal!important}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {  var l = 'en'; try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {} this.state = { lang: l === 'ta' ? 'ta' : 'en' }; 
  }).call(o, {});
  return o.state || {};
}

export default function WordByWordClient() {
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
    var D = { en: {"w1": "Features", "w2": "Word by word", "w3": "Feature · Listen", "w4": "Follow every word", "w5": "as it is recited", "w6": "While the reciter reads, the word being recited glows gold. Words already read stay bright; the ones still to come are dimmed, so your eyes never lose the place.", "w7": "Try it in HuDa Web", "w8": "Step-by-step guide", "w9": "By the morning brightness", "w10": "Already recited", "w11": "Being recited", "w12": "Coming next", "w13": "Ad-Duha 93:1 · Tajweed colours on", "w14": "How it works", "w15": "Three things to know", "w16": "It follows the voice", "w17": "The highlight moves with the reciter, word by word, in step with the audio.", "w18": "Tajweed stays visible", "w19": "The recitation-rule colours stay on the letters while the word turns gold. Turn them off any time.", "w20": `Word by word with ${WORD_SYNC_RECITER_COUNT} reciters`, "w21": "With the other reciters, the full Surah opens in Reading mode and moves along as you listen.", "w22": "Where to find it", "w23": "The controls, by name", "w24": "These are the exact labels you will see in HuDa.", "w25": "Tajweed colours", "w26": "Settings — on or off", "w27": "Text size", "w28": "Settings — make the Arabic bigger or smaller", "w29": "Reading mode", "w30": "The book button beside the player", "w31": "More in HuDa", "w32": "Other features", "w33": "Every feature →", "w34": "Meaning, spoken", "w35": "Hear the meaning after every ayah.", "w36": `${RECITER_COUNT} reciters`, "w37": "Meet every voice in HuDa.", "w38": "47 languages", "w39": "Read the meaning in your language.", "w40": "Reading mode", "w41": "The whole Surah as a Mushaf page."}, ta: {"w1": "வசதிகள்", "w2": "வார்த்தைக்கு வார்த்தை", "w3": "வசதி · கேட்க", "w4": "ஓதப்படும் ஒவ்வொரு வார்த்தையையும்", "w5": "பின்தொடருங்கள்", "w6": "காரி ஓதும்போது, ஓதப்படும் வார்த்தை தங்க நிறத்தில் ஒளிரும். ஏற்கனவே ஓதிய வார்த்தைகள் பிரகாசமாக இருக்கும்; இனி வருபவை மங்கலாக இருக்கும் — உங்கள் கண் இடத்தைத் தவறவிடாது.", "w7": "HuDa Web-இல் முயன்று பாருங்கள்", "w8": "படிப்படியான வழிகாட்டி", "w9": "முற்பகல் மீது சத்தியமாக", "w10": "ஏற்கனவே ஓதியது", "w11": "இப்போது ஓதப்படுவது", "w12": "அடுத்து வருவது", "w13": "அழ்-ழுஹா 93:1 · தஜ்வீத் வண்ணங்கள் on", "w14": "எப்படி வேலை செய்கிறது", "w15": "தெரிந்துகொள்ள மூன்று விஷயங்கள்", "w16": "குரலைப் பின்தொடரும்", "w17": "ஒளிர்வு காரியுடன், ஒலிக்கு ஏற்ப வார்த்தைக்கு வார்த்தை நகரும்.", "w18": "தஜ்வீத் வண்ணங்கள் தெரியும்", "w19": "வார்த்தை தங்கமாக மாறும்போதும் ஓதுதல் விதி வண்ணங்கள் எழுத்துகளில் அப்படியே இருக்கும். எப்போது வேண்டுமானாலும் அணைக்கலாம்.", "w20": `${WORD_SYNC_RECITER_COUNT} காரிகளுடன் வார்த்தைக்கு வார்த்தை`, "w21": "மற்ற காரிகளுக்கு முழு சூராவும் வாசிப்பு முறையில் திறந்து, கேட்கக் கேட்க நகரும்.", "w22": "எங்கே காணலாம்", "w23": "கட்டுப்பாடுகள், பெயருடன்", "w24": "HuDa-வில் நீங்கள் பார்க்கும் அதே பெயர்கள் இவை.", "w25": "தஜ்வீத் வண்ணங்கள்", "w26": "அமைப்புகள் — on அல்லது off", "w27": "எழுத்து அளவு", "w28": "அமைப்புகள் — அரபியைப் பெரிதாக்க அல்லது சிறிதாக்க", "w29": "வாசிப்பு முறை", "w30": "Player-க்கு அருகிலுள்ள புத்தக பொத்தான்", "w31": "HuDa-வில் இன்னும்", "w32": "மற்ற வசதிகள்", "w33": "எல்லா வசதிகளும் →", "w34": "பொருள், ஒலியாக", "w35": "ஒவ்வொரு ஆயத்துக்குப் பிறகும் அதன் பொருளைக் கேளுங்கள்.", "w36": `${RECITER_COUNT} காரிகள்`, "w37": "HuDa-வின் ஒவ்வொரு குரலையும் அறிந்துகொள்ளுங்கள்.", "w38": "47 மொழிகள்", "w39": "உங்கள் மொழியில் பொருளைப் படியுங்கள்.", "w40": "வாசிப்பு முறை", "w41": "முழு சூராவும் முஸ்ஹஃப் பக்கமாக."} };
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
  <img src={M("/assets/images/surah/054-al-qamar.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.4")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.6) 0%,rgba(8,27,22,.45) 35%,rgba(8,27,22,.95) 85%,#081b16 100%)")}></div>
  <div style={css("position:relative")}>
    <SiteNav active="features" tone="dark" />
  </div>
  <div className="wrap" style={css("position:relative;padding-top:clamp(28px,5vw,56px);padding-bottom:clamp(56px,8vw,90px)")}>
    <nav aria-label="Breadcrumb" style={css("font-size:13px;color:#d8cdb8;margin-bottom:22px")}><a href="/features" style={css("color:#d8cdb8")}>{v.t.w1}</a> › <span style={css("color:#fff")}>{v.t.w2}</span></nav>
    <div className="two-col" style={css("gap:48px;align-items:center")}>
      <div style={css("flex:1 1 0;min-width:0")}>
        <p className="eyebrow" style={css("color:#e8d19a")}>{v.t.w3}</p>
        <h1 className="hero-h1" style={css("margin:16px 0 0;font-size:clamp(34px,5.4vw,58px);line-height:1.08;font-weight:600;letter-spacing:-1px")}>{v.t.w4} <span className="hero-acc" style={css("font-style:italic;color:#e8d19a")}>{v.t.w5}</span></h1>
        <p style={css("margin:18px 0 0;font-size:clamp(15px,1.6vw,18px);line-height:1.65;color:#e9e2d3;max-width:520px")}>{v.t.w6}</p>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:28px")}>
          <a href="/web-quran" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:15px 26px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" /></svg>{v.t.w7}</a>
          <a href="/learn" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);color:#fbf9f4;text-decoration:none;font-weight:500;padding:15px 24px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>{v.t.w8}</a>
        </div>
      </div>
      <div style={css("flex:1 1 0;min-width:0;width:100%")}><div style={css("border-radius:24px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 40px 90px rgba(0,0,0,.55);background:#0f2e25;position:relative")}>
          <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.35),rgba(8,27,22,.85))")}></div>
          <AyahDemo surah={93} ayah={1} text="وَٱلضُّحَىٰ" src="/home/audio/wbw-93-1.mp3" starts={[[0.4, 0]]}
            more={[
              { ayah: 2, text: "وَٱلَّيْلِ إِذَا سَجَىٰ", src: "/home/audio/wbw-93-2.mp3", starts: [[0.1, 0], [1.18, 1], [1.84, 2]] },
              { ayah: 3, text: "مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ", src: "/home/audio/wbw-93-3.mp3", starts: [[0.04, 0], [0.46, 1], [1.68, 2], [2.6, 3], [3.34, 4]] },
            ]} lang={v.lang === "ta" ? "ta" : "en"}
            meaning={v.t.w9} style={css("padding:clamp(28px,4vw,44px) clamp(18px,3vw,32px) 14px;min-height:clamp(360px,34vw,440px);box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center")}
            glyphClassName="demo-ar m-0 text-center text-[clamp(30px,4.4vw,46px)] leading-[1.9]" meaningStyle={css("margin:0;font-size:15px;color:#f5f1e8")}>{(now: any) => (<><div className="legend">
              <span className="pill"><span style={css("width:12px;height:12px;border-radius:4px;background:rgba(255,255,255,.95)")}></span>{v.t.w10}</span>
              <span className="pill"><span style={css("width:12px;height:12px;border-radius:4px;background:#fcd34d;box-shadow:0 0 10px rgba(251,191,36,.7)")}></span>{v.t.w11}</span>
              <span className="pill"><span style={css("width:12px;height:12px;border-radius:4px;background:rgba(255,255,255,.6)")}></span>{v.t.w12}</span>
            </div>
            <span style={css("font-size:12px;color:#d8cdb8")}>{v.t.w13.replace("93:1", "93:" + now.ayah)} · {v.lang === "ta" ? "அப்துல் பாஸித்" : "Abdul-Basit"}</span>
            </>)}
          </AyahDemo>
        </div></div>
    </div>
  </div>
</section>

{/* HOW IT WORKS */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <p className="eyebrow" style={css("color:#1f664c")}>{v.t.w14}</p>
  <h2 className="h2">{v.t.w15}</h2>
  <div className="g3" style={css("margin-top:28px")}><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">1</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.w16}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.w17}</span>
        </article><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">2</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.w18}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.w19}</span>
        </article><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">3</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.w20}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.w21}</span>
        </article></div>
</section>

{/* WHERE TO FIND IT */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div className="two-col" style={css("gap:40px")}>
    <div style={css("flex:0 0 320px;min-width:0")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.w22}</p>
      <h2 className="h2">{v.t.w23}</h2>
      <p style={css("margin:12px 0 0;font-size:15px;line-height:1.7;color:#5a625e")}>{v.t.w24}</p>
    </div>
    <ul style={css("flex:1 1 0;min-width:0;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px")}><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C12.8417 22 14 22.1163 14 21C14 20.391 13.6832 19.9212 13.3686 19.4544C12.9082 18.7715 12.4523 18.0953 13 17C13.6667 15.6667 14.7778 15.6667 16.4815 15.6667C17.3334 15.6667 18.3334 15.6667 19.5 15.5C21.601 15.1999 22 13.9084 22 12Z M8 8.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M15 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M7.125 15H7M7.25 15C7.25 15.1381 7.13807 15.25 7 15.25C6.86193 15.25 6.75 15.1381 6.75 15C6.75 14.8619 6.86193 14.75 7 14.75C7.13807 14.75 7.25 14.8619 7.25 15Z" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w25}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.w26}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M15 21.001H9 M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w27}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.w28}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M7.99978 3.5H6.60021C4.43183 3.5 3.34764 3.5 2.67399 4.17362C2.00034 4.84724 2.00029 5.93144 2.00021 8.09982L2 13.3998C1.99992 15.5684 1.99987 16.6526 2.67353 17.3263C3.34719 18 4.43146 18 6.6 18H8.95042C10.4329 18 11.7092 19.0464 11.9999 20.5V5.5C11.0556 4.24097 9.99989 3.5 7.99978 3.5Z M16.0001 3.5H17.3997C19.5681 3.5 20.6523 3.5 21.3259 4.17362C21.9996 4.84724 21.9996 5.93144 21.9997 8.09982L21.9999 13.3998C22 15.5684 22 16.6526 21.3264 17.3263C20.6527 18 19.5684 18 17.3999 18H15.0495C13.567 18 12.2907 19.0464 12 20.5V5.5C12.9443 4.24097 14 3.5 16.0001 3.5Z" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w29}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.w30}</span>
        </li></ul>
  </div>
</section>

{/* OTHER FEATURES */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap")}>
    <div><p className="eyebrow" style={css("color:#1f664c")}>{v.t.w31}</p><h2 className="h2">{v.t.w32}</h2></div>
    <a href="/features" style={css("font-weight:600;display:inline-flex;min-height:44px;align-items:center")}>{v.t.w33}</a>
  </div>
  <div className="g2" style={css("margin-top:26px;gap:12px")}><a className="fcard" href="/features/meaning-audio" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z M12 8V16 M9 10V14 M6 11V13 M15 10V14 M18 11V13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w34}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.w35}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/reciters" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5 M15.2495 9.25C15.2495 11.0449 13.7944 12.5 11.9995 12.5C10.2046 12.5 8.74952 11.0449 8.74952 9.25C8.74952 7.45507 10.2046 6 11.9995 6C13.7944 6 15.2495 7.45507 15.2495 9.25Z M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235 M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235 M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13 M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w36}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.w37}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/languages" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z M21 15H3 M21 9H3" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w38}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.w39}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/features/reading-mode" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M7.99978 3.5H6.60021C4.43183 3.5 3.34764 3.5 2.67399 4.17362C2.00034 4.84724 2.00029 5.93144 2.00021 8.09982L2 13.3998C1.99992 15.5684 1.99987 16.6526 2.67353 17.3263C3.34719 18 4.43146 18 6.6 18H8.95042C10.4329 18 11.7092 19.0464 11.9999 20.5V5.5C11.0556 4.24097 9.99989 3.5 7.99978 3.5Z M16.0001 3.5H17.3997C19.5681 3.5 20.6523 3.5 21.3259 4.17362C21.9996 4.84724 21.9996 5.93144 21.9997 8.09982L21.9999 13.3998C22 15.5684 22 16.6526 21.3264 17.3263C20.6527 18 19.5684 18 17.3999 18H15.0495C13.567 18 12.2907 19.0464 12 20.5V5.5C12.9443 4.24097 14 3.5 16.0001 3.5Z" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.w40}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.w41}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a></div>
</section>


</div>
    </div>
  );
}
