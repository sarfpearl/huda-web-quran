"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { landscapeQuery } from "@/lib/landscape";
import { alongLine, followScroll, stopFollow } from "@/lib/followScroll";
import { edgeFade, samePx } from "@/lib/fit-pane";
import { isSajdah, isSajdahWord } from "@/lib/data/sajdah";
import { PrayerRugIcon } from "@/components/ui/Icon";
import { fitWaqfWords, onFontsLoaded, waqfProps } from "@/lib/waqf";
import { isRtl, t, useUiLang, word, type UiLang } from "@/lib/uiLang";
import {
  getEffectiveWords,
  getVoiceProgressInSegment,
  toArabicNumerals,
  type AyahVerse,
  type QuranWordTiming,
  type RecitationSegment,
} from "@/lib/data/quranVerses";
import {
  fetchIstiadhahWords,
  fetchSurahGlyphs,
  fetchSurahWords,
  glyphFontsFor,
  glyphInkPadding,
  glyphStyle,
  loadPageFont,
  pageFontReady,
  type GlyphVerse,
  type QuranScript,
} from "@/lib/data/quranGlyphs";
import { surahNameMeaning, surahNameTranslit, translationInfo, useExtraMeaning, type MeaningTarget, type TranslationLang } from "@/lib/data/translations";
import { SURAH_PRELUDE_TIMINGS } from "@/lib/data/surahPreludeTimings";
import { isMeaningLang, type MeaningVoice } from "@/lib/data/meaningAudio";
import { getActiveMeaningWordIndex, useMeaningTimings } from "@/lib/data/meaningTimings";
import { TOUR_STATE_EVENT } from "@/lib/tour/steps";

interface CenterVerseDisplayProps {
  currentVerse: AyahVerse | null;
  currentSegment?: RecitationSegment | null;
  currentTime?: number;
  isPlaying?: boolean;
  language?: UiLang;
  /** The ayah-meaning language (any of TRANSLATIONS); defaults to `language`. */
  translationLang?: TranslationLang;
  showTranslation?: boolean;
  activeWordIndex?: number;
  hasWordTiming?: boolean;
  /** Whether the selected reciter supports word-level voice sync. When false
   *  (Verse Sync reciters), the verse text and translation are hidden entirely,
   *  since the voice and on-screen letters do not line up word-for-word. */
  reciterWordSync?: boolean;
  /** When a 30 Juz track is playing, hide center verses to focus purely on the 8K artwork */
  isJuz?: boolean;
  /** Before the first play, greet the visitor instead of showing the ayah. */
  showGreeting?: boolean;
  /** Tap a word to jump the recitation to it (word-timed reciters only). */
  onSeekToWord?: (index: number, word: QuranWordTiming) => void;
  /** Tajweed mode: draw each word as its Mushaf Tajweed colour-font glyph. */
  tajweed?: boolean;
  /** Mushaf script: IndoPak is drawn as text (no page fonts, no Tajweed). */
  script?: QuranScript;
  /** The meaning is being read aloud: it lights up in gold. */
  meaningSpeaking?: boolean;
  /** Meaning audio is on: each ayah's meaning will be read aloud after it. */
  meaningOn?: boolean;
  /** Tap a meaning word → its ayah's meaning read from there ("2:255", s). */
  onSeekToMeaningWord?: (key: string, offset: number) => void;
  /** Active meaning voice (always Cruz since REQ-005). */
  meaningVoice?: MeaningVoice;
  /** Audio clock for the meaning clip (seconds). */
  meaningCurrentTime?: number;
}


/** Live match of a media query (false on the server and before mount). */
function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** UI languages in Latin script: the greeting keeps the serif face on phones. */
const LATIN_UI: readonly UiLang[] = ["en", "id", "tr", "fr", "ms"];

function Greeting({ language, style, tagline = true }: { language: UiLang; style: React.CSSProperties; tagline?: boolean }) {
  const face = LATIN_UI.includes(language) ? "font-serif sm:font-sans" : "font-sans";
  const dir = isRtl(language) ? "rtl" : undefined;
  // Fit: shrink the whole greeting to the room between the header and the
  // player (short landscape phones, tall players); hide it when there is
  // effectively none.
  const stageRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const body = bodyRef.current;
    if (!stage || !body) return;
    const fit = () => {
      const cs = getComputedStyle(stage);
      const room = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const need = body.offsetHeight;
      setScale(need > 0 ? Math.min(1, Math.max(0, room) / need) : 1);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    ro.observe(body);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={stageRef}
      data-greeting=""
      className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none px-4 sm:px-8 pt-[77px] sm:pt-24 pb-[343px] sm:pb-[371px]"
      data-verse-stage
      style={style}
    >
      <div
        ref={bodyRef}
        data-tour-anchor="greeting"
        className="flex shrink-0 flex-col items-center text-center gap-3 sm:gap-4 phoneland:gap-1 phoneland:pb-3 select-none animate-in fade-in duration-500"
        style={{ transform: scale < 1 ? `scale(${scale})` : undefined, visibility: scale < 0.25 ? "hidden" : undefined }}
      >
        {/* Salam in the Uthmanic Hafs Mushaf face (U+06E1 sukun, as the
            KFGQPC font expects), in the maker logo's gold with a hairline stroke
            (the Hafs face has one thin weight). No soft glow — it blurred the
            fine strokes; the About logo's shine sweeps across it instead. */}
        <p
          dir="rtl"
          lang="ar"
          data-tour-lit="salam"
          className="relative font-arabic text-[#E8C46E] leading-[1.5] phoneland:leading-[1.3] text-[2.75rem] sm:text-[4.25rem] md:text-[5.25rem] [-webkit-text-stroke:0.01em_currentColor] [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]"
        >
          السَّلَامُ عَلَيۡكُمۡ
          <span aria-hidden="true" className="huda-text-shine pointer-events-none absolute inset-0">
            السَّلَامُ عَلَيۡكُمۡ
          </span>
        </p>
        <h2
          lang={language}
          dir={dir}
          data-tour-lit="salam"
          className={`${face} font-medium text-white leading-tight text-xl sm:text-3xl md:text-4xl tracking-wide quran-translation-shadow`}
        >
          {t(language, "As-salamu alaykum")}
        </h2>
        {/* Tapered green rules: thick beside the words, fading to a point. */}
        {tagline && (
        <div data-tour-lit="tagline" className="mt-1 flex items-center gap-3 sm:gap-5">
          <GreenRule />
          <p
            lang={language}
            dir={dir}
            className="font-sans text-sand-50/85 text-sm sm:text-lg md:text-xl tracking-wide quran-translation-shadow"
          >
            {t(language, "Guidance for every moment")}
          </p>
          <GreenRule flip />
        </div>
        )}
      </div>
    </div>
  );
}

/** Tapered green rule beside the greeting's tagline: a rounded point on the
 *  outer end, a rounded thick end beside the words. */
function GreenRule({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 44 6"
      className={`h-[6px] w-8 sm:w-11 text-green-500 ${flip ? "-scale-x-100" : ""}`}
    >
      <path
        d="M1.5 3 L41 0.6 A2.4 2.4 0 0 1 41 5.4 Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type WordState = "active" | "past" | "future" | "ayah";

const WORD_TONE: Record<WordState, string> = {
  // The recited word glows gold (glyph words: gold palette, see glyphStyle).
  active: "text-amber-300 quran-word-glow",
  past: "text-white/95",
  future: "text-white/60",
  // No word timing: the whole ayah glows (verse-level fallback).
  ayah: "text-amber-300 [text-shadow:0_0_18px_rgba(251,191,36,0.75),0_1px_3px_rgba(0,0,0,0.9)]",
};

/**
 * One Quran word. Memoised on its state, so a word change re-renders only the
 * word that gains and the word that loses the highlight — not the whole ayah on
 * every audio tick. The recited word turns gold with a soft glow: glyph words
 * via their font's gold palette (Tajweed colours kept), text words via colour.
 */
const QuranWord = memo(function QuranWord({
  id,
  idx,
  text,
  state,
  glyphCode,
  glyphPage,
  tajweed = true,
  sajdah = false,
  onSelect,
}: {
  id: string;
  idx: number;
  text: string;
  state: WordState;
  /** Tajweed mode: glyph code + Mushaf page, drawn from that page's colour font. */
  glyphCode?: string;
  glyphPage?: number;
  /** Glyph palette: Tajweed colours, or plain white. */
  tajweed?: boolean;
  /** Sajdah word: overlined (text only — the page fonts draw their own line). */
  sajdah?: boolean;
  onSelect?: (idx: number) => void;
}) {
  const active = state === "active";
  return (
    <span
      data-word-id={id}
      data-word-idx={idx}
      aria-current={active ? "true" : undefined}
      onClick={
        onSelect
          ? () => {
              // Leave a text selection alone (drag-selecting across words).
              if (window.getSelection()?.toString()) return;
              onSelect(idx);
            }
          : undefined
      }
      className={`quran-word ${active ? "quran-word--active" : ""} ${state === "future" ? "quran-word--dim" : ""} ${glyphCode ? "quran-word--glyph" : ""} ${sajdah && !glyphCode ? "quran-word--sajdah" : ""} inline-block quran-word-gap transition-[color,text-shadow] duration-150 ${
        onSelect ? "cursor-pointer" : ""
      } ${WORD_TONE[state]}`}
      {...(glyphCode ? undefined : waqfProps(text))}
    >
      {glyphCode && glyphPage ? (
        <>
          {/* The glyph is a private-use character: screen readers get the real text. */}
          <span aria-hidden="true" style={{ ...glyphStyle(glyphPage, tajweed, active), ...glyphInkPadding(glyphCode, glyphPage) }}>
            {glyphCode}
          </span>
          {/* Trailing space: the words are separate boxes, so without it a
              screen reader reads the ayah as one long word. */}
          <span className="sr-only">{`${text} `}</span>
        </>
      ) : (
        text
      )}
    </span>
  );
});

/**
 * Authentic Madinah-mushaf end-of-ayah marker. The Uthmanic Hafs font's own
 * Arabic-Indic digit glyphs ARE the ornamental ayah rosette — rendering the
 * number alone (no U+06DD, RTL, no letter-spacing) encloses it in the ornament.
 * (Adding U+06DD would draw a second empty ornament next to it.)
 */
/** True when a pane's text block is taller than the pane (i.e. it must scroll). */
function overflows(pane: HTMLElement) {
  const cs = getComputedStyle(pane);
  const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  return ((pane.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0) + pad > pane.clientHeight + 2;
}

/** Owner, 2026-12-29: fade only a scrolled-past edge, never the first line at scrollTop 0. */
function applyPaneFade(pane: HTMLElement) {
  let mask = "";
  if (overflows(pane)) {
    const maxScroll = Math.max(0, pane.scrollHeight - pane.clientHeight);
    const { top, bottom } = edgeFade(pane.scrollTop, maxScroll);
    mask = `linear-gradient(to bottom, transparent 0, #000 ${top}px, #000 calc(100% - ${bottom}px), transparent 100%)`;
  }
  if (pane.style.maskImage !== mask) pane.style.maskImage = mask;
  if (pane.style.webkitMaskImage !== mask) pane.style.webkitMaskImage = mask;
}

function AyahOrnament({ n, indoPak = false, inRow = false }: { n: number; indoPak?: boolean; inRow?: boolean }) {
  const lang = useUiLang();
  return (
    <span
      lang="ar"
      dir="rtl"
      aria-label={`${word("ayah", lang)} ${n}`}
      // IndoPak draws end-of-ayah waqf marks (e.g. ؕ U+0615, ۙ U+06D9) whose ink
      // overflows the last word's box toward the ornament, and the number itself
      // IS the rosette (wider for 2–3 digits). Give it an em-based gap — bigger on
      // the preceding-word side (inline-start in RTL) — so the clearance scales
      // with the Arabic size (22px→84px) instead of a fixed px that shrinks away.
      className={`font-arabic text-amber-300 select-none align-middle tracking-normal [letter-spacing:0] text-[1.2em] ${
        // In the word row the last word's margin already sets the gap before it.
        inRow ? "" : indoPak ? "ms-[0.55em] me-[0.3em]" : "mx-1.5"
      }`}
    >
      {toArabicNumerals(n)}
    </span>
  );
}

/** Verses already fetched (glyphs with their page fonts loaded / QPC text),
 *  keyed `${script}:${surah}:${ayah}`: a segment seen before (the Bismillah
 *  prelude of every Surah) draws in its final form on its first frame, not
 *  the fallback text first and then the glyphs (a visible flicker). */
const glyphCache = new Map<string, GlyphVerse>();
const qpcCache = new Map<string, GlyphVerse>();

/** Fired on window when the visible area (and so the player dock) moves. */
export const VISIBLE_AREA_EVENT = "huda:visible-area";
/** After the tour: when the greeting may move again (the player opens at 1s). */
const TOUR_RELEASE_MS = 1900;
// Arabic ⇄ meaning size hand-over, and the outgoing ayah's fade (ms).
const SIZE_GLIDE_MS = 520;
/** A meaning word lights this much before its timed start: a tap or a
 *  language change starts the clip 50 ms early (so the word's first sound
 *  is heard), and the word before it lit in between (review, 2026-12-15). */
const MEANING_LIGHT_LEAD = 0.06;
/** A bottom margin as a length ("" = none), so it can be eased. */
const px0 = (m: string) => m || "0px";
// Ayah change, in turn and never overlapping (owner, 2026-12-13): the finished
// ayah shoots up and out first; only once it has left does the next one shoot
// up from below into place.
const AYAH_OUT_MS = 340;
const AYAH_IN_MS = 420;
function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/** Big monitors, ultra-wide, TV (≥ 1800 CSS px wide): how much larger than the 1440x900 layout the verse is set. The smaller of the width and height ratios, so an ultra-wide (wide but short) does not outgrow its height. Never below 1. */
const BIG_SCREEN_MIN_W = 1800;
function bigScreenScale(vw: number, vh: number): number {
  return vw >= BIG_SCREEN_MIN_W ? Math.max(1, Math.min(vw / 1440, vh / 900)) : 1;
}

export function CenterVerseDisplay({
  currentVerse,
  currentSegment,
  currentTime,
  isPlaying = false,
  language = "en",
  translationLang = language,
  showTranslation = true,
  activeWordIndex: propWordIndex,
  hasWordTiming: propHasWordTiming,
  reciterWordSync = true,
  isJuz = false,
  showGreeting = false,
  onSeekToWord,
  tajweed = false,
  script = "uthmani",
  meaningSpeaking: meaningSpeakingProp = false,
  meaningOn = false,
  onSeekToMeaningWord,
  meaningVoice = "cruz",
  meaningCurrentTime = 0,
}: CenterVerseDisplayProps) {
  const indoPak = script === "indopak";
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Reserve exactly the space the floating player and the header occupy (both
  // vary with viewport, safe area and the iOS home-screen status bar), so the
  // verse stage never runs underneath either of them. Until measured, the
  // stage's classes give the open screen's values (header 77 / 96px, full
  // player 343 / 371px) so the server-rendered ayah doesn't jump on hydration.
  const [bottomInset, setBottomInset] = useState<number | null>(null);
  const [topInset, setTopInset] = useState<number | null>(null);
  const [hasPills, setHasPills] = useState(false);
  const [sideInset, setSideInset] = useState<number | null>(null);
  // ⤢ text only hid the header and the player: the text takes their room too
  // (owner, 2026-12-31: a long meaning scrolled in a small part of the screen
  // with the top and bottom left empty).
  const FOCUS_EDGE = 12;
  const [dockAway, setDockAway] = useState(false);
  const dockAwayRef = useRef(dockAway);
  dockAwayRef.current = dockAway;
  const [sceneHeight, setSceneHeight] = useState<number | null>(null);
  const phoneLandscape = useMediaQuery(landscapeQuery());
  // Layout phase: measured before the first paint after hydration.
  useLayoutEffect(() => {
    const dock = document.querySelector<HTMLElement>("[data-player-dock]");
    const header = document.querySelector<HTMLElement>("[data-scene-header]");
    // The Continue / Bookmark pills below the header (0 tall when none show).
    const pills = document.querySelector<HTMLElement>("[data-home-pills]");
    if (!dock && !header) return;
    // The app tour folds the big player to its pill: the greeting stays where
    // it was (the tour's first and last cards hang under it), so the stage
    // doesn't shrink its bottom room until the player has opened again
    // (owner, 2026-11-28). Growing is always taken.
    let hold = false;
    let held = 0;
    let release = 0;
    const measure = () => {
      // Measured against the full-screen scene (it can run under Safari's bars).
      if (dock) {
        const scene = dock.parentElement?.getBoundingClientRect();
        const rect = dock.getBoundingClientRect();
        if (window.matchMedia(landscapeQuery()).matches) {
          // Side rail: the stage keeps the full height and clears the rail on
          // both sides, so the text stays centred on the screen (a hidden
          // rail — tap-to-focus — leaves just the edge gap).
          setBottomInset(16);
          const railHidden = getComputedStyle(dock).visibility === "hidden";
          setSideInset(railHidden ? 16 : Math.max(0, rect.right - (scene?.left ?? 0)) + 8);
        } else {
          const inset = Math.max(0, (scene?.bottom ?? window.innerHeight) - rect.top) + 4;
          held = hold ? Math.max(held, inset) : inset;
          setBottomInset(held);
          setSideInset(null);
        }
        setDockAway(getComputedStyle(dock).visibility === "hidden");
      }
      if (header) {
        const scene = header.parentElement?.getBoundingClientRect();
        // The header's own pb-4 (16px) is the gap below its pills.
        let bottom = header.getBoundingClientRect().bottom;
        // Clear of the pills too (they sit over the stage's top otherwise).
        const pillsOn = Boolean(pills && pills.offsetHeight > 0);
        if (pills && pillsOn) bottom = Math.max(bottom, pills.getBoundingClientRect().bottom + 12);
        setTopInset(Math.max(0, bottom - (scene?.top ?? 0)));
        setSceneHeight(scene?.height ?? window.innerHeight);
        setHasPills(pillsOn);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    // border-box: the header grows through its safe-area padding, not content.
    if (dock) ro.observe(dock, { box: "border-box" });
    if (header) ro.observe(header, { box: "border-box" });
    if (pills) ro.observe(pills, { box: "border-box" });
    window.addEventListener("resize", measure);
    // The dock moves with the visible area (keyboard, toolbars, an iPad app
    // coming back from another app) without resizing: measure it then too —
    // a stale inset left no room and hid the ayah until the player resized.
    window.addEventListener(VISIBLE_AREA_EVENT, measure);
    const onTour = (e: Event) => {
      window.clearTimeout(release);
      if ((e as CustomEvent<boolean>).detail) {
        hold = true;
        return;
      }
      // The player opens again 1s after the tour (CompactBayanPlayer); let go
      // just after that.
      release = window.setTimeout(() => {
        hold = false;
        measure();
      }, TOUR_RELEASE_MS);
    };
    window.addEventListener(TOUR_STATE_EVENT, onTour);
    return () => {
      window.clearTimeout(release);
      window.removeEventListener(TOUR_STATE_EVENT, onTour);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener(VISIBLE_AREA_EVENT, measure);
    };
  }, []);

  // Phone landscape: the stage is padded the same top and bottom, so the ayah
  // sits in the middle of the screen (not pushed down by the header above);
  // a short screen keeps at least LAND_MIN_STAGE px of room for the text.
  const LAND_MIN_STAGE = 180;
  const landBottom =
    !dockAway && phoneLandscape && topInset != null && bottomInset != null && sceneHeight != null
      ? Math.max(bottomInset, Math.min(topInset, sceneHeight - topInset - LAND_MIN_STAGE))
      : null;
  const stageInsets = {
    ...(landBottom != null
      ? { paddingBottom: landBottom }
      : dockAway && topInset != null
        ? { paddingBottom: `calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px)) + ${FOCUS_EDGE}px)` }
        : bottomInset != null
          ? { paddingBottom: bottomInset }
          : {}),
    // (Text only: up to just under ⤡, without the header's own gap.)
    ...(topInset != null ? { paddingTop: dockAway ? Math.max(FOCUS_EDGE, topInset - 16) : topInset } : {}),
    ...(sideInset != null ? { paddingLeft: sideInset, paddingRight: sideInset } : {}),
  };

  // Fit-to-stage: long ayahs (e.g. 2:102, 2:282) are shrunk until the Arabic
  // and meaning panes fit between the header and the player. With the meaning
  // shown they sit side by side (md+: Arabic right, meaning left) or stacked
  // (mobile: Arabic top, meaning bottom). Each pane scrolls on its own once the
  // text hits its readable floor, and auto-follows the recitation.
  const contentRef = useRef<HTMLDivElement>(null);
  const arabicPaneRef = useRef<HTMLDivElement>(null);
  const meaningPaneRef = useRef<HTMLDivElement>(null);
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const lastContentRef = useRef<HTMLDivElement | null>(null);
  const lastScrollsRef = useRef<number[]>([]);
  const lastFitRef = useRef<{ key: string; speaking: boolean | undefined }>({ key: "", speaking: undefined });
  const activeItemForFit = currentSegment ?? currentVerse;
  // The meaning in a fetched language (Urdu, Malayalam…): what's on screen.
  const meaningTarget: MeaningTarget = !activeItemForFit
    ? null
    : "type" in activeItemForFit && activeItemForFit.type === "istiadhah"
      ? { kind: "istiadhah" }
      : "type" in activeItemForFit && activeItemForFit.type === "bismillah"
        ? { kind: "bismillah" }
        : activeItemForFit.surahNumber && activeItemForFit.ayahNumber
          ? { kind: "ayah", surah: activeItemForFit.surahNumber, ayah: activeItemForFit.ayahNumber }
          : null;
  const extraMeaning = useExtraMeaning(translationLang, meaningTarget);
  // Meaning word timings: the Bismillah prelude's meaning clip is 1:1's, so
  // its words are 1:1's; Al-Fatihah's Isti'adhah has its own, "ayah 0" of
  // Surah 1; the Surah name has none.
  const preludeKind =
    activeItemForFit && "type" in activeItemForFit && activeItemForFit.type !== "ayah" ? activeItemForFit.type : undefined;
  const targetSurahNum =
    preludeKind === "bismillah" || preludeKind === "istiadhah"
      ? 1
      : preludeKind
        ? undefined
        : activeItemForFit && "surahNumber" in activeItemForFit
          ? activeItemForFit.surahNumber
          : currentVerse?.surahNumber;
  const targetAyahNum =
    preludeKind === "bismillah"
      ? 1
      : preludeKind === "istiadhah"
        ? 0
        : preludeKind
          ? undefined
          : activeItemForFit && "ayahNumber" in activeItemForFit
            ? activeItemForFit.ayahNumber
            : currentVerse?.ayahNumber;
  const { words: meaningWords, pending: meaningPending } = useMeaningTimings(
    meaningVoice,
    translationLang,
    targetSurahNum,
    targetAyahNum,
    showTranslation && isMeaningLang(translationLang)
  );
  // The Surah name is announced as the Arabic name, a pause, then its meaning
  // in this language. When the meaning part sounds it counts as "the meaning is
  // being read": the same hand-over as for an ayah (the meaning steps up and
  // brightens, the Arabic steps down and dims). The start is measured on the
  // clips: ~0.38 s after the Arabic timing's end.
  const nameClipSurah =
    preludeKind === "name" && activeItemForFit && "surahNumber" in activeItemForFit ? activeItemForFit.surahNumber ?? 0 : 0;
  const nameTimings = nameClipSurah ? SURAH_PRELUDE_TIMINGS[nameClipSurah - 1] : null;
  const nameMeaningSounding =
    Boolean(nameClipSurah && isPlaying && showTranslation && surahNameMeaning(translationLang, nameClipSurah)) &&
    (currentTime ?? 0) > (nameTimings?.[nameTimings.length - 1]?.[1] ?? 0) + 0.38;
  const meaningSpeaking = meaningSpeakingProp || nameMeaningSounding;
  const meaningSpeakingRef = useRef(meaningSpeaking);
  meaningSpeakingRef.current = meaningSpeaking;
  const meaningOnRef = useRef(meaningOn);
  meaningOnRef.current = meaningOn;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const wordIdxRef = useRef(propWordIndex);
  wordIdxRef.current = propWordIndex;
  const heldRef = useRef<{ key: string; word: number | undefined } | null>(null);
  const fitRef = useRef<((animate?: boolean) => void) | null>(null);
  // Meaning words can be tapped (read from there) on an ayah, with meaning audio on.
  const meaningTapKey =
    meaningOn && onSeekToMeaningWord && !preludeKind && targetSurahNum && targetAyahNum
      ? `${targetSurahNum}:${targetAyahNum}`
      : null;
  const fitKey = currentSegment
    ? `${currentSegment.id}-${currentSegment.type}`
    : `${currentVerse?.surahNumber}-${currentVerse?.verseKey}`;

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    const panes = () =>
      [arabicPaneRef.current, meaningPaneRef.current].filter((x): x is HTMLDivElement => !!x);
    const fit = (animate = false) => {
      // Owner, 2026-12-29: read scrollTop before measuring, since changing sizes
      // lets the browser clamp scrollTop during layout.
      const fitPanes = panes();
      const savedScrolls = fitPanes.map((pn) => pn.scrollTop);
      // Owner, 2026-12-12: the Arabic ⇄ meaning hand-over must glide, not jump.
      // Sizes are measured at their final values (transitions off), then each
      // text is put back at its old size and eased to the new one.
      const allTexts = Array.from(content.querySelectorAll<HTMLElement>("[data-fit-text]"));
      const prevSizes = allTexts.map((t) => t.style.fontSize);
      // Side by side, the Arabic steps back by scaling as a whole (below), so
      // its line breaks stay exactly as they were while recited.
      const arText = arabicPaneRef.current?.querySelector<HTMLElement>("[data-fit-text]") ?? null;
      const prevArTransform = arText?.style.transform ?? "";
      const prevArMargin = arText?.style.marginBottom ?? "";
      if (arText) arText.style.marginBottom = "";
      const mnText = meaningPaneRef.current?.querySelector<HTMLElement>("[data-fit-text]") ?? null;
      const prevMnTransform = mnText?.style.transform ?? "";
      const prevMnMargin = mnText?.style.marginBottom ?? "";
      if (mnText) mnText.style.marginBottom = "";
      allTexts.forEach((t) => (t.style.transition = "none"));
      // Scale font-size (not CSS zoom — zoom changes don't relayout synchronously
      // in every Chromium build, so measurements would be stale). Each text has
      // a readable floor (data-fit-min, px); past that its pane scrolls instead.
      // Binary-search the largest scale at which `group` fits: short ayahs grow
      // into free space (up to data-fit-max), long ones shrink (to data-fit-min).
      // capScale: the size cap is scaled (0.78 = a step smaller, 1.25 = a step
      // larger) — used to hand the emphasis to the language being read aloud.
      const fitGroup = (texts: HTMLElement[], fits: () => boolean, maxOverride?: number, capScale = 1) => {
        if (texts.length === 0) return;
        texts.forEach((t) => (t.style.fontSize = ""));
        const bases = texts.map((t) => parseFloat(getComputedStyle(t).fontSize));
        // The readable floor holds even when the length class starts smaller
        // (a long ayah's text-lg = 18px on phones): 2:282 shrank to 18px and
        // still scrolled — too small for the Tajweed marks.
        // Phone landscape: a higher floor (data-fit-min-land) — a long ayah
        // stays large and its pane scrolls (and follows the recitation).
        const land = window.matchMedia(landscapeQuery()).matches;
        // Phone landscape: one fixed size (data-fit-land, px) for every ayah,
        // short or long — a long one keeps it and its pane scrolls.
        // A tablet sideways (iPad, ~820–1024px tall) gets the same layout
        // with the size scaled to its height (a phone is ~390px tall).
        // A tablet (taller than a phone) gets that size as its ceiling only:
        // a long ayah shrinks to fit the screen (down to the landscape floor)
        // instead of running far past it — at the full fixed size a long
        // meaning filled the screen and the recited part was out of view.
        const k = Math.min(1.7, Math.max(1, window.innerHeight / 400));
        const tabletLand = land && k > 1 && texts.every((t) => t.dataset.fitLand);
        if (land && !tabletLand && texts.every((t) => t.dataset.fitLand)) {
          texts.forEach((t) => (t.style.fontSize = `${Math.round(Number(t.dataset.fitLand) * capScale)}px`));
          return;
        }
        // Owner, 2026-12-25: text too small on big monitors / ultra-wide / TV.
        // Only the ceiling grows; the floor stays, so a long ayah is still shown whole when it can be.
        const vw = window.innerWidth;
        const big = bigScreenScale(vw, window.innerHeight);
        // The readable floor moves with the emphasis too: a long ayah sits at
        // its floors, so only moving the caps would change nothing there.
        const mins = texts.map(
          (t, j) =>
            (tabletLand
              ? Math.round(Number(t.dataset.fitMinLand) * Math.min(1.25, k))
              : Number((land ? t.dataset.fitMinLand : undefined) ?? t.dataset.fitMin) || bases[j]) * capScale
        );
        // Growth cap depends on screen size: medium on phones, larger on
        // tablets, full on desktop (data-fit-max-mobile / -tablet / -max).
        const capOf = (t: HTMLElement) =>
          Number(
            (vw < 640 ? t.dataset.fitMaxMobile : vw < 1024 ? t.dataset.fitMaxTablet : undefined) ??
              t.dataset.fitMax
          ) || 0;
        const maxs = texts.map((t, j) => {
          const cap = tabletLand ? Math.round(Number(t.dataset.fitLand) * k) : capOf(t);
          // Never grow past the cap; shrink the base down to it on small screens.
          const m = Math.max(mins[j], (cap > 0 ? cap : bases[j]) * capScale * big);
          return maxOverride && !tabletLand ? Math.max(mins[j], Math.min(m, maxOverride)) : m;
        });
        const apply = (scale: number) =>
          texts.forEach(
            (t, j) => (t.style.fontSize = `${Math.min(maxs[j], Math.max(mins[j], bases[j] * scale))}px`)
          );
        apply(1);
        let lo = 1;
        let hi = 2.4 * big;
        if (!fits()) {
          lo = 0.3;
          hi = 1;
        }
        for (let i = 0; i < 8; i++) {
          const mid = (lo + hi) / 2;
          apply(mid);
          if (fits()) lo = mid;
          else hi = mid;
        }
        apply(lo);
      };
      // Fit by real layout height (offsetHeight of each text block), not
      // scrollHeight — glyph ink, the ayah ornament and the scaled active word
      // add phantom overflow that would block growth.
      const blockH = (pn: HTMLElement) => (pn.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
      const textsIn = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLElement>("[data-fit-text]"));
      // Fit inside the stage minus its faded top/bottom strips (20px + 20px) —
      // the panes carry that as padding, so text that fits is never faded.
      const avail = Math.max(0, content.clientHeight - 40);
      const cs = getComputedStyle(content);
      // Arabic has priority: it is sized first, and the meaning is capped at
      // MEANING_RATIO of the Arabic size (Arabic clearly larger than the meaning).
      const MEANING_RATIO = 0.6;
      const [arPane, mnPane] = [arabicPaneRef.current, meaningPaneRef.current];
      // Owner, 2026-11-25: whichever language is being read aloud is the larger
      // one. While the meaning (Tamil…) is spoken, the Arabic steps down and the
      // meaning steps up; when the recitation is back, the default sizes return.
      // Held: the meaning was just read and the ayah is about to go (below).
      const meaningFocus = Boolean(mnPane) && (meaningSpeakingRef.current || heldRef.current?.key === fitKey);
      const arScale = meaningFocus ? 0.78 : 1;
      const mnScale = meaningFocus ? 1.25 : 1;
      const mnCap = () => (meaningFocus ? undefined : arPx() * MEANING_RATIO);
      const arPx = () => {
        const h = arPane?.querySelector<HTMLElement>("[data-fit-text]");
        return h ? parseFloat(getComputedStyle(h).fontSize) : 0;
      };
      let arTransform = "";
      let arMargin = "";
      let arOrigin = "center";
      let mnTransform = "";
      let mnMargin = "";
      let mnOrigin = "center";
      // Owner, 2026-12-15 (way 1): with meaning audio on, the meaning keeps
      // the same lines whether it is being read or not, like the Arabic. It is
      // laid out once at its read-aloud size (the same font in both states)
      // and steps back by scaling as a whole while the recitation plays.
      const MN_REST = 0.8;
      const steady = Boolean(mnPane && mnText) && meaningOnRef.current;
      const mnRtl = mnText?.dir === "rtl";
      if (steady) {
        const side = cs.flexDirection.startsWith("row");
        const gap = side ? 0 : parseFloat(cs.rowGap) || 0;
        const arBudget = side ? avail : avail * 0.68;
        if (arPane) fitGroup(textsIn(arPane), () => blockH(arPane) <= arBudget, undefined, 1);
        const arBlock = side || !arPane ? 0 : blockH(arPane);
        // Phone landscape sets one fixed size: no room to grow there, so the
        // meaning keeps that size in both states (the Arabic still steps back).
        const phoneLand =
          window.matchMedia(landscapeQuery()).matches && Math.min(1.7, Math.max(1, window.innerHeight / 400)) <= 1;
        // Text only, stacked: a smaller step up while read aloud, so more of a
        // long meaning is on screen at once.
        const restScale = phoneLand ? 1 : !side && dockAwayRef.current && !window.matchMedia(landscapeQuery()).matches ? 0.9 : MN_REST;
        // A word wider than the column was cut in two (overflow-wrap) at the
        // larger size: a size only fits when every word stays whole.
        const wordsWhole = () =>
          Array.from(mnText!.querySelectorAll<HTMLElement>("[data-mword-idx]")).every(
            (w) =>
              // (Its trailing space is a box of its own: count the lines its
              // boxes sit on, not the boxes.)
              new Set(
                Array.from(w.getClientRects())
                  .filter((r) => r.width > 0.5)
                  .map((r) => Math.round(r.top))
              ).size <= 1 || /\s/.test((w.textContent ?? "").trim())
          );
        const arGive = side || !arText ? 0 : arText.offsetHeight * (1 - 0.78);
        // At rest it reads at the old resting size (MEANING_RATIO of the
        // Arabic); read aloud it is 1/MN_REST of that. Both states must fit.
        fitGroup(
          textsIn(mnPane!),
          () => {
            const h = blockH(mnPane!);
            return (
              wordsWhole() &&
              (side ? h <= avail : Math.max(arBlock - arGive + gap + h, arBlock + gap + h * restScale) <= avail)
            );
          },
          arPx() ? (arPx() * MEANING_RATIO) / restScale : undefined,
          1 / restScale
        );
        if (meaningFocus) {
          arTransform = `scale(${arScale})`;
          if (!side && arText) {
            arMargin = `${-arGive}px`;
            arText.style.marginBottom = arMargin;
            arMargin = arText.style.marginBottom; // read back browser-rounded px so unchanged checks match
          }
        } else if (restScale < 1) {
          mnTransform = `scale(${restScale})`;
          if (!side) {
            mnMargin = `${-mnText!.offsetHeight * (1 - restScale)}px`;
            mnText!.style.marginBottom = mnMargin;
            mnMargin = mnText!.style.marginBottom; // read back browser-rounded px so unchanged checks match
          }
        }
        if (!side) arOrigin = "top center";
        mnOrigin = side ? (mnRtl ? "right center" : "left center") : "top center";
      } else if (cs.flexDirection.startsWith("row")) {
        // Side by side: each column gets the full height; the meaning column is
        // capped relative to the Arabic.
        // Owner, 2026-12-13: when the meaning takes over, the Arabic shrinks as
        // it stands — same lines, same breaks — instead of being re-fitted at a
        // smaller font, which re-wrapped it (a word jumped up a line). So its
        // font keeps the recitation size and the step-down is a scale; its own
        // column, so the scale frees no room anyone needs.
        if (arPane) fitGroup(textsIn(arPane), () => blockH(arPane) <= avail, undefined, 1);
        if (mnPane) fitGroup(textsIn(mnPane), () => blockH(mnPane) <= avail, mnCap(), mnScale);
        if (meaningFocus) arTransform = `scale(${arScale})`;
      } else {
        arOrigin = "top center";
        // Stacked: Arabic first within most of the height (all of it when the
        // meaning is hidden), then the meaning takes what is left.
        const gap = parseFloat(cs.rowGap) || 0;
        const arBudget = mnPane ? avail * 0.68 : avail;
        // Owner, 2026-12-13 (mobile too): the Arabic keeps its recited lines
        // and shrinks as a whole; a negative bottom margin hands the space it
        // gives up to the meaning below.
        if (arPane) fitGroup(textsIn(arPane), () => blockH(arPane) <= arBudget, undefined, 1);
        if (meaningFocus && arText) {
          arTransform = `scale(${arScale})`;
          arMargin = `${-arText.offsetHeight * (1 - arScale)}px`;
          arText.style.marginBottom = arMargin;
          arMargin = arText.style.marginBottom; // read back browser-rounded px so unchanged checks match
        }
        if (mnPane) {
          fitGroup(
            textsIn(mnPane),
            () => (arPane ? blockH(arPane) + gap : 0) + blockH(mnPane) <= avail,
            mnCap(),
            mnScale
          );
        }
      }
      const nextSizes = allTexts.map((t) => t.style.fontSize);
      if (arText) arText.style.transformOrigin = arOrigin;
      if (mnText) mnText.style.transformOrigin = mnOrigin;
      // Owner, 2026-12-29: compare lengths numerically so browser rounding
      // (e.g. "-58.739999999999995px" read back as "-58.74px") stops looping.
      if (
        animate &&
        !prefersReducedMotion() &&
        prevSizes.every(Boolean) &&
        (prevSizes.some((v, i) => !samePx(v, nextSizes[i])) ||
          prevArTransform !== arTransform ||
          !samePx(prevArMargin, arMargin) ||
          prevMnTransform !== mnTransform ||
          !samePx(prevMnMargin, mnMargin))
      ) {
        allTexts.forEach((t, i) => (t.style.fontSize = prevSizes[i]));
        // Margins glide from and to 0px: the texts carry m-auto, and a
        // margin can't ease out of "auto" — it jumped to its end value at
        // once while the scale eased, cutting the Arabic / meaning (2026-12-15).
        if (arText) {
          arText.style.transform = prevArTransform;
          arText.style.marginBottom = px0(prevArMargin);
        }
        if (mnText) {
          mnText.style.transform = prevMnTransform;
          mnText.style.marginBottom = px0(prevMnMargin);
        }
        void content.offsetHeight; // commit the old sizes before easing away
        allTexts.forEach((t, i) => {
          t.style.transition = `font-size ${SIZE_GLIDE_MS}ms cubic-bezier(0.33, 0, 0.2, 1), transform ${SIZE_GLIDE_MS}ms cubic-bezier(0.33, 0, 0.2, 1), margin-bottom ${SIZE_GLIDE_MS}ms cubic-bezier(0.33, 0, 0.2, 1), color 300ms ease, opacity 300ms ease`;
          t.style.fontSize = nextSizes[i];
        });
        if (arText) {
          arText.style.transform = arTransform;
          arText.style.marginBottom = px0(arMargin);
        }
        if (mnText) {
          mnText.style.transform = mnTransform;
          mnText.style.marginBottom = px0(mnMargin);
        }
        glidingUntil = performance.now() + SIZE_GLIDE_MS + 40;
        // Resizes seen mid-glide are skipped; settle once it has finished.
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          if (!cancelled) fit(true);
        }, SIZE_GLIDE_MS + 80);
      } else {
        allTexts.forEach((t) => (t.style.transition = ""));
        if (arText) {
          arText.style.transform = arTransform;
          arText.style.marginBottom = arMargin;
        }
        if (mnText) {
          mnText.style.transform = mnTransform;
          mnText.style.marginBottom = mnMargin;
        }
      }
      // Owner, 2026-12-29: only reset scroll on a new ayah or Arabic ⇄ meaning
      // hand-over; a re-fit of the same ayah keeps its scroll position.
      if (toTop) {
        toTop = false;
        for (const pn of fitPanes) {
          stopFollow(pn);
          pn.scrollTop = 0;
        }
      } else {
        fitPanes.forEach((pn, i) => {
          const prev = savedScrolls[i];
          if (pn.scrollTop !== prev) pn.scrollTop = prev;
        });
      }
      for (const pn of fitPanes) applyPaneFade(pn);
    };
    let glidingUntil = 0;
    let settleTimer = 0;
    let cancelled = false;
    // Glide only when the same ayah hands the voice between Arabic and its
    // meaning; a new ayah crossfades instead (below), a resize snaps.
    const last = lastFitRef.current;
    const handOver = last.key === fitKey && last.speaking !== meaningSpeaking;
    // Owner, 2026-12-13: when the meaning finishes the ayah is about to change.
    // Don't grow the Arabic back up on the outgoing ayah — that re-grow read as
    // a "zoom in" right before the swap. Hold the meaning-state sizes so it just
    // fades out as-is in the crossfade, and the next ayah mounts at full size.
    // Only grow back if the ayah does NOT change shortly (a genuine stop at the
    // end): the timer is cleared by this effect's cleanup when the next ayah
    // mounts, so a normal change never shows the grow.
    const leavingMeaning = last.key === fitKey && last.speaking && !meaningSpeaking;
    let toTop = last.key !== fitKey || (last.speaking !== meaningSpeaking && !leavingMeaning);
    lastFitRef.current = { key: fitKey, speaking: meaningSpeaking };
    let growTimer = 0;
    fitRef.current = fit;
    if (leavingMeaning && isPlayingRef.current) {
      // Owner, 2026-12-15: still playing, so the next ayah is on its way —
      // however long the pause before it. The meaning stays as it was read
      // and leaves that way; only a pause (or this ayah recited again, a
      // tapped word) brings the recitation sizes back (effects below).
      heldRef.current = { key: fitKey, word: wordIdxRef.current };
    } else if (leavingMeaning) {
      growTimer = window.setTimeout(() => {
        if (!cancelled) fit(true);
      }, SIZE_GLIDE_MS);
    } else {
      fit(handOver);
    }
    // Re-fit when the stage resizes or the text changes late (word timings,
    // web fonts). A settled fit yields the same sizes, so this doesn't loop.
    const ro = new ResizeObserver(() => {
      if (performance.now() < glidingUntil) return;
      // Same ayah, late change (its meaning's word timings, a font): glide
      // there too. Our own size changes come back here with nothing to do.
      fit(true);
    });
    ro.observe(content);
    content.querySelectorAll("[data-fit-text]").forEach((t) => ro.observe(t));
    document.fonts?.ready.then(() => {
      // (Already settled fonts resolve at once: don't cut a glide short.)
      if (!cancelled && performance.now() >= glidingUntil) fit(true);
    });
    const onPaneScroll = (e: Event) => {
      applyPaneFade(e.currentTarget as HTMLElement);
    };
    const listeningPanes = panes();
    for (const pn of listeningPanes) {
      pn.addEventListener("scroll", onPaneScroll, { passive: true });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(settleTimer);
      window.clearTimeout(growTimer);
      ro.disconnect();
      for (const pn of listeningPanes) {
        pn.removeEventListener("scroll", onPaneScroll);
      }
    };
    // showGreeting: the first item (e.g. the Isti'adhah) can arrive while the
    // greeting is still up, so the stage mounts later with the same fitKey.
  }, [fitKey, showTranslation, language, translationLang, extraMeaning, reciterWordSync, Boolean(activeItemForFit), showGreeting, meaningSpeaking, meaningPending, meaningOn]);

  // The held read-aloud sizes go back to the recitation's when the listener
  // pauses, or when this same ayah is recited again (a tapped word).
  useEffect(() => {
    const held = heldRef.current;
    if (!held) return;
    if (held.key !== fitKey) {
      heldRef.current = null;
      return;
    }
    const recitedAgain = typeof propWordIndex === "number" && propWordIndex >= 0 && propWordIndex !== held.word;
    if (!isPlaying || recitedAgain) {
      heldRef.current = null;
      fitRef.current?.(true);
    }
  }, [isPlaying, propWordIndex, fitKey]);

  // A new ayah crossfades (owner, 2026-12-12): the outgoing stage — the DOM
  // React just unmounted, left as it was — fades up and out above the new one,
  // which rises in. Declared before the tracker below so it still sees the old one.
  useLayoutEffect(() => {
    const old = lastContentRef.current;
    const wrap = stageWrapRef.current;
    if (!old || !wrap || old === contentRef.current || old.isConnected || prefersReducedMotion()) return;
    wrap.querySelectorAll("[data-ayah-ghost]").forEach((g) => g.remove());
    const scrolls = lastScrollsRef.current;
    old.setAttribute("data-ayah-ghost", "");
    old.setAttribute("aria-hidden", "true");
    old.style.position = "absolute";
    old.style.inset = "0";
    old.style.pointerEvents = "none";
    // Out: speeds up as it leaves. In: starts exactly when the out has ended
    // (its delay), arrives fast and settles. The two never share the screen.
    old.style.animation = `huda-ayah-out ${AYAH_OUT_MS}ms cubic-bezier(0.55, 0, 1, 0.45) forwards`;
    const incoming = contentRef.current;
    if (incoming)
      incoming.style.animation = `huda-ayah-in ${AYAH_IN_MS}ms cubic-bezier(0, 0.55, 0.45, 1) ${AYAH_OUT_MS}ms backwards`;
    // Clip the stage while the ayahs scroll past its edges (the new one waits
    // just below, out of sight), so nothing paints over the header or player.
    wrap.style.overflow = "hidden";
    // After the new stage, so anything reading "the" stage (the video
    // recorder's readStage) finds the new ayah first.
    wrap.append(old);
    old.querySelectorAll<HTMLElement>("[data-pane]").forEach((pn, i) => (pn.scrollTop = scrolls[i] ?? 0));
    // The old ayah goes once it has left; the clip stays until the new one has
    // arrived (a busy first frame can start them late, hence the margins).
    const dropOld = () => old.remove();
    const unclip = () => (wrap.style.overflow = "");
    old.addEventListener("animationend", (e) => e.target === old && dropOld());
    const oldTimer = window.setTimeout(dropOld, AYAH_OUT_MS + 400);
    const clipTimer = window.setTimeout(unclip, AYAH_OUT_MS + AYAH_IN_MS + 400);
    return () => {
      window.clearTimeout(oldTimer);
      window.clearTimeout(clipTimer);
      dropOld();
      unclip();
    };
  }, [fitKey]);
  // Remember the stage on screen (and how far its panes are scrolled) for the
  // crossfade above.
  useLayoutEffect(() => {
    lastContentRef.current = contentRef.current;
    lastScrollsRef.current = [arabicPaneRef.current?.scrollTop ?? 0, meaningPaneRef.current?.scrollTop ?? 0];
  });


  const meaningWordsRef = useRef(meaningWords);
  meaningWordsRef.current = meaningWords;

  // User manual scrolling: pause followScroll so user swipe/touch doesn't fight auto-scroll
  const userScrollAtRef = useRef(0);
  useEffect(() => {
    userScrollAtRef.current = 0;
  }, [fitKey]);

  useEffect(() => {
    const ar = arabicPaneRef.current;
    const mn = meaningPaneRef.current;
    const onUserTouch = (e: Event) => {
      const pane = e.currentTarget as HTMLElement;
      stopFollow(pane);
      userScrollAtRef.current = performance.now();
    };
    ar?.addEventListener("touchstart", onUserTouch, { passive: true });
    ar?.addEventListener("wheel", onUserTouch, { passive: true });
    mn?.addEventListener("touchstart", onUserTouch, { passive: true });
    mn?.addEventListener("wheel", onUserTouch, { passive: true });
    return () => {
      ar?.removeEventListener("touchstart", onUserTouch);
      ar?.removeEventListener("wheel", onUserTouch);
      mn?.removeEventListener("touchstart", onUserTouch);
      mn?.removeEventListener("wheel", onUserTouch);
    };
    // The panes are new elements for every ayah (and when the meaning is shown).
  }, [fitKey, showTranslation, showGreeting]);

  // Meaning audio: the pane keeps the spoken (highlighted) meaning word in view.
  const followMeaningIdx = meaningSpeaking ? getActiveMeaningWordIndex(meaningWords, meaningCurrentTime + MEANING_LIGHT_LEAD) : -1;
  useEffect(() => {
    if (followMeaningIdx < 0) return;
    const mn = meaningPaneRef.current;
    if (!mn || !overflows(mn) || performance.now() - userScrollAtRef.current < 4000) return;
    const el = mn.querySelector<HTMLElement>(`[data-mword-idx="${followMeaningIdx}"]`);
    if (!el) return;
    followScroll(mn, () => {
      const s = mn.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      return mn.scrollTop + r.top - s.top - (s.height / 2 - r.height / 2);
    });
  }, [followMeaningIdx, fitKey]);

  // Auto-scroll, teleprompter-style (followScroll): the Arabic pane drifts
  // with the recitation — the active word's line plus how far along it the
  // word is — so lines flow on instead of stepping; the meaning pane tracks
  // recitation progress through the ayah the same way.
  useEffect(() => {
    if (typeof propWordIndex !== "number" || propWordIndex < 0) return;
    const userScrolledRecently = performance.now() - userScrollAtRef.current < 4000;
    const ar = arabicPaneRef.current;
    if (ar && overflows(ar) && !userScrolledRecently) {
      const el = ar.querySelector<HTMLElement>(`[data-word-idx="${propWordIndex}"]`);
      if (el) {
        const along = alongLine(el, ar.querySelectorAll<HTMLElement>("[data-word-idx]"));
        followScroll(ar, () => {
          const s = ar.getBoundingClientRect();
          const r = el.getBoundingClientRect();
          // Phone landscape: the recited line stays in the middle of the screen.
          const anchor = window.matchMedia(landscapeQuery()).matches ? s.height / 2 - r.height / 2 : s.height * 0.3;
          return ar.scrollTop + r.top - s.top + along - anchor;
        });
      }
    }
    const mn = meaningPaneRef.current;
    // While the meaning is spoken word by word, that word leads (above).
    if (mn && overflows(mn) && !userScrolledRecently && !(meaningSpeakingRef.current && meaningWordsRef.current?.length)) {
      const total = ar?.querySelectorAll("[data-word-idx]").length ?? 0;
      const p = total > 1 ? Math.min(1, propWordIndex / (total - 1)) : 0;
      const mnText = mn.querySelector<HTMLElement>("[data-fit-text]");
      if (mnText) {
        // One line at a time: still until the next line is due, then a step of
        // one line, so the due line stays second from the top (owner, 2026-12-31).
        // Measured per frame: the text may still be easing to its size.
        followScroll(mn, () => {
          const h = mnText.getBoundingClientRect().height;
          const lineH = parseFloat(getComputedStyle(mnText).lineHeight) * (h / (mnText.offsetHeight || 1));
          if (!(lineH > 0)) return mn.scrollTop;
          const lines = Math.max(1, Math.round(h / lineH));
          const line = Math.min(lines - 1, Math.floor(p * lines));
          return Math.min(Math.max(0, line - 1) * lineH, mn.scrollHeight - mn.clientHeight);
        });
      }
    }
  }, [propWordIndex, fitKey]);

  // The ayah's Madinah-Mushaf glyph words, in both modes (as Quran.com): Tajweed
  // on = the fonts' Tajweed palette, off = plain white. The Uthmani text is only
  // the fallback while fonts load — the old Hafs font draws U+06DF / U+06ED as
  // dotted-circle placeholders. The Bismillah prelude uses 1:1; the Isti'adhah
  // (surah 0) is built from Mushaf words (fetchIstiadhahWords). Shown once
  // every page font it needs loaded.
  const tjRef = (() => {
    const it = activeItemForFit;
    if (!it) return null;
    const type = "type" in it ? it.type : undefined;
    if (type === "name") return null;
    if (type === "istiadhah") return { surah: 0, ayah: 0 };
    if (type === "bismillah") return { surah: 1, ayah: 1 };
    const surah = it.surahNumber ?? currentVerse?.surahNumber;
    const ayah = it.ayahNumber ?? currentVerse?.ayahNumber;
    return surah && ayah && ayah > 0 ? { surah, ayah } : null;
  })();
  const findVerse = (fetchWords: (surahNumber: number) => Promise<GlyphVerse[] | null>) =>
    tjRef!.surah === 0
      ? fetchIstiadhahWords(fetchWords)
      : fetchWords(tjRef!.surah).then((verses) => verses?.find((v) => v.a === tjRef!.ayah) ?? null);
  const tjKey = tjRef ? `${script}:${tjRef.surah}:${tjRef.ayah}` : "";
  const [glyphVerse, setGlyphVerse] = useState<{ key: string; verse: GlyphVerse } | null>(null);
  // The same words' KFGQPC-encoded text (text_qpc_hafs), drawn in the Hafs font
  // whenever the glyphs aren't (WebKit with Tajweed off, fonts still loading):
  // the Tanzil-style text drew U+06DF / U+06ED as dotted-circle placeholders.
  const [qpcVerse, setQpcVerse] = useState<{ key: string; verse: GlyphVerse } | null>(null);
  useEffect(() => {
    if (!tjRef) return;
    let cancelled = false;
    findVerse((n) => fetchSurahWords(n, script)).then((verse) => {
      if (verse) qpcCache.set(tjKey, verse);
      if (verse && !cancelled) setQpcVerse({ key: tjKey, verse });
    });
    // The next ayah draws final on its first frame too (owner, 2026-12-15:
    // it showed a plain-text frame, then its words, which moved the lines).
    if (tjRef.surah > 0) {
      const nextKey = `${script}:${tjRef.surah}:${tjRef.ayah + 1}`;
      if (!qpcCache.has(nextKey))
        fetchSurahWords(tjRef.surah, script).then((vs) => {
          const v = vs?.find((x) => x.a === tjRef.ayah + 1);
          if (v) qpcCache.set(nextKey, v);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [tjKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // WebKit: page fonts only while Tajweed is on (see isWebKit).
    if (!tjRef || indoPak || !glyphFontsFor(tajweed)) return;
    let cancelled = false;
    findVerse(fetchSurahGlyphs).then(async (verse) => {
      if (!verse || cancelled) return;
      const pages = [...new Set([...verse.w.map((w) => w[1]), ...(verse.e ? [verse.e[1]] : [])])];
      const ok = await Promise.all(pages.map((p) => loadPageFont(p)));
      if (ok.every(Boolean)) glyphCache.set(tjKey, verse);
      if (!cancelled && ok.every(Boolean)) setGlyphVerse({ key: tjKey, verse });
      // Warm the next page's font: recitation runs forward.
      loadPageFont(Math.min(604, Math.max(...pages) + 1));
      // And the next ayah's glyphs, so it mounts final (no fallback frame).
      if (tjRef.surah > 0) {
        const nextKey = `${script}:${tjRef.surah}:${tjRef.ayah + 1}`;
        if (!glyphCache.has(nextKey)) {
          const next = (await fetchSurahGlyphs(tjRef.surah))?.find((x) => x.a === tjRef.ayah + 1);
          if (next) {
            const np = [...new Set([...next.w.map((w) => w[1]), ...(next.e ? [next.e[1]] : [])])];
            if ((await Promise.all(np.map((p) => loadPageFont(p)))).every(Boolean)) glyphCache.set(nextKey, next);
          }
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [tjKey, tajweed]); // eslint-disable-line react-hooks/exhaustive-deps
  // Warm both preludes — the Bismillah (1:1) and the Isti'adhah (0:0, built
  // from 2:67 + 16:98) — their glyphs, page fonts and QPC text, so each draws
  // final on its first frame each time a Surah starts. Unwarmed, the
  // Isti'adhah flashed in the Amiri fallback for a few frames before its
  // Mushaf glyphs swapped in (owner's video, 2026-11-24).
  useEffect(() => {
    const preludes: [string, (fetchWords: (n: number) => Promise<GlyphVerse[] | null>) => Promise<GlyphVerse | null>][] = [
      [`${script}:1:1`, (fw) => fw(1).then((vs) => vs?.find((x) => x.a === 1) ?? null)],
      [`${script}:0:0`, fetchIstiadhahWords],
    ];
    for (const [key, find] of preludes) {
      if (!qpcCache.has(key))
        find((n) => fetchSurahWords(n, script)).then((v) => {
          if (v) qpcCache.set(key, v);
        });
      if (indoPak || !glyphFontsFor(tajweed) || glyphCache.has(key)) continue;
      find(fetchSurahGlyphs).then(async (v) => {
        if (!v) return;
        const pages = [...new Set([...v.w.map((w) => w[1]), ...(v.e ? [v.e[1]] : [])])];
        if ((await Promise.all(pages.map((p) => loadPageFont(p)))).every(Boolean)) glyphCache.set(key, v);
      });
    }
  }, [script, tajweed, indoPak]);
  const glyphSource = glyphVerse?.key === tjKey ? glyphVerse.verse : tjKey ? glyphCache.get(tjKey) ?? null : null;
  const glyphs =
    tjRef &&
    glyphSource &&
    !indoPak &&
    glyphFontsFor(tajweed) &&
    glyphSource.w.every((w) => pageFontReady(w[1])) &&
    (!glyphSource.e || pageFontReady(glyphSource.e[1]))
      ? glyphSource
      : null;

  // A tapped word shows as current straight away (before the seek lands, or on
  // its own when it can't seek); the audio-driven word takes over once it moves.
  const [tappedWord, setTappedWord] = useState<{ key: string; idx: number; from: number } | null>(null);
  const wordsRef = useRef<QuranWordTiming[]>([]);
  const seekRef = useRef(onSeekToWord);
  seekRef.current = onSeekToWord;
  const audioIdxRef = useRef(-1);
  const fitKeyRef = useRef(fitKey);
  fitKeyRef.current = fitKey;
  const handleWordSelect = useCallback((idx: number) => {
    setTappedWord({ key: fitKeyRef.current, idx, from: audioIdxRef.current });
    const w = wordsRef.current[idx];
    if (w && (w.endTime ?? 0) > (w.startTime ?? 0)) seekRef.current?.(idx, w);
  }, []);
  // The tap only bridges the moment before the seek lands: once the audio's word
  // (or the ayah) moves, drop it for good — otherwise the recitation returning
  // to the word it was on at the tap would bring the tapped word back.
  useEffect(() => {
    setTappedWord((t) => (t && (t.from !== propWordIndex || t.key !== fitKey) ? null : t));
  }, [propWordIndex, fitKey]);
  // WebKit's extra room before a word with a waqf sign (waqf.ts).
  const wordRowRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => fitWaqfWords(wordRowRef.current));
  useEffect(() => onFontsLoaded(() => fitWaqfWords(wordRowRef.current)), []);

  // During 30 Juz playback, display pure 8K artwork without mismatched verse overlay
  // NOTE: a Juz recited per-ayah in a chosen reciter's voice DOES pass a verse
  // here (its current ayah) — so we no longer blanket-hide on isJuz; we render
  // whenever there's an active verse. Maher's full-Juz file passes none.
  // Phone landscape with Continue / Bookmark pills above: the greeting moves
  // down under them and drops its tagline to keep the salam large.
  if (showGreeting) return <Greeting language={language} style={stageInsets} tagline={!(phoneLandscape && hasPills)} />;

  const activeItem = currentSegment ?? currentVerse;
  if (!activeItem) return null;
  // An extra language that couldn't be loaded falls back to English.
  const meaningMissing = extraMeaning === null;
  const meaning = translationInfo(meaningMissing ? "en" : translationLang);

  const isPrelude = "type" in activeItem && (activeItem.type === "istiadhah" || activeItem.type === "bismillah" || activeItem.type === "name");
  const isNamePrelude = "type" in activeItem && activeItem.type === "name";

  // Audio Only reciters show the verse too (owner, 2026-11-06): the ayah is
  // estimated (proportional timeline; exact per-ayah clips in Juz mode), so no
  // word is singled out — hasWordTiming=false lets the whole ayah glow instead.
  const ayahNum =
    "ayahNumber" in activeItem && typeof activeItem.ayahNumber === "number" && activeItem.ayahNumber > 0
      ? activeItem.ayahNumber
      : currentVerse && typeof currentVerse.ayahNumber === "number" && currentVerse.ayahNumber > 0
      ? currentVerse.ayahNumber
      : 0;

  const hasTrailingAyahMarker = /[\u0660-\u0669\u06dd\uFD3E\uFD3F]\s*$/.test(activeItem.textArabic || "");
  const showOrnament = !isPrelude && ayahNum > 0 && !hasTrailingAyahMarker;

  // Adaptive font sizing based on Arabic length for perfect screen balance
  const arabicLength = activeItem.textArabic?.length || 0;
  // Phone landscape: a step up (the rail and header leave the full height,
  // and fit-to-stage still shrinks a long ayah).
  const arabicSizeClass =
    arabicLength < 45
      ? "text-3xl sm:text-4xl md:text-5xl lg:text-6xl phoneland:text-6xl"
      : arabicLength < 95
      ? "text-2xl sm:text-3xl md:text-4xl lg:text-5xl phoneland:text-5xl"
      : arabicLength < 170
      ? "text-xl sm:text-2xl md:text-3xl lg:text-4xl phoneland:text-4xl"
      : "text-lg sm:text-xl md:text-2xl lg:text-3xl phoneland:text-3xl";

  const translationSizeClass =
    arabicLength < 70
      ? "text-base sm:text-lg md:text-xl lg:text-2xl"
      : "text-sm sm:text-base md:text-lg lg:text-xl";

  // Full canonical Arabic text words
  const rawWords = (activeItem.textArabic || "").trim().split(/\s+/).filter(Boolean);

  // Voice-primary synchronization derived directly from spoken audio waveform
  const effectiveWords = getEffectiveWords(activeItem);
  const resolvedTiming =
    typeof propHasWordTiming === "boolean"
      ? {
          hasWordTiming: propHasWordTiming,
          activeWordIndex: typeof propWordIndex === "number" ? propWordIndex : -1,
        }
      : getVoiceProgressInSegment(activeItem, typeof currentTime === "number" ? currentTime : 0);

  const { hasWordTiming, activeWordIndex } = resolvedTiming;

  // Guarantee that every word of the canonical Arabic verse is ALWAYS rendered
  const wordsToRender =
    effectiveWords.length > 0
      ? effectiveWords
      : rawWords.map((w) => ({ word: w, startTime: 0, endTime: 0 }));

  const itemKey = fitKey;
  // Tajweed mode renders the Mushaf glyph words (same word positions as the
  // timings); otherwise the text words. Timing (endTime) always comes from the
  // timed words at the same position.
  const qpcSource = qpcVerse?.key === tjKey ? qpcVerse.verse : tjKey ? qpcCache.get(tjKey) ?? null : null;
  const displayWords: { word: string; endTime?: number; glyph?: [string, number] }[] = glyphs
    ? glyphs.w.map(([code, page, text], i) => ({ word: text, endTime: wordsToRender[i]?.endTime, glyph: [code, page] }))
    : tjRef && qpcSource?.w.length
    ? qpcSource.w.map(([, , text], i) => ({ word: text, endTime: wordsToRender[i]?.endTime }))
    : wordsToRender;
  // Neither the glyphs nor the QPC text yet (glyph data still loading, or
  // offline for a Surah not opened before): the Tanzil-encoded text, which
  // the Hafs font draws with dotted circles for U+06DF — use Amiri for it.
  const tanzilFallback = !indoPak && !isNamePrelude && displayWords === wordsToRender;
  wordsRef.current = wordsToRender;
  audioIdxRef.current = activeWordIndex;
  // Only ONE word is current: the tapped one until the audio moves off the word
  // it was on at the tap, then the audio's own.
  const shownWordIndex =
    tappedWord && tappedWord.key === fitKey && tappedWord.from === activeWordIndex
      ? tappedWord.idx
      : activeWordIndex;
  // Stable per-word id: surah:ayah:word (prelude segments use their own id).
  const surahNum = activeItem.surahNumber ?? currentVerse?.surahNumber;
  const wordIdPrefix =
    !isPrelude && surahNum && ayahNum > 0 ? `${surahNum}:${ayahNum}` : "id" in activeItem ? activeItem.id : fitKey;

  // Surah-name announcement: the line beside the Arabic name, word by word.
  // A name with a meaning is read in two parts (the Arabic name, a pause, the
  // meaning), so its words are lit by an estimate over the spoken part; a name
  // without one (Quraysh, Ya-Sin) is spelled in this language's letters and
  // follows the Arabic name's own word timings. Urdu and languages with no
  // spelling show the Arabic name itself.
  let nameLine: { words: string[]; arabic: boolean; active: (n: number) => boolean } | null = null;
  if (isNamePrelude) {
    const nSurah = activeItem.surahNumber ?? 0;
    const arabicWords = (activeItem.textArabic ?? "").replace(/^سُورَةُ\s*/, "").split(/\s+/).filter(Boolean);
    const spoken = surahNameMeaning(translationLang, nSurah);
    const spelled = spoken ? null : surahNameTranslit(translationLang, nSurah);
    const words = (spoken ?? spelled ?? "").split(/\s+/).filter(Boolean);
    const lineWords = words.length ? words : arabicWords;
    const k = Math.max(1, arabicWords.length);
    const timings = SURAH_PRELUDE_TIMINGS[nSurah - 1];
    const arabicEnd = timings?.[timings.length - 1]?.[1] ?? 0;
    const clipEnd = Math.max(activeItem.endTime ?? 0, arabicEnd + 1);
    // Measured on the clips (silence detection, 8 Surahs): the meaning is
    // heard from ~0.38 s after the Arabic timing's end to ~0.33 s before the
    // clip's end (it has a short silence at the tail).
    const start = arabicEnd + 0.38;
    const weights = lineWords.map((w) => Math.max(1, w.length));
    const total = weights.reduce((a, b) => a + b, 0);
    const spanFrac = (currentTime ?? 0) <= start ? -1 : Math.min(1, ((currentTime ?? 0) - start) / Math.max(0.4, clipEnd - 0.33 - start));
    nameLine = {
      words: lineWords,
      arabic: !words.length,
      active: (j) => {
        if (!isPlaying) return false;
        if (spoken) {
          if (spanFrac < 0) return false;
          let acc = 0;
          for (let i = 0; i < lineWords.length; i++) {
            acc += weights[i] / total;
            if (spanFrac <= acc + 1e-6) return i === j;
          }
          return j === lineWords.length - 1;
        }
        const a = typeof propWordIndex === "number" ? propWordIndex - 1 : -1; // index 0 is "Surah"
        if (a < 0) return false;
        const n = lineWords.length;
        return n >= k ? Math.floor((j * k) / n) === a : j === Math.floor((a * n) / k);
      },
    };
  }

  const activeMeaningWordIdx = meaningSpeaking
    ? getActiveMeaningWordIndex(meaningWords, meaningCurrentTime + MEANING_LIGHT_LEAD)
    : -1;

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none px-1 sm:px-1.5 md:px-2 pt-[77px] sm:pt-24 pb-[343px] sm:pb-[371px]"
      data-verse-stage
      style={stageInsets}
    >
      <div
        ref={stageWrapRef}
        className={`pointer-events-auto relative w-full h-full min-h-0 mx-auto flex flex-col items-center justify-center select-none group ${
          showTranslation ? "max-w-5xl md:max-w-[min(94vw,max(1800px,200vh))]" : "max-w-5xl min-[1800px]:max-w-[max(64rem,min(71vw,114vh))]"
        }`}
      >
        {/* Verse Container (Permanently visible, never trapped in exit animations).
            Meaning shown → split: md+ side by side (Arabic right, meaning left),
            mobile stacked (Arabic top, meaning bottom). Each pane scrolls alone. */}
        <div
          key={itemKey}
          ref={contentRef}
          // Soft fade on the stage's top/bottom edges (below the header, above the
          // player): only text that actually reaches an edge fades out.
          style={{
            maskImage: "linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 20px), transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 20px, #000 calc(100% - 20px), transparent 100%)",
          }}
          className={`flex flex-col w-full h-full min-h-0 justify-center text-center px-2 huda-ayah-in ${
            showTranslation
              ? "items-stretch gap-3 sm:gap-4 md:flex-row-reverse md:items-center md:gap-8 lg:gap-12"
              : "items-center"
          }`}
        >
          <div
            ref={arabicPaneRef}
            data-pane
            // Owner, 2026-12-13 — "shrink + dim": while the meaning is read aloud
            // the Arabic steps back in size (the fit) AND dims here; it returns
            // when the recitation resumes. Only in the split (meaning-shown) view.
            style={{ opacity: showTranslation && meaningSpeaking ? 0.45 : 1 }}
            className={`transition-opacity duration-500 flex flex-col min-h-0 max-h-full overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain no-scrollbar ${
              // Stacked (mobile): Arabic keeps its fitted height (≤ 68%) and never
              // shrinks — the meaning pane below takes the rest and scrolls.
              // Padding equals the stage's fade strips (20px top / 20px bottom), so
              // a pane scrolled fully to an edge still shows that line clearly.
              showTranslation
                ? "shrink-0 max-h-[68%] pt-[20px] md:pb-[20px] md:max-h-full md:shrink md:flex-[1.35] md:basis-0 md:min-w-0"
                : "w-full pt-[20px] pb-[20px]"
            }`}
          >
          {/* Leading is repeated at md/lg: md:text-* / lg:text-* carry a fixed px
              line-height that would override sm:leading and not scale with auto-fit. */}
          {/* Word row is block-level flex, not inline-flex: an inline-flex row sits on
              the h2's baseline and hangs below its line box, which reads as overflow
              and blocks auto-fit growth. */}
          {/* Main Quran Arabic Calligraphy (Centred, Bold, Glow/Shadow, Voice-Synchronized) */}
          <h2
            data-fit-text
            data-fit-min={22}
            data-fit-min-land={34}
            data-fit-land={56}
            data-fit-max={84}
            data-fit-max-tablet={56}
            data-fit-max-mobile={44}
            dir="rtl"
            lang="ar"
            className={`font-arabic ${indoPak ? "quran-indopak" : ""} ${tanzilFallback ? "quran-tanzil" : ""} font-normal text-white text-center leading-[1.9] sm:leading-[2] md:leading-[2] lg:leading-[2] phoneland:leading-[1.9] quran-arabic-shadow max-w-4xl ${showTranslation ? "md:max-w-none" : "min-[1800px]:max-w-[max(56rem,min(62vw,100vh))]"} m-auto px-2 sm:px-4 md:px-2 py-2 sm:py-3 ${arabicSizeClass}`}
          >
            {displayWords.length > 0 ? (
              <span
                ref={wordRowRef}
                // Word gap: a little over the Hafs font's space (0.22em), floored at Quran.com's
                // 0.375rem. quran-glyph-dropshadow: a single drop-shadow for the
                // glyph row on WebKit, where per-glyph text-shadows are dropped.
                className={`flex flex-wrap justify-center items-center [--word-gap:max(0.375rem,0.35em)] ${
                  !indoPak && !tanzilFallback ? "quran-glyph-dropshadow" : ""
                }`}
              >
                {displayWords.map((w, idx) => {
                  const wordId = `${wordIdPrefix}:${idx + 1}`;
                  const state: WordState = !hasWordTiming
                    ? "ayah"
                    : idx === shownWordIndex
                    ? "active"
                    : (shownWordIndex !== -1
                        ? idx < shownWordIndex
                        : typeof currentTime === "number" && currentTime >= (w.endTime ?? 0))
                    ? "past"
                    : "future";
                  const wordEl = (
                    <QuranWord
                      key={`${idx}-${w.word}`}
                      id={wordId}
                      idx={idx}
                      text={w.word}
                      state={state}
                      glyphCode={w.glyph?.[0]}
                      glyphPage={w.glyph?.[1]}
                      tajweed={tajweed}
                      sajdah={!isPrelude && isSajdahWord(surahNum, ayahNum, idx)}
                      onSelect={hasWordTiming ? handleWordSelect : undefined}
                    />
                  );
                  // Keep the ayah-end ornament glued to the LAST word so it never
                  // wraps onto a line of its own.
                  if (idx === displayWords.length - 1 && showOrnament) {
                    return (
                      <span key={`${idx}-${w.word}-end`} className="quran-word-end inline-flex items-center whitespace-nowrap">
                        {wordEl}
                        {/* Ayah of prostration: the Sajdah icon, in place of the font's ۩. */}
                        {!isPrelude && isSajdah(surahNum, ayahNum) && (
                          <PrayerRugIcon role="img" aria-label={t(language, "Sajdah")} className="ml-2 text-[0.6em] text-amber-300 select-none" />
                        )}
                        {glyphs?.e ? (
                          <span
                            aria-label={`${word("ayah", language)} ${ayahNum}`}
                            className="select-none"
                            style={glyphStyle(glyphs.e[1], tajweed)}
                          >
                            {glyphs.e[0]}
                          </span>
                        ) : (
                          <AyahOrnament n={ayahNum} indoPak={indoPak} inRow />
                        )}
                      </span>
                    );
                  }
                  return wordEl;
                })}
              </span>
            ) : (
              <span>
                {activeItem.textArabic}
                {showOrnament && (
                  <AyahOrnament n={ayahNum} indoPak={indoPak} />
                )}
              </span>
            )}
          </h2>
          </div>

          {/* English / Tamil Meaning — left column on md+, bottom pane on mobile */}
          {showTranslation && (
            <div
              ref={meaningPaneRef}
              data-pane
              // Dim while the Arabic is recited; full strength (and the larger
              // fitted size) when the meaning itself is read aloud.
              style={{ opacity: meaningSpeaking || isNamePrelude ? 1 : 0.6 }}
              className="transition-opacity duration-500 flex flex-col min-h-0 max-h-full overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain no-scrollbar pb-[20px] md:pt-[20px] md:flex-1 md:basis-0 md:min-w-0 md:pr-6 lg:pr-10 relative md:[background:linear-gradient(to_bottom,transparent,rgb(255_255_255/0.22)_50%,transparent)_right/1px_100%_no-repeat]"
            >
            <p
              data-fit-text
              data-fit-min={13}
              data-fit-min-land={17}
              data-fit-land={22}
              data-fit-max={30}
              data-fit-max-tablet={26}
              data-fit-max-mobile={24}
              lang={meaning.id}
              dir={meaning.dir}
              style={meaning.font && meaning.id !== "ta" ? { fontFamily: meaning.font } : undefined}
              className={`${meaning.id === "ta" ? "font-tamil" : meaning.font ? "" : "font-serif sm:font-sans"} ${meaning.dir === "rtl" ? "md:text-right" : "md:text-left tracking-wide"} font-normal ${meaningSpeaking && !meaningWords ? "text-amber-200" : "text-sand-50"} text-center leading-[1.8] sm:leading-[2.1] md:leading-[2.1] lg:leading-[2.1] quran-translation-shadow [overflow-wrap:anywhere] px-4 sm:px-6 md:px-2 max-w-3xl md:max-w-none m-auto transition-[opacity,color] duration-300 ${meaningPending ? "opacity-0" : ""} ${translationSizeClass}`}
            >
              {meaningWords && meaningWords.length > 0 ? (
                meaningWords.map(([w, begin], idx) => {
                  const isActive = meaningSpeaking && idx === activeMeaningWordIdx;
                  return (
                    <span
                      key={idx}
                      data-mword-idx={idx}
                      // Owner, 2026-12-15: like an Arabic word, a tapped
                      // meaning word is read aloud from there.
                      onClick={
                        meaningTapKey
                          ? () => {
                              if (window.getSelection()?.toString()) return;
                              onSeekToMeaningWord?.(meaningTapKey, Math.max(0, begin - 0.05));
                            }
                          : undefined
                      }
                      className={`inline transition-[color,text-shadow] duration-100 ${meaningTapKey ? "cursor-pointer" : ""} ${
                        // No bolder weight on the spoken word: a wider word
                        // re-wrapped the meaning while it was read (owner,
                        // 2026-12-15). Colour and glow don't move anything.
                        isActive
                          ? "text-amber-300 quran-word-glow"
                          : meaningSpeaking
                            ? "text-sand-100/75"
                            : "text-sand-50"
                      }`}
                    >
                      {w}
                      {idx < meaningWords.length - 1 ? " " : ""}
                    </span>
                  );
                })
              ) : nameLine ? (
                nameLine.words.map((w, j) => (
                  <span
                    key={j}
                    lang={nameLine.arabic ? "ar" : undefined}
                    dir={nameLine.arabic ? "rtl" : undefined}
                    // Urdu's Nastaliq draws small at the same size as Tamil or
                    // Arabic and a name is a word or two: a step up (owner,
                    // 2026-12-19).
                    style={!nameLine.arabic && translationLang === "ur" ? { fontSize: "1.3em" } : undefined}
                    className={`inline transition-[color,text-shadow] duration-100 ${nameLine.arabic ? "font-arabic" : ""} ${
                      nameLine.active(j) ? "text-amber-300 quran-word-glow" : "text-sand-100/75"
                    }`}
                  >
                    {w}
                    {j < nameLine.words.length - 1 ? " " : ""}
                  </span>
                ))
              ) : (
                translationLang === "ta"
                  ? activeItem.textTamil || activeItem.textEnglish
                  : translationLang === "en" || meaningMissing
                    ? activeItem.textEnglish
                    : extraMeaning ?? ""
              )}
            </p>
            {/* Owner, 2026-12-15: the meaning's words still loading (a slow
                network) — a shimmer where they will be, not an empty column. */}
            {meaningPending && (
              <div
                aria-hidden
                dir={meaning.dir}
                className="pointer-events-none absolute inset-x-0 top-0 bottom-[20px] md:top-[20px] md:right-6 lg:right-10 min-h-[104px] flex flex-col justify-center gap-4 px-6 md:px-2"
              >
                {[92, 100, 84, 60].map((w, k) => (
                  <div key={k} className="skeleton !bg-white/[0.16] h-3.5 shrink-0 rounded-full mx-auto md:mx-0" style={{ width: `${w}%` }} />
                ))}
              </div>
            )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
