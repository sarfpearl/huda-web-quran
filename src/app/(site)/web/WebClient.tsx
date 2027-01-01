// @ts-nocheck — ported from the approved design canvas (Web.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { AyahDemo } from "@/components/site/AyahDemo";
import { SiteIcon } from "@/components/site/icons";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { Fragment, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n.web-acc{font-family:var(--font-site-accent),serif!important;font-style:italic!important}\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.two-col{display:flex;gap:24px}\n.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}\n.tour img{transition:transform .5s ease}\n.tour:hover img{transform:scale(1.04)}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .g4{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .two-col > *{flex:none!important;width:100%;box-sizing:border-box}\n .g3{grid-template-columns:minmax(0,1fr)}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .g2{grid-template-columns:minmax(0,1fr)}\n .frame-stage{height:352px!important}\n .frame-ar{font-size:30px!important}\n .card-pad{padding:26px 22px!important}\n}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {  var l = 'en'; try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {} this.state = { lang: l === 'ta' ? 'ta' : 'en' }; 
  }).call(o, {});
  return o.state || {};
}

export default function WebClient() {
  const { lang, setLang } = useSiteLang();
  const [st, setSt] = useState<any>(initialState);
  usePageFonts([604]);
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
    var lang = this.state.lang;
    var ta = lang === 'ta';
    var S = function (arr) { return arr.map(function (x, i) { return { n: String(i + 1), t: x }; }); };
    var T = {
      en: {
        badge: '● Available now · free',
        heroBody: `Open hudaguidance.com/app in any browser and the Quran plays full screen: with ${WORD_SYNC_RECITER_COUNT} of the reciters each word lights up as it is recited, the meaning sits beside the Arabic, and calm scenes move behind it. Nothing to install.`,
        ctaOpen: 'Open hudaguidance.com/app', ctaHome: 'Add it to your home screen',
        meaning: 'Say, "He is Allah, [who is] One,',
        tourEyebrow: 'A quick tour', tourTitle: 'Four screens you’ll use', tourAccent: 'every day',

        installEyebrow: 'Install it like an app', installTitle: 'Put HuDa on your home screen', installBody: 'It opens full screen, with its own icon — no app store needed.',
        worksEyebrow: 'Works in', worksTitle: 'Any modern browser', browserNote: 'Tested on Chrome, Safari (Mac, iPhone and iPad), Edge and Firefox.',
        notesEyebrow: 'Good to know',
        ctaA: 'Start with', ctaB: ' — it takes a minute', ctaListen: 'Start listening', ctaHow: 'How to use it'
      },
      ta: {
        badge: '● இப்போது கிடைக்கிறது · இலவசம்',
        heroBody: `எந்த உலாவியிலும் hudaguidance.com/app-ஐத் திறந்தால் குர்ஆன் முழுத் திரையில் ஒலிக்கும்: ${WORD_SYNC_RECITER_COUNT} காரிகளுடன் ஓதப்படும் ஒவ்வொரு வார்த்தையும் ஒளிரும், அரபியின் அருகிலேயே பொருள் இருக்கும், பின்னணியில் அமைதியான காட்சிகள் நகரும். எதையும் நிறுவ வேண்டாம்.`,
        ctaOpen: 'hudaguidance.com/app-ஐத் திறக்க', ctaHome: 'முகப்புத் திரையில் சேர்க்க',
        meaning: '(நபியே!) நீர் கூறுவீராக: அல்லாஹ் அவன் ஒருவனே.',
        tourEyebrow: 'ஒரு சிறு அறிமுகம்', tourTitle: 'தினமும் பயன்படுத்தும்', tourAccent: 'நான்கு திரைகள்',

        installEyebrow: 'App போல நிறுவலாம்', installTitle: 'முகப்புத் திரையில் HuDa-வைச் சேர்க்கவும்', installBody: 'தனி icon-உடன் முழுத் திரையில் திறக்கும் — app store தேவையில்லை.',
        worksEyebrow: 'எங்கே இயங்கும்', worksTitle: 'எல்லா நவீன உலாவிகளிலும்', browserNote: 'Chrome, Safari (Mac, iPhone, iPad), Edge, Firefox ஆகியவற்றில் சோதிக்கப்பட்டது.',
        notesEyebrow: 'தெரிந்துகொள்ள',
        ctaA: '', ctaB: ' — ஒரு நிமிடம் போதும், இதிலிருந்து தொடங்குங்கள்', ctaListen: 'கேட்கத் தொடங்குங்கள்', ctaHow: 'எப்படிப் பயன்படுத்துவது'
      }
    }[lang];
    var phone = 'M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z';
    var computer = 'M14 21H16M14 21C13.1716 21 12.5 20.3284 12.5 19.5V17L12 17M14 21H10M10 21H8M10 21C10.8284 21 11.5 20.3284 11.5 19.5V17L12 17M12 17V21 M16 3H8C5.17157 3 3.75736 3 2.87868 3.87868C2 4.75736 2 6.17157 2 9V11C2 13.8284 2 15.2426 2.87868 16.1213C3.75736 17 5.17157 17 8 17H16C18.8284 17 20.2426 17 21.1213 16.1213C22 15.2426 22 13.8284 22 11V9C22 6.17157 22 4.75736 21.1213 3.87868C20.2426 3 18.8284 3 16 3Z';
    return {
      lang: lang, t: T,
      setLang: function (v) { self.setState({ lang: v === 'ta' ? 'ta' : 'en' }); },
      tour: ta ? [
        { tag: 'வாசிப்பு முறை', title: 'முழு சூராவும் ஒரே பக்கமாக', body: 'முஸ்ஹஃப் பக்கம் போன்ற காட்சிக்கு மாறிப் பின்தொடருங்கள்; ஓதப்படும் ஆயத் ஒளிர்ந்தபடி இருக்கும்.', img: "/web/tour-reading.webp" },
        { tag: 'Player', title: 'வார்த்தை வார்த்தையாகக் கேளுங்கள்', body: `நடுவில் அரபி, கீழே அதன் பொருள்; ${WORD_SYNC_RECITER_COUNT} காரிகளுடன், ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.`, img: "/web/tour-player.webp?v=2" },
        { tag: 'மொழிபெயர்ப்பு', title: 'உங்கள் மொழியில் பொருள்', body: '47 மொழிகளில் ஒன்றைத் தேர்ந்தெடுங்கள்; ஆறு மொழிகளில் பொருளை வாசித்துக் காட்டும் வசதியை on செய்யுங்கள்.', img: "/web/tour-translation.webp?v=2" },
        { tag: 'காரிகள்', title: `தேர்ந்தெடுக்க ${RECITER_COUNT} காரிகள்`, body: 'காரியின் படத்தைத் தொட்டு குரலை மாற்றுங்கள்; உங்கள் தேர்வை HuDa நினைவில் வைக்கும்.', img: "/web/tour-reciters.webp?v=2" }
      ] : [
        { tag: 'Reading mode', title: 'The whole Surah as a page', body: 'Switch to a Mushaf-style page and follow along; the recited ayah stays lit.', img: "/web/tour-reading.webp" },
        { tag: 'Player', title: 'Listen, word by word', body: `The Arabic in the centre, the meaning just below; with ${WORD_SYNC_RECITER_COUNT} of the reciters, each word glows gold as it is recited.`, img: "/web/tour-player.webp?v=2" },
        { tag: 'Translation', title: 'The meaning in your language', body: 'Pick one of 47 meaning languages and turn on the spoken meaning in one of six.', img: "/web/tour-translation.webp?v=2" },
        { tag: 'Reciters', title: `${RECITER_COUNT} reciters to choose from`, body: 'Tap the reciter photo to switch voice; HuDa remembers your choice.', img: "/web/tour-reciters.webp?v=2" }
      ],
      install: ta ? [
        { device: 'iPhone & iPad', browser: 'Safari', icon: phone, steps: S(['Safari-ல் hudaguidance.com/app-ஐத் திறக்கவும்.', 'Share பொத்தானைத் தொடவும்.', '“Add to Home Screen” தேர்ந்தெடுத்து, Add அழுத்தவும்.']) },
        { device: 'Android', browser: 'Chrome', icon: phone, steps: S(['Chrome-ல் hudaguidance.com/app-ஐத் திறக்கவும்.', 'மேலே வலதுபுறம் உள்ள ⋮ menu-வைத் தொடவும்.', '“Install app” அல்லது “Add to Home screen” தேர்ந்தெடுக்கவும்.']) },
        { device: 'கணினி', browser: 'Chrome / Edge', icon: computer, steps: S(['hudaguidance.com/app-ஐத் திறக்கவும்.', 'Address bar-ன் வலதுபுறம் உள்ள install icon-ஐ அழுத்தவும்.', 'Install அழுத்தவும் — HuDa தனி window-ல் திறக்கும்.']) }
      ] : [
        { device: 'iPhone & iPad', browser: 'Safari', icon: phone, steps: S(['Open hudaguidance.com/app in Safari.', 'Tap the Share button.', 'Choose “Add to Home Screen”, then Add.']) },
        { device: 'Android', browser: 'Chrome', icon: phone, steps: S(['Open hudaguidance.com/app in Chrome.', 'Tap the ⋮ menu at the top right.', 'Choose “Install app” or “Add to Home screen”.']) },
        { device: 'Computer', browser: 'Chrome or Edge', icon: computer, steps: S(['Open hudaguidance.com/app.', 'Click the install icon at the right of the address bar.', 'Click Install — HuDa opens in its own window.']) }
      ],
      browsers: ['Chrome', 'Safari', 'Edge', 'Firefox', 'Samsung Internet'],
      notes: ta
        ? ['இலவசம் — படிக்கவோ கேட்கவோ பதிவு தேவையில்லை.', 'ஒலி stream ஆவதால் இணைய இணைப்பு தேவை.', 'உங்கள் காரி, மொழி, bookmarks இந்தச் சாதனத்தில் நினைவில் இருக்கும்.', 'நீங்கள் அனுமதித்தால் மட்டுமே தொழுகை நேரத்துக்கு உங்கள் இருப்பிடம் பயன்படும்.']
        : ['Free — no sign-up needed to read or listen.', 'Audio streams, so you need an internet connection.', 'Your reciter, language and bookmarks are remembered on this device.', 'Prayer times use your location only if you allow it.']
    };
  
  }).call(self);
  return (
    <div lang={lang}>
      <style>{PAGE_CSS}</style>
      <div lang={v.lang} style={css("font-family:var(--font-poppins),var(--font-site-tamil),system-ui,sans-serif;color:#141716;background:#fbf9f4;width:100%;overflow-x:hidden")}>

{/* HERO */}
<section style={css("position:relative;overflow:hidden;background:#081b16;color:#fbf9f4")}>
  <img src={M("/assets/images/surah/067-al-mulk.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.45")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.55) 0%,rgba(8,27,22,.4) 35%,rgba(8,27,22,.95) 85%,#081b16 100%)")}></div>
  <div style={css("position:relative")}>
    <SiteNav active="none" tone="dark" />
  </div>
  <div className="wrap" style={css("position:relative;padding-top:clamp(36px,6vw,64px);padding-bottom:clamp(56px,8vw,90px)")}>
    <div className="two-col" style={css("gap:48px;align-items:center")}>
      <div style={css("flex:1 1 0;min-width:0")}>
        <span style={css("display:inline-flex;align-items:center;gap:6px;background:#2f8060;color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px")}>{v.t.badge}</span>
        <h1 style={css("margin:18px 0 0;font-size:clamp(36px,5.6vw,60px);line-height:1.08;font-weight:600;letter-spacing:-1px")}>HuDa <span lang="en" className="web-acc" style={css("color:#e8d19a")}>Web Quran</span></h1>
        <p className="hero-lead" style={css("margin:18px 0 0;font-size:clamp(15px,1.6vw,18px);line-height:1.65;color:#e9e2d3;max-width:520px")}>{v.t.heroBody}</p>
        <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:28px")}>
          <a href="/web-quran" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:15px 26px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" /></svg>{v.t.ctaOpen}</a>
          <a href="#install" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);color:#fbf9f4;text-decoration:none;font-weight:500;padding:15px 24px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>{v.t.ctaHome}</a>
        </div>
      </div>
      {/* Player frame */}
      <div style={css("flex:1 1 0;min-width:0;width:100%;border-radius:22px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 40px 90px rgba(0,0,0,.55);background:#0f2e25")}>
        <div className="frame-stage" style={css("position:relative;height:412px;overflow:hidden")}>
        {/* The browser bar sits over the scene (owner 2026-11-25: the picture runs top to bottom, no cut bands). */}
        <div style={css("position:absolute;top:0;left:0;right:0;z-index:2;display:flex;align-items:center;gap:8px;padding:12px 16px;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,0))")}>
          <span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span><span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span><span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span>
          <span style={css("margin-left:12px;font-size:12px;color:#d8cdb8;background:rgba(255,255,255,.08);padding:5px 14px;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0")}>hudaguidance.com/surah/112</span>
        </div>
          {/* The Bismillah, then Al-Ikhlas 112:1–2, by Abu Bakr Ash-Shatri, each followed by its meaning
              (owner 2026-11-23); clips cut at the reciter's measured ayah ends, words force-aligned.
              Play / sound sit in the player pill, as on the home hero; none in the corner. */}
          <AyahDemo surah={1} ayah={1} text="بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ" src="/home/audio/web-1-1.mp3" starts={[[0.2, 0], [0.88, 1], [1.7, 2], [3.5, 3]]} lang={v.lang === "ta" ? "ta" : "en"}
            controls="none" bare scene={[112, 1]} poster={M("/assets/images/surah/112-al-ikhlas.webp?v=1")} posterStyle={{ objectPosition: "50% 0", transform: "scale(1.1)", transformOrigin: "50% 0" }} /* the photo ends on the pool edge and a marble ledge: crop it, the water runs to the frame edge (owner 2026-11-25) */
            more={[
              { surah: 112, ayah: 1, text: "قُلْ هُوَ ٱللَّهُ أَحَدٌ", src: "/home/audio/web-112-1.mp3", starts: [[0.04, 0], [0.4, 1], [0.76, 2], [1.58, 3]], meaning: v.t.meaning },
              { surah: 112, ayah: 2, text: "ٱللَّهُ ٱلصَّمَدُ", src: "/home/audio/web-112-2.mp3", starts: [[0.06, 0], [0.98, 1]] },
            ]}
            meaning="" style={css("height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:96px 20px 76px;box-sizing:border-box;text-align:center;gap:12px")}
            glyphClassName="frame-ar m-0 text-center text-[44px] leading-[1.9]" meaningStyle={css("margin:0;max-width:440px;font-size:clamp(13px,1.4vw,15px);line-height:1.7;color:#f5f1e8;text-shadow:0 1px 3px rgba(0,0,0,.8)")}>
            {(now: any) => {
              const ta = v.lang === "ta";
              const what = now.index === 0 ? (ta ? "பிஸ்மில்லாஹ்" : "Bismillah") : (ta ? `அல்-இக்லாஸ் · 112:${now.ayah}` : `Al-Ikhlas · 112:${now.ayah}`);
              const round = "flex:none;display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;border:0;padding:0;cursor:pointer;";
              const playLabel = now.playing ? (ta ? "இடைநிறுத்து" : "Pause") : (ta ? "ஆயத்தை ஓது" : "Play the ayah");
              const soundLabel = now.sound ? (ta ? "ஒலியை நிறுத்து" : "Turn sound off") : (ta ? "ஒலியை இயக்கு" : "Turn sound on");
              return (
                <div style={css("position:absolute;left:12px;right:12px;bottom:14px;display:flex;justify-content:center")}>
                  <div style={css("display:flex;align-items:center;gap:10px;max-width:100%;background:rgba(8,27,22,.72);border:1px solid rgba(255,255,255,.15);padding:7px 8px 7px 7px;border-radius:999px;color:#f5f1e8;font-size:13px;box-sizing:border-box;text-align:left")}>
                    <img src={M("/assets/images/reciters/shatri.jpg")} alt="" style={css("width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none")} />
                    <span style={css("white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0")}>{what} · {ta ? "அஷ்-ஷாத்ரி" : "Ash-Shatri"}</span>
                    <button type="button" onClick={now.togglePlay} aria-label={playLabel} data-tip={playLabel} data-tip-pos="above" style={css(round + "background:#d9b871;color:#0f2e25")}>
                      <SiteIcon name={now.playing ? "pause" : "play"} size={14} />
                    </button>
                    <button type="button" onClick={now.toggleSound} aria-pressed={now.sound} aria-label={soundLabel} data-tip={soundLabel} data-tip-pos="above" style={css(round + "background:rgba(255,255,255,.12);color:#fff")}>
                      {now.sound ? <VolumeIcon width={16} height={16} /> : <MuteIcon width={16} height={16} />}
                    </button>
                  </div>
                </div>
              );
            }}
          </AyahDemo>
        </div>
      </div>
    </div>
  </div>
</section>

{/* TOUR */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <p className="eyebrow" style={css("color:#a97c33")}>{v.t.tourEyebrow}</p>
  <h2 className="h2" style={css("max-width:720px")}>{v.t.tourTitle} <span style={css("font-family:var(--font-site-accent),serif;font-style:italic;color:#a97c33")}>{v.t.tourAccent}</span></h2>
  <div className="g2" style={css("margin-top:34px")}>
    {(v.tour || []).map((x: any, $index: number) => (<Fragment key={$index}>
      <article className="tour" style={css("position:relative;border-radius:24px;overflow:hidden;min-height:clamp(360px,36vw,460px);display:flex;background:#0f2e25")}>
        {/* Real HuDa Web screens (captured from the app, 2026-11-23): Player, Reading mode, Translation, Reciters. */}
        <img src={x.img} alt="" loading="lazy" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center top")} />
        <span aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,0) 45%,rgba(8,27,22,.85) 68%,rgba(8,27,22,.96) 85%)")}></span>
        <div style={css("position:relative;margin-top:auto;padding:24px;color:#fff;display:flex;flex-direction:column;gap:6px")}>
          <span className="tag" style={css("align-self:flex-start;font-size:11px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;background:rgba(217,184,113,.22);border:1px solid rgba(217,184,113,.6);color:#e8d19a;padding:4px 10px;border-radius:999px")}>{x.tag}</span>
          <h3 style={css("margin:6px 0 0;font-size:22px;font-weight:600")}>{x.title}</h3>
          <p style={css("margin:0;font-size:14px;line-height:1.6;color:#e9e2d3;max-width:440px")}>{x.body}</p>
        </div>
      </article>
    </Fragment>))}
  </div>
</section>

{/* INSTALL */}
<section id="install" className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div style={css("text-align:center;max-width:720px;margin:0 auto")}>
    <p className="eyebrow" style={css("color:#1f664c")}>{v.t.installEyebrow}</p>
    <h2 className="h2">{v.t.installTitle}</h2>
    <p style={css("margin:12px 0 0;font-size:16px;line-height:1.7;color:#5a625e")}>{v.t.installBody}</p>
  </div>
  <div className="g3" style={css("margin-top:34px")}>
    {(v.install || []).map((d: any, $index: number) => (<Fragment key={$index}>
      <article className="card-pad" style={css("background:#fff;border:1px solid #e9e2d3;border-radius:24px;padding:28px")}>
        <div style={css("display:flex;align-items:center;gap:12px")}>
          <span style={css("width:46px;height:46px;border-radius:14px;background:#eef6f1;color:#1a5140;display:grid;place-items:center;flex:none")}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d.icon} /></svg>
          </span>
          <div><h3 style={css("margin:0;font-size:18px;font-weight:600;color:#0f2e25")}>{d.device}</h3><div style={css("font-size:13px;color:#5a625e")}>{d.browser}</div></div>
        </div>
        <ol style={css("margin:18px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px")}>
          {(d.steps || []).map((s: any, $index: number) => (<Fragment key={$index}>
            <li style={css("display:flex;gap:12px;align-items:flex-start;font-size:14px;line-height:1.55;color:#2c322f")}>
              <span style={css("flex:none;width:24px;height:24px;border-radius:50%;background:#1a5140;color:#fff;font-size:12px;font-weight:600;display:grid;place-items:center")}>{s.n}</span>
              <span>{s.t}</span>
            </li>
          </Fragment>))}
        </ol>
      </article>
    </Fragment>))}
  </div>
</section>

{/* BROWSERS + WHAT YOU NEED */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div className="two-col" style={css("gap:24px")}>
    <div className="card-pad" style={css("flex:1 1 0;min-width:0;background:#f5f1e8;border-radius:26px;padding:36px")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.worksEyebrow}</p>
      <h2 style={css("margin:10px 0 0;font-size:clamp(24px,3vw,30px);font-weight:600;color:#0f2e25")}>{v.t.worksTitle}</h2>
      <div style={css("display:flex;gap:10px;flex-wrap:wrap;margin-top:18px")}>
        {(v.browsers || []).map((b: any, $index: number) => (<Fragment key={$index}>
          <span style={css("background:#fff;border:1px solid #e9e2d3;border-radius:999px;padding:10px 16px;font-size:14px;font-weight:500;color:#0f2e25;min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center")}>{b}</span>
        </Fragment>))}
      </div>
      <p style={css("margin:14px 0 0;font-size:12px;color:#a97c33")}>{v.t.browserNote}</p>
    </div>
    <div className="card-pad" style={css("flex:1 1 0;min-width:0;background:#fff;border:1px solid #e9e2d3;border-radius:26px;padding:36px")}>
      <p className="eyebrow" style={css("color:#1f664c")}>{v.t.notesEyebrow}</p>
      <ul style={css("margin:16px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px;font-size:15px;line-height:1.55;color:#2c322f")}>
        {(v.notes || []).map((n: any, $index: number) => (<Fragment key={$index}>
          <li style={css("display:flex;gap:12px;align-items:flex-start")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2f8060" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none;margin-top:1px")}><path d="M5 14L8.5 17.5L19 6.5" /></svg><span>{n}</span></li>
        </Fragment>))}
      </ul>
    </div>
  </div>
</section>

{/* CTA */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div className="card-pad" style={css("position:relative;overflow:hidden;border-radius:30px;padding:clamp(32px,5vw,56px);background:#0f2e25;color:#f5f1e8;text-align:center")}>
    <img src={M("/assets/images/surah/001-al-fatihah.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.3")} />
    <div style={css("position:relative")}>
      <h2 style={css("margin:0;font-size:clamp(26px,3.8vw,40px);font-weight:600;line-height:1.2")}>{v.t.ctaA} <span style={css("font-family:var(--font-site-accent),serif;font-style:italic;color:#e8d19a")}>Al-Fatihah</span>{v.t.ctaB}</h2>
      <div style={css("display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:24px")}>
        <a href="/surah/1" style={css("display:inline-flex;align-items:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:999px;min-height:50px;box-sizing:border-box")}>{v.t.ctaListen}</a>
        <a href="/learn" style={css("display:inline-flex;align-items:center;gap:10px;border:1px solid rgba(255,255,255,.3);color:#fff;text-decoration:none;font-weight:500;padding:14px 22px;border-radius:999px;min-height:50px;box-sizing:border-box")}>{v.t.ctaHow}</a>
      </div>
    </div>
  </div>
</section>


</div>
    </div>
  );
}
