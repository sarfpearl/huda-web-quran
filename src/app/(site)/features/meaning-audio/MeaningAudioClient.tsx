// @ts-nocheck — ported from the approved design canvas (Feature-Meaning-Audio.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { AyahDemo } from "@/components/site/AyahDemo";
import { Fragment, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { isSpokenMeaning, useMeaningLang } from "@/lib/site/meaningLang";
import { translationInfo } from "@/lib/data/translations";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.two-col{display:flex;gap:24px}\n.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .g4{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .two-col > *{flex:none!important;width:100%;box-sizing:border-box}\n .g3{grid-template-columns:minmax(0,1fr)}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .g2{grid-template-columns:minmax(0,1fr)}\n .frame-stage{height:300px!important}\n .frame-ar{font-size:30px!important}\n .card-pad{padding:26px 22px!important}\n}\n.fcard{transition:border-color .2s,transform .2s}\n.fcard:hover{border-color:#aed7c1;transform:translateY(-3px)}\n.legend{display:flex;justify-content:center;gap:10px 18px;flex-wrap:wrap}\n.pill{display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#d8cdb8}\n.step-n{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#1a5140;color:#fff;font-weight:600;flex:none}\n@media (max-width:640px){\n .demo-ar{font-size:30px!important}\n .mushaf-ar{font-size:26px!important}\n}\n[lang=\"ta\"] .hero-h1{font-size:clamp(28px,3.4vw,40px)!important;line-height:1.3!important;letter-spacing:0!important}\n[lang=\"ta\"] .hero-acc{font-style:normal!important}\n.ma-wave{display:inline-flex;align-items:center;gap:2px;height:16px}\n.ma-wave i{display:block;width:2px;height:6px;border-radius:2px;background:currentColor;transition:height .3s}\n.ma-wave.on i{animation:mawave .9s ease-in-out infinite}\n.ma-wave.on i:nth-child(2){animation-delay:-.3s}.ma-wave.on i:nth-child(3){animation-delay:-.6s}.ma-wave.on i:nth-child(4){animation-delay:-.15s}.ma-wave.on i:nth-child(5){animation-delay:-.45s}\n@keyframes mawave{0%,100%{height:4px}50%{height:16px}}\n@media (prefers-reduced-motion:reduce){.ma-wave.on i{animation:none;height:10px}}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {  var l = 'en'; try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {} this.state = { lang: l === 'ta' ? 'ta' : 'en' }; 
  }).call(o, {});
  return o.state || {};
}

// Al-Kawthar 108:1–3 (Tunaiji): three short ayahs heard one after another,
// each followed by its meaning (owner 2026-11-23), word starts by forced alignment.
const MA_MORE = [
  { ayah: 2, text: "فَصَلِّ لِرَبِّكَ وَٱنْحَرْ", src: "/home/audio/ma-108-2.mp3", starts: [[0.3, 0], [1.1, 1], [2.16, 2]] as [number, number][] },
  { ayah: 3, text: "إِنَّ شَانِئَكَ هُوَ ٱلْأَبْتَرُ", src: "/home/audio/ma-108-3.mp3", starts: [[0.18, 0], [1.46, 1], [2.52, 2], [2.92, 3]] as [number, number][] },
];

export default function MeaningAudioClient() {
  const { lang, setLang } = useSiteLang();
  const [st, setSt] = useState<any>(initialState);
  const [mLang] = useMeaningLang();
  // The demo's switch and modes work like the app's (owner 2026-11-23).
  const [aloud, setAloud] = useState(true);
  const [mOnly, setMOnly] = useState(false);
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
    var D = { en: {"m1": "Features", "m2": "Meaning, spoken", "m3": "Feature · Understand", "m4": "Hear the meaning,", "m5": "after every ayah", "m6": "When the reciter finishes an ayah, a calm voice reads its meaning in your language — so you understand what you just heard, without looking at the screen.", "m7": "தமிழ் · Live", "m8": "English · Live", "m9": "हिन्दी · In progress", "m10": "Try it in HuDa Web", "m11": "Step-by-step guide", "m12": "Now speaking — தமிழ்", "m13": "Read the meaning aloud", "m14": "Ayah + meaning", "m15": "Meaning only", "m16": "Al-Fatihah 1:4 · Tamil meaning, Jan Trust Foundation", "m17": "How it works", "m18": "Three things to know", "m19": "Ayah, then meaning", "m20": "Choose \"Ayah + meaning\" to hear the recitation and then its meaning, one ayah at a time.", "m21": "Or meanings only", "m22": "Choose \"Meaning only\" to hear just the meanings one after another — handy on the move.", "m23": "One language at a time", "m24": "Tamil and English are live today. Hindi is being recorded now; more languages will follow, in shā’ Allāh.", "m25": "Where to find it", "m26": "The controls, by name", "m27": "These are the exact labels you will see in HuDa.", "m28": "Translation", "m29": "The 文A button at the top of the player", "m30": "Read the meaning aloud", "m31": "Inside Translation — switch on", "m32": "Ayah + meaning · Meaning only", "m33": "Right below the switch", "m34": "Voice", "m35": "Pick the voice you like", "m36": "More in HuDa", "m37": "Other features", "m38": "Every feature →", "m39": "Word by word", "m40": "Each word lights up gold as it is recited.", "m41": "51 reciters", "m42": "Meet every voice in HuDa.", "m43": "47 languages", "m44": "Read the meaning in your language.", "m45": "Reading mode", "m46": "The whole Surah as a Mushaf page."}, ta: {"m1": "வசதிகள்", "m2": "பொருள், ஒலியாக", "m3": "வசதி · புரிந்துகொள்ள", "m4": "ஒவ்வொரு ஆயத்துக்குப் பிறகும்,", "m5": "அதன் பொருளைக் கேளுங்கள்", "m6": "காரி ஒரு ஆயத்தை முடித்ததும், அமைதியான குரல் அதன் பொருளை உங்கள் மொழியில் வாசிக்கும் — திரையைப் பார்க்காமலேயே நீங்கள் கேட்டதைப் புரிந்துகொள்ளலாம்.", "m7": "தமிழ் · இப்போது", "m8": "English · இப்போது", "m9": "हिन्दी · தயாராகிறது", "m10": "HuDa Web-இல் முயன்று பாருங்கள்", "m11": "படிப்படியான வழிகாட்டி", "m12": "இப்போது வாசிக்கப்படுகிறது — தமிழ்", "m13": "பொருளை வாசித்துக் காட்டு", "m14": "ஆயத் + பொருள்", "m15": "பொருள் மட்டும்", "m16": "அல்-ஃபாத்திஹா 1:4 · தமிழ் பொருள், Jan Trust Foundation", "m17": "எப்படி வேலை செய்கிறது", "m18": "தெரிந்துகொள்ள மூன்று விஷயங்கள்", "m19": "ஆயத், பிறகு பொருள்", "m20": "ஓதுதலையும் பிறகு அதன் பொருளையும் ஒவ்வொரு ஆயத்தாகக் கேட்க \"ஆயத் + பொருள்\" தேர்ந்தெடுங்கள்.", "m21": "அல்லது பொருள் மட்டும்", "m22": "பொருள்களை மட்டும் ஒன்றன்பின் ஒன்றாகக் கேட்க \"பொருள் மட்டும்\" தேர்ந்தெடுங்கள் — பயணத்தில் வசதியானது.", "m23": "ஒரு நேரத்தில் ஒரு மொழி", "m24": "தமிழும் English-உம் இன்று இயங்குகின்றன. ஹிந்தி இப்போது பதிவாகிறது; மேலும் மொழிகள் தொடரும், இன் ஷா அல்லாஹ்.", "m25": "எங்கே காணலாம்", "m26": "கட்டுப்பாடுகள், பெயருடன்", "m27": "HuDa-வில் நீங்கள் பார்க்கும் அதே பெயர்கள் இவை.", "m28": "மொழிபெயர்ப்பு", "m29": "Player-ன் மேலே உள்ள 文A பொத்தான்", "m30": "பொருளை வாசித்துக் காட்டு", "m31": "மொழிபெயர்ப்புக்குள் — on செய்யவும்", "m32": "ஆயத் + பொருள் · பொருள் மட்டும்", "m33": "Switch-க்குக் கீழேயே", "m34": "குரல்", "m35": "உங்களுக்குப் பிடித்த குரலைத் தேர்ந்தெடுங்கள்", "m36": "HuDa-வில் இன்னும்", "m37": "மற்ற வசதிகள்", "m38": "எல்லா வசதிகளும் →", "m39": "வார்த்தைக்கு வார்த்தை", "m40": "ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.", "m41": "51 காரிகள்", "m42": "HuDa-வின் ஒவ்வொரு குரலையும் அறிந்துகொள்ளுங்கள்.", "m43": "47 மொழிகள்", "m44": "உங்கள் மொழியில் பொருளைப் படியுங்கள்.", "m45": "வாசிப்பு முறை", "m46": "முழு சூராவும் முஸ்ஹஃப் பக்கமாக."} };
    var T = Object.assign({}, D[lang]);
    var out = { lang: lang, setLang: function (v) { self.setState({ lang: v === 'ta' ? 'ta' : 'en' }); } };
    var words = ta ? ['(அவனே', 'நியாயத்)', 'தீர்ப்பு', 'நாளின்', 'அதிபதி(யும்', 'ஆவான்).'] : ['Sovereign', 'of', 'the', 'Day', 'of', 'Recompense.'];
    var on = ta ? 2 : 3;
    out.mw = words.map(function (w, i) { return { t: w, style: i === on ? 'color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6)' : (i < on ? 'color:#f5f1e8' : 'color:rgba(245,241,232,.75)') + (ta ? ";font-family:var(--font-site-tamil),sans-serif" : '') }; });
    if (!ta) { T.m12 = 'Now speaking — English'; T.m16 = 'Al-Fatihah 1:4 · English meaning, Saheeh International'; }
    // The caption follows the meaning language picked in the header, not the page language.
    var mi = translationInfo(mLang), src = mLang === 'ta' ? 'Jan Trust Foundation' : mLang === 'en' ? 'Saheeh International' : (mi.hint.split(' · ')[1] || mi.hint);
    var spoken = isSpokenMeaning(mLang);
    T.m12 = spoken ? (ta ? 'இப்போது வாசிக்கப்படுகிறது — ' : 'Now speaking — ') + mi.label : (ta ? 'பொருள் — ' + mi.label + ' (எழுத்தில் மட்டும்)' : 'Meaning — ' + mi.label + ' (text only)');
    T.m16 = (ta ? 'அல்-கவ்ஸர் 108:1 · ' : 'Al-Kawthar 108:1 · ') + (mLang === 'en' && !ta ? 'English' : mLang === 'ta' && !ta ? 'Tamil' : mi.label) + (ta ? ' பொருள், ' : ' meaning, ') + src;
    out.t = T;
    return out;
  
  }).call(self);
  return (
    <div lang={lang}>
      <style>{PAGE_CSS}</style>
      <div lang={v.lang} style={css("font-family:var(--font-poppins),var(--font-site-tamil),system-ui,sans-serif;color:#141716;background:#fbf9f4;width:100%;overflow-x:hidden")}>

{/* HERO */}
<section style={css("position:relative;overflow:hidden;background:#081b16;color:#fbf9f4")}>
  <img src={M("/assets/images/surah/018-al-kahf.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.4")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.6) 0%,rgba(8,27,22,.45) 35%,rgba(8,27,22,.95) 85%,#081b16 100%)")}></div>
  <div style={css("position:relative")}>
    <SiteNav active="features" tone="dark" />
  </div>
  <div className="wrap" style={css("position:relative;padding-top:clamp(28px,5vw,56px);padding-bottom:clamp(56px,8vw,90px)")}>
    <nav aria-label="Breadcrumb" style={css("font-size:13px;color:#d8cdb8;margin-bottom:22px")}><a href="/features" style={css("color:#d8cdb8")}>{v.t.m1}</a> › <span style={css("color:#fff")}>{v.t.m2}</span></nav>
    <div className="two-col" style={css("gap:48px;align-items:center")}>
      <div style={css("flex:1 1 0;min-width:0")}>
        <p className="eyebrow" style={css("color:#e8d19a")}>{v.t.m3}</p>
        <h1 className="hero-h1" style={css("margin:16px 0 0;font-size:clamp(34px,5.4vw,58px);line-height:1.08;font-weight:600;letter-spacing:-1px")}>{v.t.m4} <span className="hero-acc" style={css("font-style:italic;color:#e8d19a")}>{v.t.m5}</span></h1>
        <p style={css("margin:18px 0 0;font-size:clamp(15px,1.6vw,18px);line-height:1.65;color:#e9e2d3;max-width:520px")}>{v.t.m6}</p><div style={css("display:flex;gap:8px;flex-wrap:wrap;margin-top:18px")}>
          <span style={css("display:inline-flex;align-items:center;gap:6px;background:#2f8060;color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px")}>{v.t.m7}</span>
          <span style={css("display:inline-flex;align-items:center;gap:6px;background:#2f8060;color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px")}>{v.t.m8}</span>
          <span style={css("display:inline-flex;align-items:center;gap:6px;border:1px solid #d9b871;color:#e8d19a;font-size:12px;font-weight:600;padding:5px 12px;border-radius:999px")}>{v.t.m9}</span>
        </div>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:28px")}>
          <a href="/app" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:15px 26px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" /></svg>{v.t.m10}</a>
          <a href="/learn" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);color:#fbf9f4;text-decoration:none;font-weight:500;padding:15px 24px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>{v.t.m11}</a>
        </div>
      </div>
      <div style={css("flex:1 1 0;min-width:0;width:100%")}><div style={css("border-radius:24px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 40px 90px rgba(0,0,0,.55);background:#0f2e25;position:relative")}>
          <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.35),rgba(8,27,22,.85))")}></div>
          <AyahDemo surah={108} ayah={1} text="إِنَّآ أَعْطَيْنَٰكَ ٱلْكَوْثَرَ" src="/home/audio/ma-108-1.mp3" starts={[[0.18, 0], [2.84, 1], [4.26, 2]]} meaning=""
            more={MA_MORE}
            lang={v.lang === "ta" ? "ta" : "en"} voice="lora" mode={!aloud ? "ayah" : mOnly ? "meaning" : "both"}
            style={css("padding:clamp(28px,4vw,44px) clamp(18px,3vw,32px) 14px;min-height:clamp(360px,34vw,440px);box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center")}
            glyphClassName="demo-ar m-0 text-center text-[clamp(26px,3.6vw,38px)] leading-[1.9]" meaningStyle={css("margin:0;max-width:460px;font-size:clamp(15px,1.7vw,18px);line-height:1.8")}>{(now: any) => {
              const ta = v.lang === "ta";
              const mi = translationInfo(mLang);
              const label = !now.playing ? (ta ? "▶ அழுத்திக் கேளுங்கள்" : "Press ▶ to listen")
                : now.phase === "meaning" ? (ta ? "இப்போது வாசிக்கப்படுகிறது — " : "Now reading — ") + mi.label
                : (ta ? "இப்போது ஓதப்படுகிறது — அரபி" : "Now reciting — Arabic");
              const sw = (on: boolean) => css(`text-align:center;border-radius:12px;padding:10px 8px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit;transition:background .2s,color .2s,opacity .2s;${on ? "background:#d9b871;color:#0f2e25;border:1px solid #d9b871" : "background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.2);color:#f5f1e8"}`);
              return (<>
              <span aria-live="polite" style={css("display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#e8d19a")}><span className={"ma-wave" + (now.playing ? " on" : "")} aria-hidden="true"><i /><i /><i /><i /><i /></span>{label}</span>
              <div style={css("width:100%;max-width:420px;display:flex;flex-direction:column;gap:10px;text-align:left")}>
              <button type="button" role="switch" aria-checked={aloud} disabled={!now.spoken} onClick={() => setAloud((x) => !x)} style={css("display:flex;align-items:center;justify-content:space-between;gap:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);border-radius:16px;padding:12px 14px;cursor:pointer;font-family:inherit;text-align:left;width:100%;color:inherit" + (now.spoken ? "" : ";opacity:.5;cursor:default"))}>
                <span style={css("display:block;font-weight:600;font-size:14px;color:#fff")}>{v.t.m13}</span>
                <span aria-hidden="true" style={css(`flex:none;width:44px;height:26px;border-radius:999px;background:${aloud && now.spoken ? "#2f8060" : "rgba(255,255,255,.25)"};position:relative;transition:background .2s`)}><span style={css(`position:absolute;top:3px;left:${aloud && now.spoken ? 21 : 3}px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .2s`)}></span></span>
              </button>
              <div role="radiogroup" aria-label={v.t.m13} style={css(`display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;transition:opacity .2s;${aloud && now.spoken ? "" : "opacity:.4;pointer-events:none"}`)}>
                <button type="button" role="radio" aria-checked={!mOnly} onClick={() => setMOnly(false)} style={sw(!mOnly)}>{v.t.m14}</button>
                <button type="button" role="radio" aria-checked={mOnly} onClick={() => setMOnly(true)} style={sw(mOnly)}>{v.t.m15}</button>
              </div>
            </div>
            <span style={css("font-size:12px;color:#d8cdb8")}>{v.t.m16.replace("108:1", "108:" + now.ayah)} · {v.lang === "ta" ? "அத்-துனைஜி" : "At-Tunaiji"}</span>
            </>); }}
          </AyahDemo>
        </div></div>
    </div>
  </div>
</section>

{/* HOW IT WORKS */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <p className="eyebrow" style={css("color:#1f664c")}>{v.t.m17}</p>
  <h2 className="h2">{v.t.m18}</h2>
  <div className="g3" style={css("margin-top:28px")}><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">1</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.m19}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.m20}</span>
        </article><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">2</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.m21}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.m22}</span>
        </article><article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:24px;display:flex;flex-direction:column;gap:10px")}>
          <span style={css("display:flex;align-items:center;gap:12px")}><span className="step-n">3</span><span style={css("font-size:18px;font-weight:600;color:#0f2e25")}>{v.t.m23}</span></span>
          <span style={css("font-size:14px;line-height:1.65;color:#5a625e")}>{v.t.m24}</span>
        </article></div>
</section>

{/* WHERE TO FIND IT */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div className="two-col" style={css("gap:40px")}>
    <div style={css("flex:0 0 320px;min-width:0")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.m25}</p>
      <h2 className="h2">{v.t.m26}</h2>
      <p style={css("margin:12px 0 0;font-size:15px;line-height:1.7;color:#5a625e")}>{v.t.m27}</p>
    </div>
    <ul style={css("flex:1 1 0;min-width:0;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px")}><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M5 5.82759H7.7M11 5.82759H9.5M7.7 5.82759H9.5M7.7 5.82759V5M9.5 5.82759C9.18351 6.95937 8.52075 8.02923 7.76429 8.96946M5.83571 11C6.44723 10.4377 7.13788 9.74802 7.76429 8.96946M7.76429 8.96946C7.37857 8.51724 6.83857 7.78558 6.68429 7.45455M7.76429 8.96946L8.92143 10.1724 M13.5 19L14.3333 17M18.5 19L17.6667 17M14.3333 17L16 13L17.6667 17M14.3333 17H17.6667 M14 10V8C14 5.17157 14 3.75736 13.1213 2.87868C12.2426 2 10.8284 2 8 2C5.17157 2 3.75736 2 2.87868 2.87868C2 3.75736 2 5.17157 2 8C2 10.8284 2 12.2426 2.87868 13.1213C3.75736 14 5.17157 14 8 14H10 M10 16C10 13.1716 10 11.7574 10.8787 10.8787C11.7574 10 13.1716 10 16 10C18.8284 10 20.2426 10 21.1213 10.8787C22 11.7574 22 13.1716 22 16C22 18.8284 22 20.2426 21.1213 21.1213C20.2426 22 18.8284 22 16 22C13.1716 22 11.7574 22 10.8787 21.1213C10 20.2426 10 18.8284 10 16Z M4 16.5C4 17.9045 4 18.6067 4.33706 19.1111C4.48298 19.3295 4.67048 19.517 4.88886 19.6629C5.39331 20 6.09554 20 7.5 20 M20 7.5C20 6.09554 20 5.39331 19.6629 4.88886C19.517 4.67048 19.3295 4.48298 19.1111 4.33706C18.6067 4 17.9045 4 16.5 4" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m28}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.m29}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z M12 8V16 M9 10V14 M6 11V13 M15 10V14 M18 11V13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m30}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.m31}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M20.0849 17C20.5849 15.5 21 13.4368 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 13.4368 3.41512 15.5 3.91512 17 M8.97651 19.6043L7.23857 14.6127C7.05341 14.1466 6.4617 13.9131 5.97493 14.0297C4.46441 14.5333 3.6462 16.1718 4.14742 17.6895L4.58543 19.0158C5.08664 20.5334 6.71747 21.3555 8.22799 20.8519C8.68896 20.6556 9.10449 20.0897 8.97651 19.6043Z M15.0235 19.6043L16.7614 14.6127C16.9466 14.1466 17.5383 13.9131 18.0251 14.0297C19.5356 14.5333 20.3538 16.1718 19.8526 17.6895L19.4146 19.0158C18.9134 20.5334 17.2825 21.3555 15.772 20.8519C15.311 20.6556 14.8955 20.0897 15.0235 19.6043Z" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m32}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.m33}</span>
        </li><li style={css("display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:16px;padding:14px 18px")}>
          <span style={css("flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5 M15.2495 9.25C15.2495 11.0449 13.7944 12.5 11.9995 12.5C10.2046 12.5 8.74952 11.0449 8.74952 9.25C8.74952 7.45507 10.2046 6 11.9995 6C13.7944 6 15.2495 7.45507 15.2495 9.25Z M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235 M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235 M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13 M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m34}</span></span>
          <span style={css("font-size:13px;color:#5a625e;text-align:right;max-width:46%")}>{v.t.m35}</span>
        </li></ul>
  </div>
</section>

{/* OTHER FEATURES */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap")}>
    <div><p className="eyebrow" style={css("color:#1f664c")}>{v.t.m36}</p><h2 className="h2">{v.t.m37}</h2></div>
    <a href="/features" style={css("font-weight:600;display:inline-flex;min-height:44px;align-items:center")}>{v.t.m38}</a>
  </div>
  <div className="g2" style={css("margin-top:26px;gap:12px")}><a className="fcard" href="/features/word-by-word" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M15 21.001H9 M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m39}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.m40}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/reciters" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5 M15.2495 9.25C15.2495 11.0449 13.7944 12.5 11.9995 12.5C10.2046 12.5 8.74952 11.0449 8.74952 9.25C8.74952 7.45507 10.2046 6 11.9995 6C13.7944 6 15.2495 7.45507 15.2495 9.25Z M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235 M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235 M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13 M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m41}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.m42}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/languages" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z M21 15H3 M21 9H3" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m43}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.m44}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a><a className="fcard" href="/features/reading-mode" style={css("text-decoration:none;display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M7.99978 3.5H6.60021C4.43183 3.5 3.34764 3.5 2.67399 4.17362C2.00034 4.84724 2.00029 5.93144 2.00021 8.09982L2 13.3998C1.99992 15.5684 1.99987 16.6526 2.67353 17.3263C3.34719 18 4.43146 18 6.6 18H8.95042C10.4329 18 11.7092 19.0464 11.9999 20.5V5.5C11.0556 4.24097 9.99989 3.5 7.99978 3.5Z M16.0001 3.5H17.3997C19.5681 3.5 20.6523 3.5 21.3259 4.17362C21.9996 4.84724 21.9996 5.93144 21.9997 8.09982L21.9999 13.3998C22 15.5684 22 16.6526 21.3264 17.3263C20.6527 18 19.5684 18 17.3999 18H15.0495C13.567 18 12.2907 19.0464 12 20.5V5.5C12.9443 4.24097 14 3.5 16.0001 3.5Z" /></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{v.t.m45}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:2px")}>{v.t.m46}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg>
        </a></div>
</section>


</div>
    </div>
  );
}
