// @ts-nocheck — ported from the approved design canvas (Main.dc.html); logic kept as designed.
/* eslint-disable */
"use client";

import { SceneVideo } from "@/components/site/SceneVideo";
import { SiteIcon } from "@/components/site/icons";
import { WebPreview } from "@/components/site/WebPreview";
import { MeaningLangPill } from "@/components/site/MeaningLangPill";
import { MeaningLine } from "@/components/site/MeaningLine";
import { ReadEmphasis, READ_DOWN, READ_UP } from "@/components/site/ReadEmphasis";
import { meaningAudioUrl } from "@/lib/data/meaningAudio";
import { spokenLangsLine } from "@/lib/site/spokenLangs";
import { loadMeaningTimings } from "@/lib/data/meaningTimings";
import { resolveSurahClip } from "@/components/home/SurahCinematicBackground";
import { translationInfo } from "@/lib/data/translations";
import { useAyahMeaning, useMeaningLang, isSpokenMeaning } from "@/lib/site/meaningLang";
import { useRecitation, readSound, saveSound, SOUND_EVENT, soundBlocked, noteRefused, noteAllowed } from "@/components/site/useRecitation";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { GlyphAyah, noteWebkitPage } from "@/components/site/GlyphAyah";
import { mediaTime, rewindMedia } from "@/lib/site/mediaClock";
import { submitLaunchNotify } from "@/lib/site/notify";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CANONICAL_ISTIADHAH } from "@/lib/data/quranVerses";
import { SiteNav } from "@/components/site/SiteNav";
import { useSiteLang } from "@/lib/site/lang";
import { RECITER_COUNT, WORD_SYNC_RECITER_COUNT } from "@/lib/data/reciterCounts";
import { css, M, usePageFonts } from "@/lib/site/dcRuntime";
import { dataUrl } from "@/lib/media";

const PAGE_CSS = "@layer base {\n[lang=\"ta\"] [style*=\"--font-site-accent\"]{font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif!important;font-style:normal!important}\n.gl{display:inline-block;margin-inline-end:.3em;white-space:nowrap;font-feature-settings:normal;line-height:1.9}\n.gl-dark{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.gl-on{text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.gl-next{opacity:.6}\na{color:#1a5140}a:hover{color:#0f2e25}\n.wrap{max-width:1200px;margin:0 auto;padding:0 32px;box-sizing:border-box}\n.ar{font-family:'Uthmanic Hafs',serif!important;font-feature-settings:normal;font-weight:400}\n[data-script=\"indopak\"] .ar{font-family:'IndoPak','Uthmanic Hafs',serif!important}\n.ar-shadow{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 6px rgba(0,0,0,.55)}\n.w-on{color:#fcd34d;text-shadow:0 0 18px rgba(251,191,36,.6),0 1px 3px rgba(0,0,0,.9)}\n.w-past{color:rgba(255,255,255,.95)}\n.w-next{color:rgba(255,255,255,.6)}\n.eyebrow{margin:0;font-size:12px;letter-spacing:3px;text-transform:uppercase;font-weight:600}\n[lang=\"ta\"] .eyebrow{letter-spacing:.4px;font-size:13px}\n.h2{margin:10px 0 0;font-size:clamp(28px,4.2vw,44px);line-height:1.15;font-weight:600;color:#0f2e25}\n.fan{position:relative;transition:transform .3s ease,box-shadow .3s ease}\n.fan:nth-child(1){z-index:1}.fan:nth-child(2){z-index:2}.fan:nth-child(3){z-index:3}.fan:nth-child(4){z-index:2}.fan:nth-child(5){z-index:1}\n.fan:hover,.fan:focus-visible{z-index:10!important;transform:translateY(-22px) rotate(0deg) scale(1.05)!important;box-shadow:0 30px 60px rgba(15,46,37,.25)!important}\n.slidecard img{transition:transform .5s ease}\n.slidecard:hover img{transform:scale(1.04)}\n.slidecard.is-on{outline:2px solid #d9b871;outline-offset:-2px}\n.facts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}\n.preview-row{display:flex;align-items:center;justify-content:center;gap:28px}\n.chipcol{list-style:none;margin:0;padding:0;flex:none;display:flex;flex-direction:column;gap:16px}\n.two-col{display:flex;gap:24px}\n.webcard{container-type:inline-size}\n.appcard{container-type:inline-size}\n@container (min-width:440px) and (max-width:679.98px){.webprev{aspect-ratio:16/10!important}}\n@media (max-width:900px){.webprev{max-height:72vh}}\n@media (min-width:901px){.apps-row > .webcard{display:flex;flex-direction:column}.apps-row .webcard-in{flex:1 1 auto}.apps-row .webprev{flex:1 1 auto;aspect-ratio:auto!important;min-height:280px}}\n@container (min-width:640px){.app-body{max-width:none!important}.app-points{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:28px}}\n@container (min-width:420px){.app-form button{flex:0 0 auto!important;min-width:200px;max-width:240px}}\n.webcard-in{display:flex;flex-direction:column}\n.webprev{margin-top:28px}\n@container (min-width:680px){.webcard-in{flex-direction:row;align-items:center;gap:36px}.webcard-in > .webtext{flex:1 1 0;min-width:0}.webprev{flex:0 0 min(46%,360px);margin-top:0}}\n.wp-eq i{display:inline-block;width:3px;border-radius:2px;background:#d9b871;margin-inline-end:2px;animation:wpeq 1s ease-in-out infinite alternate}\n.wp-eq i:nth-child(2){animation-delay:-.3s}.wp-eq i:nth-child(3){animation-delay:-.6s}.wp-eq i:nth-child(4){animation-delay:-.15s}\n.wp-eq.off i{animation-play-state:paused;height:6px}\n@keyframes wpeq{from{height:4px}to{height:14px}}\n.webprev:hover .wp-img{transform:scale(1.04)}\n.wp-img{transition:transform .6s ease}\n@media (prefers-reduced-motion:reduce){.wp-eq i{animation:none;height:9px}}\n.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}\n.fanrow{display:flex;justify-content:center;align-items:center;gap:0}\n.swipe-hint{display:none}\n.ftile{transition:border-color .2s,transform .2s}\n.factcell{transition:background .2s}\n.factcell:hover{background:#f5f1e8!important}\n.factcell:active{background:#eef6f1!important}\n.factcell .factchev{opacity:.55;transition:transform .2s,opacity .2s}\n.factcell:hover .factchev{opacity:1;transform:translateX(2px)}\n.factcell:focus-visible{outline:2px solid #1a5140;outline-offset:-2px}\n.ftile:hover{border-color:#aed7c1;transform:translateY(-3px)}\n.slider{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px;scrollbar-width:thin}\n.slider > *{scroll-snap-align:start}\n@media (max-width:1180px){\n .preview-row{flex-wrap:wrap}\n .preview-row .frame{order:1;flex-basis:100%!important}\n .preview-row .chipcol{order:2;flex-direction:row;flex-wrap:wrap;justify-content:center;gap:14px}\n .preview-row .chipcol li{margin:0!important}\n .facts{grid-template-columns:repeat(6,minmax(0,1fr))}\n .facts > *{grid-column:span 2}\n .facts > :nth-child(4),.facts > :nth-child(5){grid-column:span 3}\n}\n@media (max-width:1024px){\n .wrap{padding:0 24px}\n .fanrow{margin-top:0!important}\n .fanwrap{overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;margin:0 -24px;padding:40px 40px 72px;scroll-padding-inline:40px;scrollbar-width:none}\n .fanwrap::-webkit-scrollbar{display:none}\n .fanrow{flex-wrap:nowrap;justify-content:flex-start;width:max-content;padding-right:24px}\n .fan{flex:none;scroll-snap-align:center}\n .swipe-hint{display:flex!important;margin-top:-40px!important}\n .fan h3{font-size:17px!important}\n}\n@media (max-width:640px){\n .fanwrap{overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;margin:0 -24px;padding:48px 40px 72px;scroll-padding-inline:40px;scrollbar-width:none;-webkit-overflow-scrolling:touch}\n .fanwrap::-webkit-scrollbar{display:none}\n .fanrow{flex-wrap:nowrap;justify-content:flex-start;align-items:center;gap:0;width:max-content;margin-top:0!important}\n .fan{flex:none;width:min(62vw,250px)!important;height:280px!important;margin:0 -8px!important;scroll-snap-align:center;box-shadow:0 14px 28px rgba(15,46,37,.14)!important}\n .fanrow{padding-right:24px}\n .swipe-hint{margin-top:-40px!important}\n .fan:nth-child(5n+1){transform:rotate(-4deg) translateY(8px)!important}\n .fan:nth-child(5n+2){transform:rotate(3deg) translateY(-6px)!important}\n .fan:nth-child(5n+3){transform:rotate(-2deg) translateY(10px)!important}\n .fan:nth-child(5n+4){transform:rotate(4deg) translateY(-4px)!important}\n .fan:nth-child(5n+5){transform:rotate(-3deg) translateY(6px)!important}\n .fan:hover{transform:none!important}\n .swipe-hint{display:flex!important}\n}\n@media (max-width:900px){\n .faq-left{flex:none!important}\n .faq-art{flex:none!important;min-height:clamp(240px,46vw,340px)}\n .two-col{flex-direction:column}\n .g3{grid-template-columns:minmax(0,1fr)}\n}\n@media (max-width:640px){\n .wrap{padding:0 16px}\n .facts{grid-template-columns:repeat(2,minmax(0,1fr))}\n .facts > *{grid-column:span 1!important}\n .facts > :nth-child(5){grid-column:span 2!important}\n .fanwrap{margin:0 -16px;padding:44px 32px 64px;scroll-padding-inline:32px}\n .fan{height:240px!important}\n .preview-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px}\n .preview-row .frame{grid-column:1/-1;margin-bottom:10px}\n .preview-row .chipcol{display:contents}\n .preview-row .chipcol li{width:auto!important;order:2}\n .preview-row .chipcol li:nth-child(n){transform:rotate(-2deg)!important}\n .preview-row .chipcol li:nth-child(2n){transform:rotate(2deg)!important}\n .deck-back{display:none!important}\n .frame-stage{height:352px!important}\n .frame-ar{font-size:34px!important}\n .card-pad{padding:26px 22px!important}\n .roadmap{padding:30px 22px!important}\n}\n/* Hero language cards fan out from behind the player on load, then drift apart as the hero scrolls away (--sp 0..1). */\n.chip-par{display:block;position:relative;height:100%;transform:translate3d(calc(var(--sp,0) * var(--px,0px)),calc(var(--sp,0) * var(--py,0px)),0) rotate(calc(var(--sp,0) * var(--pr,0deg)));will-change:transform}\n.chip-in{display:block;position:relative;height:100%;animation:chipIn 1s cubic-bezier(.2,.9,.25,1.12) both;animation-delay:var(--d,0s)}\n@keyframes chipIn{from{opacity:0;transform:translate(var(--fx,0px),var(--fy,0px)) rotate(var(--fr,0deg)) scale(.8)}}\n.chip-in .deck-back{animation:deckFan .8s cubic-bezier(.2,.9,.25,1.25) both;animation-delay:calc(var(--d,0s) + .55s)}\n@keyframes deckFan{from{transform:none}}\n.preview-row > .frame{z-index:3}.preview-row > .chipcol{position:relative;z-index:1}\n.preview-row.fan-wait .chip-in,.preview-row.fan-wait .chip-in .deck-back{animation-play-state:paused}\n.chip-face{transition:transform .3s ease,box-shadow .3s ease}\n.chipcol li:hover .chip-face{transform:translateY(-5px) scale(1.04);box-shadow:0 22px 44px rgba(0,0,0,.34)!important}\n@media (max-width:1180px){.chip-in{--fx:0px!important;--fy:-60px!important;--fr:0deg!important}.chip-par{transform:none}}\n@media (prefers-reduced-motion:reduce){.chip-in,.chip-in .deck-back{animation:none}.chip-par{transform:none}.chip-face{transition:none}}\n/* Features: the five cards are dealt out from a stack in the middle, the tiles under them rise in turn, once scrolled into view (data-deal; .deal-wait holds them until then). */\n[data-deal] > *{animation:deal .9s cubic-bezier(.2,.9,.25,1.1) both}\n[data-deal] > :nth-child(2){animation-delay:.08s}[data-deal] > :nth-child(3){animation-delay:.16s}[data-deal] > :nth-child(4){animation-delay:.24s}[data-deal] > :nth-child(5){animation-delay:.32s}[data-deal] > :nth-child(6){animation-delay:.4s}\n@keyframes deal{from{opacity:0;translate:var(--dx,0px) 40px;rotate:calc(-1 * var(--r,0deg))}}\n[data-deal=\"rise\"] > *{animation-name:rise;animation-duration:.7s}\n@keyframes rise{from{opacity:0;translate:0 28px}}\n.deal-wait > *{animation-play-state:paused!important}\n@media (max-width:1024px){[data-deal] > *{animation-name:rise}}\n@media (prefers-reduced-motion:reduce){[data-deal] > *{animation:none}}\n}";

function initialState() {
  const o: any = {};
  (function (this: any, props: any) {
    
    var l = 'en';
    try { l = localStorage.getItem('huda-site-lang') || 'en'; } catch (e) {}
    this.state = { lang: l === 'ta' ? 'ta' : 'en' };
  
  }).call(o, {});
  return o.state || {};
}

/** Al-Fatihah 1:2 in the top browser frame: Alafasy's recitation cut exactly to
 *  this ayah, each Tajweed glyph turning gold as it is said. Same play/sound
 *  behaviour as the HuDa Web preview (see useRecitation). */
/** The opening as the app recites it (owner 2026-11-23): the Isti'adhah, the
 *  Bismillah (1:1) and 1:2, one after another, each followed by its meaning.
 *  Isti'adhah: the app's own prelude clip and word times; 1:1–1:2 Alafasy,
 *  word starts by forced alignment. */
type HeroPart = { ayah: number; text: string; src: string; starts: [number, number][] };
const HERO_SEQ: HeroPart[] = [
  { ayah: 0, text: "أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيْطَٰنِ ٱلرَّجِيمِ", src: "/home/audio/hero-0.mp3", starts: [[0.1, 0], [1.15, 1], [2.4, 2], [2.85, 3], [3.9, 4]] },
  { ayah: 1, text: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", src: "/home/audio/alafasy-1-1.mp3", starts: [[0.02, 0], [0.56, 1], [1.34, 2], [2.5, 3]] },
  { ayah: 2, text: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ", src: "/home/audio/alafasy-1-2.mp3", starts: [[0.1, 0], [0.92, 1], [1.84, 2], [2.48, 3]] },
];
/** The app's moving background while Al-Fatihah opens, and its first frame as the poster. */
const HERO_CLIP = resolveSurahClip(1, 2);
const HERO_POSTER = "/home/hero-1-2.webp";
const HERO_LABEL = { en: ["Isti'adhah", "Al-Fatihah · 1:1", "Al-Fatihah · 1:2"], ta: ["இஸ்திஆதா", "அல்-ஃபாத்திஹா · 1:1", "அல்-ஃபாத்திஹா · 1:2"] };
type HeroCtl = { playing: boolean; sound: boolean; toggleSound: () => void; togglePlay: () => void };

function HeroAyah({ q, siteMeaning, active, initialDone, onDone, onCtl }: { q: HeroPart; siteMeaning: string; active: boolean; initialDone: boolean; onDone: () => void; onCtl: (c: HeroCtl) => void }) {
  const m = useAyahMeaning(1, q.ayah, siteMeaning);
  // Every part's meaning is read aloud, the Isti'adhah's too (its clip has no word times, so its words don't light).
  const spec = useMemo(() => (m.spoken ? { surah: 1, ayah: q.ayah, lang: m.spoken } : undefined), [m.spoken, q.ayah]);
  const r = useRecitation(q.starts, spec, "both", { active, initialDone, onDone: active ? onDone : undefined });
  const fns = useRef({ s: r.toggleSound, p: r.togglePlay });
  fns.current = { s: r.toggleSound, p: r.togglePlay };
  useEffect(() => {
    if (active) onCtl({ playing: r.playing, sound: r.sound, toggleSound: () => fns.current.s(), togglePlay: () => fns.current.p() });
  }, [active, r.playing, r.sound, onCtl]);
  const fallback = q.ayah === 0 ? (m.lang === "ta" ? CANONICAL_ISTIADHAH.textTamil : CANONICAL_ISTIADHAH.textEnglish) : m.text;
  return (
    <div ref={r.box} aria-hidden={!active} style={{ gridArea: "1 / 1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, opacity: active ? 1 : 0, transition: active ? "opacity .45s ease" : "none" /* out at once: the two never overlap */ }}>
      <audio src={q.src} {...r.audioProps} />
      {r.meaningSrc && <audio src={r.meaningSrc} {...r.meaningProps} />}
      <ReadEmphasis k={r.phase === "meaning" && r.playing ? READ_DOWN : 1}><GlyphAyah surah={1} ayah={q.ayah} text={q.text} active={r.word} className="frame-ar m-0 text-[46px] leading-[1.9]" /></ReadEmphasis>
      <ReadEmphasis k={r.phase === "meaning" && r.playing ? READ_UP : 1}><MeaningLine words={r.mwords} active={r.mword} fallback={fallback} lang={m.lang} dir={m.dir} font={m.font} style={css("margin:0;max-width:560px;font-size:clamp(13px,1.5vw,16px);line-height:1.75;color:#f5f1e8;text-shadow:0 1px 3px rgba(0,0,0,.8)")} /></ReadEmphasis>
    </div>
  );
}

function HeroStage({ t, lang }: { t: { meaning: string; line: string; play: string; pause: string; soundOn: string; soundOff: string }; lang: "en" | "ta" }) {
  const [idx, setIdx] = useState(0);
  const [rest, setRest] = useState(false);
  const [ctl, setCtl] = useState<HeroCtl | null>(null);
  const live = Boolean(ctl?.playing);
  // Hold "playing" over the gap between two parts (no blink), not after the last.
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (live) return void setPlaying(true);
    if (rest && idx === 0) return void setPlaying(false);
    const tm = window.setTimeout(() => setPlaying(false), 450);
    return () => window.clearTimeout(tm);
  }, [live, rest, idx]);
  const sound = Boolean(ctl?.sound);
  const toggleSound = () => ctl?.toggleSound();
  const togglePlay = () => ctl?.togglePlay();
  const next = useCallback(() => {
    setIdx((i) => {
      const last = i === HERO_SEQ.length - 1;
      setRest(last);
      return last ? 0 : i + 1;
    });
  }, []);
  useEffect(() => noteWebkitPage(1), []);
  const vid = useRef<HTMLVideoElement>(null);
  // The scene moves only while the ayah or its meaning is being heard; when
  // both are done it rests on its frame (owner 2026-11-23). A short grace
  // covers the hand-over from the recitation to the meaning.
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (playing) {
      v.defaultMuted = true;
      v.muted = true;
      v.setAttribute("muted", "");
      v.play().catch(() => {});
      return;
    }
    const t = window.setTimeout(() => v.pause(), 400);
    return () => window.clearTimeout(t);
  }, [playing]);
  const round = "flex:none;display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;border:0;padding:0;cursor:pointer;";
  return (
    <div className="frame-stage" style={css("position:relative;height:452px;overflow:hidden")}>
      <img src={HERO_POSTER} alt="" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />
      {HERO_CLIP && <SceneVideo ref={vid} src={HERO_CLIP} muted loop playsInline preload="metadata" aria-hidden="true" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />}
      {/* The app's own dim over its cinematic clips: an even 64% black (owner 2026-11-23). */}
      <div aria-hidden="true" style={css("position:absolute;inset:0;background:#000;opacity:.64")}></div>
      <div style={css("position:relative;height:100%;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:60px 20px 70px;box-sizing:border-box;text-align:center;gap:14px")}>
        {/* Every part laid out in the same spot, faded in on its turn: nothing reloads between them. */}
        <div style={css("display:grid;width:100%")}>
          {HERO_SEQ.map((q, i) => (
            <HeroAyah key={q.ayah} q={q} siteMeaning={q.ayah === 2 ? t.meaning : ""} active={i === idx} initialDone={i === 0 && rest} onDone={next} onCtl={setCtl} />
          ))}
        </div>
      </div>
      <div style={css("position:absolute;left:12px;right:12px;bottom:14px;display:flex;justify-content:center")}>
        <div style={css("display:flex;align-items:center;gap:10px;max-width:100%;background:rgba(8,27,22,.72);border:1px solid rgba(255,255,255,.15);padding:7px 8px 7px 7px;border-radius:999px;color:#f5f1e8;font-size:13px;box-sizing:border-box")}>
          <img src={M("/assets/images/reciters/alafasy.jpg")} alt="" style={css("width:30px;height:30px;border-radius:50%;object-fit:cover;flex:none")} />
          <span style={css("white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0")}>{t.line.replace(HERO_LABEL[lang][2], HERO_LABEL[lang][idx])}</span>
          <button type="button" onClick={togglePlay} aria-label={playing ? t.pause : t.play} data-tip={playing ? t.pause : t.play} data-tip-pos="above" style={css(round + "background:#d9b871;color:#0f2e25")}>
            <SiteIcon name={playing ? "pause" : "play"} size={14} />
          </button>
          <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? t.soundOff : t.soundOn} data-tip={sound ? t.soundOff : t.soundOn} data-tip-pos="above" style={css(round + "background:rgba(255,255,255,.12);color:#fff")}>
            {sound ? <VolumeIcon width={16} height={16} /> : <MuteIcon width={16} height={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Ar-Ra'd 13:28, its closing words only ("Verily, in the remembrance of Allah
 *  do hearts find rest"): the app's Tajweed glyphs, recited by Alafasy with each
 *  word turning gold. Same play/sound behaviour as the other players. */
const FAQ_SRC = "/home/audio/faq-13-28.mp3";
/** [seconds, word] — Mahmoud Khalil al-Husary (owner's pick; each player its own reciter). */
const FAQ_STARTS: [number, number][] = [[0.04, 0], [1.1, 1], [2.38, 2], [4.52, 3], [6.44, 4], [7.38, 5], [10.88, 6], [11.56, 7], [12.46, 8], [13.36, 9], [15.32, 10]];
function FaqAyah({ t, lang }: { t: { meaning: string; ref: string; open: string; soundOn: string; soundOff: string }; lang: "en" | "ta" }) {
  const m = useAyahMeaning(13, 28, t.meaning);
  const meaning = useMemo(() => (m.spoken ? { surah: 13, ayah: 28, lang: m.spoken } : undefined), [m.spoken]);
  const { box, audioProps, meaningProps, meaningSrc, mwords, mword, word, sound, toggleSound, phase, playing } = useRecitation(FAQ_STARTS, meaning);
  return (
    <div ref={box} className="faq-art slidecard" style={css("container-type:inline-size;position:relative;display:flex;flex:1 0 auto;min-height:190px;margin-top:24px;border-radius:22px;overflow:hidden;background:#0f2e25")}>
      <audio src={FAQ_SRC} {...audioProps} />
      {meaningSrc && <audio src={meaningSrc} {...meaningProps} />}
      <img src={M("/assets/images/surah/013-ar-rad.webp?v=1")} alt="" loading="lazy" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />
      <span aria-hidden="true" style={css("position:absolute;inset:0;background:rgba(0,0,0,.28)")}></span>
      <span aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,0) 25%,rgba(8,27,22,.94) 100%)")}></span>
      <a href="/ayah/ala-bi-dhikrillahi-tatmainnul-qulub" aria-label={t.open} style={css("position:absolute;inset:0;z-index:1")}></a>
      <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? t.soundOff : t.soundOn} data-tip={sound ? t.soundOff : t.soundOn} data-tip-align="end" style={css("position:absolute;top:12px;right:12px;z-index:2;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(8,27,22,.55);color:#fff;padding:0;cursor:pointer;backdrop-filter:blur(8px)")}>
        {sound ? <VolumeIcon width={18} height={18} /> : <MuteIcon width={18} height={18} />}
      </button>
      <span style={css("position:relative;z-index:2;pointer-events:none;margin-top:auto;display:flex;flex-direction:column;gap:4px;padding:60px 18px 16px;color:#fff;width:100%;box-sizing:border-box")}>
        <ReadEmphasis k={phase === "meaning" && playing ? READ_DOWN : 1}><GlyphAyah surah={13} ayah={28} text="ٱلَّذِينَ ءَامَنُواْ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ" active={word} className="m-0 text-center text-[clamp(23px,5.6cqi,40px)] leading-[1.8]" /></ReadEmphasis>
        <ReadEmphasis k={phase === "meaning" && playing ? READ_UP : 1}><MeaningLine words={mwords} active={mword} fallback={m.text} lang={m.lang} dir={m.dir} font={m.font} style={css("margin:0;font-size:clamp(13px,2.1cqi,17px);font-weight:500;line-height:1.5;text-align:center")} /></ReadEmphasis>
        <span style={css("font-size:12px;color:#d8cdb8;text-align:center")}>{t.ref} · {RECITER_NAMES.hussary[lang === "ta" ? 1 : 0]}</span>
      </span>
    </div>
  );
}

/** The ayah's moving scene on a Surah card while it recites: silent, looping,
 *  faded in once it can play (Safari needs the muted attribute before play). */
/** The home questions, one open at a time (owner 2026-11-28): opening one closes the other. */
function FaqOneOpen({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState(-1);
  return (
    <>
      {items.map((q, n) => (
        <details key={n} open={open === n} style={css("background:#fff;border:1px solid #e9e2d3;border-radius:18px;padding:16px 20px")}>
          <summary
            onClick={(e) => {
              e.preventDefault();
              setOpen((o) => (o === n ? -1 : n));
            }}
            style={css("cursor:pointer;font-weight:600;font-size:16px;color:#0f2e25;min-height:28px")}
          >
            {q.q}
          </summary>
          <p style={css("margin:10px 0 0;font-size:14px;line-height:1.65;color:#5a625e")}>{q.a}</p>
        </details>
      ))}
    </>
  );
}

function CardClip({ src }: { src: string }) {
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.defaultMuted = true;
    v.muted = true;
    v.setAttribute("muted", "");
    v.play().catch(() => {});
    return () => v.pause();
  }, [src]);
  return (
    <SceneVideo ref={ref} src={src} muted loop playsInline preload="auto" aria-hidden="true" onPlaying={() => setReady(true)}
      style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .4s ease;opacity:" + (ready ? 1 : 0))} />
  );
}

/** Short reciter names [en, ta] for the site's players (owner 2026-11-23: a
 *  different imam for each player; only the hero's 1:2 is Alafasy). */
const RECITER_NAMES: Record<string, [string, string]> = {
  alafasy: ["Mishary Alafasy", "மிஷாரி அல்-அஃபாஸி"],
  abdulbaset: ["Abdul Basit", "அப்துல் பாஸித்"],
  minshawi: ["Al-Minshawi", "அல்-மின்ஷாவி"],
  sudais: ["As-Sudais", "அஸ்-ஸுதைஸ்"],
  shuraim: ["Ash-Shuraim", "அஷ்-ஷுரைம்"],
  hussary: ["Al-Husary", "அல்-ஹுஸரி"],
  shatri: ["Ash-Shatri", "அஷ்-ஷாத்ரி"],
  dosari: ["Ad-Dosari", "அத்-தோஸரி"],
  tunaiji: ["At-Tunaiji", "அத்-துனைஜி"],
};

/** "Read the Quran" cards. Each shows a well-known ayah of that Surah in the
 *  app's Tajweed glyphs, its meaning, and the Surah's name in Arabic. Resting
 *  the mouse on a card recites it (each card its own reciter), every word
 *  turning gold, then the meaning is read in the site language (one voice,
 *  Cruz) with its words lit too, and round again while the mouse stays. On touch
 *  screens the card in view plays once. Silent unless the visitor turned the
 *  sound on (the same speaker choice as every other player). */
function SurahSlider({ reads, t, lang }: { reads: any[]; t: { soundOn: string; soundOff: string }; lang: "en" | "ta" }) {
  const audio = useRef<HTMLAudioElement>(null);
  const maudio = useRef<HTMLAudioElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(-1);
  const [phase, setPhase] = useState<"ayah" | "meaning">("ayah");
  const phaseRef = useRef<"ayah" | "meaning">("ayah");
  const [word, setWord] = useState(-1);
  const [mword, setMword] = useState(-1);
  const [sound, setSound] = useState(false);
  const [meanings, setMeanings] = useState<Record<number, { words: [string, number, number][]; begin: number; end: number } | null>>({});
  const meaningsRef = useRef(meanings);
  meaningsRef.current = meanings;
  const soundRef = useRef(false);
  const curRef = useRef(-1);
  const hovered = useRef(-1);
  const played = useRef(new Set<number>());
  const hoverTimer = useRef<number | undefined>(undefined);
  const loopTimer = useRef<number | undefined>(undefined);
  const fine = useRef(true);

  // One meaning voice (Cruz) on every card, as in the app (REQ-005).
  const voiceOf = (_i: number) => "cruz" as const;
  // The meaning follows the visitor's meaning language (header). Spoken where
  // the app reads it aloud (en / ta); otherwise shown as text only.
  const [mlang] = useMeaningLang();
  const spoken = isSpokenMeaning(mlang) ? mlang : null;
  const mInfo = translationInfo(mlang);
  // Each card's meaning: the words of its part of the ayah, with where they sit in the meaning clip.
  useEffect(() => {
    let live = true;
    Promise.all(reads.map(async (r: any, i: number) => {
      if (!spoken) {
        const list = await fetch(dataUrl(`/data/quran-translations/${mlang}/${r.s}.json`)).then((x) => (x.ok ? x.json() : null)).catch(() => null);
        let text: string | undefined = list?.[r.a - 1];
        if (!text) return null;
        // A card showing part of an ayah (Ayat al-Kursi's opening, Al-Kahf's du'a):
        // the same share of the meaning, cut at a word, with "…" where it goes on
        // (owner 2026-11-25: the Hindi meaning was missing on these two cards).
        // The share is where that part sits in the English spoken meaning's words (what `mr` counts).
        if (r.mr) {
          const enWords = (await loadMeaningTimings(voiceOf(i), "en", r.s))?.[String(r.a)];
          const total = enWords?.length ?? 0;
          if (!total) return null;
          const [a, b] = r.mr.en;
          const from = a / total;
          const to = Math.min(1, (b + 1) / total);
          const n = text.length;
          const spaced = /\s/.test(text);
          const snap = (i: number, dir: -1 | 1) => {
            if (!spaced || i <= 0 || i >= n) return Math.max(0, Math.min(n, i));
            let j = i;
            while (j > 0 && j < n && !/\s/.test(text![j])) j += dir;
            return j;
          };
          let start = from > 0.02 ? snap(Math.round(from * n), -1) : 0;
          // A quoted du'a: begin at its opening mark when it is just before the cut.
          if (start > 0) {
            const back = text.slice(Math.max(0, start - 30), start);
            const q = Math.max(...[":", "«", "“", '"', "：", "「"].map((c) => back.lastIndexOf(c)));
            if (q >= 0) start = start - back.length + q + 1;
          }
          const end = to < 0.98 ? snap(Math.round(to * n), 1) : n;
          text = (start > 0 ? "… " : "") + text.slice(start, end).trim() + (end < n ? " …" : "");
        }
        return { words: text.split(/\s+/).filter(Boolean).map((w: string) => [w, 0, 0]), begin: 0, end: Infinity, textOnly: true };
      }
      const lang = spoken;
      const all = await loadMeaningTimings(voiceOf(i), lang, r.s);
      const raw = all?.[String(r.a)];
      if (!raw?.length) return null;
      const [a, b] = r.mr ? r.mr[lang] : [0, raw.length - 1];
      const part = raw.slice(a, b + 1);
      const words = part.filter((w) => /[\p{L}\p{N}]/u.test(w[0]));
      return { words, begin: a > 0 ? Math.max(0, part[0][1] - 0.05) : 0, end: b < raw.length - 1 ? part[part.length - 1][2] + 0.1 : Infinity };
    })).then((res) => {
      if (!live) return;
      const m: Record<number, any> = {};
      res.forEach((x, i) => (m[i] = x));
      setMeanings(m);
    });
    return () => { live = false; };
  }, [reads, mlang, spoken]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sync = () => {
      soundRef.current = readSound();
      // Refused by the browser (no tap yet): the speaker shows off, the cards stay muted.
      setSound(soundRef.current && !soundBlocked());
      if (soundBlocked()) return;
      if (audio.current) audio.current.muted = !soundRef.current;
      if (maudio.current) maudio.current.muted = !soundRef.current;
    };
    sync();
    window.addEventListener(SOUND_EVENT, sync);
    return () => window.removeEventListener(SOUND_EVENT, sync);
  }, []);

  const go = (a: HTMLAudioElement) => {
    const loud = soundRef.current;
    a.muted = !loud;
    a.play().then(
      () => { if (loud && !a.muted) noteAllowed(); },
      (e) => {
        if (e?.name !== "NotAllowedError") return;
        // Sound not allowed before a first click: carry on silently (words still
        // light up) and show every speaker as off until a tap.
        a.muted = true;
        a.play().catch(() => {});
        if (loud) noteRefused();
      },
    );
  };
  const setPh = (p: "ayah" | "meaning") => { phaseRef.current = p; setPhase(p); };
  const stop = () => {
    window.clearTimeout(hoverTimer.current);
    window.clearTimeout(loopTimer.current);
    audio.current?.pause();
    maudio.current?.pause();
    curRef.current = -1;
    setCur(-1);
    setWord(-1);
    setMword(-1);
    setPh("ayah");
    window.dispatchEvent(new Event("huda-site-solo-end"));
  };
  const start = (i: number) => {
    const a = audio.current;
    if (!a) return;
    window.clearTimeout(loopTimer.current);
    maudio.current?.pause();
    setPh("ayah");
    setMword(-1);
    const src = reads[i].au;
    if (!a.src.endsWith(src)) a.src = src;
    else rewindMedia(a);
    if (soundRef.current) window.dispatchEvent(new Event("huda-site-solo"));
    curRef.current = i;
    setCur(i);
    go(a);
  };
  // Ayah and meaning both done: again while the mouse stays on the card; on touch, once.
  const finished = (i: number) => {
    played.current.add(i);
    setWord(-1);
    setMword(-1);
    setPh("ayah");
    if (fine.current && hovered.current === i) {
      loopTimer.current = window.setTimeout(() => { if (curRef.current === i && hovered.current === i) start(i); }, 1400);
    } else {
      stop();
      // Touch: on to the next card in view that has not played yet (tablets show several).
      if (!fine.current) loopTimer.current = window.setTimeout(() => { const n = nextInView(); if (n >= 0 && curRef.current < 0) start(n); }, 700);
    }
  };
  // Touch: the cards fully in view, left to right; the first one that has not played yet.
  const inView = useRef(new Set<number>());
  const nextInView = () => {
    const vis = Array.from(inView.current).sort((a, b) => a - b);
    return vis.find((i) => !played.current.has(i)) ?? -1;
  };
  const ayahEnded = () => {
    const i = curRef.current;
    if (i < 0) return;
    setWord(-1);
    const m = meaningsRef.current[i];
    const ma = maudio.current;
    if (!m || !ma || m.textOnly || !spoken) return finished(i);
    const url = meaningAudioUrl(voiceOf(i), spoken, reads[i].s, reads[i].a);
    if (!url) return finished(i);
    if (!ma.src.endsWith(url)) ma.src = url;
    ma.currentTime = m.begin;
    setPh("meaning");
    go(ma);
  };

  // Words light up: the Arabic while it is recited, then the meaning while it is read.
  useEffect(() => {
    if (cur < 0) return;
    let raf = 0;
    const st = reads[cur].st;
    const tick = () => {
      const a = audio.current;
      const ma = maudio.current;
      if (phaseRef.current === "ayah" && a && !a.paused) {
        let w = -1;
        const at = mediaTime(a);
        for (const [t0, k] of st) if (at >= t0 - 0.04) w = k;
        setWord(w);
      } else if (phaseRef.current === "meaning" && ma && !ma.paused) {
        const m = meaningsRef.current[cur];
        if (m) {
          const mt = mediaTime(ma);
          if (mt >= m.end) { ma.pause(); finished(cur); }
          else {
            let w = -1;
            m.words.forEach((x, k) => { if (mt >= x[1] - 0.04) w = k; });
            setMword(w);
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, reads]);

  // Touch (phone, iPad): the cards wholly on screen recite in turn, left to
  // right. Owner 2026-11-30: the last card never played on the iPad — whole
  // visibility is now measured directly on every scroll (inside the slider
  // and on screen, below the sticky header), not from observer ratios. A card
  // that leaves the view may play again when it comes back.
  useEffect(() => {
    fine.current = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const root = list.current;
    if (fine.current || !root) return () => stop();
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-i]"));
    let lastLeft = root.scrollLeft;
    let before = new Set<number>();
    const check = () => {
      const box = root.getBoundingClientRect();
      const top = Math.max(box.top, parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-nav-h")) || 0);
      const bottom = Math.min(box.bottom, window.innerHeight);
      const left = Math.max(box.left, 0);
      const right = Math.min(box.right, window.innerWidth);
      inView.current.clear();
      let any = false;
      cards.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight && r.right > left && r.left < right) any = true;
        if (r.left >= left - 2 && r.right <= right + 2 && r.top >= top - 2 && r.bottom <= bottom + 2) inView.current.add(i);
        else played.current.delete(i); // out of view: may play again on its return
      });
      const c = curRef.current;
      if (!any) played.current.clear();
      // A swipe along the slider: the card it just brought wholly into view
      // plays at once (the rightmost one when swiping on, the leftmost when back).
      const dir = Math.sign(root.scrollLeft - lastLeft);
      lastLeft = root.scrollLeft;
      const fresh = Array.from(inView.current).filter((i) => !before.has(i));
      before = new Set(inView.current);
      if (dir !== 0 && fresh.length) {
        const n = dir > 0 ? Math.max(...fresh) : Math.min(...fresh);
        if (n !== c) {
          if (c >= 0) stop();
          start(n);
        }
        return;
      }
      if (c >= 0 && inView.current.has(c)) return; // let the playing card finish
      if (c >= 0) stop();
      const n = nextInView();
      if (n >= 0) start(n);
    };
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        check();
      });
    };
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = (i: number) => {
    hovered.current = i;
    if (!fine.current) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => start(i), 200);
  };
  const leave = (i: number) => {
    if (hovered.current === i) hovered.current = -1;
    if (!fine.current) return;
    window.clearTimeout(hoverTimer.current);
    if (curRef.current === i) stop();
  };
  const toggleSound = (e: any, i: number) => {
    e.preventDefault();
    e.stopPropagation();
    const on = !(soundRef.current && !soundBlocked());
    if (on) noteAllowed();
    saveSound(on);
    if (on) start(i); // from its first word, now aloud
  };

  return (
    <div ref={list} className="slider" style={css("margin-top:34px")}>
      <audio ref={audio} preload="none" playsInline onEnded={ayahEnded} />
      <audio ref={maudio} preload="none" playsInline onEnded={() => { if (curRef.current >= 0) finished(curRef.current); }} />
      {reads.map((r: any, i: number) => (<Fragment key={i}>
        <div data-i={i} className={"slidecard" + (cur === i ? " is-on" : "")} style={css(r.box)} onMouseEnter={() => enter(i)} onMouseLeave={() => leave(i)}>
        <a href={r.href} style={css("position:absolute;inset:0;display:flex;text-decoration:none")}>
          <img src={r.img} alt="" style={css("position:absolute;inset:0;width:100%;height:100%;object-fit:cover")} />
          {/* While the card recites: the app's own moving scene for that ayah, over the picture. Loaded only then. */}
          {cur === i && r.clip && <CardClip src={r.clip} />}
          {/* While its clip plays, the app's even 64% black; the picture alone keeps the light dim. */}
          <span aria-hidden="true" style={css("position:absolute;inset:0;background:#000;transition:opacity .4s ease;opacity:" + (cur === i && r.clip ? ".64" : ".2"))}></span>
          <span aria-hidden="true" style={css("position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,27,22,0) 12%,rgba(8,27,22,.7) 45%,rgba(8,27,22,.96) 100%)")}></span>
          <span style={css("position:relative;flex:1;display:flex;flex-direction:column;gap:6px;padding:64px 20px 22px;color:#fff;width:100%;box-sizing:border-box")}>
            {/* Ayah and meaning sit in the middle of the space above the name block. */}
            <span style={css("flex:1;display:flex;flex-direction:column;justify-content:center;gap:6px;min-height:0")}>
            <ReadEmphasis k={cur === i && phase === "meaning" ? READ_DOWN : 1}><GlyphAyah surah={r.s} ayah={r.a} from={r.from} to={r.to} text={r.tx} active={cur === i && phase === "ayah" ? word : -1} live={cur === i} className={"m-0 text-center leading-[1.8] " + (r.st.length > 6 ? "text-[25px]" : "text-[31px]")} /></ReadEmphasis>
            <ReadEmphasis k={cur === i && phase === "meaning" ? READ_UP : 1}><MeaningLine words={meanings[i]?.words ?? null} active={cur === i && phase === "meaning" ? mword : -1} fallback="" lang={mlang} dir={mInfo.dir} font={mInfo.font} style={css("margin:0;font-size:12.5px;line-height:1.5;text-align:center;color:#f5f1e8;text-shadow:0 1px 3px rgba(0,0,0,.8)")} /></ReadEmphasis>
            </span>
            <span className="ar ar-shadow" lang="ar" dir="rtl" style={css("font-size:26px;line-height:1.3;text-align:right;color:#e8d19a")}>{r.ar}</span>
            <span style={css("font-size:20px;font-weight:600")}>{r.title}</span>
            <span style={css("font-size:12px;color:#d8cdb8")}>{r.meta}</span>
          </span>
        </a>
        <button type="button" onClick={(e) => toggleSound(e, i)} aria-pressed={sound} aria-label={(sound ? t.soundOff : t.soundOn) + " · " + r.title} data-tip={sound ? t.soundOff : t.soundOn} data-tip-align="end" style={css("position:absolute;top:12px;right:12px;z-index:2;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.14);background:rgba(8,27,22,.55);color:#fff;padding:0;cursor:pointer;backdrop-filter:blur(8px)")}>
          {sound ? <VolumeIcon width={18} height={18} /> : <MuteIcon width={18} height={18} />}
        </button>
        </div>
      </Fragment>))}
    </div>
  );
}

/** Prev/next for the "Read the Quran" slider. A button is green while there is
 *  more to scroll that way, and turns white (disabled) at that end. */
function SlideArrows({ prev, next }: { prev: string; next: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const slider = () => (box.current?.closest("section") as HTMLElement | null)?.querySelector<HTMLElement>(".slider") ?? null;
  useEffect(() => {
    const r = slider();
    if (!r) return;
    const update = () => setEdge({ start: r.scrollLeft <= 2, end: r.scrollLeft + r.clientWidth >= r.scrollWidth - 2 });
    update();
    r.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { r.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  const go = (dir: number) => { const r = slider(); r?.scrollBy({ left: dir * r.clientWidth * 0.8, behavior: "smooth" }); };
  const btn = (on: boolean) => css(on
    ? "width:46px;height:46px;border-radius:50%;border:1px solid #1a5140;background:#1a5140;cursor:pointer;display:grid;place-items:center;color:#fff;transition:background .2s,color .2s"
    : "width:46px;height:46px;border-radius:50%;border:1px solid #e9e2d3;background:#fff;cursor:default;display:grid;place-items:center;color:#c9c2b3;transition:background .2s,color .2s");
  const icon = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  return (
    <div ref={box} style={css("display:flex;gap:10px")}>
      <button type="button" aria-label={prev} disabled={edge.start} onClick={() => go(-1)} style={btn(!edge.start)}>{icon("M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18")}</button>
      <button type="button" aria-label={next} disabled={edge.end} onClick={() => go(1)} style={btn(!edge.end)}>{icon("M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18")}</button>
    </div>
  );
}

export default function HomeClient() {
  const { lang, setLang } = useSiteLang();
  const [st, setSt] = useState<any>(initialState);
  usePageFonts([1]);
  // Features: deal the cards out from the middle (--dx = way to the row's
  // centre) and hold each [data-deal] group until it scrolls into view.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const ios: IntersectionObserver[] = [];
    document.querySelectorAll<HTMLElement>("[data-deal]").forEach((row) => {
      const rc = row.getBoundingClientRect();
      const cx = rc.left + rc.width / 2;
      Array.from(row.children).forEach((el) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        (el as HTMLElement).style.setProperty("--dx", Math.round(cx - (r.left + r.width / 2)) + "px");
      });
      if (rc.top < window.innerHeight * 0.85) return;
      row.classList.add("deal-wait");
      row.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
      const io = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { row.classList.remove("deal-wait"); io.disconnect(); }
      }, { threshold: 0.25 });
      io.observe(row);
      ios.push(io);
    });
    return () => ios.forEach((io) => io.disconnect());
  }, []);
  // Hero fan-out: --sp goes 0 -> 1 as the player row scrolls up out of view.
  useEffect(() => {
    const row = document.querySelector(".preview-row") as HTMLElement | null;
    if (!row || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const r = row.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height + vh * 0.25)));
      row.style.setProperty("--sp", p.toFixed(3));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tick();
    // Below the fold (phones): hold the fan-out until the cards scroll into view.
    let io: IntersectionObserver | null = null;
    if (row.getBoundingClientRect().top > window.innerHeight * 0.85 && "IntersectionObserver" in window) {
      row.classList.add("fan-wait");
      row.getAnimations({ subtree: true }).forEach((a) => { a.currentTime = 0; });
      io = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { row.classList.remove("fan-wait"); io?.disconnect(); }
      }, { threshold: 0.3 });
      row.querySelectorAll(".chipcol > li").forEach((c) => io!.observe(c)); // li, not ul: on phones the ul is display:contents
    }
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); io?.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);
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
        h1a: 'Hear every word of the Quran', h1b: 'and its meaning', h1c: 'in your language',
        heroLead: `Listen to ${RECITER_COUNT} reciters, follow word by word with ${WORD_SYNC_RECITER_COUNT} of them, read the meaning in 47 languages and hear it spoken in six.`,
        tagline: 'Guidance for every moment',
        ctaListen: 'Start listening — it’s free', ctaApp: 'Mobile app · coming soon',
        langsAria: 'Meaning languages', moreLangsAria: 'More meaning languages',
        meaning12: '[All] praise is [due] to Allah, Lord of the worlds -',
        playerLine: 'Al-Fatihah · 1:2 · Mishary Alafasy',
        twoEyebrow: 'One HuDa, everywhere', twoH2a: 'Open it in your browser today.', twoH2b: 'Carry it in your pocket', twoH2c: 'soon.',
        availNow: 'Available now', webTitle: 'HuDa Web Quran',
        webBody: 'Full-screen recitation with cinematic scenes, word-by-word highlighting, Tajweed colours and the meaning beside the Arabic. Nothing to install — add it to your home screen if you like.',
        webLink: 'About HuDa Web →', prevOpen: 'Open HuDa Web', prevSoundOn: 'Turn sound on', prevSoundOff: 'Turn sound off', prevPlay: 'Play', prevPause: 'Pause',  prevNow: 'Now reciting', prevSurah: 'Ar-Rahman · 55:1', prevMeaning: 'The Most Merciful', comingSoon: 'Coming soon', appTitle: 'HuDa Mobile App',
        appBody: 'A daily prayer companion for Android and iOS — prayer times, prayer tracking, reminders, Qibla and the Quran. Leave your email and we’ll tell you the day it’s out.',
        emailLabel: 'Email for launch news', notify: 'Tell me when it’s out',
        featEyebrow: 'What’s inside', featH2a: 'Built for listening', featH2b: 'and understanding',
        swipe: 'Swipe to see all five', seeFeatures: 'See every feature →',
        quranEyebrow: 'Read the Quran', quranH2a: 'Read here.', quranH2b: 'Listen in HuDa.',
        quranLead: 'Arabic with its meaning, ayah by ayah.\nRead aloud in six languages, and as text in all 47.', quranListen: 'Tap “Listen” on any ayah to hear it recited in the app.',
        prev: 'Previous', next: 'Next', allSurahs: 'All 114 Surahs →',
        audioEyebrow: 'Meaning audio', audioH2a: 'The meaning,', audioH2b: 'spoken after every ayah',
        audioLead: 'After the reciter finishes an ayah, a calm voice reads its meaning in your language. One language at a time, starting with the most spoken.',
        seeLangs: 'See all languages →',
        recEyebrow: 'Reciters', recH2: `${RECITER_COUNT} voices to choose from`,
        recLead: 'Mishary Alafasy, Abdur-Rahman As-Sudais, Saad Al-Ghamdi, Abdul Basit and more.', recLink: 'Meet the reciters →',
        learnEyebrow: 'Learn HuDa', learnH2: 'Up and listening in three steps', learnLink: 'Full guide with screenshots →',
        blogEyebrow: 'Blog', blogH2: 'Notes and news', allPosts: 'All posts →', draft: '21 Nov 2026',
        faqEyebrow: 'FAQ', faqH2: 'Questions people ask', allQuestions: 'All questions →', faqAyah: 'Hearts find rest in the remembrance of Allah.', faqAyahRef: 'Ar-Ra’d 13:28', faqAyahOpen: 'Open Ar-Ra’d 13:28',
        aboutEyebrow: 'About HuDa',
        aboutBody: 'HuDa brings reading, listening and understanding the Quran together — recitation, word-by-word highlighting and the meaning in your language, one verse at a time. Made by Sarfras (Sarf Pearl) & Afreen Parveen.',
        ourStory: 'Our story', keepFree: 'Help keep HuDa free',
        aboutWhy: [{ icon: 'book', h: 'Read', p: 'The Uthmani or IndoPak script, with Tajweed colours.' }, { icon: 'headphones', h: 'Listen', p: `${RECITER_COUNT} reciters; with ${WORD_SYNC_RECITER_COUNT} of them, every word lights up as it is recited.` }, { icon: 'translate', h: 'Understand', p: 'The meaning in 47 languages, read aloud after each ayah.' }], contactH2: 'Contact us', contactBody: 'Feedback, a mistake in a translation, or an idea — we read every message.', writeUs: 'Write to us →', contactWhy: [{ icon: 'translate', h: 'A mistake in a meaning', p: 'Tell us the Surah, ayah and language — we check it against the source.' }, { icon: 'globe', h: 'Your language', p: 'Ask for a meaning language, or a spoken meaning, you would like next.' }, { icon: 'bulb', h: 'An idea for HuDa', p: 'A feature, a reciter, or something that would help you read every day.' }],
        live: 'Live', wip: 'In progress', nextUp: 'Next', planned: 'Planned', audioOk: 'Audio ✓', soon: 'Soon'
      },
      ta: {
        eyebrow: 'இலவச குர்ஆன் ஆப் · இன்று இணையத்தில் · Android, iOS விரைவில்',
        h1a: 'குர்ஆனின் ஒவ்வொரு வார்த்தையையும் கேளுங்கள்', h1b: 'அதன் பொருளையும்', h1c: 'உங்கள் மொழியில்',
        heroLead: `${RECITER_COUNT} காரிகளின் ஓதுதலைக் கேளுங்கள்; அவர்களில் ${WORD_SYNC_RECITER_COUNT} பேருடன் வார்த்தைக்கு வார்த்தை பின்தொடருங்கள். 47 மொழிகளில் பொருளைப் படியுங்கள்; ஆறு மொழிகளில் அதைக் கேளுங்கள்.`,
        tagline: 'ஒவ்வொரு தருணத்திற்கும் வழிகாட்டுதல்',
        ctaListen: 'கேட்கத் தொடங்குங்கள் — இலவசம்', ctaApp: 'மொபைல் ஆப் · விரைவில்',
        langsAria: 'பொருள் மொழிகள்', moreLangsAria: 'மேலும் பொருள் மொழிகள்',
        meaning12: 'அனைத்துப்புகழும், அகிலங்கள் எல்லாவற்றையும் படைத்து வளர்த்துப் பரிபக்குவப்படுத்தும் (நாயனான) அல்லாஹ்வுக்கே ஆகும்.',
        playerLine: 'அல்-ஃபாத்திஹா · 1:2 · மிஷாரி அல்-அஃபாஸி',
        twoEyebrow: 'ஒரே HuDa, எல்லா இடத்திலும்', twoH2a: 'இன்றே உங்கள் browser-ல் திறங்கள்.', twoH2b: 'விரைவில் உங்கள் கைபேசியிலும்', twoH2c: '',
        availNow: 'இப்போது கிடைக்கும்', webTitle: 'HuDa வெப் குர்ஆன்',
        webBody: 'அழகிய காட்சிகளுடன் முழுத்திரை ஓதுதல், வார்த்தைக்கு வார்த்தை ஒளிர்வு, தஜ்வீத் நிறங்கள், அரபிக்கு அருகில் பொருள். நிறுவத் தேவையில்லை — விரும்பினால் முகப்புத் திரையில் சேர்க்கலாம்.',
        webLink: 'HuDa வெப் பற்றி →', prevOpen: 'HuDa வெப்பைத் திற', prevSoundOn: 'ஒலியை இயக்கு', prevSoundOff: 'ஒலியை நிறுத்து', prevPlay: 'இயக்கு', prevPause: 'இடைநிறுத்து',  prevNow: 'இப்போது ஓதப்படுகிறது', prevSurah: 'அர்-ரஹ்மான் · 55:1', prevMeaning: 'அளவற்ற அருளாளன்,', comingSoon: 'விரைவில்', appTitle: 'HuDa மொபைல் ஆப்',
        appBody: 'Android, iOS-க்கான தினசரி தொழுகைத் துணை — தொழுகை நேரம், தொழுகைக் கணக்கு, நினைவூட்டல்கள், கிப்லா, குர்ஆன். உங்கள் மின்னஞ்சலைத் தந்தால், வெளிவரும் நாளில் தெரிவிப்போம்.',
        emailLabel: 'வெளியீட்டுச் செய்திக்கான மின்னஞ்சல்', notify: 'வெளிவந்ததும் சொல்லுங்கள்',
        featEyebrow: 'உள்ளே என்ன இருக்கிறது', featH2a: 'கேட்பதற்கும்', featH2b: 'புரிந்துகொள்வதற்கும்',
        swipe: 'ஐந்தையும் பார்க்க நகர்த்துங்கள்', seeFeatures: 'எல்லா வசதிகளும் →',
        quranEyebrow: 'குர்ஆன் படிக்க', quranH2a: 'இங்கே படியுங்கள்.', quranH2b: 'HuDa-வில் கேளுங்கள்.',
        quranLead: 'அரபியுடன் அதன் பொருள், ஆயத் ஆயத்தாக.\nதமிழ், ஆங்கிலத்தில் குரலிலும், இன்னும் 45 மொழிகளில் எழுத்தாகவும்.', quranListen: 'எந்த ஆயத்திலும் "கேள்" அழுத்தினால் ஆப்பில் ஓதுதலைக் கேட்கலாம்.',
        prev: 'முந்தையது', next: 'அடுத்தது', allSurahs: 'அனைத்து 114 சூராக்கள் →',
        audioEyebrow: 'பொருள் ஒலி', audioH2a: 'ஒவ்வொரு ஆயத்துக்குப் பிறகும்,', audioH2b: 'அதன் பொருள் ஒலியாக',
        audioLead: 'காரி ஒரு ஆயத்தை ஓதி முடித்ததும், அமைதியான குரல் அதன் பொருளை உங்கள் மொழியில் வாசிக்கும். ஒரு நேரத்தில் ஒரு மொழி — அதிகம் பேசப்படும் மொழிகளில் தொடங்கி.',
        seeLangs: 'அனைத்து மொழிகளும் →',
        recEyebrow: 'காரிகள்', recH2: `தேர்ந்தெடுக்க ${RECITER_COUNT} குரல்கள்`,
        recLead: 'மிஷாரி அல்-அஃபாஸி, அப்துர்-ரஹ்மான் அஸ்-ஸுதைஸ், ஸஅத் அல்-ஃகாமிதி, அப்துல் பாஸித் மற்றும் பலர்.', recLink: 'காரிகளைப் பாருங்கள் →',
        learnEyebrow: 'HuDa கற்க', learnH2: 'மூன்று படிகளில் கேட்கத் தொடங்குங்கள்', learnLink: 'படங்களுடன் முழு வழிகாட்டி →',
        blogEyebrow: 'வலைப்பதிவு', blogH2: 'குறிப்புகளும் செய்திகளும்', allPosts: 'அனைத்து பதிவுகளும் →', draft: '21 நவம்பர் 2026',
        faqEyebrow: 'கேள்விகள்', faqH2: 'மக்கள் கேட்கும் கேள்விகள்', faqAyah: 'அல்லாஹ்வின் நினைவால் உள்ளங்கள் அமைதி பெறுகின்றன.', faqAyahRef: 'அர்-ரஃத் 13:28', faqAyahOpen: 'அர்-ரஃத் 13:28-ஐத் திற', allQuestions: 'அனைத்து கேள்விகளும் →',
        aboutEyebrow: 'HuDa பற்றி',
        aboutBody: 'குர்ஆனைப் படிப்பது, கேட்பது, புரிந்துகொள்வது — மூன்றையும் HuDa ஒன்றாகக் கொண்டுவருகிறது: ஓதுதல், வார்த்தைக்கு வார்த்தை ஒளிர்வு, உங்கள் மொழியில் பொருள் — ஒவ்வொரு ஆயத்தாக. உருவாக்கியவர்கள்: Sarfras (Sarf Pearl) & Afreen Parveen.',
        ourStory: 'எங்கள் கதை', keepFree: 'HuDa இலவசமாகத் தொடர உதவுங்கள்',
        aboutWhy: [{ icon: 'book', h: 'படியுங்கள்', p: 'Uthmani அல்லது IndoPak எழுத்தில், தஜ்வீத் நிறங்களுடன்.' }, { icon: 'headphones', h: 'கேளுங்கள்', p: `${RECITER_COUNT} காரிகள்; அவர்களில் ${WORD_SYNC_RECITER_COUNT} பேர் ஓதும்போது ஒவ்வொரு வார்த்தையும் ஒளிரும்.` }, { icon: 'translate', h: 'புரிந்துகொள்ளுங்கள்', p: '47 மொழிகளில் பொருள்; ஒவ்வொரு ஆயத்துக்குப் பின் அது வாசிக்கப்படும்.' }], contactH2: 'தொடர்பு கொள்ள', contactBody: 'கருத்து, மொழிபெயர்ப்பில் பிழை, அல்லது ஒரு யோசனை — ஒவ்வொரு செய்தியையும் படிக்கிறோம்.', writeUs: 'எங்களுக்கு எழுதுங்கள் →', contactWhy: [{ icon: 'translate', h: 'பொருளில் ஒரு பிழை', p: 'சூரா, ஆயத், மொழி மூன்றையும் சொல்லுங்கள் — மூலத்தோடு ஒப்பிட்டுப் பார்க்கிறோம்.' }, { icon: 'globe', h: 'உங்கள் மொழி', p: 'அடுத்து எந்த மொழியில் பொருள் அல்லது ஒலிப் பொருள் வேண்டும் என்று கேளுங்கள்.' }, { icon: 'bulb', h: 'HuDa-வுக்கு ஒரு யோசனை', p: 'ஒரு வசதி, ஒரு காரி, அல்லது தினமும் ஓத உதவும் ஏதாவது ஒன்று.' }],
        live: 'கிடைக்கிறது', wip: 'நடைபெறுகிறது', nextUp: 'அடுத்து', planned: 'திட்டத்தில்', audioOk: 'ஒலி ✓', soon: 'விரைவில்'
      }
    }[lang];
    var base = 'width:236px;height:' + (lang === 'ta' ? 252 : 240) + 'px;border-radius:24px;padding:22px;box-sizing:border-box;display:flex;flex-direction:column;box-shadow:0 24px 50px rgba(15,46,37,.16);border:1px solid rgba(255,255,255,.7);';
    var fan = [
      { href: '/features/word-by-word', en: ['Word by word', 'Each word lights up gold as it is recited.'], ta: ['வார்த்தைக்கு வார்த்தை', 'ஓதப்படும் ஒவ்வொரு வார்த்தையும் தங்க நிறத்தில் ஒளிரும்.'], icon: I.word, tint: '#d6ebe0', rot: -4, dy: 8 },
      { href: '/features/meaning-audio', en: ['Meaning, spoken', 'Hear the meaning after every ayah — ' + spokenLangsLine('en')], ta: ['பொருள் ஒலி', 'ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேளுங்கள் — ' + spokenLangsLine('ta')], icon: I.voice, tint: '#e8d19a', rot: 3, dy: -6 },
      { href: '/reciters', en: [`${RECITER_COUNT} reciters`, 'Switch voice any time; your choice is remembered.'], ta: [`${RECITER_COUNT} காரிகள்`, 'எப்போது வேண்டுமானாலும் குரலை மாற்றலாம்; உங்கள் தேர்வு நினைவில் இருக்கும்.'], icon: I.people, tint: '#f5f1e8', rot: -2, dy: 10 },
      { href: '/languages', en: ['47 languages', 'Read the meaning beside the Arabic in your language.'], ta: ['47 மொழிகள்', 'அரபிக்கு அருகில் உங்கள் மொழியில் பொருளைப் படியுங்கள்.'], icon: I.globe, tint: '#aed7c1', rot: 4, dy: -4 },
      { href: '/features/reading-mode', en: ['Reading mode', 'The whole Surah as a Mushaf page, the recited ayah lit.'], ta: ['வாசிப்பு முறை', 'முழு சூராவும் முஸ்ஹஃப் பக்கமாக, ஓதப்படும் ஆயத் ஒளிரும்.'], icon: I.book, tint: '#e9e2d3', rot: 3, dy: 6 }
    ].map(function (c) {
      var x = c[lang];
      return { href: c.href, title: x[0], body: x[1], icon: c.icon, style: base + 'text-decoration:none;background:' + c.tint + ';transform:rotate(' + c.rot + 'deg) translateY(' + c.dy + 'px);margin:0 -6px;--r:' + c.rot + 'deg;' };
    });
    // Each opens its own page (owner 2026-11-28), not the Features overview.
    var more = [
      { href: '/learn/tajweed-colours', en: ['Tajweed colours', 'Colour-coded rules on the Arabic, on or off.'], ta: ['தஜ்வீத் நிறங்கள்', 'அரபியில் நிறக் குறியீட்டு விதிகள் — வேண்டுமானால் on / off.'], icon: I.palette },
      { href: '/learn/prayer-times', en: ['Prayer times', 'For your location, with the next prayer up front.'], ta: ['தொழுகை நேரங்கள்', 'உங்கள் இடத்துக்கு ஏற்ப, அடுத்த தொழுகை முதலில்.'], icon: I.mosque },
      { href: '/learn/prayer-times', en: ['Reminders', 'A gentle daily nudge to read or listen.'], ta: ['நினைவூட்டல்கள்', 'படிக்க அல்லது கேட்க தினமும் ஒரு மென்மையான நினைவூட்டல்.'], icon: I.bell },
      { href: '/learn/bookmarks', en: ['Bookmarks', 'Pick up exactly where you stopped.'], ta: ['புத்தகக்குறிகள்', 'நிறுத்திய இடத்திலிருந்தே தொடருங்கள்.'], icon: I.bookmark },
      { href: '/learn/record-share', en: ['Record a verse', 'Make a short video of an ayah to share.'], ta: ['ஆயத்தைப் பதிவுசெய்', 'பகிர ஒரு ஆயத்தின் சிறிய வீடியோ உருவாக்குங்கள்.'], icon: I.video },
      { href: '/learn/record-share', en: ['Share any ayah', 'Send a link that opens right on that ayah.'], ta: ['எந்த ஆயத்தையும் பகிருங்கள்', 'அந்த ஆயத்திலேயே திறக்கும் link-ஐ அனுப்புங்கள்.'], icon: I.share }
    ].map(function (m) { return { href: m.href, title: m[lang][0], body: m[lang][1], icon: m.icon }; });
    var box = 'position:relative;flex:0 0 auto;width:min(280px,78vw);height:460px;border-radius:24px;overflow:hidden;display:flex;text-decoration:none;';
    var reads = [
      { en: 'Ayat al-Kursi', ta: 'ஆயத்துல் குர்ஸி', ar: 'آيَةُ ٱلْكُرْسِيِّ', metaEn: 'Al-Baqarah 2:255', metaTa: 'அல்-பகரா 2:255', img: M("/assets/images/surah/002-al-baqarah.webp?v=1"), href: '/ayah/ayat-al-kursi', s: 2, a: 255, to: 7, au: '2-255', rec: 'minshawi', st: [[0.12, 0], [1.2, 1], [2.88, 2], [3.88, 3], [4.84, 4], [5.4, 5], [6.5, 6]], mr: { en: [0, 14], ta: [0, 9] }, tx: 'ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ' },
      { en: 'Surah Al-Kahf', ta: 'சூரா அல்-கஹ்ஃப்', ar: 'ٱلْكَهْف', metaEn: 'Surah 18 · 110 ayat', metaTa: 'சூரா 18 · 110 ஆயத்துகள்', img: M("/assets/images/surah/018-al-kahf.webp?v=1"), href: '/surah/18/read', s: 18, a: 10, from: 6, au: '18-10', rec: 'abdulbaset', st: [[0, 0], [2.22, 1], [3.4, 2], [3.84, 3], [5.52, 4], [7.34, 5], [8.5, 6], [9.22, 7], [9.66, 8], [10.76, 9]], mr: { en: [10, 25], ta: [7, 22] }, tx: 'رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا' },
      { en: 'Surah Al-Mulk', ta: 'சூரா அல்-முல்க்', ar: 'ٱلْمُلْك', metaEn: 'Surah 67 · 30 ayat', metaTa: 'சூரா 67 · 30 ஆயத்துகள்', img: M("/assets/images/surah/067-al-mulk.webp?v=1"), href: '/surah/67/read', s: 67, a: 1, au: '67-1', rec: 'shuraim', st: [[0, 0], [1.0, 1], [1.52, 2], [2.34, 3], [3.02, 4], [3.56, 5], [4.08, 6], [4.56, 7], [5.58, 8]], tx: 'تَبَٰرَكَ ٱلَّذِى بِيَدِهِ ٱلْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ' },
      { en: 'Surah Ar-Rahman', ta: 'சூரா அர்-ரஹ்மான்', ar: 'ٱلرَّحْمَٰن', metaEn: 'Surah 55 · 78 ayat', metaTa: 'சூரா 55 · 78 ஆயத்துகள்', img: M("/assets/images/surah/055-ar-rahman.webp?v=1"), href: '/surah/55/read', s: 55, a: 60, au: '55-60', rec: 'shatri', st: [[0, 0], [0.38, 1], [2.26, 2], [3.4, 3], [4.1, 4]], tx: 'هَلْ جَزَآءُ ٱلْإِحْسَـٰنِ إِلَّا ٱلْإِحْسَـٰنُ' },
      { en: 'Surah Al-Fatihah', ta: 'சூரா அல்-ஃபாத்திஹா', ar: 'ٱلْفَاتِحَة', metaEn: 'Surah 1 · 7 ayat', metaTa: 'சூரா 1 · 7 ஆயத்துகள்', img: M("/assets/images/surah/001-al-fatihah.webp?v=1"), href: '/surah/1/read', s: 1, a: 5, au: '1-5', rec: 'dosari', st: [[0.08, 0], [0.9, 1], [1.52, 2], [2.48, 3]], tx: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
      { en: 'Surah Ya-Sin', ta: 'சூரா யாஸீன்', ar: 'يس', metaEn: 'Surah 36 · 83 ayat', metaTa: 'சூரா 36 · 83 ஆயத்துகள்', img: M("/assets/images/surah/036-ya-sin.webp?v=2"), href: '/surah/36/read', s: 36, a: 82, au: '36-82', rec: 'tunaiji', st: [[0.12, 0], [3.46, 1], [6.28, 2], [8.2, 3], [9.0, 4], [9.76, 5], [10.54, 6], [11.38, 7], [12.0, 8], [13.16, 9]], tx: 'إِنَّمَآ أَمْرُهُۥٓ إِذَآ أَرَادَ شَيْـًٔا أَن يَقُولَ لَهُۥ كُن فَيَكُونُ' },
      { en: 'Surah Yusuf', ta: 'சூரா யூசுஃப்', ar: 'يُوسُف', metaEn: 'Surah 12 · 111 ayat', metaTa: 'சூரா 12 · 111 ஆயத்துகள்', img: M("/assets/images/surah/012-yusuf.webp?v=1"), href: '/surah/12/read', s: 12, a: 92, au: '12-92', rec: 'hussary', st: [[0.14, 0], [1.06, 1], [1.74, 2], [3.2, 3], [4.82, 4], [8.58, 5], [9.74, 6], [11.04, 7], [13.34, 8], [14.24, 9], [15.54, 10]], tx: 'قَالَ لَا تَثْرِيبَ عَلَيْكُمُ ٱلْيَوْمَ يَغْفِرُ ٱللَّهُ لَكُمْ وَهُوَ أَرْحَمُ ٱلرَّٰحِمِينَ' },
      { en: 'Surah Maryam', ta: 'சூரா மர்யம்', ar: 'مَرْيَم', metaEn: 'Surah 19 · 98 ayat', metaTa: 'சூரா 19 · 98 ஆயத்துகள்', img: M("/assets/images/surah/019-maryam.webp?v=1"), href: '/surah/19/read', s: 19, a: 96, au: '19-96', rec: 'sudais', st: [[0.24, 0], [1.1, 1], [1.72, 2], [2.54, 3], [3.48, 4], [4.72, 5], [5.66, 6], [6.28, 7], [7.4, 8]], tx: 'إِنَّ ٱلَّذِينَ ءَامَنُواْ وَعَمِلُواْ ٱلصَّـٰلِحَـٰتِ سَيَجْعَلُ لَهُمُ ٱلرَّحْمَـٰنُ وُدًّا' }
    ].map(function (r) { return { title: ta ? r.ta : r.en, ar: r.ar, meta: r.s + ':' + r.a + ' · ' + RECITER_NAMES[r.rec][ta ? 1 : 0], img: r.img, href: r.href, box: box, au: '/home/audio/card-' + r.au + '.mp3', s: r.s, a: r.a, from: r.from || 0, to: r.to, st: r.st, tx: r.tx, mr: r.mr, clip: resolveSurahClip(r.s, r.a) }; });
    var audio = [
      { en: 'Tamil', ta: 'தமிழ்', lang: 'ta', on: 'live' },
      { en: 'English', ta: 'ஆங்கிலம்', lang: 'en', on: 'live' },
      { en: 'Hindi · हिन्दी', ta: 'ஹிந்தி · हिन्दी', lang: 'hi', on: 'live' },
      { en: 'Urdu · اردو', ta: 'உருது · اردو', lang: 'ur', on: 'live' },
      { en: 'Bengali · বাংলা', ta: 'வங்காளம் · বাংলা', lang: 'bn', on: 'live' },
      { en: 'Bahasa Indonesia', ta: 'இந்தோனேசியம்', lang: 'id', on: 'live' }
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
          ? 'flex:none;font-size:11px;font-weight:600;letter-spacing:.3px;padding:3px 8px;border-radius:999px;background:#1a5140;color:#fff'
          : 'flex:none;font-size:11px;font-weight:600;letter-spacing:.3px;padding:2px 7px;border-radius:999px;border:1px solid #c69749;color:#a97c33')
        : 'display:none';
      c.en = ta ? c.subTa : c.subEn;
      var dir = side === 'left' ? 1 : -1;
      c.vars = '--fx:' + (dir * (150 + i * 24)) + 'px;--fy:' + ((1 - i) * 78) + 'px;--fr:' + (-tilt[side][i]) + 'deg;'
        + '--d:' + (0.35 + i * 0.13 + (side === 'right' ? 0.06 : 0)).toFixed(2) + 's;'
        + '--px:' + (-dir * (16 + i * 12)) + 'px;--py:' + ((i - 1) * 34 - 24) + 'px;--pr:' + (-dir * 4) + 'deg';
      c.enStyle = 'font-size:11px;letter-spacing:.4px;color:' + (dark ? '#0f2e25' : '#5a625e');
      return c;
    };
    var chipsLeft = [
      { native: 'தமிழ்', subEn: 'Tamil · meaning audio', subTa: 'தமிழ் · பொருள் ஒலி', lang: 'ta', font: "var(--font-site-tamil),sans-serif", kind: 'live' },
      { native: 'हिन्दी', subEn: 'Hindi · meaning audio', subTa: 'ஹிந்தி · பொருள் ஒலி', lang: 'hi', font: "var(--font-devanagari),sans-serif", kind: 'live' },
      { native: 'اردو', subEn: 'Urdu · meaning audio', subTa: 'உருது · பொருள் ஒலி', lang: 'ur', font: "var(--font-urdu),serif", kind: 'live' }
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
      // The hero tagline in the same accent font as "and its meaning" (owner, 2026-11-22).
      taglineFont: ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;font-style:normal" : "font-family:var(--font-site-accent),serif;font-style:italic",
      accentGold: ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;" + 'font-style:normal;color:#a97c33' : accent('#a97c33'),
      accentLightGold: ta ? "font-family:var(--font-site-tamil-accent),var(--font-site-tamil),sans-serif;" + 'font-style:normal;color:#e8d19a' : accent('#e8d19a'),
      chipsLeft: chipsLeft, chipsRight: chipsRight,
      noop: function (e) { if (e && e.preventDefault) e.preventDefault(); },
      facts: [
        { n: '114', label: ta ? 'சூராக்கள்' : 'Surahs', href: '/quran' },
        { n: '30', label: ta ? 'ஜுஸ்உ' : 'Juz', href: '/quran?tab=juz' },
        { n: `${RECITER_COUNT}`, label: ta ? 'காரிகள்' : 'Reciters', href: '/reciters' },
        { n: '47', label: ta ? 'பொருள் மொழிகள்' : 'Meaning languages', href: '/languages' },
        { n: '6', label: ta ? 'பொருள் ஒலி மொழிகள், மேலும் வரும்' : 'Spoken meanings, more coming', href: '/features/meaning-audio' }
      ],
      appPoints: ta ? ['தொழுகை நேரங்கள், அதான் நினைவூட்டல்', 'கிப்லா திசை, தொழுகைப் பதிவு', 'அதே குர்ஆன் — ஓதுதல், பொருள், காட்சிகள்', 'விடுபட்ட தொழுகைகளுக்கு களா கணக்கு', 'தஸ்பீஹ் எண்ணி', 'குர்ஆன் மனனப் பயிற்சி (ஹிஃப்ழ்)', 'நூரானி காயிதா பாடநெறி', 'இகாமத் நினைவூட்டல், தொழுகை நாட்காட்டி', 'அடுத்த தொழுகைக்கு நேரடி countdown (தஹஜ்ஜுத் உட்பட)', 'ஹிஜ்ரி தேதி, நோன்பு நாட்கள், ஸஹர் countdown', 'ஹஜ், உம்ரா பதிவு', 'இணையம் இல்லாமலும் வேலை செய்யும்'] : ['Prayer times with Adhan reminders', 'Qibla direction and a prayer tracker', 'The same Quran — recitation, meaning, scenes', 'Qada count for missed prayers', 'Tasbih counter', 'Quran memorisation (Hifz) practice', 'Noorani Qaida course', 'Iqamah reminders and a prayer calendar', 'Live countdown to the next prayer, Tahajjud too', 'Hijri date, fasting days and a Sahar countdown', 'Hajj and Umrah tracking', 'Works offline too'],
      webPoints: ta ? ['கைபேசி, டேப்லெட், கணினி — எல்லாவற்றிலும் வேலை செய்யும்', 'browser-இலிருந்தே ஆப்பாக நிறுவலாம்', 'புத்தகக்குறிகள், நினைவூட்டல்கள், தொழுகை நேரங்கள்'] : ['Works on phone, tablet and computer', 'Install as an app from the browser', 'Bookmarks, reminders and prayer times'],
      fan: fan, more: more, reads: reads, audio: audio,
      // Each chip opens its own reading page (owner 2026-11-28), like the cards above.
      chips: [
        { label: ta ? 'அல்-வாகிஆ' : 'Al-Waqi’ah', href: '/surah/56/read' },
        { label: ta ? 'அல்-இக்லாஸ்' : 'Al-Ikhlas', href: '/surah/112/read' },
        { label: ta ? 'அல்-ஃபலக்' : 'Al-Falaq', href: '/surah/113/read' },
        { label: ta ? 'அந்-நாஸ்' : 'An-Nas', href: '/surah/114/read' },
        { label: ta ? 'அல்-பகராவின் கடைசி 2 ஆயத்துகள்' : 'Last 2 ayat of Al-Baqarah', href: '/ayah/last-two-ayat-of-al-baqarah' },
        { label: ta ? 'யூனுஸ் நபியின் துஆ' : 'Dua of Yunus', href: '/ayah/dua-of-yunus' },
        { label: ta ? 'ஜுஸ்உ அம்ம' : 'Juz ‘Amma', href: '/juz/30/read' }
      ],
      reciters: [
        { name: 'Mishary Alafasy', img: M("/assets/images/reciters/alafasy.jpg") },
        { name: 'Abdur-Rahman As-Sudais', img: M("/assets/images/reciters/sudais.jpg") },
        { name: 'Saad Al-Ghamdi', img: M("/assets/images/reciters/ghamdi.jpg") },
        { name: 'Abdul Basit', img: M("/assets/images/reciters/abdulbaset.jpg") }
      ],
      steps: ta ? [
        { n: '1', title: 'சூராவைத் தேர்ந்தெடுங்கள்', body: 'பட்டியலைத் திறந்து பெயர் அல்லது எண்ணால் தேடுங்கள், அல்லது ஒரு ஜுஸ்உக்குச் செல்லுங்கள்.' },
        { n: '2', title: 'குரலையும் மொழியையும் தேர்ந்தெடுங்கள்', body: 'புதிய குரலுக்கு காரியின் படத்தைத் தொடுங்கள்; பொருள் மொழிக்கு 文A பொத்தானைத் தொடுங்கள்.' },
        { n: '3', title: 'பொருள் ஒலியை on செய்யுங்கள்', body: 'மொழிபெயர்ப்பில் "பொருளை வாசித்துக் காட்டு"-ஐ on செய்தால், ஒவ்வொரு ஆயத்துக்குப் பிறகும் பொருளைக் கேட்கலாம்.' }
      ] : [
        { n: '1', title: 'Pick a Surah', body: 'Open the list, search by name or number, or jump to a Juz.' },
        { n: '2', title: 'Choose voice & language', body: 'Tap the reciter photo for a new voice; the 文A button for the meaning language.' },
        { n: '3', title: 'Turn on meaning audio', body: 'In Translation, switch on “Read the meaning aloud” to hear the meaning after each ayah.' }
      ],
      posts: ta ? [
        { tag: 'வழிகாட்டி', title: 'HuDa-வின் பொருள் ஒலி எப்படி வேலை செய்கிறது', img: M("/assets/images/surah/001-al-fatihah.webp?v=1"), slug: 'how-meaning-audio-works' },
        { tag: 'குர்ஆன்', title: 'ஆயத்துல் குர்ஸி — தமிழ், ஆங்கிலப் பொருளுடன்', img: M("/assets/images/surah/002-al-baqarah.webp?v=1"), slug: 'ayat-al-kursi-meaning' },
        { tag: 'செய்தி', title: 'ஹிந்தி பொருள் ஒலி விரைவில், இன் ஷா அல்லாஹ்', img: M("/assets/images/surah/055-ar-rahman.webp?v=1"), slug: 'hindi-meaning-audio' }
      ] : [
        { tag: 'Guide', title: 'How HuDa’s meaning audio works', img: M("/assets/images/surah/001-al-fatihah.webp?v=1"), slug: 'how-meaning-audio-works' },
        { tag: 'Quran', title: 'Ayat al-Kursi with Tamil and English meaning', img: M("/assets/images/surah/002-al-baqarah.webp?v=1"), slug: 'ayat-al-kursi-meaning' },
        { tag: 'News', title: 'Hindi meaning audio is on its way, in shā’ Allāh', img: M("/assets/images/surah/055-ar-rahman.webp?v=1"), slug: 'hindi-meaning-audio' }
      ],
      faq: ta ? [
        { q: 'HuDa இலவசமா?', a: 'ஆம். பணம் செலுத்தாமலே படிக்கலாம், கேட்கலாம். உதவ விரும்பினால், HuDa-வை ஆதரிக்க ஒரு விருப்ப வழி உண்டு.' },
        { q: 'எந்த மொழிகளில் பொருளைப் படிக்கலாம்?', a: 'தமிழ், ஆங்கிலம், ஹிந்தி, உருது, மலையாளம், வங்காளம், இந்தோனேசியம், சீனம் உட்பட 47 மொழிகள். பொருள் ஒலி இப்போது தமிழ், ஆங்கிலம், ஹிந்தி, உருது, வங்காளம், இந்தோனேசியம் ஆகிய ஆறு மொழிகளில்.' },
        { q: 'Android, iOS ஆப் எப்போது வரும்?', a: 'விரைவில், இன் ஷா அல்லாஹ். மொபைல் ஆப் பகுதியில் உங்கள் மின்னஞ்சலைத் தந்தால், வெளிவரும் நாளில் தெரிவிப்போம்.' },
        { q: 'இன்றே என் போனில் HuDa-வை வைக்க முடியுமா?', a: 'ஆம். உலாவியில் HuDa Web-ஐத் திறந்து “Add to Home Screen” (iPhone) அல்லது “Install app” (Android, Chrome) என்பதைத் தேர்ந்தெடுங்கள். ஒரு ஆப் போலவே முழுத் திரையில் திறக்கும்.' },
        { q: 'ஒலி இல்லாமல் படிக்க மட்டும் முடியுமா?', a: 'ஆம். ஒவ்வொரு சூராவுக்கும் அரபியும் பொருளும் உள்ள வாசிப்புப் பக்கம் உண்டு. கேட்க விரும்பும்போது எந்த ஆயத்திலும் "கேள்" அழுத்துங்கள்.' },
        { q: 'ஓதுபவரை நானே தேர்ந்தெடுக்கலாமா?', a: `ஆம். ${RECITER_COUNT} காரிகளில் யாருடைய குரலை வேண்டுமானாலும் எப்போது வேண்டுமானாலும் தேர்ந்தெடுக்கலாம்; உங்கள் தேர்வு நினைவில் இருக்கும்.` },
        { q: 'IndoPak எழுத்தில் படிக்க முடியுமா?', a: 'ஆம். வாசிப்புப் பக்கத்தில் Uthmani (தஜ்வீத் நிறங்களுடன்) அல்லது IndoPak எழுத்தைத் தேர்ந்தெடுக்கலாம்; தேர்வு எல்லா இடத்திலும் பொருந்தும்.' }
      ] : [
        { q: 'Is HuDa free?', a: 'Yes. You can read and listen without paying. If you want to help, there is an optional way to support HuDa.' },
        { q: 'Which languages can I read the meaning in?', a: '47 languages, including Tamil, English, Hindi, Urdu, Malayalam, Bengali, Indonesian and Chinese. The spoken meaning is in Tamil, English, Hindi, Urdu, Bengali and Indonesian now.' },
        { q: 'When are the Android and iOS apps coming?', a: 'Soon, in shā’ Allāh. Leave your email in the Mobile app section and we will write to you on launch day.' },
        { q: 'Can I put HuDa on my phone today?', a: 'Yes. Open HuDa Web in your browser and choose “Add to Home Screen” (iPhone) or “Install app” (Android, Chrome). It opens full screen, like an app.' },
        { q: 'Can I just read, without audio?', a: 'Yes. Every Surah has a reading page with the Arabic and its meaning. Tap “Listen” on any ayah when you want to hear it.' },
        { q: 'Can I choose the reciter?', a: `Yes. Pick any of ${RECITER_COUNT} reciters at any time; HuDa remembers your choice.` },
        { q: 'Can I read in the IndoPak script?', a: 'Yes. Switch between Uthmani (with Tajweed colours) and IndoPak on the reading page; the choice applies everywhere.' }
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
    <p className="eyebrow" style={css("color:#e8d19a;font-weight:500;letter-spacing:clamp(1px,calc(1.2vw - 4px),3px);font-size:clamp(11px,1.2vw,12px)")}>{v.t.eyebrow}</p>
    <h1 style={css(v.heroH1)}>
      {v.t.h1a}
      <span style={css(v.heroAccent)}>{v.t.h1b}</span>
      {v.t.h1c}
    </h1>
    <p style={css("margin:24px auto 0;max-width:640px;font-size:clamp(15px,1.6vw,18px);line-height:1.6;color:#e9e2d3")}>{v.t.heroLead}</p>
    <p style={css("margin:12px auto 0;font-size:clamp(17px,1.9vw,21px);color:#e8d19a;" + v.taglineFont)}>{v.t.tagline}</p>
    <div style={css("display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:32px")}>
      <a href="/web-quran" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:#d9b871;color:#0f2e25;text-decoration:none;font-weight:600;padding:15px 26px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z"></path></svg>
        {v.t.ctaListen}</a>
      <a href="/mobile-app" style={css("display:inline-flex;align-items:center;justify-content:center;gap:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.28);color:#fbf9f4;text-decoration:none;font-weight:500;padding:15px 24px;border-radius:999px;font-size:16px;min-height:52px;box-sizing:border-box")}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z"></path></svg>
        {v.t.ctaApp}</a>
    </div>
  </div>

  {/* App preview with language cards */}
  <div className="wrap" style={css("position:relative;padding-bottom:110px")}>
   <div className="preview-row">
    <ul className="chipcol" aria-label={v.t.langsAria} style={css("align-items:flex-end")}>
      {(v.chipsLeft || []).map((c: any, $index: number) => (<Fragment key={$index}>
        <li style={css(c.box + c.vars)}>
         <span className="chip-par"><span className="chip-in">
          <span className="deck-back" aria-hidden="true" style={css(c.back2)}>{c.peek2}</span>
          <span className="deck-back" aria-hidden="true" style={css(c.back1)}>{c.peek1}</span>
          <span className="chip-face" style={css(c.face)}>
            <span style={css("display:flex;align-items:center;justify-content:space-between;gap:8px")}>
              <span lang={c.lang} style={css(c.nativeStyle)}>{c.native}</span>
              <span style={css(c.badgeStyle)}>{c.badge}</span>
            </span>
            <span style={css(c.enStyle)}>{c.en}</span>
          </span>
         </span></span>
        </li>
      </Fragment>))}
    </ul>

    {/* Browser frame: the player, as in the app */}
    <div className="frame" style={css("position:relative;flex:0 1 760px;min-width:0;border-radius:22px;overflow:hidden;border:1px solid rgba(255,255,255,.18);box-shadow:0 40px 90px rgba(0,0,0,.55);background:#0f2e25")}>
      {/* The browser bar sits over the scene, which runs top to bottom (owner 2026-11-25). */}
      <div style={css("position:absolute;top:0;left:0;right:0;z-index:2;display:flex;align-items:center;gap:8px;padding:12px 16px;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,0))")}>
        <span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span><span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span><span style={css("width:10px;height:10px;border-radius:50%;background:#e9e2d3;opacity:.35")}></span>
        <span style={css("margin-left:12px;font-size:12px;color:#d8cdb8;background:rgba(255,255,255,.08);padding:5px 14px;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0")}>hudaguidance.com/surah/1</span>
      </div>
      <HeroStage lang={v.lang === "ta" ? "ta" : "en"} t={{ meaning: v.t.meaning12, line: v.t.playerLine, play: v.t.prevPlay, pause: v.t.prevPause, soundOn: v.t.prevSoundOn, soundOff: v.t.prevSoundOff }} />
    </div>

    <ul className="chipcol" aria-label={v.t.moreLangsAria} style={css("align-items:flex-start")}>
      {(v.chipsRight || []).map((c: any, $index: number) => (<Fragment key={$index}>
        <li style={css(c.box + c.vars)}>
         <span className="chip-par"><span className="chip-in">
          <span className="deck-back" aria-hidden="true" style={css(c.back2)}>{c.peek2}</span>
          <span className="deck-back" aria-hidden="true" style={css(c.back1)}>{c.peek1}</span>
          {/* "+42 more" opens the full language list (owner 2026-11-28). */}
          {c.kind === 'more' ? (
            <a className="chip-face" href="/languages" aria-label={c.native + ' ' + c.en} style={css(c.face + "text-decoration:none;cursor:pointer")}>
              <span lang={c.lang} style={css(c.nativeStyle)}>{c.native}</span>
              <span style={css(c.enStyle)}>{c.en}</span>
            </a>
          ) : (
            <span className="chip-face" style={css(c.face)}>
              <span style={css("display:flex;align-items:center;justify-content:space-between;gap:8px")}>
                <span lang={c.lang} style={css(c.nativeStyle)}>{c.native}</span>
                <span style={css(c.badgeStyle)}>{c.badge}</span>
              </span>
              <span style={css(c.enStyle)}>{c.en}</span>
            </span>
          )}
         </span></span>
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
  <div className="two-col apps-row" style={css("margin-top:44px")}>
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
     <WebPreview lang={v.lang === "ta" ? "ta" : "en"} t={{ open: v.t.prevOpen, now: v.t.prevNow, surah: v.t.prevSurah, meaning: v.t.prevMeaning, soundOn: v.t.prevSoundOn, soundOff: v.t.prevSoundOff, play: v.t.prevPlay, pause: v.t.prevPause }} />
     </div>
    </article>
    <article className="card-pad appcard" style={css("flex:1 1 0;min-width:0;background:#ffffff;border:1px solid #e9e2d3;border-radius:26px;padding:36px;display:flex;flex-direction:column")}>
      <span style={css("align-self:flex-start;display:inline-flex;align-items:center;gap:7px;background:#f5f1e8;color:#a97c33;font-size:13px;font-weight:600;padding:7px 14px;border-radius:999px")}><SiteIcon name="clock" size={17} />{v.t.comingSoon}</span>
      <h3 style={css("margin:18px 0 8px;font-size:28px;font-weight:600;color:#0f2e25")}>{v.t.appTitle}</h3>
      <p className="app-body" style={css("margin:0;font-size:15px;line-height:1.7;color:#5a625e;max-width:440px")}>{v.t.appBody}</p>
      <ul className="app-points" style={css("margin:20px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px;font-size:14px;color:#0f2e25")}>
        {(v.appPoints || []).map((p: any, $index: number) => (<Fragment key={$index}>
          <li style={css("display:flex;gap:10px;align-items:center")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a97c33" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={css("flex:none")}><path d="M5 14L8.5 17.5L19 6.5"></path></svg>{p}</li>
        </Fragment>))}
      </ul>
      <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:22px")}>
        <span style={css("display:inline-flex;align-items:center;gap:10px;border:1px solid #d8cdb8;border-radius:14px;padding:10px 16px;color:#5a625e;min-height:46px;box-sizing:border-box")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17.9405 12.4311C17.7073 13.3831 16.4665 14.0669 13.9848 15.4344C11.2857 16.9217 9.93612 17.6654 8.84297 17.3789C8.47274 17.2819 8.13174 17.1112 7.84541 16.8797C7 16.1963 7 14.7773 7 11.9394C7 9.10157 7 7.68264 7.84541 6.99915C8.13174 6.76766 8.47274 6.59704 8.84297 6.5C9.93612 6.21349 11.2857 6.95715 13.9848 8.44448C16.4665 9.81199 17.7073 10.4957 17.9405 11.4478C18.0198 11.7717 18.0198 12.1072 17.9405 12.4311Z M8 17L16 9.61432M8 7L16 14.3857 M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z"></path></svg>
          <span style={css("font-size:13px;line-height:1.25")}>Google Play<br /><b style={css("font-weight:600")}>{v.t.comingSoon}</b></span></span>
        <span style={css("display:inline-flex;align-items:center;gap:10px;border:1px solid #d8cdb8;border-radius:14px;padding:10px 16px;color:#5a625e;min-height:46px;box-sizing:border-box")}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13.5 2H10.5C8.14298 2 6.96447 2 6.23223 2.73223C5.5 3.46447 5.5 4.64298 5.5 7V17C5.5 19.357 5.5 20.5355 6.23223 21.2678C6.96447 22 8.14298 22 10.5 22H13.5C15.857 22 17.0355 22 17.7678 21.2678C18.5 20.5355 18.5 19.357 18.5 17V7C18.5 4.64298 18.5 3.46447 17.7678 2.73223C17.0355 2 15.857 2 13.5 2Z M12.125 19H12M12.25 19C12.25 19.1381 12.1381 19.25 12 19.25C11.8619 19.25 11.75 19.1381 11.75 19C11.75 18.8619 11.8619 18.75 12 18.75C12.1381 18.75 12.25 18.8619 12.25 19Z"></path></svg>
          <span style={css("font-size:13px;line-height:1.25")}>App Store<br /><b style={css("font-weight:600")}>{v.t.comingSoon}</b></span></span>
      </div>
      <form className="app-form" style={css("margin-top:auto;padding-top:24px;display:flex;gap:10px;flex-wrap:wrap")} onSubmit={submitLaunchNotify}>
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
    <div className="fanrow" data-deal="fan">
      {(v.fan || []).map((c: any, $index: number) => (<Fragment key={$index}>
        <a className="fan" href={c.href} style={css(c.style)}>
          <span style={css("display:flex;align-items:center;justify-content:space-between;gap:12px")}>
            <span style={css("width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:rgba(255,255,255,.65);color:#0f2e25")}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={c.icon}></path></svg>
            </span>
            <span aria-hidden="true" style={css("width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.7);color:#1a5140")}>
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
    <div className="g3" data-deal="rise" style={css("gap:14px;margin-top:clamp(56px,7vw,96px)")}>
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
    <div style={css("flex:1 1 320px;min-width:0;max-width:720px")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.quranEyebrow}</p>
      <h2 className="h2">{v.t.quranH2a} <span style={css(v.accentGold)}>{v.t.quranH2b}</span></h2>
      <p style={css("margin:14px 0 0;font-size:16px;line-height:1.7;color:#5a625e;white-space:pre-line")}>{v.t.quranLead}<br />{v.t.quranListen}</p>
    </div>
    <div style={css("display:flex;align-items:center;gap:10px;flex-wrap:wrap")}>
      <MeaningLangPill lang={v.lang === "ta" ? "ta" : "en"} />
      <SlideArrows prev={v.t.prev} next={v.t.next} />
    </div>
  </div>
  <SurahSlider lang={v.lang === "ta" ? "ta" : "en"} reads={v.reads || []} t={{ soundOn: v.t.prevSoundOn, soundOff: v.t.prevSoundOff }} />
  <div style={css("display:flex;gap:10px;flex-wrap:wrap;margin-top:20px")}>
    {(v.chips || []).map((c: any, $index: number) => (<Fragment key={$index}>
      <a href={c.href} style={css("text-decoration:none;border:1px solid #d8cdb8;background:#fff;color:#0f2e25;padding:10px 16px;border-radius:999px;font-size:14px;font-weight:500;min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center")}>{c.label}</a>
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
    <div className="faq-left" style={css("flex:0 0 340px;min-width:0;display:flex;flex-direction:column")}>
      <p className="eyebrow" style={css("color:#1f664c")}>{v.t.faqEyebrow}</p>
      <h2 className="h2">{v.t.faqH2}</h2>
      <a href="/faq" style={css("display:inline-flex;margin-top:12px;font-weight:600;min-height:44px;align-items:center")}>{v.t.allQuestions}</a>
      {/* Fills the space under the heading, down to the last question: one calm ayah, recited. */}
      <FaqAyah lang={v.lang === "ta" ? "ta" : "en"} t={{ meaning: v.t.faqAyah, ref: v.t.faqAyahRef, open: v.t.faqAyahOpen, soundOn: v.t.prevSoundOn, soundOff: v.t.prevSoundOff }} />
    </div>
    <div style={css("flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:10px")}>
      <FaqOneOpen items={v.faq || []} />
    </div>
  </div>
</section>

{/* ============ ABOUT + CONTACT ============ */}
<section id="contact" className="wrap" style={css("padding-top:clamp(64px,8vw,100px);padding-bottom:clamp(64px,8vw,100px)")}>
  <div className="two-col">
    <div className="card-pad" style={css("flex:1 1 0;min-width:0;background:#f5f1e8;border-radius:26px;padding:40px;display:flex;flex-direction:column")}>
      <p className="eyebrow" style={css("color:#a97c33")}>{v.t.aboutEyebrow}</p>
      <h2 style={css("margin:10px 0 0;font-size:clamp(26px,3vw,32px);line-height:1.2;font-weight:600;color:#0f2e25")}>{v.t.tagline}</h2>
      <p style={css("margin:14px 0 0;font-size:15px;line-height:1.7;color:#5a625e")}>{v.t.aboutBody}</p>
      {/* What HuDa does, in three lines: fills the card to the Contact card's height. */}
      <ul style={css("list-style:none;margin:22px 0 0;padding:0;display:flex;flex-direction:column;gap:14px")}>
        {(v.t.aboutWhy || []).map((w: any, $index: number) => (<Fragment key={$index}>
          <li style={css("display:flex;gap:12px;align-items:flex-start")}>
            <span aria-hidden="true" style={css("flex:none;display:inline-grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#fbf9f4;color:#a97c33")}><SiteIcon name={w.icon} size={18} /></span>
            <span style={css("display:flex;flex-direction:column;gap:2px;min-width:0")}>
              <span style={css("font-weight:600;font-size:15px;color:#0f2e25")}>{w.h}</span>
              <span style={css("font-size:13.5px;line-height:1.55;color:#5a625e")}>{w.p}</span>
            </span>
          </li>
        </Fragment>))}
      </ul>
      <div style={css("display:flex;gap:12px;flex-wrap:wrap;margin-top:auto;padding-top:24px")}>
        <a href="/about" style={css("text-decoration:none;background:#1a5140;color:#fff;font-weight:600;padding:12px 20px;border-radius:999px;font-size:14px;min-height:46px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.ourStory}</a>
        <a href="/support" style={css("text-decoration:none;border:1px solid #c69749;color:#a97c33;font-weight:600;padding:12px 20px;border-radius:999px;font-size:14px;min-height:46px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.keepFree}</a>
      </div>
    </div>
    <div className="card-pad" style={css("flex:1 1 0;min-width:0;background:#fff;border:1px solid #e9e2d3;border-radius:26px;padding:40px;display:flex;flex-direction:column;gap:12px")}>
      <h2 style={css("margin:0;font-size:clamp(26px,3vw,32px);font-weight:600;color:#0f2e25")}>{v.t.contactH2}</h2>
      <p style={css("margin:0;font-size:15px;line-height:1.65;color:#5a625e")}>{v.t.contactBody}</p>
      <a href="mailto:huda.sarf@gmail.com" style={css("font-weight:600;font-size:16px;word-break:break-all")}>huda.sarf@gmail.com</a>
      <ul style={css("list-style:none;margin:10px 0 24px;padding:0;display:flex;flex-direction:column;gap:14px")}>
        {(v.t.contactWhy || []).map((w: any, $index: number) => (<Fragment key={$index}>
          <li style={css("display:flex;gap:12px;align-items:flex-start")}>
            <span aria-hidden="true" style={css("flex:none;display:inline-grid;place-items:center;width:36px;height:36px;border-radius:12px;background:#eef6f1;color:#1a5140")}><SiteIcon name={w.icon} size={18} /></span>
            <span style={css("display:flex;flex-direction:column;gap:2px;min-width:0")}>
              <span style={css("font-weight:600;font-size:15px;color:#0f2e25")}>{w.h}</span>
              <span style={css("font-size:13.5px;line-height:1.55;color:#5a625e")}>{w.p}</span>
            </span>
          </li>
        </Fragment>))}
      </ul>
      <a href="/contact" style={css("align-self:flex-start;margin-top:auto;text-decoration:none;background:#1a5140;color:#fff;font-weight:600;padding:12px 20px;border-radius:999px;font-size:14px;min-height:46px;box-sizing:border-box;display:inline-flex;align-items:center")}>{v.t.writeUs}</a>
    </div>
  </div>
</section>



</div>
    </div>
  );
}
