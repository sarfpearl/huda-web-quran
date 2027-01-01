"use client";

import { setCornerOrigin, useLingering } from "@/lib/useLingering";
import { useState, useEffect, useRef, isValidElement, cloneElement, type ReactElement } from "react";
import Image from "next/image";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import {
  isSurahTrackId,
  isQuranTrackId,
  type QuranReciter,
  getDefaultReciter,
  reciterHasWordTiming,
  reciterHasWordTimingFor,
} from "@/lib/data/service";
import { ImamQuranIcon, VideoCameraIcon, ImageIcon, LanguageIcon, CloseIcon, SearchIcon } from "@/components/ui/Icon";
import { t, type UiLang } from "@/lib/uiLang";
import { TimeLocationWidget } from "@/components/navigation/TimeLocationWidget";
import { HoverTooltips } from "@/components/player/HoverTooltips";
import { TRANSLATIONS, matchesTranslation, translationInfo, type TranslationLang } from "@/lib/data/translations";
import { ReciterPickerModal } from "./ReciterPickerModal";
import { MeaningAudioGroup, Switch, type MeaningAudioSettings } from "./MeaningAudioGroup";
import { isMeaningLang } from "@/lib/data/meaningAudio";
import { OPEN_RECITERS_EVENT } from "@/lib/settingsEvents";
import { TOUR_SESSION_EVENT, type TourSessionDetail } from "@/lib/tour/session";
import { TAJWEED_LEGEND } from "@/lib/data/quranGlyphs";
import { WaqfLegend } from "./WaqfLegend";
import { AccountAvatar } from "./AccountAvatar";

/** How long the Tajweed panel stays open untouched before hiding itself. */
const TAJWEED_AUTO_HIDE_MS = 4000;
import { ActionSheet, StickySearch } from "@/components/ui/ActionSheet";
import { ArrowExpandIcon, ArrowShrinkIcon, CheckIcon } from "@/components/ui/Icon";
import { SELECTED, SELECTED_BADGE, SELECTED_TAB, TAB, TAB_TRACK, UNSELECTED_TAB } from "@/components/ui/selection";
import type { QuranScript } from "@/lib/data/quranGlyphs";
import { PAGES_NOTE } from "@/lib/data/quranScript";

/** Reading mode's text sizes, × the base size. */
export const READER_SCALES = [0.8, 0.9, 1, 1.15, 1.25, 1.4, 1.6, 1.8];

/** The starting size: 125% on a phone / tablet (owner), 100% on a desktop. */
export function defaultReaderScale(): number {
  if (typeof window === "undefined") return 1;
  return window.matchMedia("(max-width: 1023px), (pointer: coarse)").matches ? 1.25 : 1;
}

interface ImmersiveHeaderProps {
  visualMode?: "video" | "image";
  onToggleVisualMode?: () => void;
  language?: UiLang;
  /** The ayah-meaning language and its picker (Off is `showMeaning`). */
  translationLang?: TranslationLang;
  onChooseTranslation?: (lang: TranslationLang) => void;
  /** Ayah meaning (translation) visibility + toggle */
  showMeaning?: boolean;
  onToggleMeaning?: () => void;
  /** Meaning read aloud + voice, in the translation sheet; unset until published. */
  meaningAudio?: MeaningAudioSettings;
  /** Reading mode: text only (every other control hidden) + toggle. */
  focus?: { on: boolean; onToggle: () => void };

  /** Tajweed colouring of the verse text + toggle */
  showTajweed?: boolean;
  onToggleTajweed?: () => void;
  /** Mushaf script and its picker (shown in the Tajweed panel when enabled). */
  script?: QuranScript;
  onChooseScript?: (script: QuranScript) => void;
  selectedReciter?: QuranReciter;
  onSelectReciter?: (reciter: QuranReciter) => void;
  isQuranActive?: boolean;
  /** Whether currently playing a 30 Juz track */
  isJuz?: boolean;
  /** Optional leading control rendered before the language toggle (e.g. QA HUD). */
  qaHud?: React.ReactNode;
  /** Control rendered right after the image/video toggle (Comments). */
  afterVisualToggle?: React.ReactNode;
  children?: React.ReactNode;
}

export function ImmersiveHeader({
  visualMode = "video",
  onToggleVisualMode,
  language = "en",
  translationLang = language,
  onChooseTranslation,
  showMeaning = true,
  onToggleMeaning,
  meaningAudio,
  focus,
  showTajweed = false,
  onToggleTajweed,
  script = "uthmani",
  onChooseScript,
  selectedReciter = getDefaultReciter(),
  onSelectReciter,
  isQuranActive = true,
  isJuz = false,
  qaHud,
  afterVisualToggle,
  children,
}: ImmersiveHeaderProps) {
  const player = useAudioPlayer();
  const bayan = player.current;
  // Only one header popover open at a time.
  const [activePopover, setActivePopover] = useState<"reciter" | "qa" | "tajweed" | null>(null);
  // The Tajweed panel closes on any press outside it, or Escape.
  const tajweedRef = useRef<HTMLDivElement>(null);
  // Hover tooltips under the round header buttons (those with data-tooltip).
  const controlsRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (activePopover !== "tajweed") return;
    const onDown = (ev: PointerEvent) => {
      if (!tajweedRef.current?.contains(ev.target as Node)) setActivePopover(null);
    };
    const onKey = (ev: KeyboardEvent) => ev.key === "Escape" && setActivePopover(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [activePopover]);
  // It also hides itself a few seconds after opening — held while the pointer
  // is over it or a keyboard user is inside it; flipping the switch restarts the clock.
  const [tajweedHeld, setTajweedHeld] = useState(false);
  useEffect(() => {
    if (activePopover !== "tajweed" || tajweedHeld) return;
    const timer = window.setTimeout(() => setActivePopover(null), TAJWEED_AUTO_HIDE_MS);
    return () => window.clearTimeout(timer);
  }, [activePopover, tajweedHeld, showTajweed]);
  const isReciterSelectorOpen = activePopover === "reciter";
  // Tajweed popover: opens out of / folds back into its top-right corner.
  const tajweedPop = useLingering(activePopover === "tajweed");
  // Settings › Reciter opens the same picker.
  useEffect(() => {
    const open = () => setActivePopover("reciter");
    window.addEventListener(OPEN_RECITERS_EVENT, open);
    return () => window.removeEventListener(OPEN_RECITERS_EVENT, open);
  }, []);
  const [translationSheetOpen, setTranslationSheetOpen] = useState(false);
  // The sheet's language search; cleared whenever the sheet closes.
  const [langQuery, setLangQuery] = useState("");
  useEffect(() => {
    if (!translationSheetOpen) setLangQuery("");
  }, [translationSheetOpen]);
  // The tap-to-try tour: whatever it opened here closes when its step ends
  // (Next, Back, Skip, OK; a keyboard Next makes no outside press).
  useEffect(() => {
    const onTour = (e: Event) => {
      if ((e as CustomEvent<TourSessionDetail>).detail?.phase === "begin") return;
      setActivePopover(null);
      setTranslationSheetOpen(false);
    };
    window.addEventListener(TOUR_SESSION_EVENT, onTour);
    return () => window.removeEventListener(TOUR_SESSION_EVENT, onTour);
  }, []);
  const q = langQuery.trim().toLowerCase();
  const langChoices = q ? TRANSLATIONS.filter((c) => matchesTranslation(c, q)) : TRANSLATIONS;
  // Picking a language shows the meaning in it (the title bar switch turns it off).
  const chooseTranslation = (id: TranslationLang) => {
    if (translationLang !== id) onChooseTranslation?.(id);
    if (!showMeaning) onToggleMeaning?.();
  };

  const current = translationInfo(translationLang);
  const [headerAvatarError, setHeaderAvatarError] = useState(false);
  const reciterTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setHeaderAvatarError(false);
  }, [selectedReciter.id]);

  const isPlayingQuran =
    (isQuranActive || (bayan ? isSurahTrackId(bayan.id) : false)) && player.isPlaying;

  // Translation language toggle is meaningful for Word Sync reciters whenever
  // verse text is (or, once Play is pressed, will be) on screen — every Surah,
  // and a Juz in a Word Sync reciter's voice, which always plays per ayah. Shown
  // from the moment the Juz is cued, like a Surah (owner, 2026-11-25), not only
  // after Play sets player.ayahSequence.
  // A Surah whose streamed recording doesn't match the reciter's timings plays
  // audio-only (no verse text), so no toggle there either.
  const surahOnAir = bayan && isSurahTrackId(bayan.id) ? Number(bayan.id.replace(/\D+/g, "")) : null;
  const showLanguageToggle = isJuz
    ? reciterHasWordTiming(selectedReciter)
    : reciterHasWordTimingFor(selectedReciter, surahOnAir);

  const handleToggleReciterSelector = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActivePopover((prev) => (prev === "reciter" ? null : "reciter"));
  };

  // Inject controlled open state into the QA HUD so it closes when another
  // header popover (reciter) opens, and vice versa.
  const qaHudControlled =
    qaHud && isValidElement(qaHud)
      ? cloneElement(qaHud as ReactElement<{ open?: boolean; onOpenChange?: (v: boolean) => void }>, {
          open: activePopover === "qa",
          onOpenChange: (v: boolean) => setActivePopover(v ? "qa" : null),
        })
      : qaHud;

  return (
    <header data-scene-header className="absolute top-0 inset-x-0 z-50 flex items-center justify-between gap-1 min-[360px]:gap-1.5 w-full max-w-[100vw] px-2 sm:px-8 pt-[calc(max(env(safe-area-inset-top),var(--vv-top,0px))+var(--header-gap,1rem))] pb-4 pointer-events-none box-border">
      {/* Focus reading: only the way back; the rest stays mounted, hidden. */}
      {focus?.on && (
        <div ref={focusRef} className="ml-auto">
          <HoverTooltips container={focusRef} placement="bottom" selector="[data-tooltip]" />
          <button
            type="button"
            onClick={focus.onToggle}
            data-tour="show-controls"
            data-focus-exit=""
            aria-label={t(language, "Show the controls")}
            data-tooltip={t(language, "Show the controls")}
            className={FOCUS_BTN}
          >
            <ArrowShrinkIcon className="h-5 w-5" />
          </button>
        </div>
      )}
      <div className={focus?.on ? "hidden" : "contents"}>
      {/* Top Left Time & Location */}
      <div data-tour="prayer" className="contents"><TimeLocationWidget /></div>

      {/* Top Right Header Controls */}
      <div ref={controlsRef} className="flex items-center gap-1 min-[360px]:gap-1.5 sm:gap-2 shrink-0">
        <HoverTooltips container={controlsRef} placement="bottom" selector="[data-tooltip]" />
        {/* QA HUD pill (leading, before the language toggle) */}
        {qaHudControlled}

        {/* Ayah translation: opens a sheet to pick Off or a language
            (only when verse text is on screen) */}
        {/* Text only (focus): reading mode where there's room, and a phone in
            landscape — first in the row, before Translation. Text size is in
            Settings and a pinch on the text. */}
        {focus && (
          <button
            type="button"
            onClick={focus.onToggle}
            data-tour="text-only"
            aria-label={t(language, "Show only the text")}
            data-tooltip={t(language, "Show only the text")}
            // A phone held upright has no room: ⤢ sits in the player card's row.
            className={`max-md:hidden phoneland:!grid ${FOCUS_BTN}`}
          >
            <ArrowExpandIcon className="h-5 w-5" />
          </button>
        )}

        {onToggleMeaning && showLanguageToggle && (
          <button
            type="button"
            onClick={() => setTranslationSheetOpen(true)}
            data-tour="translation"
            aria-haspopup="dialog"
            aria-label={
              showMeaning
                ? t(language, "Translation: {name} — change", { name: current.hint.split(" · ")[0] })
                : t(language, "Translation: off — choose a language")
            }
            data-tooltip={t(language, "Translation")}
            className={`tap-44 pointer-events-auto flex items-center gap-1 justify-center h-9 min-[360px]:h-10 min-[400px]:h-11 sm:h-12 px-2.5 min-[400px]:px-3 sm:px-3.5 shrink-0 rounded-full bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-lg text-xs sm:text-sm font-semibold tracking-wide transition-all active:scale-90 cursor-pointer hover:text-white hover:bg-black/20 hover:border-white/30 ${
              showMeaning ? "text-amber-300" : "text-white/60"
            }`}
          >
            {/* Translate icon; dimmed (not slashed) when the translation is hidden */}
            <LanguageIcon className="h-5 w-5" />
            <span
              className={`hidden sm:inline text-[10px] sm:text-xs ${showMeaning && current.id === "ta" ? "font-tamil" : ""}`}
              style={showMeaning && current.font && current.id !== "ta" ? { fontFamily: current.font } : undefined}
            >
              {!showMeaning ? t(language, "Translation") : current.label}
            </span>
          </button>
        )}
        <ActionSheet
          open={translationSheetOpen}
          onClose={() => setTranslationSheetOpen(false)}
          label={t(language, "Choose the translation language")}
          tourSheet="translation"
          scrollAll
          header={
            <>
          {/* Laid out like the reciter picker: title bar, search, list of cards */}
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className={`text-sm sm:text-base font-bold leading-tight tracking-tight text-white`}>{t(language, "Translation")}</h3>
              <p className={`mt-0.5 text-[11px] leading-none text-sand-300/70`}>{t(language, "Choose the meaning language")}</p>
            </div>
            <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTranslationSheetOpen(false)}
              aria-label={t(language, "Close translation languages")}
              className="tap-44 grid h-7 w-7 place-items-center rounded-full bg-white/10 text-sand-300 transition-all hover:bg-white/20 hover:text-white active:scale-95 cursor-pointer"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
            </div>
          </div>
            </>
          }
        >
          {/* The same switches as Settings › Translation. Off = Arabic only:
              the meaning voice shows, greyed out; the languages once it's on. */}
          <div className="mb-3 space-y-2.5">
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <Switch on={showMeaning} label={t(language, "Show translation")} onToggle={() => onToggleMeaning?.()} />
            </div>
            {meaningAudio && <MeaningAudioGroup {...meaningAudio} supported={isMeaningLang(translationLang)} disabled={!showMeaning} />}
          </div>
          {showMeaning && (
          <>
          <StickySearch className="mb-1">
          <div className="relative">
            <input
              type="text"
              value={langQuery}
              onChange={(e) => setLangQuery(e.target.value)}
              placeholder={t(language, "Search languages...")}
              aria-label={t(language, "Search languages")}
              className={`w-full rounded-full bg-black/40 border border-white/10 px-3 py-2 pl-9 text-xs text-white placeholder:text-sand-300/40 focus:border-emerald-400/50 focus:outline-none focus:ring-1 focus:ring-emerald-400/50`}
            />
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sand-300/50" />
          </div>
          </StickySearch>
          <div className="space-y-1.5" role="radiogroup" aria-label={t(language, "Translation language")}>
            {langChoices.length === 0 && (
              <p className={`py-6 text-center text-xs text-sand-300/60`}>
                {t(language, "No language found for “{q}”", { q: langQuery.trim() })}
              </p>
            )}
            {langChoices.map((c) => {
              // The language stays marked while off, so it's clear which one turns on.
              const selected = translationLang === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    chooseTranslation(c.id);
                    setTranslationSheetOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    selected
                      ? showMeaning
                        ? SELECTED
                        : "bg-white/[0.04] border-dashed border-white/25 text-sand-100/70"
                      : "bg-white/[0.04] border-white/5 text-sand-100 hover:bg-white/[0.08] hover:border-white/15"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    {/* A circle with the language's own first letter. */}
                    <span
                      aria-hidden="true"
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-base font-bold text-sand-50 ${c.id === "ta" ? "font-tamil" : ""}`}
                      style={c.font && c.id !== "ta" ? { fontFamily: c.font } : undefined}
                    >
                      {[...c.label][0]}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span
                        className={`truncate text-sm font-bold ${c.id === "ta" ? "font-tamil" : ""}`}
                        style={c.font && c.id !== "ta" ? { fontFamily: c.font } : undefined}
                      >
                        {c.label}
                      </span>
                      <span className={`truncate text-xs ${selected && showMeaning ? "text-sand-100/75" : "text-sand-200/60"}`}>{c.hint}</span>
                    </span>
                  </span>
                  {selected && (
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${showMeaning ? SELECTED_BADGE : "border border-white/25 text-sand-300/60"}`}>
                      <CheckIcon className="text-sm" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          </>
          )}
        </ActionSheet>

        {/* Tajweed: opens a panel with the on/off switch and the colour legend
            (only when verse text is on screen). The panel is positioned against
            the header, so it stays on screen on narrow phones. */}
        {onToggleTajweed && showLanguageToggle && (
          <div
            ref={tajweedRef}
            onPointerEnter={(e) => e.pointerType === "mouse" && setTajweedHeld(true)}
            onPointerLeave={() => setTajweedHeld(false)}
            onFocus={(e) => e.target.matches(":focus-visible") && setTajweedHeld(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setTajweedHeld(false)}
          >
            <button
              type="button"
              onClick={() => setActivePopover((prev) => (prev === "tajweed" ? null : "tajweed"))}
              aria-expanded={activePopover === "tajweed"}
              aria-haspopup="dialog"
              aria-label={t(language, "Tajweed")}
              data-tour="tajweed"
              data-tooltip={t(language, "Tajweed colours")}
              className={`tap-44 pointer-events-auto flex items-center gap-1 justify-center h-9 min-[360px]:h-10 min-[400px]:h-11 sm:h-12 px-2.5 min-[400px]:px-3 sm:px-3.5 shrink-0 rounded-full bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-lg text-xs sm:text-sm font-semibold tracking-wide transition-all active:scale-90 cursor-pointer hover:text-white hover:bg-black/20 hover:border-white/30 ${
                showTajweed ? "text-amber-300" : "text-white/60"
              }`}
            >
              <TajweedIcon on={showTajweed} className="h-5 w-5" />
              <span className={`hidden sm:inline text-[10px] sm:text-xs`}>
                {t(language, "Tajweed")}
              </span>
            </button>
            {tajweedPop.shown && (
              <div
                ref={(el) => setCornerOrigin(el, '[data-tour="tajweed"]')}
                role="dialog"
                data-tour-sheet="tajweed"
                aria-label={t(language, "Tajweed colours")}
                // Capped to the screen. IndoPak: the script tabs and the waqf
                // chips stay put, only the signs scroll; otherwise all scrolls.
                className={`pointer-events-auto absolute right-2 sm:right-8 top-[calc(100%-0.5rem)] z-50 w-[min(18rem,calc(100vw-1rem))] max-h-[calc(100dvh-max(env(safe-area-inset-top),var(--vv-top,0px))-5.5rem)] ${script === "indopak" ? "flex flex-col" : "overflow-y-auto overscroll-contain no-scrollbar"} rounded-2xl bg-black/70 backdrop-blur-xl border border-white/15 shadow-2xl p-3 text-sand-50 ${tajweedPop.closing ? "huda-corner-out" : "huda-corner-in"}`}
              >
                {/* Mushaf script: Uthmani (Madani) or IndoPak */}
                {onChooseScript && (
                  // The divider separates it from the Tajweed switch, which IndoPak doesn't have.
                  <div className={`px-1 ${script === "indopak" ? "flex min-h-0 flex-col pb-1" : "mb-2 border-b border-white/10 pb-3"}`}>
                    <p className={`mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-sand-300/70`}>{t(language, "Script")}</p>
                    <div role="radiogroup" aria-label={t(language, "Quran script")} className={TAB_TRACK}>
                      {SCRIPT_CHOICES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          role="radio"
                          aria-checked={script === c.id}
                          onClick={() => onChooseScript(c.id)}
                          className={`${TAB} ${script === c.id ? SELECTED_TAB : UNSELECTED_TAB}`}
                        >
                          {t(language, c.label)}
                        </button>
                      ))}
                    </div>
                    <p className="mt-2 px-1 text-[11px] leading-snug text-sand-200/60">{t(language, PAGES_NOTE)}</p>
                    {/* IndoPak: a key to the waqf (stop) signs in the text. */}
                    {script === "indopak" && <WaqfLegend lang={language} scrollList />}
                  </div>
                )}
                {/* Tajweed colours exist for the Uthmani script only: no switch in IndoPak */}
                {script !== "indopak" && (
                  <>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={showTajweed}
                      onClick={onToggleTajweed}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2 hover:bg-white/5 cursor-pointer"
                    >
                      <span className="text-sm font-semibold">{t(language, "Tajweed colours")}</span>
                      <span
                        aria-hidden="true"
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${showTajweed ? "bg-amber-400/90" : "bg-white/20"}`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${showTajweed ? "left-[1.375rem]" : "left-0.5"}`}
                        />
                      </span>
                    </button>
                    <ul className={`mt-1 grid gap-1.5 px-2 pb-1 pt-2 border-t border-white/10 ${showTajweed ? "" : "opacity-50"}`}>
                      {TAJWEED_LEGEND.map((r) => (
                        <li key={r.color} className="flex items-center gap-2.5 text-xs text-sand-100/90">
                          <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: r.color }} />
                          <span>{t(language, r.en)}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Quran Voice / Reciter Selector Control */}
        <div className="relative">
          <button
            ref={reciterTriggerRef}
            type="button"
            onClick={handleToggleReciterSelector}
            data-tour="reciter"
            className="pointer-events-auto relative grid h-9 w-9 min-[360px]:h-10 min-[360px]:w-10 min-[400px]:h-11 min-[400px]:w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-full bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-lg text-white hover:bg-black/20 hover:border-white/30 active:scale-90 transition-all cursor-pointer tap-44"
            data-tooltip={t(language, "Reciter · {name}", { name: selectedReciter.displayName })}
            aria-label={t(language, "Choose Quran Reciter (Current: {name})", { name: selectedReciter.displayName })}
            aria-expanded={isReciterSelectorOpen}
            aria-haspopup="dialog"
          >
            <div className="relative h-full w-full p-0.5 rounded-full overflow-hidden">
              <div className="absolute inset-0 grid place-items-center text-sand-200">
                <ImamQuranIcon className="text-2xl" />
              </div>
              {selectedReciter.photoUrl && !headerAvatarError && (
                <Image
                  key={selectedReciter.id}
                  src={selectedReciter.photoUrl}
                  alt={selectedReciter.name}
                  width={44}
                  height={44}
                  unoptimized={true}
                  className="absolute inset-0 h-full w-full rounded-full object-cover"
                  onError={() => setHeaderAvatarError(true)}
                />
              )}
            </div>
          </button>

          {/* Playing indicator — kept outside the photo circle, whose
              overflow-hidden would clip it. */}
          {isPlayingQuran && (
            <span className="absolute top-0.5 right-0.5 z-10 flex h-2 w-2 pointer-events-none">
              {/* Rippling double ping */}
              <span className="animate-ping [animation-iteration-count:3] absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="animate-ping [animation-iteration-count:3] absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-60 [animation-delay:0.6s]" />
              {/* Glowing pulsing core with crisp white edge */}
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 ring-[1.5px] ring-slate-950/80 shadow-[0_0_8px_2px_rgba(16,185,129,0.95)] animate-pulse [animation-iteration-count:3]" />
            </span>
          )}

          {/* Compact Glassmorphism Reciter Selection Popover */}
          <ReciterPickerModal
            isOpen={isReciterSelectorOpen}
            onClose={() => setActivePopover((prev) => (prev === "reciter" ? null : prev))}
            selectedReciter={selectedReciter}
            onSelectReciter={(reciter) => {
              onSelectReciter?.(reciter);
            }}
            isPlayingQuran={isPlayingQuran}
            isJuz={isJuz}
            triggerRef={reciterTriggerRef}
          />
        </div>

        {/* Video Mode / Image Mode Toggle Button */}
        {onToggleVisualMode && (
          <button
            type="button"
            onClick={onToggleVisualMode}
            className="tap-44 pointer-events-auto grid h-9 w-9 min-[360px]:h-10 min-[360px]:w-10 min-[400px]:h-11 min-[400px]:w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-full bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-lg text-sand-300 hover:text-white hover:bg-black/20 hover:border-white/30 active:scale-90 transition-all cursor-pointer"
            title={
              visualMode === "video"
                ? t(language, "Video Mode Active (Click to switch to Image Mode)")
                : t(language, "Image Mode Active (Click to switch to Video Mode)")
            }
            aria-label={
              visualMode === "video"
                ? t(language, "Switch to Image Mode")
                : t(language, "Switch to Video Mode")
            }
          >
            {visualMode === "video" ? (
              <VideoCameraIcon className="h-5 w-5 text-sand-200" />
            ) : (
              <ImageIcon className="h-5 w-5 text-sand-200" />
            )}
          </button>
        )}

        {/* Comments (next to the image/video toggle) */}
        {afterVisualToggle}

        {/* Category Picker Menu (Menu.svg) */}
        {children}

        {/* Profile picture (login): the last one on the right, every size. */}
        <AccountAvatar />
      </div>
      </div>
    </header>
  );
}

const FOCUS_BTN =
  "tap-44 pointer-events-auto grid h-9 w-9 min-[360px]:h-10 min-[360px]:w-10 min-[400px]:h-11 min-[400px]:w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-full bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-lg text-white hover:bg-black/20 hover:border-white/30 active:scale-90 transition-all cursor-pointer";

/** Three rule-coloured dots (Tajweed on) or muted outlines (off). */
function TajweedIcon({ on, className }: { on: boolean; className?: string }) {
  const dots: [number, number, string][] = [
    [7, 8, "#ff8e3b"],
    [17, 8, "#3c84d5"],
    [12, 16.5, "#26b55d"],
  ];
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      {dots.map(([cx, cy, c]) => (
        <circle
          key={c}
          cx={cx}
          cy={cy}
          r={3.6}
          fill={on ? c : "none"}
          stroke={on ? "none" : "currentColor"}
          strokeWidth={1.8}
        />
      ))}
    </svg>
  );
}

export const SCRIPT_CHOICES: { id: QuranScript; label: string }[] = [
  { id: "uthmani", label: "Uthmani" },
  { id: "indopak", label: "IndoPak" },
];
