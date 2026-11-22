// @ts-nocheck — ported from the approved design canvas (Main.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { SiteIcon } from "@/components/site/icons";
import { quranImageUrl } from "@/lib/data/quran";
import { submitLaunchNotify } from "@/lib/site/notify";
import { Fragment, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif;font-feature-settings:normal;font-weight:400}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.fan{position:relative;transition:transform .3s ease,box-shadow .3s ease}\n.fan:nth-child(1){z-index:1}.fan:nth-child(2){z-index:2}.fan:nth-child(3){z-index:3}.fan:nth-child(4){z-index:2}.fan:nth-child(5){z-index:1}\n.fan:hover,.fan:focus-visible{z-index:10!important;transform:translateY(-22px) rotate(0deg) scale(1.05)!important;box-shadow:0 30px 60px rgba(15,46,37,.25)!important}\n.slidecard img{transition:transform .5s ease}\n.slidecard:hover img{transform:scale(1.04)}\n.facts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}\n.preview-row{display:flex;align-items:center;justify-content:center;gap:28px}\n.chipcol{list-style:none;margin:0;padding:0;flex:none;display:flex;flex-direction:column;gap:16px}\n.two-col{display:flex;gap:24px}\n.webcard{container-type:inline-size}\n.webcard-in{display:flex;flex-direction:column}\n.webprev{display:none}\n@container (min-width:680px){.webcard-in{flex-direction:row;align-items:center;gap:36px}.webcard-in > .webtext{flex:1 1 0;min-width:0}.webprev{display:block;flex:0 0 min(46%,360px)}}\n.wp-w{color:rgba(255,255,255,.7);animation:wpw 8s linear infinite}\n.wp-w:nth-child(1){animation-delay:0s}.wp-w:nth-child(2){animation-delay:-6s}.wp-w:nth-child(3){animation-delay:-4s}.wp-w:nth-child(4){animation-delay:-2s}\n@keyframes wpw{0%,24%{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}25%,100%{color:rgba(255,255,255,.75);text-shadow:0 1px 3px rgba(0,0,0,.9)}}\n.wp-bar{animation:wpbar 8s linear infinite}\n@keyframes wpbar{from{width:4%}to{width:100%}}\n.wp-eq i{display:inline-block;width:3px;border-radius:2px;background:#d9b871;margin-inline-end:2px;animation:wpeq 1s ease-in-out infinite alternate}\n.wp-eq i:nth-child(2){animation-delay:-.3s}.wp-eq i:nth-child(3){animation-delay:-.6s}.wp-eq i:nth-child(4){animation-delay:-.15s}\n@keyframes wpeq{from{height:4px}to{height:14px}}\n.webprev:hover .wp-img{transform:scale(1.04)}\n.wp-img{transition:transform .6s ease}\n@media (prefers-reduced-motion:reduce){.wp-w,.wp-bar,.wp-eq i{animation:none}.wp-w:nth-child(3){color:#fcd34d}.wp-bar{width:45%}.wp-eq i{height:9px}}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.fanrow{display:flex;justify-content:center;align-items:flex-end;gap:16px}\n.swipe-hint{display:none}\n.ftile{transition:border-color .2s,transform .2s}\n.factcell{transition:background .2s}\n.factcell:hover{background:#f5f1e8!important}\n.factcell:active{background:#eef6f1!important}\n.factcell .factchev{opacity:.55;transition:transform .2s,opacity .2s}\n.factcell:hover .factchev{opacity:1;transform:translateX(2px)}\n.factcell:focus-visible{outline:2px solid #1a5140;outline-offset:-2px}\n.ftile:hover{border-color:#aed7c1;transform:translateY(-3px)}\n.slider{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px;scrollbar-width:thin}\n.slider > *{scroll-snap-align:start}\n@media (max-width:1180px){\n .preview-row{flex-wrap:wrap}\n .preview-row .frame{order:1;flex-basis:100%!important}\n .preview-row .chipcol{order:2;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:14px}\n .preview-row .chipcol li{margin:0!important}\n .facts{grid-template-columns:repeat(6,minmax(0,1fr))}\n .facts > *{grid-column:span 2}\n .facts > :nth-child(4),.facts > :nth-child(5){grid-column:span 3}\n}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .fanrow{margin-top:40px!important}\n .fan{width:190px!important;height:250px!important;margin:0 -40px!important;padding:18px!important}\n .fan h3{font-size:17px!important}\n}\n@media (max-width:640px){\n .fanwrap{overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;margin:0 -24px;padding:48px 40px 72px;scroll-padding-inline:40px;scrollbar-width:none;-webkit-overflow-scrolling:touch}\n .fanwrap::-webkit-scrollbar{display:none}\n .fanrow{flex-wrap:nowrap;justify-content:flex-start;align-items:center;gap:0;width:max-content;margin-top:0!important}\n .fan{flex:none;width:min(62vw,250px)!important;height:280px!important;margin:0 -8px!important;scroll-snap-align:center;box-shadow:0 14px 28px rgba(15,46,37,.14)!important}\n .fanrow{padding-right:24px}\n .swipe-hint{margin-top:-40px!important}\n .fan:nth-child(5n+1){transform:rotate(-4deg) translateY(8px)!important}\n .fan:nth-child(5n+2){transform:rotate(3deg) translateY(-6px)!important}\n .fan:nth-child(5n+3){transform:rotate(-2deg) translateY(10px)!important}\n .fan:nth-child(5n+4){transform:rotate(4deg) translateY(-4px)!important}\n .fan:nth-child(5n+5){transform:rotate(-3deg) translateY(6px)!important}\n .fan:hover{transform:none!important}\n .swipe-hint{display:flex!important}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .g3{grid-template-columns:minmax(0,1fr)}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .facts{grid-template-columns:repeat(2,minmax(0,1fr))}\n .facts > *{grid-column:span 1!important}\n .facts > :nth-child(5){grid-column:span 2!important}\n .fanwrap{margin:0 -16px;padding:44px 32px 64px;scroll-padding-inline:32px}\n .fan{height:240px!important}\n .preview-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px}\n .preview-row .frame{grid-column:1/-1;margin-bottom:10px}\n .preview-row .chipcol{display:contents}\n .preview-row .chipcol li{width:auto!important;order:2}\n .preview-row .chipcol li:nth-child(n){transform:rotate(-2deg)!important}\n .preview-row .chipcol li:nth-child(2n){transform:rotate(2deg)!important}\n .deck-back{display:none!important}\n .frame-stage{height:300px!important}\n .frame-ar{font-size:30px!important}\n .card-pad{padding:26px 22px!important}\n .roadmap{padding:30px 22px!important}\n}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {
    
    var l = 'en';
    try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {}
    this.state = { lang: l === 'ta' ? 'ta' : 'en' };
  
  }).call(o, {});
  return o.state || {};
}

export default function HomeClient() {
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
    var lang = this.state.lang === 'ta' ? 'ta' : 'en';
    var ta = lang === 'ta';
    var I = {
      word: 'M15 21.001H9 M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215',
      voice: 'M9 3V21 M6 7V17 M12 6V18 M15 9L15 15 M18 7L18 17 M21 11L21 13 M3 11L3 13',
      people: 'M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5 M15.2495 9.25C15.2495 11.0449 13.7944 12.5 11.9995 12.5C10.2046 12.5 8.74952 11.0449 8.74952 9.25C8.74952 7.45507 10.2046 6 11.9995 6C13.7944 6 15.2495 7.45507 15.2495 9.25Z M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235 M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235 M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13 M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13',
      globe: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z M21 15H3 M21 9H3',
      book: 'M7.99978 3.5H6.60021C4.43183 3.5 3.34764 3.5 2.67399 4.17362C2.00034 4.84724 2.00029 5.93144 2.00021 8.09982L2 13.3998C1.99992 15.5684 1.99987 16.6526 2.67353 17.3263C3.34719 18 4.43146 18 6.6 18H8.95042C10.4329 18 11.7092 19.0464 11.9999 20.5V5.5C11.0556 4.24097 9.99989 3.5 7.99978 3.5Z M16.0001 3.5H17.3997C19.5681 3.5 20.6523 3.5 21.3259 4.17362C21.9996 4.84724 21.9996 5.93144 21.9997 8.09982L21.9999 13.3998C22 15.5684 22 16.6526 21.3264 17.3263C20.6527 18 19.5684 18 17.3999 18H15.0495C13.567 18 12.2907 19.0464 12 20.5V5.5C12.9443 4.24097 14 3.5 16.0001 3.5Z',
      palette: 'M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C12.8417 22 14 22.1163 14 21C14 20.391 13.6832 19.9212 13.3686 19.4544C12.9082 18.7715 12.4523 18.0953 13 17C13.6667 15.6667 14.7778 15.6667 16.4815 15.6667C17.3334 15.6667 18.3334 15.6667 19.5 15.5C21.601 15.1999 22 13.9084 22 12Z M8 8.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M15 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M7.125 15H7M7.25 15C7.25 15.1381 7.13807 15.25 7 15.25C6.86193 15.25 6.75 15.1381 6.75 15C6.75 14.8619 6.86193 14.75 7 14.75C7.13807 14.75 7.25 14.8619 7.25 15Z',
      bookmark: 'M4.5 18.212V8.23515C4.5 5.53157 4.5 4.17979 5.32376 3.33989C6.14752 2.5 7.47335 2.5 10.125 2.5H13.875C16.5267 2.5 17.8525 2.5 18.6762 3.33989C19.5 4.17979 19.5 5.53158 19.5 8.23515V18.212C19.5 20.1274 19.5 21.0852 18.8987 21.4076C18.2975 21.7301 17.5234 21.1875 15.9753 20.1024L14.1245 18.805C13.0964 18.0843 12.5824 17.724 12 17.724C11.4176 17.724 10.9036 18.0843 9.87552 18.805L8.02469 20.1024C6.47657 21.1875 5.70252 21.7301 5.10126 21.4076C4.5 21.0852 4.5 20.1274 4.5 18.212Z',
      video: 'M2 11C2 7.70017 2 6.05025 3.02513 5.02513C4.05025 4 5.70017 4 9 4H10C13.2998 4 14.9497 4 15.9749 5.02513C17 6.05025 17 7.70017 17 11V13C17 16.2998 17 17.9497 15.9749 18.9749C14.9497 20 13.2998 20 10 20H9C5.70017 20 4.05025 20 3.02513 18.9749C2 17.9497 2 16.2998 2 13V11Z M17 8.90585L17.1259 8.80196C19.2417 7.05623 20.2996 6.18336 21.1498 6.60482C22 7.02628 22 8.42355 22 11.2181V12.7819C22 15.5765 22 16.9737 21.1498 17.3952C20.2996 17.8166 19.2417 16.9438 17.1259 15.198L17 15.0941 M10 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z',
      bell: 'M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18 M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z',
      mosque: 'M8.65309 9C5.18214 5.5 10.5125 3.75 12 2C13.4875 3.75 18.8179 5.5 15.3469 9H8.65309Z M18 12V11C18 10.0572 18 9.58579 17.7071 9.29289C17.4142 9 16.9428 9 16 9H8C7.05719 9 6.58579 9 6.29289 9.29289C6 9.58579 6 10.0572 6 11V12 M17 12H7C5.58579 12 4.87868 12 4.43934 12.4393C4 12.8787 4 13.5858 4 15V19C4 20.4142 4 21.1213 4.43934 21.5607C4.87868 22 5.58579 22 7 22H17C18.4142 22 19.1213 22 19.5607 21.5607C20 21.1213 20 20.4142 20 19V15C20 13.5858 20 12.8787 19.5607 12.4393C19.1213 12 18.4142 12 17 12Z M9.50009 22V19C9.48279 16 12 15 12 15C12 15 14.5172 16 14.4999 19V22',
      share: 'M21 6.5C21 8.15685 19.6569 9.5 18 9.5C16.3431 9.5 15 8.15685 15 6.5C15 4.84315 16.3431 3.5 18 3.5C19.6569 3.5 21 4.84315 21 6.5Z M9 12C9 13.6569 7.65685 15 6 15C4.34315 15 3 13.6569 3 12C3 10.3431 4.34315 9 6 9C7.65685 9 9 10.3431 9 12Z M21 17.5C21 19.1569 19.6569 20.5 18 20.5C16.3431 20.5 15 19.1569 15 17.5C15 15.8431 16.3431 14.5 18 14.5C19.6569 14.5 21 15.8431 21 17.5Z M8.72852 10.7495L15.2285 7.75M8.72852 13.25L15.2285 16.2495'
    };

    var T = {
      en: {
        eyebrow: 'Free Quran app · Web today · Android & iOS soon',
        h1a: 'Hear every word of the Quran —', h1b: 'and its meaning', h1c: 'in your language',
        heroLead: 'Word-by-word recitation by 51 reciters, the meaning in 47 languages, and the meaning spoken aloud in Tamil and English.',
        tagline: 'Guidance for every moment',
        ctaListen: 'Start listening — it’s free', ctaApp: 'Mobile app · coming soon',
        langsAria: 'Meaning languages', moreLangsAria: 'More meaning languages',
        meaning12: '[All] praise is [due] to Allah, Lord of the worlds -',
        playerLine: 'Al-Fatihah · 1:2 · Mishary Alafasy',
        twoEyebrow: 'One HuDa, everywhere', twoH2a: 'Open it in your browser today.', twoH2b: 'Carry it in your pocket', twoH2c: 'soon.',
        availNow: 'Available now', webTitle: 'HuDa Web Quran',
        webBody: 'Full-screen recitation with cinematic scenes, word-by-word highlighting, Tajweed colours and the meaning beside the Arabic. Nothing to install — add it to your home screen if you like.',
        webLink: 'About HuDa Web →', prevOpen: 'Open HuDa Web', prevNow: 'Now reciting', prevSurah: 'Ar-Rahman · 55:13', prevMeaning: 'So which of the favours of your Lord will you both deny?', comingSoon: 'Coming soon', appTitle: 'HuDa Mobile App',
        appBody: 'A daily prayer companion for Android and iOS — prayer times, prayer tracking, reminders, Qibla and the Quran. Leave your email and we’ll tell you the day it’s out.',
        emailLabel: 'Email for launch news', notify: 'Tell me when it’s out',
        featEyebrow: 'What’s inside', featH2a: 'Built for listening', featH2b: 'and understanding',
        swipe: 'Swipe to see all five', seeFeatures: 'See every feature →',
        quranEyebrow: 'Read the Quran', quranH2a: 'Read here.', quranH2b: 'Listen in HuDa.',
        quranLead: 'Arabic with Tamil and English meaning, ayah by ayah — and in 45 more languages. Tap “Listen” on any ayah to hear it recited in the app.',
        prev: 'Previous', next: 'Next', allSurahs: 'All 114 Surahs →',
        audioEyebrow: 'Meaning audio', audioH2a: 'The meaning,', audioH2b: 'spoken after every ayah',
        audioLead: 'After the reciter finishes an ayah, a calm voice reads its meaning in your language. One language at a time, starting with the most spoken.',
        seeLangs: 'See all languages →',
        recEyebrow: 'Reciters', recH2: '51 voices to choose from',
        recLead: 'Mishary Alafasy, Abdur-Rahman As-Sudais, Saad Al-Ghamdi, Abdul Basit and more.', recLink: 'Meet the reciters →',
        learnEyebrow: 'Learn HuDa', learnH2: 'Up and listening in three steps', learnLink: 'Full guide with screenshots →',
        blogEyebrow: 'Blog', blogH2: 'Notes and news', allPosts: 'All posts →', draft: '21 Nov 2026',
        faqEyebrow: 'FAQ', faqH2: 'Questions people ask', allQuestions: 'All questions →',
        aboutEyebrow: 'About HuDa',
        aboutBody: 'HuDa brings reading, listening and understanding the Quran together — recitation, word-by-word highlighting and the meaning in your language, one verse at a time. Made by Sarf Pearl & Afreen.',
        ourStory: 'Our story', keepFree: 'Help keep HuDa free',
        contactH2: 'Contact us', contactBody: 'Feedback, a mistake in a translation, or an idea — we read every message.', writeUs: 'Write to us →',
        live: 'Live', wip: 'In progress', nextUp: 'Next', planned: 'Planned', audioOk: 'Audio ✓', soon: 'Soon'
      },
      ta: {
        eyebrow: 'இலவச குர்ஆன் ஆப் · இன்று இணையத்தில் · Android, iOS விரைவில்',
        h1a: 'குர்ஆனின் ஒவ்வொரு வார்த்தையையும் கேளுங்கள் —', h1b: 'அதன் பொருளையும்', h1c: 'உங்கள் மொழியில்',
        heroLead: '51 காரிகளின் வார்த்தைக்கு வார்த்தை ஓதுதல், 47 மொழிகளில் பொருள், தமிழிலும் ஆங்கிலத்திலும் பொருள் ஒலி.',
        tagline: 'ஒவ்வொரு தருணத்திற்கும் வழிகாட்டுதல்',
        ctaListen: 'கேட்கத் தொடங்குங்கள் — இலவசம்', ctaApp: 'மொபைல் ஆப் · விரைவில்',
        langsAria: 'பொருள் மொழிகள்', moreLangsAria: 'மேலும் பொருள் மொழிகள்',
        meaning12: 'அனைத்துப்புகழும், அகிலங்கள் எல்லாவற்றையும் படைத்து வளர்த்துப் பரிபக்குவப்படுத்தும் (நாயனான) அல்லாஹ்வுக்கே ஆகும்.',
        playerLine: 'அல்-ஃபாத்திஹா · 1:2 · மிஷாரி அல்-அஃபாஸி',
        twoEyebrow: 'ஒரே HuDa, எல்லா இடத்திலும்', twoH2a: 'இன்றே உங்கள் browser-ல் திறங்கள்.', twoH2b: 'விரைவில் உங்கள் கைபேசியிலும்', twoH2c: '',
        availNow: 'இப்போது கிடைக்கும்', webTitle: 'HuDa வெப் குர்ஆன்',
        webBody: 'அழகிய காட்சிகளுடன் முழுத்திரை ஓதுதல், வார்த்தைக்கு வார்த்தை ஒளிர்வு, தஜ்வீத் நிறங்கள், அரபிக்கு அருகில் பொருள். நிறுவத் தேவையில்லை — விரும்பினால் முகப்புத் திரையில் சேர்க்கலாம்.',
        webLink: 'HuDa வெப் பற்றி →', prevOpen: 'HuDa வெப்பைத் திற', prevNow: 'இப்போது ஓதப்படுகிறது', prevSurah: 'அர்-ரஹ்மான் · 55:13', prevMeaning: 'ஆகவே, உங்கள் இறைவனின் அருட்கொடைகளில் எதை நீங்கள் இருவரும் பொய்யாக்குவீர்கள்?', comingSoon: 'விரைவில்', appTitle: 'HuDa மொபைல் ஆப்',
        appBody: 'Android, iOS-க்கான தினசரி தொழுகைத் துணை — தொழுகை நேரம், தொழுகைக் கணக்கு, நினைவூட்டல்கள், கிப்லா, குர்ஆன். உங்கள் மின்னஞ்சலைத் தந்தால், வெளிவரும் நாளில் தெரிவிப்போம்.',
        emailLabel: 'வெளியீட்டுச் செய்திக்கான மின்னஞ்சல்', notify: 'வெளிவந்ததும் சொல்லுங்கள்',
        featEyebrow: 'உள்ளே என்ன இருக்கிறது', featH2a: 'கேட்பதற்கும்', featH2b: 'புரிந்துகொள்வதற்கும்',
        swipe: 'ஐந்தையும் பார்க்க நகர்த்துங்கள்', seeFeatures: 'எல்லா வசதிகளும் →',
        quranEyebrow: 'குர்ஆன் படிக்க', quranH2a: 'இங்கே படியுங்கள்.', quranH2b: 'HuDa-வில் கேளுங்கள்.',
        quranLead: 'அரபியுடன் தமிழ், ஆங்கிலப் பொருள், ஆயத் ஆயத்தாக — இன்னும் 45 மொழிகளிலும். எந்த ஆயத்திலும் "கேள்" அழுத்தினால் ஆப்பில் ஓதுதலைக் கேட்கலாம்.',
        prev: 'முந்தையது', next: 'அடுத்தது', allSurahs: 'அனைத்து 114 சூராக்கள் →',
        audioEyebrow: 'பொருள் ஒலி', audioH2a: 'ஒவ்வொரு ஆயத்துக்குப் பிறகும்,', audioH2b: 'அதன் பொருள் ஒலியாக',
        audioLead: 'காரி ஒரு ஆயத்தை ஓதி முடித்ததும், அமைதியான குரல் அதன் பொருளை உங்கள் மொழியில் வாசிக்கும். ஒரு நேரத்தில் ஒரு மொழி — அதிகம் பேசப்படும் மொழிகளில் தொடங்கி.',
        seeLangs: 'அனைத்து மொழிகளும் →',
        recEyebrow: 'காரிகள்', recH2: 'தேர்ந்தெடுக்க 51 குரல்கள்',
        recLead: 'மிஷாரி அல்-அஃபாஸி, அப்துர்-ரஹ்மான் அஸ்-ஸுதைஸ், ஸஅத் அல்-ஃகாமிதி, அப்துல் பாஸித் மற்றும் பலர்.', recLink: 'காரிகளைப் பாருங்கள் →',
        learnEyebrow: 'HuDa கற்க', learnH2: 'மூன்று படிகளில் கேட்கத் தொடங்குங்கள்', learnLink: 'படங்களுடன் முழு வழிகாட்டி →',
        blogEyebrow: 'வலைப்பதிவு', blogH2: 'குறிப்புகளும் செய்திகளும்', allPosts: 'அனைத்து பதிவுகளும் →', draft: '21 நவம்பர் 2026',
        faqEyebrow: 'கேள்விகள்', faqH2: 'மக்கள் கேட்கும் கேள்விகள்', allQuestions: 'அனைத்து கேள்விகளும் →',
        aboutEyebrow: 'HuDa பற்றி',
        aboutBody: 'குர்ஆனைப் படிப்பது, கேட்பது, புரிந்துகொள்வது — மூன்றையும் HuDa ஒன்றாகக் கொண்டுவருகிறது: ஓதுதல், வார்த்தைக்கு வார்த்தை ஒளிர்வு, உங்கள் மொழியில் பொருள் — ஒவ்வொரு ஆயத்தாக. உருவாக்கியவர்கள்: Sarf Pearl & Afreen.',
        ourStory: 'எங்கள் கதை', keepFree: 'HuDa இலவசமாகத் தொடர உதவுங்கள்',
        contactH2: 'தொடர்பு கொள்ள', contactBody: 'கருத்து, மொழிபெயர்ப்பில் பிழை, அல்லது ஒரு யோசனை — ஒவ்வொரு செய்தியையும் படிக்கிறோம்.', writeUs: 'எங்களுக்கு எழுதுங்கள் →',
        live: 'கிடைக்கிறது', wip: 'நடைபெறுகிறது', nextUp: 'அடுத்து', planned: 'திட்டத்தில்', audioOk: 'ஒலி ✓', soon: 'விரைவில்'
      }
    }[lang];
    var base = 'width:210px;height:280px;border-radius:24px;padding:22px;box-sizing:border-box;display:flex;flex-direction:column;box-shadow:0 24px 50px rgba(15,46,37,.16);border:1px solid rgba(255,255,255,.7);';
    var fan = [
      { href: '/features/word-by-word', en: ['Word by word', 'Each word lights up gold as it is recited.'], ta: ['வார்த்தைக்கு வார்த்தை', 'ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.'], icon: I.word, tint: '#d6ebe0', rot: -8, dy: 30 },
      { href: '/features/meaning-audio', en: ['Meaning, spoken', 'Hear the meaning after every ayah — Tamil and English today.'], ta: ['பொருள் ஒலி', 'ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேளுங்கள் — இப்போது தமிழ், ஆங்கிலம்.'], icon: I.voice, tint: '#e8d19a', rot: -4, dy: 10 },
      { href: '/reciters', en: ['51 reciters', 'Switch voice any time; your choice is remembered.'], ta: ['51 காரிகள்', 'எப்போது வேண்டுமானாலும் குரலை மாற்றலாம்; உங்கள் தேர்வு நினைவில் இருக்கும்.'], icon: I.people, tint: '#f5f1e8', rot: 0, dy: 0 },
      { href: '/languages', en: ['47 languages', 'Read the meaning beside the Arabic in your language.'], ta: ['47 மொழிகள்', 'அரபிக்கு அருகில் உங்கள் மொழியில் பொருளைப் படியுங்கள்.'], icon: I.globe, tint: '#aed7c1', rot: 4, dy: 10 },
      { href: '/features/reading-mode', en: ['Reading mode', 'The whole Surah as a Mushaf page, the recited ayah lit.'], ta: ['வாசிப்பு முறை', 'முழு சூராவும் முஸ்ஹஃப் பக்கமாக, ஓதப்படும் ஆயத் ஒளிரும்.'], icon: I.book, tint: '#e9e2d3', rot: 8, dy: 30 }
    ].map(function (c) {
      var x = c[lang];
      return { href: c.href, title: x[0], body: x[1], icon: c.icon, style: base + 'text-decoration:none;background:' + c.tint + ';transform:rotate(' + c.rot + 'deg) translateY(' + c.dy + 'px);margin:0 -46px;' };
    });
    var more = [
      { href: '/features#read', en: ['Tajweed colours', 'Colour-coded rules on the Arabic, on or off.'], ta: ['தஜ்வீத் நிறங்கள்', 'அரபியில் நிறக் குறியீட்டு விதிகள் — வேண்டுமானால் on / off.'], icon: I.palette },
      { href: '/features#habit', en: ['Prayer times', 'For your location, with the next prayer up front.'], ta: ['தொழுகை நேரங்கள்', 'உங்கள் இடத்துக்கு ஏற்ப, அடுத்த தொழுகை முதலில்.'], icon: I.mosque },
      { href: '/features#habit', en: ['Reminders', 'A gentle daily nudge to read or listen.'], ta: ['நினைவூட்டல்கள்', 'படிக்க அல்லது கேட்க தினமும் ஒரு மென்மையான நினைவூட்டல்.'], icon: I.bell },
      { href: '/features#habit', en: ['Bookmarks', 'Pick up exactly where you stopped.'], ta: ['புத்தகக்குறிகள்', 'நிறுத்திய இடத்திலிருந்தே தொடருங்கள்.'], icon: I.bookmark },
      { href: '/features#share', en: ['Record a verse', 'Make a short video of an ayah to share.'], ta: ['ஆயத்தைப் பதிவுசெய்', 'பகிர ஒரு ஆயத்தின் சிறிய வீடியோ உருவாக்குங்கள்.'], icon: I.video },
      { href: '/features#share', en: ['Share any ayah', 'Send a link that opens right on that ayah.'], ta: ['எந்த ஆயத்தையும் பகிருங்கள்', 'அந்த ஆயத்திலேயே திறக்கும் link-ஐ அனுப்புங்கள்.'], icon: I.share }
    ].map(function (m) { return { href: m.href, title: m[lang][0], body: m[lang][1], icon: m.icon }; });
    var box = 'position:relative;flex:0 0 auto;width:min(280px,78vw);height:380px;border-radius:24px;overflow:hidden;display:flex;text-decoration:none;';
    var reads = [
      { en: 'Ayat al-Kursi', ta: 'ஆயத்துல் குர்ஸி', ar: 'آيَةُ ٱلْكُرْسِيِّ', metaEn: 'Al-Baqarah 2:255', metaTa: 'அல்-பகரா 2:255', img: M("/assets/images/surah/002-al-baqarah.webp?v=1"), href: '/ayah/ayat-al-kursi' },
      { en: 'Surah Al-Kahf', ta: 'சூரா அல்-கஹ்ஃப்', ar: 'ٱلْكَهْف', metaEn: 'Surah 18 · 110 ayat', metaTa: 'சூரா 18 · 110 ஆயத்துகள்', img: M("/assets/images/surah/018-al-kahf.webp?v=1"), href: '/surah/18/read' },
      { en: 'Surah Al-Mulk', ta: 'சூரா அல்-முல்க்', ar: 'ٱلْمُلْك', metaEn: 'Surah 67 · 30 ayat', metaTa: 'சூரா 67 · 30 ஆயத்துகள்', img: M("/assets/images/surah/067-al-mulk.webp?v=1"), href: '/surah/67/read' },
      { en: 'Surah Ar-Rahman', ta: 'சூரா அர்-ரஹ்மான்', ar: 'ٱلرَّحْمَٰن', metaEn: 'Surah 55 · 78 ayat', metaTa: 'சூரா 55 · 78 ஆயத்துகள்', img: M("/assets/images/surah/055-ar-rahman.webp?v=1"), href: '/surah/55/read' },
      { en: 'Surah Al-Fatihah', ta: 'சூரா அல்-ஃபாத்திஹா', ar: 'ٱلْفَاتِحَة', metaEn: 'Surah 1 · 7 ayat', metaTa: 'சூரா 1 · 7 ஆயத்துகள்', img: M("/assets/images/surah/001-al-fatihah.webp?v=1"), href: '/surah/1/read' }
    ].map(function (r) { return { title: ta ? r.ta : r.en, ar: r.ar, meta: ta ? r.metaTa : r.metaEn, img: r.img, href: r.href, box: box }; });
    var audio = [
      { en: 'Tamil', ta: 'தமிழ்', lang: 'ta', on: 'live' },
      { en: 'English', ta: 'ஆங்கிலம்', lang: 'en', on: 'live' },
      { en: 'Hindi · हिन्दी', ta: 'ஹிந்தி · हिन्दी', lang: 'hi', on: 'wip' },
      { en: 'Urdu · اردو', ta: 'உருது · اردو', lang: 'ur', on: 'next' },
      { en: 'Bengali · বাংলা', ta: 'வங்காளம் · বাংলা', lang: 'bn', on: 'planned' },
      { en: 'Bahasa Indonesia', ta: 'இந்தோனேசியம்', lang: 'id', on: 'planned' }
    ].map(function (a) {
      var live = a.on === 'live', wip = a.on === 'wip';
      return {
        name: ta ? a.ta : a.en, lang: a.lang,
        state: live ? T.live : wip ? T.wip : a.on === 'next' ? T.nextUp : T.planned,
        row: 'display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:14px;' + (live ? 'background:rgba(217,184,113,.18);border:1px solid rgba(217,184,113,.5);' : wip ? 'background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.25);' : 'background:rgba(255,255,255,.04);border:1px dashed rgba(255,255,255,.2);color:#d8cdb8;'),
        dot: 'width:10px;height:10px;border-radius:50%;flex:none;' + (live ? 'background:#d9b871;' : wip ? 'background:#7dbd9d;' : 'border:1.5px solid #d8cdb8;box-sizing:border-box;')
      };
    });
    // Hero language cards: a collage beside the preview (each tilted its own
    // way, at its own distance), never over it. "+42 more" is a small deck.
    var tilt = { left: [-7, 5, -4], right: [6, -5, 3] };
    var push = { left: [10, 46, 0], right: [0, 40, 14] };
    var drop = { left: [0, 6, 0], right: [10, 0, 8] };
    var chip = function (c, side, i) {
      var dark = c.kind === 'more';
      c.box = 'position:relative;width:184px;box-sizing:border-box;'
        + 'transform:rotate(' + tilt[side][i] + 'deg);'
        + 'margin-top:' + drop[side][i] + 'px;'
        + (side === 'left' ? 'margin-right:' + push[side][i] + 'px;' : 'margin-left:' + push[side][i] + 'px;')
        + (dark ? 'margin-bottom:14px;' : '');
      c.face = 'position:relative;display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:16px;height:100%;box-sizing:border-box;'
        + (dark ? 'background:#d9b871;' : 'background:rgba(251,249,244,.97);')
        + 'box-shadow:0 14px 32px rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.6);';
      var back = 'position:absolute;inset:0;border-radius:16px;box-shadow:0 10px 24px rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.55);'
        + 'font-size:12px;font-weight:600;color:#0f2e25;padding:8px 12px;box-sizing:border-box;display:flex;justify-content:flex-end;align-items:flex-end;';
      c.back1 = dark ? back + 'background:#f5f1e8;transform:rotate(-7deg) translate(-8px,8px);' : 'display:none';
      c.back2 = dark ? back + 'background:#e8d19a;transform:rotate(9deg) translate(10px,12px);' : 'display:none';
      c.peek1 = dark ? 'Русский' : '';
      c.peek2 = dark ? 'Türkçe' : '';
      c.nativeStyle = 'font-family:' + c.font + ';font-size:18px;font-weight:600;line-height:1.5;color:#0f2e25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0';
      c.badge = c.kind === 'live' ? T.audioOk : c.kind === 'soon' ? T.soon : '';
      c.badgeStyle = c.badge
        ? (c.kind === 'live'
          ? 'flex:none;font-size:10px;font-weight:600;letter-spacing:.3px;padding:3px 8px;border-radius:999px;background:#1a5140;color:#fff'
          : 'flex:none;font-size:10px;font-weight:600;letter-spacing:.3px;padding:2px 7px;border-radius:999px;border:1px solid #c69749;color:#a97c33')
        : 'display:none';
      c.en = ta ? c.subTa : c.subEn;
      c.enStyle = 'font-size:11px;letter-spacing:.4px;color:' + (dark ? '#0f2e25' : '#5a625e');
      return c;
    };
    var chipsLeft = [
      { native: 'தமிழ்', subEn: 'Tamil · meaning audio', subTa: 'தமிழ் · பொருள் ஒலி', lang: 'ta', font: "var(--font-site-tamil),sans-serif", kind: 'live' },
      { native: 'हिन्दी', subEn: 'Hindi · audio coming', subTa: 'ஹிந்தி · ஒலி வருகிறது', lang: 'hi', font: "var(--font-devanagari),sans-serif", kind: 'soon' },
      { native: 'اردو', subEn: 'Urdu · text', subTa: 'உருது · உரை', lang: 'ur', font: "var(--font-urdu),serif", kind: 'text' }
    ].map(function (c, i) { return chip(c, 'left', i); });
    var chipsRight = [
      { native: 'English', subEn: 'English · meaning audio', subTa: 'ஆங்கிலம் · பொருள் ஒலி', lang: 'en', font: "var(--font-poppins),sans-serif", kind: 'live' },
      { native: 'മലയാളം', subEn: 'Malayalam · text', subTa: 'மலையாளம் · உரை', lang: 'ml', font: "var(--font-malayalam),sans-serif", kind: 'text' },
      { native: '中文 · Español', subEn: '+ 42 more languages', subTa: '+ இன்னும் 42 மொழிகள்', lang: 'zh', font: "'Noto Sans SC',var(--font-poppins),sans-serif", kind: 'more' }
    ].map(function (c, i) { return chip(c, 'right', i); });
    var accent = function (color, extra) { return "font-family:var(--font-site-accent),serif;font-style:italic;color:" + color + ';' + (extra || ''); };
    return {
      lang: lang, t: T,
      setLang: function (v) { self.setState({ lang: v === 'ta' ? 'ta' : 'en' }); },
      heroH1: 'margin:22px auto 0;max-width:980px;font-size:' + (ta ? 'clamp(30px,5vw,54px);line-height:1.25;letter-spacing:0' : 'clamp(36px,6.2vw,64px);line-height:1.1;letter-spacing:-1px') + ';font-weight:600',
      heroAccent: 'display:inline-block;background:#d9b871;color:#0f2e25;padding:0 .28em .06em;border-radius:.22em;transform:rotate(-1.5deg);font-weight:600;' + (ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;font-style:normal" : "font-family:var(--font-site-accent),serif;font-style:italic"),
      accentGoldLine: (ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;font-style:normal;color:#a97c33;" : accent('#a97c33')),
      accentGreen: ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;" + 'font-style:normal;color:#1f664c' : accent('#1f664c'),
      accentGold: ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;" + 'font-style:normal;color:#a97c33' : accent('#a97c33'),
      accentLightGold: ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;" + 'font-style:normal;color:#e8d19a' : accent('#e8d19a'),
      chipsLeft: chipsLeft, chipsRight: chipsRight,
      noop: function (e) { if (e && e.preventDefault) e.preventDefault(); },
      facts: [
        { n: '114', label: ta ? 'சூராக்கள்' : 'Surahs', href: '/quran' },
        { n: '30', label: ta ? 'ஜுஸ்உ' : 'Juz', href: '/quran?tab=juz' },
        { n: '51', label: ta ? 'காரிகள்' : 'Reciters', href: '/reciters' },
        { n: '47', label: ta ? 'பொருள் மொழிகள்' : 'Meaning languages', href: '/languages' },
        { n: '2', label: ta ? 'பொருள் ஒலி மொழிகள், மேலும் வரும்' : 'Spoken meanings, more coming', href: '/features/meaning-audio' }
      ],
      webPoints: ta ? ['கைபேசி, டேப்லெட், கணினி — எல்லாவற்றிலும் வேலை செய்யும்', 'browser-இலிருந்தே ஆப்பாக நிறுவலாம்', 'புத்தகக்குறிகள், நினைவூட்டல்கள், தொழுகை நேரங்கள்'] : ['Works on phone, tablet and computer', 'Install as an app from the browser', 'Bookmarks, reminders and prayer times'],
      fan: fan, more: more, reads: reads, audio: audio,
      chips: ta ? ['யாஸீன்', 'அல்-வாகிஆ', 'அல்-இக்லாஸ்', 'அல்-ஃபலக்', 'அந்-நாஸ்', 'அல்-பகராவின் கடைசி 2 ஆயத்துகள்', 'யூனுஸ் நபியின் துஆ', 'ஜுஸ்உ அம்ம'] : ['Ya-Sin', 'Al-Waqi’ah', 'Al-Ikhlas', 'Al-Falaq', 'An-Nas', 'Last 2 ayat of Al-Baqarah', 'Dua of Yunus', 'Juz ‘Amma'],
      reciters: [
        { name: 'Mishary Alafasy', img: M("/assets/images/reciters/alafasy.jpg") },
        { name: 'Abdur-Rahman As-Sudais', img: M("/assets/images/reciters/sudais.jpg") },
        { name: 'Saad Al-Ghamdi', img: M("/assets/images/reciters/ghamdi.jpg") },
        { name: 'Abdul Basit', img: M("/assets/images/reciters/abdulbaset.jpg") }
      ],
      steps: ta ? [
        { n: '1', title: 'சூராவைத் தேர்ந்தெடுங்கள்', body: 'பட்டியலைத் திறந்து பெயர் அல்லது எண்ணால் தேடுங்கள், அல்லது ஒரு ஜுஸ்உக்குச் செல்லுங்கள்.' },
        { n: '2', title: 'குரலையும் மொழியையும் தேர்ந்தெடுங்கள்', body: 'புதிய குரலுக்கு காரியின் படத்தைத் தொடுங்கள்; பொருள் மொழிக்கு A/அ பொத்தானைத் தொடுங்கள்.' },
        { n: '3', title: 'பொருள் ஒலியை on செய்யுங்கள்', body: 'மொழிபெயர்ப்பில் "பொருளை வாசித்துக் காட்டு"-ஐ on செய்தால், ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேட்கலாம்.' }
      ] : [
        { n: '1', title: 'Pick a Surah', body: 'Open the list, search by name or number, or jump to a Juz.' },
        { n: '2', title: 'Choose voice & language', body: 'Tap the reciter photo for a new voice; the A/அ button for the meaning language.' },
        { n: '3', title: 'Turn on meaning audio', body: 'In Translation, switch on “Read the meaning aloud” to hear the meaning after each ayah.' }
      ],
      posts: ta ? [
        { tag: 'வழிகாட்டி', title: 'HuDa-வின் பொருள் ஒலி எப்படி வேலை செய்கிறது', img: M("/assets/images/surah/001-al-fatihah.webp?v=1"), slug: 'how-meaning-audio-works' },
        { tag: 'குர்ஆன்', title: 'ஆயத்துல் குர்ஸி — தமிழ், ஆங்கிலப் பொருளுடன்', img: M("/assets/images/surah/002-al-baqarah.webp?v=1"), slug: 'ayat-al-kursi-meaning' },
        { tag: 'செய்தி', title: 'ஹிந்தி பொருள் ஒலி விரைவில்', img: M("/assets/images/surah/055-ar-rahman.webp?v=1"), slug: 'hindi-meaning-audio' }
      ] : [
        { tag: 'Guide', title: 'How HuDa’s meaning audio works', img: M("/assets/images/surah/001-al-fatihah.webp?v=1"), slug: 'how-meaning-audio-works' },
        { tag: 'Quran', title: 'Ayat al-Kursi with Tamil and English meaning', img: M("/assets/images/surah/002-al-baqarah.webp?v=1"), slug: 'ayat-al-kursi-meaning' },
        { tag: 'News', title: 'Hindi meaning audio is on its way', img: M("/assets/images/surah/055-ar-rahman.webp?v=1"), slug: 'hindi-meaning-audio' }
      ],
      faq: ta ? [
        { q: 'HuDa இலவசமா?', a: 'ஆம். பணம் செலுத்தாமலே படிக்கலாம், கேட்கலாம். உதவ விரும்பினால், HuDa-வை ஆதரிக்க ஒரு விருப்ப வழி உண்டு.' },
        { q: 'எந்த மொழிகளில் பொருளைப் படிக்கலாம்?', a: 'தமிழ், ஆங்கிலம், ஹிந்தி, உருது, மலையாளம், வங்காளம், இந்தோனேசியம், சீனம் உட்பட 47 மொழிகள். பொருள் ஒலி இப்போது தமிழிலும் ஆங்கிலத்திலும்; அடுத்து ஹிந்தி.' },
        { q: 'Android, iOS ஆப் எப்போது வரும்?', a: 'விரைவில். மொபைல் ஆப் பகுதியில் உங்கள் மின்னஞ்சலைத் தந்தால், வெளிவரும் நாளில் தெரிவிப்போம்.' },
        { q: 'ஒலி இல்லாமல் படிக்க மட்டும் முடியுமா?', a: 'ஆம். ஒவ்வொரு சூராவுக்கும் அரபியும் பொருளும் உள்ள வாசிப்புப் பக்கம் உண்டு. கேட்க விரும்பும்போது எந்த ஆயத்திலும் "கேள்" அழுத்துங்கள்.' }
      ] : [
        { q: 'Is HuDa free?', a: 'Yes. You can read and listen without paying. If you want to help, there is an optional way to support HuDa.' },
        { q: 'Which languages can I read the meaning in?', a: '47 languages, including Tamil, English, Hindi, Urdu, Malayalam, Bengali, Indonesian and Chinese. The spoken meaning is in Tamil and English now, with Hindi next.' },
        { q: 'When are the Android and iOS apps coming?', a: 'Soon. Leave your email in the Mobile app section and we will write to you on launch day.' },
        { q: 'Can I just read, without audio?', a: 'Yes. Every Surah has a reading page with the Arabic and its meaning. Tap “Listen” on any ayah when you want to hear it.' }
      ]
    };
  
  }).call(self);
  return (
    <div lang={lang}>
      <style>{PAGE_CSS}</style>
      <div lang={v.lang} style={css("font-family:var(--font-poppins),var(--font-site-tamil),system-ui,sans-serif;color:#141716;background:#fbf9f4;width:100%;overflow-x:hidden")}>

{/* ============ HERO ============ */}
<section style={css("position:relative;overflow:hidden;background:#081b16;color:#fbf9f4")}>
  <img src={M("/assets/images/surah/001-al-fatihah.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.55) 0%,rgba(8,27,22,.35) 30%,rgba(8,27,22,.92) 75%,#081b16 100%)")}></div>

  <div style={css("position:relative")}>
    <SiteNav active="home" tone="dark" />
  </div>

  <div className="wrap" style={css("position:relative;padding-top:clamp(36px,7vw,70px);padding-bottom:40px;text-align:center")}>
    <p className="eyebrow" style={css("color:#e8d19a;font-weight:500;letter-spacing:clamp(1.5px,.4vw,3px);font-size:clamp(10px,1.2vw,12px)")}>{v.t.eyebrow}</p>
    <h1 style={css(v.heroH1)}>
      {v.t.h1a}
      <span style={css(v.heroAccent)}>{v.t.h1b}</span>
      {v.t.h1c}
    </h1>
    <p style={css("margin:24px auto 0;max-width:640px;font-size:clamp(15px,1.6vw,18px);line-height:1.6;color:#e9e2d3")}>{v.t.heroLead}</p>
    <p style={css("margin:10px auto 0;font-size:clamp(15px,1.5vw,17px);color:#d8cdb8")}>{v.t.tagline}</p>
    <div style={css("display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:32px")}>
      <a href="/web" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:15px 26px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z"></path></svg>
        {v.t.ctaListen}</a>
      <a href="/app" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);color:#fbf9f4;text-decoration:none;font-weight:500;padding:15px 24px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z"></path></svg>
        {v.t.ctaApp}</a>
    </div>
  </div>

  {/* App preview with language cards */}
  <div className="wrap" style={css("position:relative;padding-bottom:110px")}>
   <div className="preview-row">
    <ul className="chipcol" aria-label={v.t.langsAria} style={css("align-items:flex-end")}>
      {(v.chipsLeft || []).map((c: any, $index: number) => (<Fragment key={$index}>
        <li style={css(c.box)}>
          <span className="deck-back" aria-hidden="true" style={css(c.back2)}>{c.peek2}</span>
          <span className="deck-back" aria-hidden="true" style={css(c.back1)}>{c.peek1}</span>
          <span style={css(c.face)}>
            <span style={css("display:flex;align-items:center;justify-content:space-between;gap:8px")}>
              <span lang={c.lang} style={css(c.nativeStyle)}>{c.native}</span>
              <span style={css(c.badgeStyle)}>{c.badge}</span>
            </span>
            <span style={css(c.enStyle)}>{c.en}</span>
          </span>
        </li>
      </Fragment>))}
    </ul>

    {/* Browser frame: the player, as in the app */}
    <div className="frame" style={css("flex:0 1 760px;min-width:0;border-radius:22px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 40px 90px rgba(0,0,0,.55);background:#0f2e25")}>
      <div style={css("display:flex;align-items:center;gap:8px;padding:12px 16px;background:rgba(0,0,0,.35)")}>
        <span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span><span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span><span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span>
        <span style={css("margin-left:12px;font-size:12px;color:#d8cdb8;background:rgba(255,255,255,.08);padding:5px 14px;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0")}>hudaguidance.com/surah/1</span>
      </div>
      <div className="frame-stage" style={css("position:relative;height:400px")}>
        <img src={M("/assets/images/surah/018-al-kahf.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.7")} />
        <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.2),rgba(8,27,22,.75))")}></div>
        <div style={css("position:relative;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:20px 20px 70px;box-sizing:border-box;text-align:center;gap:14px")}>
          <p className="frame-ar" lang="ar" dir="rtl" aria-label="ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ" style={css("margin:0;font-size:46px;line-height:1.9")}><span className="gl gl-dark" style={css("font-family:'qpc-v4-p1';font-palette:--huda-tj-p1")}>ﱆ</span><span className="gl gl-dark" style={css("font-family:'qpc-v4-p1';font-palette:--huda-tj-p1")}>ﱇ</span><span className="gl gl-on" style={css("font-family:'qpc-v4-p1';font-palette:--huda-tj-on-p1")}>ﱈ</span><span className="gl gl-dark gl-next" style={css("font-family:'qpc-v4-p1';font-palette:--huda-tj-p1")}>ﱉ</span><span className="gl gl-dark" style={css("font-family:'qpc-v4-p1';font-palette:--huda-tj-p1")}>ﱊ</span></p>
          <p style={css("margin:0;max-width:560px;font-size:clamp(13px,1.5vw,16px);line-height:1.75;color:#f5f1e8;text-shadow:0 1px 3px rgba(0,0,0,.8)")}>{v.t.meaning12}</p>
        </div>
        <div style={css("position:absolute;left:12px;right:12px;bottom:14px;display:flex;justify-content:center")}>
          <div style={css("display:flex;align-items:center;gap:12px;max-width:100%;background:rgba(8,27,22,.72);border:1px solid rgba(255,255,255,.15);padding:7px 8px 7px 7px;border-radius:999px;color:#f5f1e8;font-size:13px;box-sizing:border-box")}>
            <img src={M("/assets/images/reciters/alafasy.jpg")} alt="" style={css("width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none")} />
            <span style={css("white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0")}>{v.t.playerLine}</span>
            <span aria-hidden="true" style={css("flex:none;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#d9b871;color:#0f2e25")}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg>
            </span>
          </div>
        </div>
      </div>
    </div>

    <ul className="chipcol" aria-label={v.t.moreLangsAria} style={css("align-items:flex-start")}>
      {(v.chipsRight || []).map((c: any, $index: number) => (<Fragment key={$index}>
        <li style={css(c.box)}>
          <span className="deck-back" aria-hidden="true" style={css(c.back2)}>{c.peek2}</span>
          <span className="deck-back" aria-hidden="true" style={css(c.back1)}>{c.peek1}</span>
          <span style={css(c.face)}>
            <span style={css("display:flex;align-items:center;justify-content:space-between;gap:8px")}>
              <span lang={c.lang} style={css(c.nativeStyle)}>{c.native}</span>
              <span style={css(c.badgeStyle)}>{c.badge}</span>
            </span>
            <span style={css(c.enStyle)}>{c.en}</span>
          </span>
        </li>
      </Fragment>))}
    </ul>
   </div>
  </div>
</section>

{/* ============ FACTS STRIP ============ */}
<div className="wrap" style={css("position:relative;margin-top:-56px")}>
  <div className="facts" style={css("gap:1px;background:#e9e2d3;border:1px solid #e9e2d3;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px rgba(15,46,37,.12)")}>
    {(v.facts || []).map((f: any, $index: number) => (<Fragment key={$index}>
      <a className="factcell" href={f.href} style={css("background:#ffffff;padding:20px 14px;text-align:center;text-decoration:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:96px;box-sizing:border-box")}>
        <span style={css("font-size:clamp(24px,3vw,30px);font-weight:600;color:#1a5140;line-height:1.2")}>{f.n}</span>
        <span style={css("font-size:13px;color:#5a625e;margin-top:4px;display:inline-flex;align-items:center;gap:4px")}>{f.label}<svg className="factchev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"></path></svg></span>
      </a>
    </Fragment>))}
  </div>
</div>

{/* ============ TWO WAYS ============ */}
<section id="apps" className="wrap" style={css("padding-top:clamp(64px,9vw,110px)")}>
  <p className="eyebrow" style={css("color:#a97c33;text-align:center")}>{v.t.twoEyebrow}</p>
  <h2 className="h2" style={css("margin-left:auto;margin-right:auto;max-width:760px;text-align:center")}>{v.t.twoH2a} <span style={css(v.accentGoldLine)}>{v.t.twoH2b}</span> {v.t.twoH2c}</h2>
  <div className="two-col" style={css("margin-top:44px")}>
    <article className="card-pad webcard" style={css("flex:1 1 0;min-width:0;background:#0f2e25;color:#f5f1e8;border-radius:26px;padding:36px")}>
     <div className="webcard-in">
     <div className="webtext">
      <span style={css("display:inline-flex;align-items:center;gap:6px;background:#2f8060;color:#fff;font-size:12px;font-weight:600;padding:6px 12px;border-radius:999px")}>● {v.t.availNow}</span>
      <h3 style={css("margin:18px 0 8px;font-size:28px;font-weight:600")}>{v.t.webTitle}</h3>
      <p style={css("margin:0;font-size:15px;line-height:1.7;color:#d8cdb8;max-width:440px")}>{v.t.webBody}</p>
      <ul style={css("margin:20px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;font-size:14px")}>
        {(v.webPoints || []).map((p: any, $index: number) => (<Fragment key={$index}>
          <li style={css("display:flex;gap:10px;align-items:center")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d9b871" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M5 14L8.5 17.5L19 6.5"></path></svg>{p}</li>
        </Fragment>))}
      </ul>
      <a href="/web" style={css("display:inline-flex;margin-top:28px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:999px;min-height:46px;box-sizing:border-box;align-items:center")}>{v.t.webLink}</a>
     </div>
     <a href="/" className="webprev" aria-label={v.t.prevOpen} style={css("position:relative;display:block;border-radius:20px;overflow:hidden;aspect-ratio:4/5;background:#081b16;box-shadow:0 24px 50px rgba(0,0,0,.35);text-decoration:none;color:#fff")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wp-img" src={quranImageUrl("surah", 55)} alt="" loading="lazy" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />
      <span aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,.15) 0%,rgba(8,27,22,.35) 45%,rgba(8,27,22,.92) 100%)")}></span>
      <span style={css("position:absolute;top:14px;left:14px;display:inline-flex;align-items:center;gap:8px;background:rgba(8,27,22,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600")}><span className="wp-eq" aria-hidden="true" style={css("display:inline-flex;align-items:flex-end;height:14px")}><i></i><i></i><i></i><i></i></span>{v.t.prevNow}</span>
      <span aria-hidden="true" style={css("position:absolute;inset:auto 0 0 0;padding:20px 20px 18px;display:flex;flex-direction:column;gap:10px")}>
        <span lang="ar" dir="rtl" className="ar" style={css("font-size:clamp(24px,3.4cqi,32px);line-height:1.9;text-align:center;display:flex;flex-wrap:wrap;justify-content:center;gap:0 .35em")}><span className="wp-w">فَبِأَيِّ</span><span className="wp-w">ءَالَآءِ</span><span className="wp-w">رَبِّكُمَا</span><span className="wp-w">تُكَذِّبَانِ</span></span>
        <span style={css("font-size:13px;line-height:1.5;color:#e9e2d3;text-align:center")}>{v.t.prevMeaning}</span>
        <span style={css("display:flex;align-items:center;gap:10px;margin-top:6px")}>
          <span style={css("flex:none;width:34px;height:34px;border-radius:999px;background:#d9b871;color:#0f2e25;display:inline-flex;align-items:center;justify-content:center")}><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"></rect><rect x="14" y="5" width="4" height="14" rx="1"></rect></svg></span>
          <span style={css("flex:1;min-width:0;display:flex;flex-direction:column;gap:6px")}>
            <span style={css("display:flex;justify-content:space-between;font-size:11.5px;color:#d8cdb8")}><span>{v.t.prevSurah}</span><span>Mishary Alafasy</span></span>
            <span style={css("height:4px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden")}><span className="wp-bar" style={css("display:block;height:100%;background:#d9b871;border-radius:4px")}></span></span>
          </span>
        </span>
      </span>
     </a>
     </div>
    </article>
    <article className="card-pad" style={css("flex:1 1 0;min-width:0;background:#ffffff;border:1px solid #e9e2d3;border-radius:26px;padding:36px;display:flex;flex-direction:column")}>
      <span style={css("align-self:flex-start;display:inline-flex;align-items:center;gap:7px;background:#f5f1e8;color:#a97c33;font-size:13px;font-weight:600;padding:7px 14px;border-radius:999px")}><SiteIcon name="clock" size={17} />{v.t.comingSoon}</span>
      <h3 style={css("margin:18px 0 8px;font-size:28px;font-weight:600;color:#0f2e25")}>{v.t.appTitle}</h3>
      <p style={css("margin:0;font-size:15px;line-height:1.7;color:#5a625e;max-width:440px")}>{v.t.appBody}</p>
      <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:22px")}>
        <span style={css("display:inline-flex;align-items:center;gap:10px;border:1px solid #d8cdb8;border-radius:14px;padding:10px 16px;color:#5a625e;min-height:46px;box-sizing:border-box")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.9405 12.4311C17.7073 13.3831 16.4665 14.0669 13.9848 15.4344C11.2857 16.9217 9.93612 17.6654 8.84297 17.3789C8.47274 17.2819 8.13174 17.1112 7.84541 16.8797C7 16.1963 7 14.7773 7 11.9394C7 9.10157 7 7.68264 7.84541 6.99915C8.13174 6.76766 8.47274 6.59704 8.84297 6.5C9.93612 6.21349 11.2857 6.95715 13.9848 8.44448C16.4665 9.81199 17.7073 10.4957 17.9405 11.4478C18.0198 11.7717 18.0198 12.1072 17.9405 12.4311Z M8 17L16 9.61432M8 7L16 14.3857 M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z"></path></svg>
          <span style={css("font-size:13px;line-height:1.25")}>Google Play<br /><b style={css("font-weight:600")}>{v.t.comingSoon}</b></span></span>
        <span style={css("display:inline-flex;align-items:center;gap:10px;border:1px solid #d8cdb8;border-radius:14px;padding:10px 16px;color:#5a625e;min-height:46px;box-sizing:border-box")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z"></path></svg>
          <span style={css("font-size:13px;line-height:1.25")}>App Store<br /><b style={css("font-weight:600")}>{v.t.comingSoon}</b></span></span>
      </div>
      <form style={css("margin-top:auto;padding-top:24px;display:flex;gap:10px;flex-wrap:wrap")} onSubmit={submitLaunchNotify}>
        <label htmlFor="notify-email" style={css("position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)")}>{v.t.emailLabel}</label>
        <input id="notify-email" type="email" placeholder="you@example.com" style={css("flex:1 1 200px;min-width:0;border:1px solid #d8cdb8;border-radius:999px;padding:12px 18px;font:inherit;font-size:14px;min-height:48px;box-sizing:border-box;background:#fbf9f4")} />
        <button type="submit" style={css("flex:1 1 auto;border:0;background:#1a5140;color:#fff;font:inherit;font-weight:600;font-size:14px;padding:12px 20px;border-radius:999px;min-height:48px;cursor:pointer")}>{v.t.notify}</button>
      </form>
    </article>
  </div>
</section>

{/* ============ FEATURES ============ */}
<section id="features" style={css("margin-top:clamp(64px,9vw,110px);background:linear-gradient(180deg,#eef6f1 0%,#fbf9f4 100%);padding:clamp(60px,8vw,96px) 0 clamp(56px,7vw,90px)")}>
  <div className="wrap">
    <p className="eyebrow" style={css("color:#1f664c;text-align:center")}>{v.t.featEyebrow}</p>
    <h2 className="h2" style={css("margin-left:auto;margin-right:auto;max-width:720px;text-align:center")}>{v.t.featH2a} <span style={css(v.accentGreen)}>{v.t.featH2b}</span></h2>
    <div className="fanwrap" style={css("margin-top:44px")}>
    <div className="fanrow">
      {(v.fan || []).map((c: any, $index: number) => (<Fragment key={$index}>
        <a className="fan" href={c.href} style={css(c.style)}>
          <span style={css("display:flex;align-items:center;justify-content:space-between;gap:12px")}>
            <span style={css("width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:rgba(255,255,255,.65);color:#0f2e25")}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={c.icon}></path></svg>
            </span>
            <span aria-hidden="true" style={css("width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#0f2e25;color:#fbf9f4")}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"></path></svg>
            </span>
          </span>
          <span style={css("margin-top:auto;padding-top:18px;font-size:19px;font-weight:600;color:#0f2e25")}>{c.title}</span>
          <span style={css("margin-top:6px;font-size:13px;line-height:1.55;color:#2c322f")}>{c.body}</span>
        </a>
      </Fragment>))}
    </div>
    </div>
    <p className="swipe-hint" aria-hidden="true" style={css("margin:-20px 0 0;justify-content:center;align-items:center;gap:8px;font-size:12px;color:#5a625e")}>{v.t.swipe} <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18.5 12L4.99997 12 M13 18C13 18 19 13.5811 19 12C19 10.4188 13 6 13 6"></path></svg></p>
    <div className="g3" style={css("gap:14px;margin-top:52px")}>
      {(v.more || []).map((m: any, $index: number) => (<Fragment key={$index}>
        <a className="ftile" href={m.href} style={css("text-decoration:none;display:flex;gap:14px;align-items:center;background:#ffffff;border:1px solid #e9e2d3;border-radius:18px;padding:18px")}>
          <span style={css("flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#eef6f1;color:#1f664c")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={m.icon}></path></svg></span>
          <span style={css("flex:1;min-width:0")}><span style={css("display:block;font-weight:600;font-size:15px;color:#0f2e25")}>{m.title}</span><span style={css("display:block;font-size:13px;color:#5a625e;margin-top:3px;line-height:1.5")}>{m.body}</span></span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1a5140" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"></path></svg>
        </a>
      </Fragment>))}
    </div>
    <div style={css("text-align:center;margin-top:30px")}><a href="/features" style={css("font-weight:600;font-size:15px;display:inline-flex;min-height:44px;align-items:center")}>{v.t.seeFeatures}</a></div>
  </div>
</section>

{/* ============ READ THE QURAN ============ */}
<section id="quran" className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap")}>
    <div style={css("max-width:640px")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.quranEyebrow}</p>
      <h2 className="h2">{v.t.quranH2a} <span style={css(v.accentGold)}>{v.t.quranH2b}</span></h2>
      <p style={css("margin:14px 0 0;font-size:16px;line-height:1.7;color:#5a625e")}>{v.t.quranLead}</p>
    </div>
    <div style={css("display:flex;gap:10px")}>
      <button type="button" aria-label={v.t.prev} onClick={(e) => { const r = (e.currentTarget.closest("section") as HTMLElement | null)?.querySelector<HTMLElement>(".slider"); r?.scrollBy({ left: -(r.clientWidth * 0.8), behavior: "smooth" }); }} style={css("width:46px;height:46px;border-radius:50%;border:1px solid #d8cdb8;background:#fff;cursor:pointer;display:grid;place-items:center;color:#0f2e25")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18"></path></svg></button>
      <button type="button" aria-label={v.t.next} onClick={(e) => { const r = (e.currentTarget.closest("section") as HTMLElement | null)?.querySelector<HTMLElement>(".slider"); r?.scrollBy({ left: r.clientWidth * 0.8, behavior: "smooth" }); }} style={css("width:46px;height:46px;border-radius:50%;border:0;background:#1a5140;cursor:pointer;display:grid;place-items:center;color:#fff")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"></path></svg></button>
    </div>
  </div>
  <div className="slider" style={css("margin-top:34px")}>
    {(v.reads || []).map((r: any, $index: number) => (<Fragment key={$index}>
      <a className="slidecard" href={r.href} style={css(r.box)}>
        <img src={r.img} alt="" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />
        <span aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,0) 25%,rgba(8,27,22,.92) 100%)")}></span>
        <span style={css("position:relative;margin-top:auto;display:flex;flex-direction:column;gap:6px;padding:22px;color:#fff")}>
          <span className="ar ar-shadow w-on" lang="ar" dir="rtl" style={css("font-size:30px;line-height:1.5;text-align:left")}>{r.ar}</span>
          <span style={css("font-size:20px;font-weight:600")}>{r.title}</span>
          <span style={css("font-size:12px;color:#d8cdb8")}>{r.meta}</span>
        </span>
      </a>
    </Fragment>))}
  </div>
  <div style={css("display:flex;gap:10px;flex-wrap:wrap;margin-top:20px")}>
    {(v.chips || []).map((c: any, $index: number) => (<Fragment key={$index}>
      <a href="/quran" style={css("text-decoration:none;border:1px solid #d8cdb8;background:#fff;color:#0f2e25;padding:10px 16px;border-radius:999px;font-size:14px;font-weight:500;min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center")}>{c}</a>
    </Fragment>))}
    <a href="/quran" style={css("text-decoration:none;background:#0f2e25;color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;font-weight:600;min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.allSurahs}</a>
  </div>
</section>

{/* ============ MEANING AUDIO ROADMAP ============ */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div className="two-col roadmap" style={css("gap:40px;align-items:center;background:#0f2e25;color:#f5f1e8;border-radius:30px;padding:48px;position:relative;overflow:hidden")}>
    <img src={M("/assets/images/surah/067-al-mulk.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.28")} />
    <div style={css("position:relative;flex:1 1 0;min-width:0")}>
      <p className="eyebrow" style={css("color:#e8d19a")}>{v.t.audioEyebrow}</p>
      <h2 style={css("margin:10px 0 0;font-size:clamp(26px,3.6vw,38px);line-height:1.2;font-weight:600")}>{v.t.audioH2a} <span style={css(v.accentLightGold)}>{v.t.audioH2b}</span></h2>
      <p style={css("margin:14px 0 0;font-size:15px;line-height:1.7;color:#d8cdb8;max-width:460px")}>{v.t.audioLead}</p>
      <a href="/languages" style={css("display:inline-flex;margin-top:20px;color:#e8d19a;font-weight:600;min-height:44px;align-items:center")}>{v.t.seeLangs}</a>
    </div>
    <ol style={css("position:relative;flex:1 1 0;min-width:0;width:100%;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px")}>
      {(v.audio || []).map((a: any, $index: number) => (<Fragment key={$index}>
        <li style={css(a.row)}>
          <span style={css(a.dot)}></span>
          <span lang={a.lang} style={css("flex:1;font-weight:500;min-width:0")}>{a.name}</span>
          <span style={css("font-size:12px;opacity:.85;white-space:nowrap")}>{a.state}</span>
        </li>
      </Fragment>))}
    </ol>
  </div>
</section>

{/* ============ RECITERS ============ */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px);text-align:center")}>
  <p className="eyebrow" style={css("color:#a97c33")}>{v.t.recEyebrow}</p>
  <h2 className="h2">{v.t.recH2}</h2>
  <div style={css("display:flex;justify-content:center;align-items:center;margin-top:30px;padding-left:14px")}>
    {(v.reciters || []).map((p: any, $index: number) => (<Fragment key={$index}>
      <img src={p.img} alt={p.name} style={css("width:clamp(64px,8vw,84px);height:clamp(64px,8vw,84px);border-radius:50%;object-fit:cover;border:4px solid #fbf9f4;margin-left:-14px;box-shadow:0 8px 20px rgba(15,46,37,.15)")} />
    </Fragment>))}
    <span style={css("width:clamp(64px,8vw,84px);height:clamp(64px,8vw,84px);border-radius:50%;border:4px solid #fbf9f4;margin-left:-14px;background:#1a5140;color:#fff;display:grid;place-items:center;font-weight:600;box-sizing:border-box")}>+47</span>
  </div>
  <p style={css("margin:18px auto 0;max-width:640px;font-size:15px;line-height:1.6;color:#5a625e")}>{v.t.recLead} <a href="/reciters" style={css("font-weight:600")}>{v.t.recLink}</a></p>
</section>

{/* ============ LEARN ============ */}
<section id="learn" className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap")}>
    <div>
      <p className="eyebrow" style={css("color:#1f664c")}>{v.t.learnEyebrow}</p>
      <h2 className="h2">{v.t.learnH2}</h2>
    </div>
    <a href="/learn" style={css("font-weight:600;display:inline-flex;min-height:44px;align-items:center")}>{v.t.learnLink}</a>
  </div>
  <div className="g3" style={css("margin-top:30px")}>
    {(v.steps || []).map((s: any, $index: number) => (<Fragment key={$index}>
      <article style={css("background:#fff;border:1px solid #e9e2d3;border-radius:22px;padding:26px")}>
        <div style={css("font-family:var(--font-site-accent),serif;font-style:italic;font-size:44px;color:#c69749;line-height:1")}>{s.n}</div>
        <h3 style={css("margin:14px 0 6px;font-size:19px;font-weight:600;color:#0f2e25")}>{s.title}</h3>
        <p style={css("margin:0;font-size:14px;line-height:1.6;color:#5a625e")}>{s.body}</p>
      </article>
    </Fragment>))}
  </div>
</section>

{/* ============ BLOG ============ */}
<section id="blog" className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div style={css("display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap")}>
    <div>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.blogEyebrow}</p>
      <h2 className="h2">{v.t.blogH2}</h2>
    </div>
    <a href="/blog" style={css("font-weight:600;display:inline-flex;min-height:44px;align-items:center")}>{v.t.allPosts}</a>
  </div>
  <div className="g3" style={css("margin-top:30px")}>
    {(v.posts || []).map((b: any, $index: number) => (<Fragment key={$index}>
      <a href={`/blog/${b.slug}`} style={css("text-decoration:none;color:inherit;background:#fff;border:1px solid #e9e2d3;border-radius:22px;overflow:hidden;display:flex;flex-direction:column")}>
        <img src={b.img} alt="" style={css("width:100%;height:190px;object-fit:cover")} />
        <span style={css("padding:22px;display:flex;flex-direction:column;gap:8px")}>
          <span style={css("font-size:12px;color:#a97c33;font-weight:600;letter-spacing:1px;text-transform:uppercase")}>{b.tag}</span>
          <span style={css("font-size:18px;font-weight:600;color:#0f2e25;line-height:1.35")}>{b.title}</span>
          <span style={css("font-size:12px;color:#5a625e")}>{v.t.draft}</span>
        </span>
      </a>
    </Fragment>))}
  </div>
</section>

{/* ============ FAQ ============ */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px)")}>
  <div className="two-col" style={css("gap:40px")}>
    <div style={css("flex:0 0 300px;min-width:0")}>
      <p className="eyebrow" style={css("color:#1f664c")}>{v.t.faqEyebrow}</p>
      <h2 className="h2">{v.t.faqH2}</h2>
      <a href="/faq" style={css("display:inline-flex;margin-top:12px;font-weight:600;min-height:44px;align-items:center")}>{v.t.allQuestions}</a>
    </div>
    <div style={css("flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:10px")}>
      {(v.faq || []).map((q: any, $index: number) => (<Fragment key={$index}>
        <details style={css("background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 20px")}>
          <summary style={css("cursor:pointer;font-weight:600;font-size:16px;color:#0f2e25;min-height:28px")}>{q.q}</summary>
          <p style={css("margin:10px 0 0;font-size:14px;line-height:1.65;color:#5a625e")}>{q.a}</p>
        </details>
      </Fragment>))}
    </div>
  </div>
</section>

{/* ============ ABOUT + CONTACT ============ */}
<section id="contact" className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div className="two-col">
    <div className="card-pad" style={css("flex:1 1 0;min-width:0;background:#f5f1e8;border-radius:26px;padding:40px")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.aboutEyebrow}</p>
      <h2 style={css("margin:10px 0 0;font-size:clamp(26px,3vw,32px);line-height:1.2;font-weight:600;color:#0f2e25")}>{v.t.tagline}</h2>
      <p style={css("margin:14px 0 0;font-size:15px;line-height:1.7;color:#5a625e")}>{v.t.aboutBody}</p>
      <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:24px")}>
        <a href="/about" style={css("text-decoration:none;background:#1a5140;color:#fff;font-weight:600;padding:12px 20px;border-radius:999px;font-size:14px;min-height:46px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.ourStory}</a>
        <a href="/support" style={css("text-decoration:none;border:1px solid #c69749;color:#a97c33;font-weight:600;padding:12px 20px;border-radius:999px;font-size:14px;min-height:46px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.keepFree}</a>
      </div>
    </div>
    <div className="card-pad" style={css("flex:1 1 0;min-width:0;background:#fff;border:1px solid #e9e2d3;border-radius:26px;padding:40px;display:flex;flex-direction:column;gap:12px")}>
      <h2 style={css("margin:0;font-size:clamp(26px,3vw,32px);font-weight:600;color:#0f2e25")}>{v.t.contactH2}</h2>
      <p style={css("margin:0;font-size:15px;line-height:1.65;color:#5a625e")}>{v.t.contactBody}</p>
      <a href="mailto:huda.sarf@gmail.com" style={css("font-weight:600;font-size:16px;word-break:break-all")}>huda.sarf@gmail.com</a>
      <a href="/contact" style={css("align-self:flex-start;margin-top:8px;text-decoration:none;background:#1a5140;color:#fff;font-weight:600;padding:12px 20px;border-radius:999px;font-size:14px;min-height:46px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.writeUs}</a>
    </div>
  </div>
</section>



</div>
    </div>
  );
}
