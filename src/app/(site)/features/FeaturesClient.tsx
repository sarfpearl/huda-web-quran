// @ts-nocheck — ported from the approved design canvas (Features.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { spokenLangsLine } from "@/lib/site/spokenLangs";
import { AyahDemo } from "@/components/site/AyahDemo";
import { Fragment, useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.two-col{display:flex;gap:24px}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}\n.jump{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}\n.group{display:flex;gap:40px;align-items:flex-start}\n.group-head{flex:0 0 280px;position:sticky;top:24px}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .group{flex-direction:column;gap:20px}\n .group-head{position:static;flex:none}\n .g3{grid-template-columns:repeat(2,minmax(0,1fr))}\n}\n@media (max-width:900px){\n .two-col{flex-direction:column}\n .two-col > *{flex:none!important;width:100%;box-sizing:border-box}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .g3{grid-template-columns:minmax(0,1fr)}\n .card-pad{padding:24px 20px!important}\n .demo-ar{font-size:24px!important}\n}\n.fcard{transition:border-color .2s,transform .2s}\n.fcard:hover{border-color:#aed7c1;transform:translateY(-3px)}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {
    
    var l = 'en';
    try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {}
    this.state = { lang: l === 'ta' ? 'ta' : 'en' };
  
  }).call(o, {});
  return o.state || {};
}

/** Aal Imran 3:8 by al-Minshawi: word starts measured on the clip by forced alignment. */
const FEAT_STARTS: [number, number][] = [[0.08, 0], [1.16, 1], [1.6, 2], [2.34, 3], [3.7, 4], [4.4, 5], [4.82, 6], [6.24, 7], [6.96, 8], [7.66, 9], [8.1, 10], [9.42, 11], [11.96, 12], [13.44, 13], [14.34, 14]];

export default function FeaturesClient() {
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
    var lang = this.state.lang === 'ta' ? 'ta' : 'en';
    var ta = lang === 'ta';
    var I = {
      ear: 'M9 3V21 M6 7V17 M12 6V18 M15 9L15 15 M18 7L18 17 M21 11L21 13 M3 11L3 13',
      people: 'M18.4995 20.5C18.2663 17.5685 15.8417 15.2477 12.808 15.0521L11.9995 15C11.7107 15.0076 11.4416 15.0178 11.1877 15.0298C8.18075 15.1723 5.7304 17.5974 5.49951 20.5 M15.2495 9.25C15.2495 11.0449 13.7944 12.5 11.9995 12.5C10.2046 12.5 8.74952 11.0449 8.74952 9.25C8.74952 7.45507 10.2046 6 11.9995 6C13.7944 6 15.2495 7.45507 15.2495 9.25Z M5.50249 8.5C5.17908 7.99485 4.99158 7.39432 4.99158 6.75C4.99158 4.95507 6.44665 3.5 8.24157 3.5C8.68752 3.5 9.1125 3.58982 9.49939 3.75235 M18.4963 8.5C18.8197 7.99485 19.0072 7.39432 19.0072 6.75C19.0072 4.95507 17.5521 3.5 15.7572 3.5C15.3113 3.5 14.8863 3.58982 14.4994 3.75235 M22.0007 17.9996C21.8208 15.7374 19.9995 13.5 17.9995 13 M1.99927 17.9996C2.17923 15.7374 4.00049 13.5 6.00049 13',
      word: 'M15 21.001H9 M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215',
      image: 'M6 7.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z M5 21C9.37246 15.775 14.2741 8.88406 21.4975 13.5424',
      book: 'M7.99978 3.5H6.60021C4.43183 3.5 3.34764 3.5 2.67399 4.17362C2.00034 4.84724 2.00029 5.93144 2.00021 8.09982L2 13.3998C1.99992 15.5684 1.99987 16.6526 2.67353 17.3263C3.34719 18 4.43146 18 6.6 18H8.95042C10.4329 18 11.7092 19.0464 11.9999 20.5V5.5C11.0556 4.24097 9.99989 3.5 7.99978 3.5Z M16.0001 3.5H17.3997C19.5681 3.5 20.6523 3.5 21.3259 4.17362C21.9996 4.84724 21.9996 5.93144 21.9997 8.09982L21.9999 13.3998C22 15.5684 22 16.6526 21.3264 17.3263C20.6527 18 19.5684 18 17.3999 18H15.0495C13.567 18 12.2907 19.0464 12 20.5V5.5C12.9443 4.24097 14 3.5 16.0001 3.5Z',
      palette: 'M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C12.8417 22 14 22.1163 14 21C14 20.391 13.6832 19.9212 13.3686 19.4544C12.9082 18.7715 12.4523 18.0953 13 17C13.6667 15.6667 14.7778 15.6667 16.4815 15.6667C17.3334 15.6667 18.3334 15.6667 19.5 15.5C21.601 15.1999 22 13.9084 22 12Z M8 8.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M15 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z M7.125 15H7M7.25 15C7.25 15.1381 7.13807 15.25 7 15.25C6.86193 15.25 6.75 15.1381 6.75 15C6.75 14.8619 6.86193 14.75 7 14.75C7.13807 14.75 7.25 14.8619 7.25 15Z',
      type: 'M14 19L11.1069 10.7479C9.76348 6.91597 9.09177 5 8 5C6.90823 5 6.23652 6.91597 4.89309 10.7479L2 19M4.5 12H11.5 M21.9692 13.9392V18.4392M21.9692 13.9392C22.0164 13.1161 22.0182 12.4891 21.9194 11.9773C21.6864 10.7709 20.4258 10.0439 19.206 9.89599C18.0385 9.75447 17.1015 10.055 16.1535 11.4363M21.9692 13.9392L19.1256 13.9392C18.6887 13.9392 18.2481 13.9603 17.8272 14.0773C15.2545 14.7925 15.4431 18.4003 18.0233 18.845C18.3099 18.8944 18.6025 18.9156 18.8927 18.9026C19.5703 18.8724 20.1955 18.545 20.7321 18.1301C21.3605 17.644 21.9692 16.9655 21.9692 15.9392V13.9392Z',
      text: 'M8 5.5L20 5.5 M8 12.5L20 12.5 M8 19.5L20 19.5 M4.375 5.5H4.25M4.5 5.5C4.5 5.63807 4.38807 5.75 4.25 5.75C4.11193 5.75 4 5.63807 4 5.5C4 5.36193 4.11193 5.25 4.25 5.25C4.38807 5.25 4.5 5.36193 4.5 5.5Z M4.375 12.5H4.25M4.5 12.5C4.5 12.6381 4.38807 12.75 4.25 12.75C4.11193 12.75 4 12.6381 4 12.5C4 12.3619 4.11193 12.25 4.25 12.25C4.38807 12.25 4.5 12.3619 4.5 12.5Z M4.375 19.5H4.25M4.5 19.5C4.5 19.6381 4.38807 19.75 4.25 19.75C4.11193 19.75 4 19.6381 4 19.5C4 19.3619 4.11193 19.25 4.25 19.25C4.38807 19.25 4.5 19.3619 4.5 19.5Z',
      globe: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z M8 12C8 18 12 22 12 22C12 22 16 18 16 12C16 6 12 2 12 2C12 2 8 6 8 12Z M21 15H3 M21 9H3',
      voice: 'M7 6.5C7 4.01472 9.01472 2 11.5 2C13.9853 2 16 4.01472 16 6.5V11.5C16 13.9853 13.9853 16 11.5 16C9.01472 16 7 13.9853 7 11.5V6.5Z M11.5 19H11.0828C7.57267 19 4.57706 16.4623 4 13M11.5 19H11.9172C15.4273 19 18.4229 16.4623 19 13M11.5 19V22',
      swap: 'M16.3884 3L17.3913 3.97574C17.8393 4.41165 18.0633 4.62961 17.9844 4.81481C17.9056 5 17.5888 5 16.9552 5H9.19422C5.22096 5 2 8.13401 2 12C2 13.4872 2.47668 14.8662 3.2895 16 M7.61156 21L6.60875 20.0243C6.16074 19.5883 5.93673 19.3704 6.01557 19.1852C6.09441 19 6.4112 19 7.04478 19H14.8058C18.779 19 22 15.866 22 12C22 10.5128 21.5233 9.13383 20.7105 8',
      bookmark: 'M4.5 18.212V8.23515C4.5 5.53157 4.5 4.17979 5.32376 3.33989C6.14752 2.5 7.47335 2.5 10.125 2.5H13.875C16.5267 2.5 17.8525 2.5 18.6762 3.33989C19.5 4.17979 19.5 5.53158 19.5 8.23515V18.212C19.5 20.1274 19.5 21.0852 18.8987 21.4076C18.2975 21.7301 17.5234 21.1875 15.9753 20.1024L14.1245 18.805C13.0964 18.0843 12.5824 17.724 12 17.724C11.4176 17.724 10.9036 18.0843 9.87552 18.805L8.02469 20.1024C6.47657 21.1875 5.70252 21.7301 5.10126 21.4076C4.5 21.0852 4.5 20.1274 4.5 18.212Z',
      bell: 'M15.5 18C15.5 19.933 13.933 21.5 12 21.5C10.067 21.5 8.5 19.933 8.5 18 M19.2311 18H4.76887C3.79195 18 3 17.208 3 16.2311C3 15.762 3.18636 15.3121 3.51809 14.9803L4.12132 14.3771C4.68393 13.8145 5 13.0514 5 12.2558V9.5C5 5.63401 8.13401 2.5 12 2.5C15.866 2.5 19 5.634 19 9.5V12.2558C19 13.0514 19.3161 13.8145 19.8787 14.3771L20.4819 14.9803C20.8136 15.3121 21 15.762 21 16.2311C21 17.208 20.208 18 19.2311 18Z',
      mosque: 'M8.65309 9C5.18214 5.5 10.5125 3.75 12 2C13.4875 3.75 18.8179 5.5 15.3469 9H8.65309Z M18 12V11C18 10.0572 18 9.58579 17.7071 9.29289C17.4142 9 16.9428 9 16 9H8C7.05719 9 6.58579 9 6.29289 9.29289C6 9.58579 6 10.0572 6 11V12 M17 12H7C5.58579 12 4.87868 12 4.43934 12.4393C4 12.8787 4 13.5858 4 15V19C4 20.4142 4 21.1213 4.43934 21.5607C4.87868 22 5.58579 22 7 22H17C18.4142 22 19.1213 22 19.5607 21.5607C20 21.1213 20 20.4142 20 19V15C20 13.5858 20 12.8787 19.5607 12.4393C19.1213 12 18.4142 12 17 12Z M9.50009 22V19C9.48279 16 12 15 12 15C12 15 14.5172 16 14.4999 19V22',
      share: 'M21 6.5C21 8.15685 19.6569 9.5 18 9.5C16.3431 9.5 15 8.15685 15 6.5C15 4.84315 16.3431 3.5 18 3.5C19.6569 3.5 21 4.84315 21 6.5Z M9 12C9 13.6569 7.65685 15 6 15C4.34315 15 3 13.6569 3 12C3 10.3431 4.34315 9 6 9C7.65685 9 9 10.3431 9 12Z M21 17.5C21 19.1569 19.6569 20.5 18 20.5C16.3431 20.5 15 19.1569 15 17.5C15 15.8431 16.3431 14.5 18 14.5C19.6569 14.5 21 15.8431 21 17.5Z M8.72852 10.7495L15.2285 7.75M8.72852 13.25L15.2285 16.2495',
      video: 'M2 11C2 7.70017 2 6.05025 3.02513 5.02513C4.05025 4 5.70017 4 9 4H10C13.2998 4 14.9497 4 15.9749 5.02513C17 6.05025 17 7.70017 17 11V13C17 16.2998 17 17.9497 15.9749 18.9749C14.9497 20 13.2998 20 10 20H9C5.70017 20 4.05025 20 3.02513 18.9749C2 17.9497 2 16.2998 2 13V11Z M17 8.90585L17.1259 8.80196C19.2417 7.05623 20.2996 6.18336 21.1498 6.60482C22 7.02628 22 8.42355 22 11.2181V12.7819C22 15.5765 22 16.9737 21.1498 17.3952C20.2996 17.8166 19.2417 16.9438 17.1259 15.198L17 15.0941 M10 9.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0Z',
      install: 'M16.9504 12.1817C17.1981 12.814 16.5076 13.5726 15.1267 15.0899C13.6702 16.6902 12.9201 17.4904 12 17.5C11.0799 17.4904 10.3298 16.6902 8.87331 15.0899C7.49239 13.5726 6.80193 12.814 7.04964 12.1817C7.05868 12.1586 7.06851 12.1359 7.0791 12.1135C7.34928 11.542 8.24477 11.5029 10 11.5002V4.99998C10 4.53501 10 4.30253 10.0511 4.11179C10.1898 3.59414 10.5941 3.1898 11.1118 3.05111C11.3025 3 11.535 3 12 3C12.4649 3 12.6974 3 12.8882 3.05111C13.4058 3.1898 13.8102 3.59414 13.9489 4.11179C14 4.30253 14 4.53501 14 4.99998V11.5002C15.7552 11.5029 16.6507 11.542 16.9209 12.1135C16.9315 12.1359 16.9413 12.1586 16.9504 12.1817Z M5.00006 21H19.0001'
    };

    var T = {
      en: {
        eyebrow: 'Features', h1a: 'Everything HuDa does,', h1b: 'in one place',
        lead: 'Five things HuDa helps you do — listen, read, understand, keep a daily habit and share.',
        groupsAria: 'Feature groups', demoEyebrow: 'How a word looks while it is recited',
        meaning: '[Who say], "Our Lord, let not our hearts deviate after You have guided us and grant us from Yourself mercy. Indeed, You are the Bestower.', lgOn: 'Word being recited', lgPast: 'Already recited', lgNext: 'Coming next', ref: 'Aal Imran 3:8', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
        ctaH2: 'See it for yourself', ctaBody: 'Open any Surah and try the features above — it’s free.', ctaListen: 'Start listening', ctaGuides: 'Step-by-step guides'
      },
      ta: {
        eyebrow: 'வசதிகள்', h1a: 'HuDa செய்யும் அனைத்தும்,', h1b: 'ஒரே இடத்தில்',
        lead: 'HuDa உங்களுக்கு உதவும் ஐந்து விஷயங்கள் — கேட்க, படிக்க, புரிந்துகொள்ள, தினசரி பழக்கமாக்க, பகிர.',
        groupsAria: 'வசதிக் குழுக்கள்', demoEyebrow: 'ஓதப்படும்போது ஒரு வார்த்தை எப்படித் தெரியும்',
        meaning: '"எங்கள் இறைவனே! நீ எங்களுக்கு நேர் வழியைக் காட்டியபின் எங்கள் இதயங்களை (அதிலிருந்து) தவறுமாறு செய்து விடாதே! இன்னும் நீ உன் புறத்திலிருந்து எங்களுக்கு (ரஹ்மத் என்னும்) நல்லருளை அளிப்பாயாக! நிச்சயமாக நீயே பெருங் கொடையாளியாவாய்!" (என்று அவர்கள் பிரார்த்தனை செய்வார்கள்.)', lgOn: 'ஓதப்படும் வார்த்தை', soundOn: 'ஒலியை இயக்கு', soundOff: 'ஒலியை நிறுத்து', lgPast: 'ஏற்கனவே ஓதப்பட்டது', lgNext: 'அடுத்து வருவது', ref: 'ஆல இம்ரான் 3:8',
        ctaH2: 'நீங்களே பாருங்கள்', ctaBody: 'எந்த சூராவையும் திறந்து மேலே உள்ள வசதிகளை முயற்சியுங்கள் — இலவசம்.', ctaListen: 'கேட்கத் தொடங்குங்கள்', ctaGuides: 'படிப்படியான வழிகாட்டிகள்'
      }
    }[lang];
    var G = [
      { id: 'listen', en: 'Listen', ta: 'கேளுங்கள்', dot: '#2f8060', tint: '#d6ebe0', icon: I.ear,
        leadEn: `Hear the Quran by the reciter you choose, and follow it word by word with ${WORD_SYNC_RECITER_COUNT} of them.`,
        leadTa: `நீங்கள் தேர்ந்தெடுக்கும் காரியின் குரலில் ஓதுதல்; அவர்களில் ${WORD_SYNC_RECITER_COUNT} பேருடன் வார்த்தைக்கு வார்த்தை பின்தொடரலாம்.`,
        items: [
          { href: '/reciters', icon: I.people, en: [`${RECITER_COUNT} reciters`, 'Mishary Alafasy, Abdur-Rahman As-Sudais and many more. Switch any time; your choice is remembered.'], ta: [`${RECITER_COUNT} காரிகள்`, 'மிஷாரி அல்-அஃபாஸி, அப்துர்-ரஹ்மான் அஸ்-ஸுதைஸ் மற்றும் பலர். எப்போதும் மாற்றலாம்; உங்கள் தேர்வு நினைவில் இருக்கும்.'] },
          { href: '/features/word-by-word', icon: I.word, en: ['Word-by-word highlight', 'Each word glows gold the moment it is recited, so your eyes never lose the place.'], ta: ['வார்த்தைக்கு வார்த்தை ஒளிர்வு', 'ஓதப்படும் கணத்தில் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்; இடம் தவறாது.'] },
          { href: '/web', icon: I.image, en: ['Calm scenes', 'Real nature footage or still artwork behind the text — switch between them in one tap.'], ta: ['அமைதியான காட்சிகள்', 'உரைக்குப் பின்னால் இயற்கைக் காட்சிகள் அல்லது ஓவியங்கள் — ஒரே தொடுதலில் மாற்றலாம்.'] }
        ] },
      { id: 'read', en: 'Read', ta: 'படியுங்கள்', dot: '#c69749', tint: '#e8d19a', icon: I.book,
        leadEn: 'The text itself, shown with care.', leadTa: 'குர்ஆன் உரை, கவனத்துடன் காட்டப்படுகிறது.',
        items: [
          { href: '/features/reading-mode', icon: I.book, en: ['Reading mode', 'The Madinah Mushaf page by page — Surah banners, page numbers, and the recited ayah lit.'], ta: ['வாசிப்பு முறை', 'மதீனா முஸ்ஹஃப் பக்கம் பக்கமாக — சூரா பட்டைகள், பக்க எண்கள்; ஓதப்படும் ஆயத் ஒளிரும்.'] },
          { href: '/learn/tajweed-colours', icon: I.palette, en: ['Tajweed colours', 'Colour-coded recitation rules on the Arabic, with a colour key — on or off.'], ta: ['தஜ்வீத் நிறங்கள்', 'அரபியில் நிறக் குறியீட்டு ஓதல் விதிகள், நிற விளக்கத்துடன் — on அல்லது off.'] },
          { href: '/learn/reading-mode', icon: I.type, en: ['Uthmani and IndoPak', 'Read in the script you grew up with — waqf (stop) signs explained, and eight text sizes.'], ta: ['உஸ்மானி, இந்தோபாக்', 'நீங்கள் பழகிய எழுத்தில் படியுங்கள் — வக்ஃப் (நிறுத்தல்) குறிகளின் விளக்கமும், எட்டு எழுத்து அளவுகளும்.'] }
        ] },
      { id: 'understand', en: 'Understand', ta: 'புரிந்துகொள்ளுங்கள்', dot: '#1a5140', tint: '#aed7c1', icon: I.globe,
        leadEn: 'The meaning, beside the Arabic — and spoken aloud.', leadTa: 'அரபிக்கு அருகில் பொருள் — ஒலியாகவும்.',
        items: [
          { href: '/languages', icon: I.globe, en: ['47 meaning languages', 'Tamil, English, Hindi, Urdu, Malayalam, Bengali, Indonesian, Chinese and many more.'], ta: ['47 பொருள் மொழிகள்', 'தமிழ், ஆங்கிலம், ஹிந்தி, உருது, மலையாளம், வங்காளம், இந்தோனேசியம், சீனம் மற்றும் பல.'] },
          { href: '/features/meaning-audio', icon: I.voice, en: ['Meaning read aloud', 'After each ayah, a voice reads its meaning — ' + spokenLangsLine('en')], ta: ['பொருள் ஒலி', 'ஒவ்வொரு ஆயத்துக்குப் பிறகும் ஒரு குரல் அதன் பொருளை வாசிக்கும் — ' + spokenLangsLine('ta')] },
          { href: '/features/meaning-audio', icon: I.swap, en: ['Ayah + meaning, or meaning only', 'Hear the recitation and then its meaning, or just the meanings one after another.'], ta: ['ஆயத் + பொருள், அல்லது பொருள் மட்டும்', 'ஓதுதலைக் கேட்டு பின் அதன் பொருள், அல்லது பொருள்களை மட்டும் ஒன்றன்பின் ஒன்றாக.'] }
        ] },
      { id: 'habit', en: 'Daily habit', ta: 'தினசரி பழக்கம்', dot: '#7dbd9d', tint: '#eef6f1', icon: I.bell,
        leadEn: 'Small helps to come back every day.', leadTa: 'தினமும் திரும்பி வர சிறு உதவிகள்.',
        items: [
          { href: '/learn/bookmarks', icon: I.bookmark, en: ['Bookmarks', 'Mark an ayah and pick up exactly where you stopped.'], ta: ['புத்தகக்குறிகள்', 'ஒரு ஆயத்தைக் குறித்து, நிறுத்திய இடத்திலிருந்தே தொடருங்கள்.'] },
          { href: '/learn/prayer-times', icon: I.bell, en: ['Reminders', 'A gentle daily nudge to read or listen, at the time you choose.'], ta: ['நினைவூட்டல்கள்', 'நீங்கள் தேர்ந்தெடுக்கும் நேரத்தில், படிக்க அல்லது கேட்க ஒரு மென்மையான நினைவூட்டல்.'] },
          { href: '/learn/prayer-times', icon: I.mosque, en: ['Prayer times', 'For your location, with the next prayer up front.'], ta: ['தொழுகை நேரங்கள்', 'உங்கள் இடத்துக்கு ஏற்ப, அடுத்த தொழுகை முதலில்.'] }
        ] },
      { id: 'share', en: 'Share', ta: 'பகிருங்கள்', dot: '#a97c33', tint: '#f5f1e8', icon: I.share,
        leadEn: 'Pass a verse on to someone you love.', leadTa: 'நீங்கள் நேசிப்பவருக்கு ஒரு ஆயத்தைப் பகிருங்கள்.',
        items: [
          { href: '/learn/record-share', icon: I.share, en: ['Link to any ayah', 'Send a link that opens right on that ayah, ready to play.'], ta: ['எந்த ஆயத்துக்கும் link', 'அந்த ஆயத்திலேயே திறந்து ஒலிக்கத் தயாராக இருக்கும் link-ஐ அனுப்புங்கள்.'] },
          { href: '/learn/record-share', icon: I.video, en: ['Record a verse', 'Make a short video of an ayah with its scene and meaning, to share.'], ta: ['ஆயத்தைப் பதிவுசெய்', 'காட்சியும் பொருளும் கொண்ட ஒரு ஆயத்தின் சிறிய வீடியோவை உருவாக்கிப் பகிருங்கள்.'] },
          { href: '/web#install', icon: I.install, en: ['Add to home screen', 'Install HuDa from your browser — it opens like an app.'], ta: ['முகப்புத் திரையில் சேர்', 'browser-இலிருந்தே HuDa-வை நிறுவுங்கள் — ஆப் போலவே திறக்கும்.'] }
        ] }
    ];
    var groups = G.map(function (g) {
      return { id: g.id, name: g[lang], dot: g.dot, tint: g.tint, icon: g.icon, lead: ta ? g.leadTa : g.leadEn,
        items: g.items.map(function (it) { return { href: it.href, icon: it.icon, title: it[lang][0], body: it[lang][1] }; }) };
    });
    return {
      lang: lang, t: T, groups: groups,
      setLang: function (v) { self.setState({ lang: v === 'ta' ? 'ta' : 'en' }); },
      h1Style: 'margin:12px auto 0;max-width:820px;font-size:' + (ta ? 'clamp(28px,4.6vw,50px);line-height:1.3;letter-spacing:0' : 'clamp(34px,5.4vw,58px);line-height:1.12;letter-spacing:-.8px') + ';font-weight:600;color:#fbf9f4',
      h1Accent: 'display:block;color:#e8d19a;' + (ta ? 'font-style:normal' : "font-family:var(--font-site-accent),serif;font-style:italic")
    };
  
  }).call(self);
  return (
    <div lang={lang}>
      <style>{PAGE_CSS}</style>
      <div lang={v.lang} style={css("font-family:var(--font-poppins),var(--font-site-tamil),system-ui,sans-serif;color:#141716;background:#fbf9f4;width:100%;overflow-x:hidden")}>

<div style={css("background:#fff;border-bottom:1px solid #e9e2d3")}>
  <SiteNav active="features" tone="light" />
</div>

{/* INTRO */}
{/* A scene behind the heading, as on the other pages (owner 2026-11-30): Ar-Rahman. */}
<section style={css("position:relative;overflow:hidden;background:#0f2e25;color:#fbf9f4")}>
  <img src={M("/assets/images/surah/055-ar-rahman.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.4")} />
  <div aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))")}></div>
  <div className="wrap" style={css("position:relative;padding-top:clamp(44px,6vw,72px);padding-bottom:clamp(36px,5vw,56px);text-align:center")}>
    <p className="eyebrow" style={css("color:#e8d19a")}>{v.t.eyebrow}</p>
    <h1 style={css(v.h1Style)}>{v.t.h1a}<span style={css(v.h1Accent)}>{v.t.h1b}</span></h1>
    <p style={css("margin:16px auto 0;max-width:620px;font-size:clamp(15px,1.6vw,17px);line-height:1.7;color:#d8cdb8")}>{v.t.lead}</p>
    <nav className="jump" aria-label={v.t.groupsAria} style={css("margin-top:26px")}>
      {(v.groups || []).map((g: any, $index: number) => (<Fragment key={$index}>
        <a href={`#${g.id}`} style={css("text-decoration:none;background:#fff;border:1px solid #d6ebe0;color:#0f2e25;font-weight:500;font-size:14px;padding:10px 18px;border-radius:999px;min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center;gap:8px")}><span style={css(`width:8px;height:8px;border-radius:50%;background:${g.dot}`)}></span>{g.name}</a>
      </Fragment>))}
    </nav>
  </div>
</section>

{/* LIVE DEMO */}
<section className="wrap" style={css("padding-top:clamp(20px,3vw,30px)")}>
  <div className="card-pad" style={css("position:relative;overflow:hidden;border-radius:28px;background:#0f2e25;color:#f5f1e8;padding:clamp(28px,4vw,48px);text-align:center")}>
    <img src={M("/assets/images/surah/002-al-baqarah.webp?v=1")} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35")} />
    <div aria-hidden="true" style={css("position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(8,27,22,.35),rgba(8,27,22,.85))")}></div>
    {/* Aal Imran 3:8 by Muhammad Siddiq al-Minshawi, then its meaning read aloud. */}
    <AyahDemo surah={3} ayah={8} text="رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ ٱلْوَهَّابُ" src="/home/audio/feat-3-8.mp3" starts={FEAT_STARTS} lang={v.lang === "ta" ? "ta" : "en"}
      meaning={v.t.meaning} head={<p className="eyebrow" style={css("color:#e8d19a")}>{v.t.demoEyebrow}</p>}
      glyphClassName="demo-ar mx-auto mb-0 mt-[18px] max-w-[980px] text-center text-[clamp(28px,3.6vw,44px)] leading-[2] [text-wrap:balance]" meaningStyle={css("margin:8px auto 0;max-width:760px;font-size:17px;line-height:1.65;color:#f5f1e8")}>
      <div style={css("display:flex;justify-content:center;gap:18px;flex-wrap:wrap;margin-top:22px;font-size:12px;color:#d8cdb8")}>
        <span style={css("display:inline-flex;align-items:center;gap:8px")}><span style={css("width:12px;height:12px;border-radius:4px;background:#fcd34d;box-shadow:0 0 10px rgba(251,191,36,.7)")}></span>{v.t.lgOn}</span>
        <span style={css("display:inline-flex;align-items:center;gap:8px")}><span style={css("width:12px;height:12px;border-radius:4px;background:rgba(255,255,255,.95)")}></span>{v.t.lgPast}</span>
        <span style={css("display:inline-flex;align-items:center;gap:8px")}><span style={css("width:12px;height:12px;border-radius:4px;background:rgba(255,255,255,.6)")}></span>{v.t.lgNext}</span>
        <span style={css("color:#e8d19a")}>{v.t.ref} · {v.lang === "ta" ? "அல்-மின்ஷாவி" : "Al-Minshawi"}</span>
      </div>
    </AyahDemo>
  </div>
</section>

{/* GROUPS */}
{(v.groups || []).map((g: any, $index: number) => (<Fragment key={$index}>
  <section id={g.id} className="wrap" style={css("padding-top:clamp(56px,7vw,90px)")}>
    <div className="group">
      <div className="group-head">
        <span style={css(`display:inline-grid;place-items:center;width:56px;height:56px;border-radius:18px;background:${g.tint};color:#0f2e25`)}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={g.icon} /></svg>
        </span>
        <h2 style={css("margin:16px 0 0;font-size:clamp(26px,3.4vw,36px);font-weight:600;color:#0f2e25")}>{g.name}</h2>
        <p style={css("margin:12px 0 0;font-size:15px;line-height:1.7;color:#5a625e")}>{g.lead}</p>
      </div>
      <div className="g3" style={css("flex:1 1 0;min-width:0;width:100%")}>
        {(g.items || []).map((f: any, $index: number) => (<Fragment key={$index}>
          <a className="fcard" href={f.href} style={css("text-decoration:none;background:#fff;border:1px solid #e9e2d3;border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:8px")}>
            <span style={css("display:flex;align-items:center;justify-content:space-between;gap:12px")}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1f664c" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={f.icon} /></svg>
              <span aria-hidden="true" style={css("display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#eef6f1;color:#1a5140")}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" /></svg></span>
            </span>
            <span style={css("margin:4px 0 0;font-size:17px;font-weight:600;color:#0f2e25")}>{f.title}</span>
            <span style={css("margin:0;font-size:14px;line-height:1.6;color:#5a625e")}>{f.body}</span>
          </a>
        </Fragment>))}
      </div>
    </div>
  </section>
</Fragment>))}

{/* CTA */}
<section className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div className="two-col card-pad" style={css("align-items:center;gap:24px;background:#f5f1e8;border-radius:28px;padding:40px")}>
    <div style={css("flex:1 1 0;min-width:0")}>
      <h2 style={css("margin:0;font-size:clamp(24px,3vw,32px);font-weight:600;color:#0f2e25")}>{v.t.ctaH2}</h2>
      <p style={css("margin:8px 0 0;font-size:15px;line-height:1.65;color:#5a625e")}>{v.t.ctaBody}</p>
    </div>
    <div style={css("display:flex;gap:12px;flex-wrap:wrap")}>
      <a href="/web-quran" style={css("display:inline-flex;align-items:center;background:#1a5140;color:#fff;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:999px;min-height:48px;box-sizing:border-box")}>{v.t.ctaListen}</a>
      <a href="/learn" style={css("display:inline-flex;align-items:center;border:1px solid #c69749;color:#a97c33;text-decoration:none;font-weight:600;padding:13px 22px;border-radius:999px;min-height:48px;box-sizing:border-box")}>{v.t.ctaGuides}</a>
    </div>
  </div>
</section>


</div>
    </div>
  );
}
