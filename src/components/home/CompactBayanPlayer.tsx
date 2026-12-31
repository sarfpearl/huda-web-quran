"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { landscapeQuery } from "@/lib/landscape";
import Image from "next/image";
import type { BayanWithRelations } from "@/types/bayan";
import { useAudioPlayer, END_MODES } from "@/contexts/AudioPlayerContext";
import { CoverArt } from "@/components/ui/CoverArt";
import { HudaLoader } from "@/components/ui/HudaLoader";
import { PlayIcon, PauseIcon, NextIcon, PrevIcon, PlaylistAddIcon, ShareIcon, ShuffleIcon, RepeatOneIcon, PlayNextIcon, EqualizerIcon, ChevronDownIcon, VolumeIcon, MuteIcon, BookmarkIcon, BookmarkAddIcon, ArrowLeftDoubleIcon, ArrowRightDoubleIcon } from "@/components/ui/Icon";
import { formatClock } from "@/lib/utils";
import {
  isQuranTrack,
  isQuranTrackId,
  isSurahTrackId,
  getSurahByTrackId,
  getQuranJuzByTrackId,
  quranContentLabel,
  QURAN_TRACKS,
  SURAH_TRACKS,
  quranImageUrl,
  mediaUrl,
  getSurahTracksForReciter,
  resolveActiveReciter,
  reciterHasWordTiming,
} from "@/lib/data/service";
import {
  getVoiceProgressInVerse,
  type AyahVerse,
  type RecitationSegment,
} from "@/lib/data/quranVerses";
import type { QuranSurah } from "@/lib/data/quran";
import { haptic } from "@/lib/haptics";
import { SURAH_DURATIONS } from "@/lib/data/surahDurations";
import { isRtl, surahNameIn, t, useUiLang, word, type UiLang } from "@/lib/uiLang";
import { HoverTooltips } from "@/components/player/HoverTooltips";
import { VoiceBars } from "@/components/player/VoiceBars";
import { useOnline } from "@/lib/useOnline";
import { TOUR_EXPAND_PLAYER_EVENT, TOUR_STATE_EVENT } from "@/lib/tour/steps";
import { onTourClip } from "@/lib/tour/clip";

interface CompactBayanPlayerProps {
  bayan: BayanWithRelations;
  /** Play while `bayan` isn't loaded yet (a Juz link plays its Juz ayah by ayah). */
  onPlayIdle?: () => void;
  surahTracks?: BayanWithRelations[];
  activeSurah?: QuranSurah | null;
  currentVerse?: AyahVerse | null;
  currentSegment?: RecitationSegment | null;
  segments?: RecitationSegment[];
  totalVerses?: number;
  activeVerseIndex?: number;
  language?: UiLang;
  onToggleLanguage?: () => void;
  showTranslation?: boolean;
  onToggleShowTranslation?: () => void;
  onSeekToVerse?: (verseIndex: number, totalVerses: number) => void;
  /** Rendered at the top of the right-hand action stack (view count). */
  viewSlot?: React.ReactNode;
  /** Ayah step controls (« ») — shown between track prev/next when provided */
  onPrevVerse?: () => void;
  onNextVerse?: () => void;
  /** What |< / >| step through — used for their tooltips. */
  trackKind?: "Surah" | "Juz" | null;
  /** Estimated Juz clock for per-ayah Juz playback (seconds). */
  juzTiming?: { elapsed: number; total: number } | null;
  /** Override |< / >| (e.g. a per-ayah Juz steps to the previous / next Juz). */
  onPrevTrack?: () => void;
  onNextTrack?: () => void;
  /** Element below the card (the stats frame's bottom strip). While compact,
   *  the Surah / Juz name and the Ayat steps are portalled into it. */
  footerSlot?: HTMLElement | null;
  /** Leads the compact footer strip, before the Surah / Juz name. */
  footerLeading?: React.ReactNode;
  /** Reports compact (true) / full (false) so the frame can open its strip. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Reading mode: shrink to the compact pill while on (restored after, not remembered). */
  forceCompact?: boolean;
  /** Reading mode: the Ayat steps become « Page N » — « » step a Mushaf page,
   *  the label opens the page picker. */
  /** Tap the Surah / Juz name → open the content browser at it. */
  onTitleClick?: () => void;
  pageNav?: {
    page: number;
    /** First / last page that can be stepped to (a Juz keeps to its own). */
    first: number;
    last: number;
    onStep: (delta: -1 | 1) => void;
    onOpenPicker: () => void;
  } | null;
  /** 🔖 add / remove a bookmark (Surah / Juz): after » in the compact strip,
   *  in the repeat / next / shuffle button's place on the full card. */
  bookmark?: { on: boolean; onToggle: () => void } | null;
}

/**
 * The name beside its Arabic title: the name comes first. When both don't fit
 * on the line (a Tamil name in a phone's narrow strip — "ஆலு இம்ரான்" was
 * cut to "ஆலு …"), the Arabic steps out (still measured, out of the flow)
 * and the name gets the whole line; it only truncates if it alone is too long.
 * The row's width must not depend on its content (flex-1 / full width).
 */
function useArabicFits(deps: unknown[]) {
  const rowRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLElement>(null);
  const arabicRef = useRef<HTMLSpanElement>(null);
  const [fits, setFits] = useState(true);
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const check = () => {
      const name = nameRef.current;
      const arabic = arabicRef.current;
      if (!name || !arabic) return;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      setFits(name.scrollWidth + gap + arabic.offsetWidth <= row.clientWidth + 0.5);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(row);
    document.fonts?.ready.then(check);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { rowRef, nameRef, arabicRef, arabicClass: fits ? "" : "pointer-events-none invisible absolute" };
}

export function CompactBayanPlayer({
  bayan,
  onPlayIdle,
  surahTracks,
  activeSurah,
  currentVerse,
  currentSegment,
  segments,
  totalVerses = 1,
  activeVerseIndex = 0,
  language = "en",
  onToggleLanguage,
  showTranslation = true,
  onToggleShowTranslation,
  onSeekToVerse,
  viewSlot,
  onPrevVerse,
  onNextVerse,
  trackKind = null,
  juzTiming = null,
  onPrevTrack,
  onNextTrack,
  footerSlot = null,
  footerLeading = null,
  bookmark = null,
  onCollapsedChange,
  forceCompact = false,
  pageNav = null,
  onTitleClick,
}: CompactBayanPlayerProps) {
  // Visible labels follow the UI language.
  // Latin-script languages keep the wide caps tracking; other scripts get
  // taller lines so truncate doesn't clip their vowel signs.
  const latin = LATIN_UI.has(language);
  // aria-labels stay English: the home screen's keyboard shortcuts find the
  // player buttons by them (ImmersiveHomeClient). The tooltips are translated.
  const prevTrackLabel = trackKind ? `Previous ${trackKind}` : "Previous";
  const nextTrackLabel = trackKind ? `Next ${trackKind}` : "Next";
  const prevTrackTip = t(language, prevTrackLabel);
  const nextTrackTip = t(language, nextTrackLabel);
  const player = useAudioPlayer();
  const isCurrentTrack = player.current?.id === bayan.id;
  const isPlaying = isCurrentTrack && player.isPlaying;
  /** The tour's Play step clip is playing: the button shows ⏸ meanwhile. */
  const [tourClipOn, setTourClipOn] = useState(false);
  useEffect(() => onTourClip(setTourClipOn), []);
  const isLoading = isCurrentTrack && player.isLoading;
  // Offline, a new Surah just spins (iOS doesn't even report an error): say why.
  const online = useOnline();
  const errorMsg = isCurrentTrack
    ? player.error ?? (!online && player.isLoading ? t(language, "No internet — plays once you're back online") : null)
    : null;
  const isQuran = isQuranTrack(bayan.id) || Boolean(activeSurah) || bayan.category?.slug === "quran" || bayan.category?.slug === "quran-recitation";
  const surah = activeSurah ?? (isSurahTrackId(bayan.id) ? getSurahByTrackId(bayan.id) : undefined);

  const [coverSrc, setCoverSrc] = useState<string | null>(bayan.coverImageUrl ?? null);

  // Collapsed = compact pill (cover + transport). Every screen opens on the full
  // player; it shrinks once playback starts (see below). Not remembered.
  const [collapsed, setCollapsed] = useState(false);
  // The listener opened the full player themself: it stays full — playback,
  // a new track or the translation no longer shrink it, until they minimize.
  const userExpandedRef = useRef(false);
  const collapsedRef = useRef(collapsed);
  collapsedRef.current = collapsed;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  // Told in the layout phase, so the frame's bottom strip opens in the same
  // first paint as the pill (a passive effect painted the frame shut first).
  useLayoutEffect(() => {
    onCollapsedChange?.(collapsed);
  }, [collapsed, onCollapsedChange]);
  // Both views stay mounted at their natural size and crossfade; only the empty
  // glass shell resizes (CSS transition to the measured size of the active view),
  // so nothing reflows mid-animation.
  const fullRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const compactRef = useRef<HTMLDivElement>(null);
  const [shellSize, setShellSize] = useState<{ w: number; h: number } | null>(null);
  const [animate, setAnimate] = useState(false);
  // Until the shell is measured (server render, first paint) the active view
  // sits in flow, so the shell already has its height — otherwise it rendered
  // 0 tall and grew on hydration, shifting the ayah above (CLS 0.3).
  const viewPos = (active: boolean) =>
    !shellSize && active ? "relative mx-auto" : "absolute bottom-0 left-1/2 -translate-x-1/2";

  useLayoutEffect(() => {
    const active = collapsed ? compactRef.current : fullRef.current;
    const inactive = collapsed ? fullRef.current : compactRef.current;
    if (!active) return;
    // `inert` hides the inactive view from assistive tech and the tab order. It
    // replaces aria-hidden, which Chrome blocks while a button inside has focus.
    active.inert = false;
    if (inactive) inactive.inert = true;
    const measure = () => setShellSize({ w: active.offsetWidth, h: active.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(active);
    return () => ro.disconnect();
  }, [collapsed]);

  // Shared cover: on switch, a copy of the artwork flies along a curve from the
  // full player's cover to the compact play button (and back).
  const fullCoverRef = useRef<HTMLDivElement>(null);
  const compactCoverRef = useRef<HTMLDivElement>(null);
  const [flight, setFlight] = useState<{ from: DOMRect; to: DOMRect; target: HTMLElement; fromRadius: number; toRadius: number; expand: boolean; id: number } | null>(null);

  const toggleCollapsed = (next: boolean, remember = true) => {
    if (next === collapsed) return;
    // Phone landscape has only the side rail (no full player).
    if (!next && window.matchMedia(landscapeQuery()).matches) return;
    // A manual switch overrides any pending auto-restore (see below).
    if (remember) {
      autoCollapsedRef.current = false;
      userExpandedRef.current = !next;
    }
    haptic();
    const src = next ? fullCoverRef.current : compactCoverRef.current;
    const dst = next ? compactCoverRef.current : fullCoverRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A hidden end (no cover on very narrow screens) has nothing to fly to.
    // Nor has a player that is hidden (⤢ text only): the cover flew alone
    // over the scene (owner, 2026-12-31).
    const shown = (el: Element | null): el is Element =>
      Boolean(el && el.getBoundingClientRect().width > 0 && !el.closest(HIDDEN_DOCK));
    if (shown(src) && shown(dst) && !reduceMotion) {
      // Both views stay mounted (untransformed), but the frame around the card
      // still moves (its bottom strip opens / folds), so the flight follows the
      // destination's live position rather than this starting rect.
      const radius = (el: Element) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      setFlight({
        from: src.getBoundingClientRect(),
        to: dst.getBoundingClientRect(),
        target: dst,
        fromRadius: radius(src),
        toRadius: radius(dst),
        expand: !next,
        id: Date.now(),
      });
    }
    setAnimate(true);
    setCollapsed(next);
  };

  // Latest toggle for long-lived listeners (its `collapsed` check would go stale).
  const toggleRef = useRef(toggleCollapsed);
  toggleRef.current = toggleCollapsed;

  // Small screens: turning the translation on shrinks the full player to the
  // compact pill so the meaning has room; turning it off brings it back (only
  // if it was the auto-collapse). Not when the listener opened it themself.
  const autoCollapsedRef = useRef(false);
  const prevTranslationRef = useRef(showTranslation);
  useEffect(() => {
    const was = prevTranslationRef.current;
    prevTranslationRef.current = showTranslation;
    if (was === showTranslation) return;
    const small = window.matchMedia(SMALL_SCREEN).matches;
    if (showTranslation && small && !collapsed && !userExpandedRef.current) {
      toggleCollapsed(true, false);
      autoCollapsedRef.current = true;
    } else if (!showTranslation && autoCollapsedRef.current) {
      autoCollapsedRef.current = false;
      if (collapsed) toggleCollapsed(false, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTranslation]);

  // Reading mode: the Surah text needs the screen, so shrink to the compact
  // pill while it's on. Leaving it keeps the pill (the verse view has the
  // screen then too); the chevron still opens the full player.
  useEffect(() => {
    if (forceCompact && !collapsed) toggleCollapsed(true, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forceCompact]);

  // The app tour, on tablet / desktop: the big player folds to its pill so the
  // lantern's cards have room, and opens again when the tour ends — only if
  // the tour was what folded it (owner, 2026-11-28).
  const tourCollapsedRef = useRef(false);
  useEffect(() => {
    let reopen = 0;
    const onTour = (e: Event) => {
      const on = (e as CustomEvent<boolean>).detail;
      window.clearTimeout(reopen);
      if (on) {
        if (collapsedRef.current || window.matchMedia(SMALL_SCREEN).matches) return;
        toggleRef.current(true, false);
        tourCollapsedRef.current = true;
      } else if (tourCollapsedRef.current) {
        // 1s after the tour has gone, the big player comes back (owner,
        // 2026-12-02: 2s felt slow).
        reopen = window.setTimeout(() => {
          tourCollapsedRef.current = false;
          if (collapsedRef.current) toggleRef.current(false, false);
        }, 1000);
      }
    };
    // OK on the tour's last card: open into the full player, as a tap would.
    const onExpand = () => {
      window.clearTimeout(reopen);
      tourCollapsedRef.current = false;
      if (collapsedRef.current) toggleRef.current(false);
    };
    window.addEventListener(TOUR_STATE_EVENT, onTour);
    window.addEventListener(TOUR_EXPAND_PLAYER_EVENT, onExpand);
    return () => {
      window.clearTimeout(reopen);
      window.removeEventListener(TOUR_STATE_EVENT, onTour);
      window.removeEventListener(TOUR_EXPAND_PLAYER_EVENT, onExpand);
    };
  }, []);

  // Phone in landscape: the full player would fill the short screen, so it
  // opens (and turns into) the compact view, drawn as a rail on the left. Turning
  // back to portrait restores the full player if it was showing before.
  const landscapeCollapsedRef = useRef(false);
  const landscapeRestoreRef = useRef(false);
  useEffect(() => {
    const mq = window.matchMedia(landscapeQuery());
    const apply = () => {
      if (mq.matches) {
        if (!collapsedRef.current) {
          // Remember whether the listener had the full player open, so turning
          // back to portrait gives it back.
          landscapeRestoreRef.current = userExpandedRef.current || !isPlayingRef.current;
          toggleRef.current(true, false);
          landscapeCollapsedRef.current = true;
        }
      } else if (landscapeCollapsedRef.current) {
        landscapeCollapsedRef.current = false;
        if (collapsedRef.current && landscapeRestoreRef.current) toggleRef.current(false, false);
      }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Every screen size: the full player shows until playback starts, then it
  // shrinks to the compact pill so the ayah has the screen — unless the
  // listener expanded it themself.
  const wasPlayingRef = useRef(isPlaying);
  useEffect(() => {
    const was = wasPlayingRef.current;
    wasPlayingRef.current = isPlaying;
    if (!isPlaying || was || collapsed) return;
    // A fresh start of playback shrinks the card even if the listener had
    // opened it earlier (owner, 2026-12-22: once it plays it must go small).
    // Opening it while it plays still keeps it open: no start, no shrink.
    userExpandedRef.current = false;
    toggleCollapsed(true, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const prevBayanIdRef = useRef(bayan.id);
  useEffect(() => {
    if (prevBayanIdRef.current !== bayan.id) {
      prevBayanIdRef.current = bayan.id;
      // On mobile screens (< 768px), auto-collapse when changing tracks so the Quran text has full room
      // A new track is a new start: an earlier manual opening no longer holds
      // it open (it stayed big after picking a Surah from the search panel).
      if (typeof window !== "undefined" && window.innerWidth < 768 && !collapsed) {
        userExpandedRef.current = false;
        toggleCollapsed(true, false);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bayan.id]);

  useEffect(() => {
    setCoverSrc(bayan.coverImageUrl ?? null);
  }, [bayan.id, bayan.coverImageUrl]);

  // Preload the next / previous Surah's scene so stepping doesn't flash black.
  // (Each is ~1 MB — two random extra Surahs used to be preloaded as well.)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (surah) {
      const preloadNumbers = [
        surah.number === 114 ? 1 : surah.number + 1,
        surah.number === 1 ? 114 : surah.number - 1,
      ];
      preloadNumbers.forEach((n) => {
        const img = new window.Image();
        img.src = quranImageUrl("surah", n);
      });
    }
  }, [surah]);

  // Player subtitle: NOW PLAYING · title · category.
  //   Bayan  → category name (e.g. "Iman & Taqwa")
  //   Surah  → "Quran • Surah 1 · 7 Verses · Meccan"
  //   Quran  → Para/Juz info
  const juzOfTrack = isQuran && !surah ? getQuranJuzByTrackId(bayan.id) : undefined;
  const categoryLine = isQuran
    ? (surah
        ? `${t(language, "Quran")} • ${word("surah", language)} ${surah.number} · ${surah.verses} ${word("verses", language)} · ${
            surah.revelation === "Medinan" ? word("medinan", language) : word("meccan", language)
          }`
        : juzOfTrack && language !== "en"
          ? `${t(language, "Quran")} • ${word("juz", language)} ${juzOfTrack.id} · ${bayan.speaker?.name || "Sheikh Maher Al-Muaiqly"}`
          : quranContentLabel(bayan.id, bayan.speaker?.name) ?? bayan.category.name)
    : bayan.category.name;
  // Surah names in the UI language's script when one is chosen.
  const displayTitle = language !== "en" && surah ? surahNameIn(surah.number, language) : bayan.title;
  const fullTitle = useArabicFits([displayTitle, surah?.arabicName]);
  const stripTitle = useArabicFits([displayTitle, surah?.arabicName, footerSlot]);
  const currentSurah = activeSurah ?? (isSurahTrackId(bayan.id) ? getSurahByTrackId(bayan.id) : undefined);
  // The recitation's own clock (the voice bars follow it).
  const recitationTime = isCurrentTrack ? player.currentTime : 0;
  const recitationDuration = isCurrentTrack && player.duration > 0 && Number.isFinite(player.duration)
    ? player.duration
    : (bayan.durationSeconds || (currentSurah ? SURAH_DURATIONS[currentSurah.number] : 300));

  // Per-ayah Juz: the progress bar spans the whole Juz (ayah index + intra-ayah
  // fraction) instead of resetting every ayah, and shows "Ayah X / Y".
  const ayahSeq = isCurrentTrack ? player.ayahSequence : null;
  const isAyahSeq = Boolean(ayahSeq && isQuranTrackId(bayan.id));
  // With meaning audio the bar is all that is heard — the recitation and each
  // ayah's meaning (meaning only: the meanings) — the lock screen's too.
  const timeline = isCurrentTrack ? player.timeline : null;
  const surahTimeline = isAyahSeq ? null : timeline;
  const currentTime = surahTimeline ? surahTimeline.position : recitationTime;
  const totalDuration = surahTimeline ? surahTimeline.total : recitationDuration;
  const juzTime = isAyahSeq && timeline ? { elapsed: timeline.position, total: timeline.total } : juzTiming;

  // Ayat pill position; « is off on the first ayah (and the Isti'adhah /
  // Bismillah before it), » is off on the last.
  const surahAyah =
    currentSegment?.type === "ayah" && currentSegment.ayahNumber
      ? currentSegment.ayahNumber
      : currentVerse?.ayahNumber && currentVerse.ayahNumber > 0 ? currentVerse.ayahNumber : 1;
  const surahAyahTotal = activeSurah?.verses || totalVerses || 1;
  const inPrelude = isAyahSeq && ayahSeq
    ? Boolean(ayahSeq.preType)
    : currentSegment?.type === "istiadhah" || currentSegment?.type === "bismillah" || currentSegment?.type === "name";
  const atFirstAyah = inPrelude || (isAyahSeq && ayahSeq ? ayahSeq.index <= 0 : surahAyah <= 1);
  const atLastAyah = !inPrelude && (isAyahSeq && ayahSeq ? ayahSeq.index >= ayahSeq.total - 1 : surahAyah >= surahAyahTotal);
  const ayahFraction = totalDuration > 0 ? Math.min(currentTime / totalDuration, 1) : 0;
  const juzProgressPct = isAyahSeq && ayahSeq
    ? juzTime && juzTime.total > 0
      ? Math.min(100, (juzTime.elapsed / juzTime.total) * 100)
      : ((ayahSeq.index + ayahFraction) / ayahSeq.total) * 100
    : (totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0);

  const barPct = Number.isFinite(juzProgressPct) ? Math.min(Math.max(juzProgressPct, 0), 100) : 0;

  // « Ayat x/y » — in the full card's pill and in the compact footer strip.
  const hasAyahPill = Boolean(
    (isAyahSeq && ayahSeq) || (isSurahTrackId(bayan.id) && (currentSegment || currentVerse))
  );
  // 🔖 add (bookmark +) / remove (filled) — after » in the compact strip,
  // in the shuffle button's place on the full card.
  const bookmarkButton = (btnClass: string, iconClass: string) =>
    bookmark && (
      <button
        type="button"
        onClick={() => { haptic(); bookmark.onToggle(); }}
        aria-pressed={bookmark.on}
        className={`${btnClass} ${bookmark.on ? "text-amber-300" : ""}`}
        aria-label={bookmark.on ? t(language, "Remove bookmark") : t(language, "Add bookmark")}
        data-tooltip={bookmark.on ? t(language, "Remove bookmark") : t(language, "Add bookmark")}
      >
        {bookmark.on ? <BookmarkIcon filled className={iconClass} /> : <BookmarkAddIcon className={iconClass} />}
      </button>
    );
  const pageSteps = (nav: NonNullable<typeof pageNav>, btnClass: string, iconClass: string) => (
    <>
      <button
        type="button"
        onClick={() => { haptic(); nav.onStep(-1); }}
        disabled={nav.page <= nav.first}
        className={btnClass}
        aria-label={t(language, "Previous Page")}
        title={t(language, "Previous Page")}
      >
        <ArrowLeftDoubleIcon className={iconClass} />
      </button>
      <button
        type="button"
        onClick={() => { haptic(); nav.onOpenPicker(); }}
        className="rounded-full px-2 py-0.5 text-sand-300/80 font-normal tabular-nums whitespace-nowrap transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        aria-label={`${word("page", language)} ${nav.page} — ${t(language, "Choose a page")}`}
        title={t(language, "Choose a page")}
      >
        {word("page", language)} {nav.page}
      </button>
      <button
        type="button"
        onClick={() => { haptic(); nav.onStep(1); }}
        disabled={nav.page >= nav.last}
        className={btnClass}
        aria-label={t(language, "Next Page")}
        title={t(language, "Next Page")}
      >
        <ArrowRightDoubleIcon className={iconClass} />
      </button>
    </>
  );
  const ayahSteps = (btnClass: string, iconClass: string) => pageNav ? pageSteps(pageNav, btnClass, iconClass) : (
    <>
      {onPrevVerse ? (
        <button
          type="button"
          onClick={() => { haptic(); onPrevVerse(); }}
          disabled={atFirstAyah}
          className={btnClass}
          aria-label="Previous Ayah"
          title={t(language, "Previous Ayah")}
          data-tooltip={t(language, "Previous Ayah")}
        >
          <ArrowLeftDoubleIcon className={iconClass} />
        </button>
      ) : (
        <span className="w-3" />
      )}
      <span className="min-w-0 truncate px-1 text-sand-300/80 font-normal tabular-nums whitespace-nowrap">
        {isAyahSeq && ayahSeq ? (
          ayahSeq.preType === "name" ? (
            word("surah", language)
          ) : ayahSeq.preType === "istiadhah" ? (
            t(language, "Isti'adhah")
          ) : ayahSeq.preType === "bismillah" ? (
            t(language, "Bismillah")
          ) : (
            <>{t(language, "Ayat")} {ayahSeq.index + 1}/{ayahSeq.total}</>
          )
        ) : currentSegment?.type === "name" ? (
          word("surah", language)
        ) : currentSegment?.type === "istiadhah" ? (
          t(language, "Isti'adhah")
        ) : currentSegment?.type === "bismillah" ? (
          t(language, "Bismillah")
        ) : (
          <>{t(language, "Ayat")} {surahAyah}/{surahAyahTotal}</>
        )}
      </span>
      {onNextVerse ? (
        <button
          type="button"
          onClick={() => { haptic(); onNextVerse(); }}
          disabled={atLastAyah}
          className={btnClass}
          aria-label="Next Ayah"
          title={t(language, "Next Ayah")}
          data-tooltip={t(language, "Next Ayah")}
        >
          <ArrowRightDoubleIcon className={iconClass} />
        </button>
      ) : (
        <span className="w-3" />
      )}
    </>
  );

  const handlePlayToggle = () => {
    if (isCurrentTrack) {
      player.togglePlay();
    } else if (onPlayIdle) {
      onPlayIdle();
    } else {
      const activeSurahTracks = surahTracks || getSurahTracksForReciter(resolveActiveReciter(bayan));
      const contextList = isSurahTrackId(bayan.id)
        ? activeSurahTracks
        : isQuranTrackId(bayan.id)
        ? QURAN_TRACKS
        : [bayan];
      player.playBayan(bayan, contextList);
    }
  };

  // Haptic tick each time a scrub crosses into a different ayah.
  const lastScrubAyahRef = useRef<number | null>(null);
  const ayahAtTime = (t: number) =>
    segments?.find((sg) => sg.type === "ayah" && t >= sg.startTime && t < sg.endTime)?.ayahNumber ?? null;

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => seekToTime(Number(e.target.value));

  const seekToTime = (val: number) => {
    // On the whole timeline (recitation + meanings): there.
    if (surahTimeline) {
      player.seekTimeline(val);
      return;
    }
    const ayah = ayahAtTime(val);
    if (ayah != null && ayah !== lastScrubAyahRef.current) {
      if (lastScrubAyahRef.current != null) haptic(8);
      lastScrubAyahRef.current = ayah;
    }
    if (isCurrentTrack) {
      player.seek(val);
    } else {
      const activeSurahTracks = surahTracks || getSurahTracksForReciter(resolveActiveReciter(bayan));
      const contextList = isSurahTrackId(bayan.id)
        ? activeSurahTracks
        : isQuranTrackId(bayan.id)
        ? QURAN_TRACKS
        : [bayan];
      player.playBayan(bayan, contextList);
      setTimeout(() => player.seek(val), 100);
    }
  };

  // Repeat / next / shuffle: what plays when the Surah / Juz ends. Each tap
  // steps to the following mode and shows a short toast explaining it.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduceMotion = useReducedMotion();
  const [endModeToast, setEndModeToast] = useState<{ mode: (typeof END_MODES)[number]; isJuz: boolean; seq: number } | null>(null);
  const endModeToastTimerRef = useRef<number | null>(null);
  const endModeToastSeqRef = useRef(0);
  useEffect(() => {
    return () => {
      if (endModeToastTimerRef.current != null) window.clearTimeout(endModeToastTimerRef.current);
    };
  }, []);
  const isJuz = trackKind === "Juz" || Boolean(juzOfTrack);
  const endModeLabel = {
    next: t(language, "Then: next"),
    repeat: t(language, "Then: repeat"),
    shuffle: t(language, "Then: shuffle"),
  }[player.endMode];
  const endModeToastText = (mode: (typeof END_MODES)[number], juz: boolean) =>
    juz
      ? {
          next: t(language, "In order: Juz play 1, 2, 3 and so on"),
          repeat: t(language, "Repeat: this Juz plays again and again"),
          shuffle: t(language, "Shuffle: Juz play at random, like 1, 8, 7"),
        }[mode]
      : {
          next: t(language, "In order: Surahs play 1, 2, 3 and so on"),
          repeat: t(language, "Repeat: this Surah plays again and again"),
          shuffle: t(language, "Shuffle: Surahs play at random, like 1, 8, 7"),
        }[mode];
  const cycleEndMode = () => {
    haptic();
    const nextMode = END_MODES[(END_MODES.indexOf(player.endMode) + 1) % END_MODES.length];
    player.setEndMode(nextMode);
    if (endModeToastTimerRef.current != null) window.clearTimeout(endModeToastTimerRef.current);
    endModeToastSeqRef.current += 1;
    setEndModeToast({ mode: nextMode, isJuz, seq: endModeToastSeqRef.current });
    endModeToastTimerRef.current = window.setTimeout(() => {
      endModeToastTimerRef.current = null;
      setEndModeToast(null);
    }, 3500);
  };

  // Ring scrubber: drag around the cover's ring to seek (tap the cover to play / pause).
  //   Per-ayah Juz → the ring steps through ayāt; otherwise it seeks in time.
  const ringRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef<{ x: number; y: number; active: boolean; last: number } | null>(null);
  const suppressClickRef = useRef(false);
  const [dragPct, setDragPct] = useState<number | null>(null);

  const seekToFraction = (f: number) => {
    if (isAyahSeq && ayahSeq) {
      const idx = Math.min(ayahSeq.total - 1, Math.floor(f * ayahSeq.total));
      if (idx !== ayahSeq.index) {
        haptic(8);
        player.jumpToAyah(idx);
      }
    } else {
      seekToTime(f * (totalDuration || 1));
    }
  };

  const fractionAt = (e: React.PointerEvent) => {
    const r = ringRef.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    // 0 at 12 o'clock, clockwise.
    let f = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
    // Don't wrap across 12 o'clock mid-drag — pin to the ends instead.
    const last = scrubRef.current?.last;
    if (last != null && Math.abs(f - last) > 0.5) f = last > 0.5 ? 1 : 0;
    return f;
  };

  const startScrub = (e: React.PointerEvent) => {
    const st = scrubRef.current!;
    st.active = true;
    ringRef.current!.setPointerCapture(e.pointerId);
    lastScrubAyahRef.current = ayahAtTime(currentTime);
    st.last = ringPct / 100;
    const f = fractionAt(e);
    st.last = f;
    setDragPct(f * 100);
    seekToFraction(f);
  };

  const onRingPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const r = ringRef.current!.getBoundingClientRect();
    const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    scrubRef.current = { x: e.clientX, y: e.clientY, active: false, last: ringPct / 100 };
    suppressClickRef.current = false;
    // Pressing on the ring band scrubs straight away; on the cover it waits for a drag.
    if (dist > r.width * 0.36) startScrub(e);
  };

  const onRingPointerMove = (e: React.PointerEvent) => {
    const st = scrubRef.current;
    if (!st) return;
    if (!st.active) {
      if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < 6) return;
      startScrub(e);
      return;
    }
    const f = fractionAt(e);
    st.last = f;
    setDragPct(f * 100);
    seekToFraction(f);
  };

  const endScrub = () => {
    if (scrubRef.current?.active) suppressClickRef.current = true;
    scrubRef.current = null;
    setDragPct(null);
  };

  const onRingKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      handlePlayToggle();
      return;
    }
    const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (isAyahSeq && ayahSeq) player.jumpToAyah(ayahSeq.index + dir);
    else seekToTime(Math.min(Math.max(currentTime + dir * 5, 0), totalDuration || 0));
  };

  const ringPct =
    dragPct !== null && Number.isFinite(dragPct)
      ? dragPct
      : Number.isFinite(juzProgressPct)
        ? Math.min(Math.max(juzProgressPct, 0), 100)
        : 0;
  const thumbAngle = (ringPct / 100) * 2 * Math.PI;
  // Compact pill hugs its controls, spaced exactly like the full card's
  // transport row — except on a phone held upright, where it takes the
  // screen's width (up to 25rem) with the controls spread evenly, so the row
  // of icons above has room (owner, 2026-11-23, 360px Androids). The width
  // leaves the frame's 2rem of screen edge, the card's 10px inset each side
  // in the frame and its 1px border each side (3.375rem in all) — wider, the
  // card clipped its own first and last buttons.
  const compactView = (
      <div
        ref={compactRef}
        className={`${viewPos(collapsed)} ${viewBase} ${collapsed ? viewShown : viewHidden} player-compact flex w-max max-md:w-[min(calc(100vw-3.375rem),25rem)] max-w-[calc(100vw-2rem)] justify-center max-md:justify-evenly items-center gap-2 sm:gap-3 max-[369px]:gap-1.5 p-2 px-3 max-md:px-4 max-[369px]:px-2 phoneland:flex-col phoneland:!w-max phoneland:!justify-center phoneland:gap-2 phoneland:px-2 phoneland:py-2.5`}
      >
        {/* Phone landscape: a side rail of previous / play / next only — the
            reciting stays the centre of the screen. */}
        <div className="contents phoneland:hidden">
          <VolumeControl buttonClassName={compactBtn} active={collapsed} />
        </div>
        {/* Phone landscape rail: the Surah name (English) on top — a long
            name slides back and forth so it can be read in full. */}
        <RailTitle title={bayan.title} />

        <button
          type="button"
          onClick={() => { haptic(); (onPrevTrack ?? player.previous)(); }}
          className={compactBtn}
          aria-label={prevTrackLabel}
          title={prevTrackTip}
          data-tooltip={prevTrackTip}
        >
          <PrevIcon className="text-lg" />
        </button>


        {/* Cover = play button, ringed by the seek bar — tap to play / pause, drag the ring to seek */}
        <div
          ref={ringRef}
          data-tour="play"
          role="slider"
          tabIndex={0}
          // Space / Enter play or pause (onRingKeyDown); the cover button inside
          // is for pointers only, hidden from screen readers (no nested control).
          aria-label={isPlaying ? "Seek · Space to pause" : "Seek · Space to play"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ringPct)}
          aria-valuetext={
            isAyahSeq && ayahSeq
              ? `Ayah ${ayahSeq.index + 1} of ${ayahSeq.total}`
              : `${formatClock(currentTime)} of ${formatClock(totalDuration)}`
          }
          onKeyDown={onRingKeyDown}
          onPointerDown={onRingPointerDown}
          onPointerMove={onRingPointerMove}
          onPointerUp={endScrub}
          onPointerCancel={endScrub}
          onLostPointerCapture={endScrub}
          className="group relative h-16 w-16 max-[369px]:h-14 max-[369px]:w-14 phoneland:h-14 phoneland:w-14 shrink-0 rounded-full touch-none cursor-grab active:cursor-grabbing shadow-[0_0_24px_rgba(16,185,129,0.35)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
        >
          <div
            aria-hidden="true"
            onClick={() => {
              if (suppressClickRef.current) {
                suppressClickRef.current = false;
                return;
              }
              haptic();
              handlePlayToggle();
            }}
            ref={compactCoverRef}
            // clip-path as well as overflow-hidden: a filtered / transformed child
            // gets its own layer, which border-radius clipping alone misses
            // (its square corners showed around the circle).
            className={`${flight ? "invisible" : ""} absolute inset-[5px] sm:inset-[6px] overflow-hidden rounded-full [clip-path:circle(50%)] bg-gradient-to-br from-emerald-950 to-slate-900 cursor-pointer active:scale-95 transition-transform`}
            title={bayan.title}
          >
            {coverSrc ? (
              <Image
                src={coverSrc}
                alt=""
                fill
                unoptimized={true}
                draggable={false}
                className="object-cover pointer-events-none"
                onError={() => setCoverSrc(mediaUrl("/assets/images/bayan/quran.jpg"))}
              />
            ) : (
              <CoverArt seed={bayan.slug} icon={bayan.category.icon} rounded="rounded-full" className="h-full w-full" />
            )}
            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/20 text-emerald-400 [&>*]:[filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.9))]">
              {isLoading ? (
                <HudaLoader bold className="text-[30px]" />
              ) : isPlaying || tourClipOn ? (
                <PauseIcon className="text-2xl" fill="currentColor" />
              ) : (
                <PlayIcon className="text-2xl ml-0.5" fill="currentColor" />
              )}
            </span>
          </div>
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="16.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.4" />
            <circle
              cx="18"
              cy="18"
              r="16.5"
              fill="none"
              stroke={isQuran ? "#fbbf24" : "#f5f5f4"}
              strokeWidth="2.2"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${ringPct} 100`}
              transform="rotate(-90 18 18)"
              className={dragPct == null ? "transition-[stroke-dasharray] duration-150 ease-linear" : ""}
            />
            {/* Thumb — grows while dragging */}
            <circle
              cx={18 + 16.5 * Math.sin(thumbAngle)}
              cy={18 - 16.5 * Math.cos(thumbAngle)}
              r={dragPct == null ? 2.2 : 3.2}
              fill={isQuran ? "#fde68a" : "#ffffff"}
              stroke="#ffffff"
              strokeWidth="0.6"
              className="transition-[r] duration-150"
            />
          </svg>
        </div>



        <button
          type="button"
          onClick={() => { haptic(); (onNextTrack ?? player.next)(); }}
          className={compactBtn}
          aria-label={nextTrackLabel}
          title={nextTrackTip}
          data-tooltip={nextTrackTip}
        >
          <NextIcon className="text-lg" />
        </button>

        <button
          type="button"
          onClick={() => toggleCollapsed(false)}
          className={`${compactBtn} phoneland:hidden`}
          aria-label={t(language, "Expand player")}
          title={t(language, "Expand player")}
        >
          <ChevronDownIcon className="text-xl rotate-180" />
        </button>

      </div>
  );

  const fullView = (
    <div
      ref={fullRef}
      className={`${viewPos(!collapsed)} ${viewBase} ${collapsed ? viewHidden : viewShown} player-full w-[calc(100vw-2rem)] sm:w-[80dvw] max-w-[600px] px-4 py-4 sm:px-6 sm:py-6`}
    >
      {/* iOS Liquid Glass surface — single unified glass (Glass.svg tint + inner-shadow rim) */}
      {/* Upper Section — Artwork + Track Info + Action Buttons */}
      {/* One row height at every size: the cover is fixed at the action stack's
          height (3 × 36px + 2 × 8px = 124px) and the track info spreads over it,
          so NOW PLAYING lines up with the cover's top and the Ayat pill with
          its bottom. */}
      <div className="relative flex items-stretch justify-between gap-3 sm:gap-5">
        {/* Cover Artwork — left out when the card is under 300px wide
            (.player-cover in globals.css), where it would squeeze the title
            and the Ayat pill */}
        <div
          ref={fullCoverRef}
          className={`${flight ? "invisible" : ""} player-cover relative h-[7.75rem] aspect-[3/4] shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950 to-slate-900 shadow-[0_6px_18px_rgba(0,0,0,0.55)]`}
        >
          {coverSrc ? (
            <Image
              src={coverSrc}
              alt={bayan.title}
              fill
              unoptimized={true}
              priority
              className="object-cover [image-rendering:-webkit-optimize-contrast] contrast-[1.06] saturate-[1.04]"
              onError={() => setCoverSrc(mediaUrl("/assets/images/bayan/quran.jpg"))}
            />
          ) : (
            <CoverArt
              seed={bayan.slug}
              icon={bayan.category.icon}
              rounded="rounded-full"
              className="h-full w-full"
            />
          )}

          {/* Voice bars while playing: rise with each recited word, dots in the pauses */}
          {isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/45 backdrop-blur-[1px]">
              <VoiceBars
                playing={isPlaying}
                time={recitationTime}
                rate={player.playbackRate}
                segments={segments}
                className={isQuran ? "bg-amber-300" : "bg-emerald-400"}
              />
            </div>
          )}
        </div>

        {/* Track Info — NOW PLAYING · Title · Arabic Name · Reciter/Speaker · Category */}
        <div className={`min-w-0 flex-1 flex flex-col ${hasAyahPill ? "justify-between" : "justify-center"}`}>
          <span className={`text-[11px] sm:text-xs font-semibold text-sand-300/70 uppercase ${latin ? "tracking-widest" : "tracking-normal"}`}>
            {t(language, "Now Playing")}
          </span>
          <div
            ref={fullTitle.rowRef}
            className={`relative flex items-baseline gap-2 mt-1 min-w-0 ${onTitleClick ? "cursor-pointer rounded-lg transition-opacity hover:opacity-80 active:opacity-60" : ""}`}
            {...(onTitleClick ? titleButtonProps(onTitleClick, t(language, "Show in list")) : {})}
          >
            <h3 ref={fullTitle.nameRef as React.RefObject<HTMLHeadingElement>} className={`truncate font-bold text-white tracking-tight ${language === "ta" && surah ? "font-sans text-sm sm:text-base md:text-base" : "font-sans text-base sm:text-base md:text-lg"}`}>
              {displayTitle}
            </h3>
            {onTitleClick && <span className="sr-only">{t(language, "Show in the Surah / Juz list")}</span>}
            {surah?.arabicName && (
              <span
                ref={fullTitle.arabicRef}
                lang="ar"
                dir="rtl"
                aria-hidden={fullTitle.arabicClass ? true : undefined}
                className={`font-arabic text-base sm:text-base font-bold text-emerald-300 shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] ${fullTitle.arabicClass}`}
              >
                {surah.arabicName}
              </span>
            )}
          </div>
          {/* Non-Latin scripts: taller line + a little padding, so truncate's
              overflow clip doesn't cut the vowel signs above and below the letters. */}
          <p className={`truncate text-xs font-medium text-emerald-400 mt-0.5 ${latin ? "" : "leading-relaxed py-0.5"}`}>
            {categoryLine}
          </p>
          {/* Active Ayah pill — every Surah (any reciter) and every per-ayah Juz */}
          {hasAyahPill && (
            <div className="mt-2 inline-flex h-9 items-center gap-0.5 w-fit max-w-full min-w-0 rounded-full bg-black/40 border border-white/15 text-xs sm:text-sm select-none">
              {ayahSteps(pillStepBtn, "h-4 w-4")}
            </div>
          )}
          {errorMsg && (
            <span className="truncate text-[11px] font-medium text-red-400 mt-1" role="alert">
              {errorMsg}
            </span>
          )}
        </div>

        {/* Right Vertical Action Stack */}
        <div className="flex flex-col items-end self-start gap-2 shrink-0">
          {/* 1. View count of the Surah / Juz playing (replaced the ♥ button) */}
          {viewSlot}

          {/* 2. Repeat / next / shuffle — what plays when this one ends.
              Surah / Juz: the bookmark button in its place */}
          {bookmark ? (
            bookmarkButton(
              "grid h-9 w-9 place-items-center rounded-full bg-black/40 text-sand-300 border border-white/10 hover:bg-black/60 hover:text-amber-300 active:scale-90 transition-all cursor-pointer",
              "text-sm sm:text-base"
            )
          ) : (
          <button
            type="button"
            data-tooltip={endModeLabel}
            onClick={cycleEndMode}
            className={`tap-44 grid h-9 w-9 place-items-center rounded-full bg-black/40 border border-white/10 hover:bg-black/60 hover:text-emerald-400 active:scale-90 transition-all cursor-pointer ${
              player.endMode === "next" ? "text-sand-300" : "text-emerald-400"
            }`}
            aria-label={endModeLabel}
          >
            {player.endMode === "repeat" ? (
              <RepeatOneIcon className="text-xs sm:text-sm" />
            ) : player.endMode === "shuffle" ? (
              <ShuffleIcon className="text-xs sm:text-sm" />
            ) : (
              <PlayNextIcon className="text-xs sm:text-sm" />
            )}
          </button>
          )}

          {/* 3. Playback Speed Button (Moved from bottom right per red arrow) */}
          <button
            type="button"
            onClick={() => {
              const rates = [1, 1.25, 1.5, 2];
              const nextIdx = (rates.indexOf(player.playbackRate) + 1) % rates.length;
              player.setPlaybackRate?.(rates[nextIdx]);
            }}
            // The name starts with what the button shows ("1x", WCAG 2.5.3 label in name).
            aria-label={`${player.playbackRate}x, ${t(language, "Playback speed")}`}
            data-tooltip={`${t(language, "Playback speed")} · ${player.playbackRate}x`}
            className="tap-44 grid h-9 w-9 place-items-center rounded-full bg-black/40 border border-white/10 text-[11px] font-bold text-emerald-400 hover:bg-black/60 active:scale-90 transition-all cursor-pointer"
          >
            {player.playbackRate}x
          </button>
        </div>
      </div>

      {/* Lower Section — Audio Progress Slider with Embedded Ayah Dots & Time Labels */}
      <div className="mt-4 px-1">
        <div className="group relative flex items-center h-5">
          {/* Track · played fill · knob (Quran = gold, Bayan = emerald). The native
              thumb is hidden; the knob below mirrors the same progress. */}
          <div className="absolute inset-x-0 h-2 rounded-full bg-white/20 ring-1 ring-inset ring-white/10 overflow-hidden pointer-events-none">
            <div
              className={`absolute inset-y-0 left-0 overflow-hidden rounded-full ${isQuran ? `progress-fill-gold${isPlaying ? " is-playing" : ""}` : "bg-emerald-500"} transition-[width] duration-100 ease-linear`}
              style={{ width: `${barPct}%` }}
            />
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 z-10 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white ${
              isQuran
                ? `bg-amber-400 progress-knob-gold${isPlaying ? " is-playing" : ""}`
                : "bg-emerald-500"
            } shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-[left,transform] duration-100 ease-linear group-active:scale-110`}
            style={{ left: `${barPct}%` }}
          />

          {/* Interactive Range Input with Voice-Matched Golden Thumb for Quran */}
          <input
            type="range"
            name="progress"
            min={0}
            max={isAyahSeq && ayahSeq ? ayahSeq.total - 1 : (totalDuration || 1)}
            step={1}
            value={isAyahSeq && ayahSeq ? ayahSeq.index : currentTime}
            onChange={
              isAyahSeq
                ? (e) => {
                    haptic(8);
                    player.jumpToAyah(Number(e.target.value));
                  }
                : handleSeek
            }
            onPointerDown={() => {
              lastScrubAyahRef.current = ayahAtTime(currentTime);
            }}
            aria-label="Progress"
            // Read as a time (or ayah), not raw seconds ("1056.34").
            aria-valuetext={
              isAyahSeq && ayahSeq
                ? `Ayah ${ayahSeq.index + 1} of ${ayahSeq.total}`
                : `${formatClock(currentTime)} of ${formatClock(totalDuration)}`
            }
            className="quran-range relative z-20 -my-3 h-11 w-full cursor-pointer appearance-none bg-transparent"
          />
        </div>

        <div className="mt-2 flex items-center justify-between text-xs font-mono font-medium text-sand-300/60">
          {isAyahSeq && juzTime ? (
            <>
              <span>{formatClock(juzTime.elapsed)}</span>
              <span>{formatClock(juzTime.total)}</span>
            </>
          ) : isAyahSeq && ayahSeq ? (
            <>
              <span>Ayah {ayahSeq.index + 1}</span>
              <span>{ayahSeq.total} āyāt</span>
            </>
          ) : (
            <>
              <span>{formatClock(currentTime)}</span>
              <span>{formatClock(totalDuration)}</span>
            </>
          )}
        </div>
      </div>

      {/* Bottom Transport Controls Bar — spread edge to edge below 900px (like the
          compact pill), centred on larger screens */}
      <div className="mt-4 flex items-center justify-center gap-2 sm:gap-3">
        <VolumeControl active={!collapsed} />

        <button
          type="button"
          onClick={() => { haptic(); (onPrevTrack ?? player.previous)(); }}
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black/40 text-sand-100 border border-white/10 hover:text-white hover:bg-black/60 active:scale-90 transition-all cursor-pointer ${NARROW_BTN}`}
          aria-label={prevTrackLabel}
          title={prevTrackTip}
          data-tooltip={prevTrackTip}
        >
          <PrevIcon className="text-lg" />
        </button>

        {/* Play: the cover inside a round, like the collapsed player — a gold
            ring around it fills with the track's progress (dot at its tip);
            while playing, soft light waves ripple outward. */}
        <button
          type="button"
          onClick={() => { haptic(); handlePlayToggle(); }}
          data-tour="play"
          className={`huda-play-sun group relative h-16 w-16 max-[369px]:h-14 max-[369px]:w-14 shrink-0 rounded-full cursor-pointer transition-transform hover:scale-105 active:scale-95 ${isPlaying ? "is-playing" : ""}`}
          aria-label={isPlaying ? "Pause" : "Play"}
          data-tooltip={isPlaying ? t(language, "Pause") : t(language, "Play")}
        >
          <span className="huda-play-wave" aria-hidden="true" />
          <span className="huda-play-wave huda-play-wave-2" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute inset-[5px] overflow-hidden rounded-full [clip-path:circle(50%)] bg-gradient-to-br from-emerald-950 to-slate-900"
          >
            {coverSrc ? (
              <Image
                src={coverSrc}
                alt=""
                fill
                unoptimized={true}
                draggable={false}
                className="object-cover pointer-events-none"
                onError={() => setCoverSrc(mediaUrl("/assets/images/bayan/quran.jpg"))}
              />
            ) : (
              <CoverArt seed={bayan.slug} icon={bayan.category.icon} rounded="rounded-full" className="h-full w-full" />
            )}
            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/20 text-emerald-400 [&>*]:[filter:drop-shadow(0_1px_3px_rgba(0,0,0,0.9))]">
              {isLoading ? (
                <HudaLoader bold className="text-[30px]" />
              ) : isPlaying || tourClipOn ? (
                <PauseIcon className="text-2xl" fill="currentColor" />
              ) : (
                <PlayIcon className="text-2xl ml-0.5" fill="currentColor" />
              )}
            </span>
          </span>
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="16.5" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.4" />
            <circle
              cx="18"
              cy="18"
              r="16.5"
              fill="none"
              stroke={isQuran ? "#fbbf24" : "#f5f5f4"}
              strokeWidth="2.2"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${barPct} 100`}
              transform="rotate(-90 18 18)"
              className="transition-[stroke-dasharray] duration-150 ease-linear"
            />
            <circle
              cx={18 + 16.5 * Math.sin((barPct / 100) * 2 * Math.PI)}
              cy={18 - 16.5 * Math.cos((barPct / 100) * 2 * Math.PI)}
              r={2.2}
              fill={isQuran ? "#fde68a" : "#ffffff"}
              stroke="#ffffff"
              strokeWidth="0.6"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => { haptic(); (onNextTrack ?? player.next)(); }}
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black/40 text-sand-100 border border-white/10 hover:text-white hover:bg-black/60 active:scale-90 transition-all cursor-pointer ${NARROW_BTN}`}
          aria-label={nextTrackLabel}
          title={nextTrackTip}
          data-tooltip={nextTrackTip}
        >
          <NextIcon className="text-lg" />
        </button>

        <button
          type="button"
          onClick={() => toggleCollapsed(true)}
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black/40 text-sand-100 border border-white/10 hover:text-white hover:bg-black/60 active:scale-90 transition-all cursor-pointer ${NARROW_BTN}`}
          aria-label={t(language, "Minimize player")}
          title={t(language, "Minimize player")}
        >
          <ChevronDownIcon className="text-xl" />
        </button>
      </div>
    </div>
  );

  // Compact: the frame's bottom strip carries the name (left) and the Ayat
  // steps (right) that the full card shows beside its cover.
  const footerStrip = (
    <div className="flex w-full min-w-0 items-center justify-between gap-3 text-[11px] sm:text-xs font-medium text-white">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
      {footerLeading}
      <div
        ref={stripTitle.rowRef}
        className={`relative flex min-w-0 flex-1 items-baseline gap-1.5 ${onTitleClick ? "cursor-pointer rounded-md transition-opacity hover:opacity-80 active:opacity-60" : ""}`}
        {...(onTitleClick ? titleButtonProps(onTitleClick, t(language, "Show in list")) : {})}
      >
        <span ref={stripTitle.nameRef} className="truncate font-semibold">{displayTitle}</span>
        {onTitleClick && <span className="sr-only">{t(language, "Show in the Surah / Juz list")}</span>}
        {surah?.arabicName && (
          <span
            ref={stripTitle.arabicRef}
            lang="ar"
            dir="rtl"
            aria-hidden={stripTitle.arabicClass ? true : undefined}
            className={`shrink-0 font-arabic text-xs sm:text-sm text-emerald-300 ${stripTitle.arabicClass}`}
          >
            {surah.arabicName}
          </span>
        )}
      </div>
      </div>
      {(hasAyahPill || pageNav || bookmark) && (
        <div className="flex h-full shrink-0 items-center gap-0.5 select-none">
          {(hasAyahPill || pageNav) && ayahSteps(footerStepBtn, "h-3.5 w-3.5")}
          {bookmarkButton(`${footerStepBtn} ml-1`, "h-3.5 w-3.5")}
        </div>
      )}
    </div>
  );

  // The stats frame's corners (PlayerStatsFrame): 28 / 40px full, 28px
  // compact at every size (as on a phone), not a full pill.
  return (
    <div
      ref={shellRef}
      data-player-shell
      className={`relative overflow-hidden ${collapsed ? "rounded-[28px]" : "rounded-[28px] sm:rounded-[40px]"} bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.8)] select-none motion-reduce:transition-none ${
        animate ? "transition-[width,height,border-radius] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]" : ""
      } ${shellSize ? "" : "invisible"}`}
      style={{
        width: shellSize ? shellSize.w + 2 : undefined,
        height: shellSize ? shellSize.h + 2 : undefined,
      }}
    >
      {fullView}
      {compactView}
      {/* Always rendered: the frame folds the strip open / shut around it */}
      {footerSlot && createPortal(footerStrip, footerSlot)}
      {/* Hover / focus tooltips for every control (portal — not clipped) */}
      <HoverTooltips container={shellRef} />
      {flight &&
        createPortal(
          <CoverFlight key={flight.id} {...flight} src={coverSrc} onDone={() => setFlight(null)} />,
          document.body,
        )}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {endModeToast && (
              <motion.div
                key="end-mode-toast"
                role="status"
                dir={isRtl(language) ? "rtl" : undefined}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-none fixed inset-x-0 top-[calc(max(env(safe-area-inset-top),var(--vv-top,0px))+5rem)] z-[80] flex justify-center px-4"
              >
                <p className="flex max-w-sm items-center gap-2.5 rounded-2xl border border-emerald-300/30 bg-black/75 px-4 py-2.5 text-sm font-medium text-sand-50 shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-md">
                  <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-500/25 text-emerald-300">
                    {endModeToast.mode === "repeat" ? (
                      <RepeatOneIcon className="h-4 w-4" />
                    ) : endModeToast.mode === "shuffle" ? (
                      <ShuffleIcon className="h-4 w-4" />
                    ) : (
                      <PlayNextIcon className="h-4 w-4" />
                    )}
                  </span>
                  {endModeToastText(endModeToast.mode, endModeToast.isJuz)}
                </p>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}

/** Volume button — tap opens a small slider (with mute) above it. The popover
 *  is portalled to <body> so the player shell's overflow clipping can't cut it. */
function VolumeControl({
  buttonClassName = volumeBtn,
  active = true,
}: {
  buttonClassName?: string;
  active?: boolean;
}) {
  const { volume, isMuted, setVolume, toggleMute } = useAudioPlayer();
  const lang = useUiLang();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; bottom: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const silent = isMuted || volume === 0;
  const level = isMuted ? 0 : volume;

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const popW = popRef.current?.offsetWidth ?? 170;
      const left = Math.min(Math.max(8, r.left), window.innerWidth - popW - 8);
      setPos({ left, bottom: window.innerHeight - r.top + 8 });
    };
    place();
    const close = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !popRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("resize", place);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close when this view is hidden (player switched between full / compact).
  useEffect(() => {
    if (!active) setOpen(false);
  }, [active]);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const popover = (
    <div
      ref={popRef}
      style={{ left: pos?.left ?? -9999, bottom: pos?.bottom ?? 0 }}
      className={`fixed z-[60] flex items-center gap-2 rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-2 py-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] origin-bottom-left transition-[opacity,transform] duration-200 ease-out ${
        open && pos ? "opacity-100 scale-100" : "pointer-events-none opacity-0 scale-95"
      }`}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        onClick={() => { haptic(); toggleMute(); }}
        className="tap-44 grid h-7 w-7 place-items-center rounded-full text-sand-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        aria-label={isMuted ? t(lang, "Unmute") : t(lang, "Mute")}
        title={isMuted ? t(lang, "Unmute") : t(lang, "Mute")}
      >
        {silent ? <MuteIcon className="text-sm" /> : <VolumeIcon className="text-sm" />}
      </button>
      <div className="relative flex items-center h-4 w-28">
        <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/15 overflow-hidden pointer-events-none">
          <div className="h-full bg-emerald-400" style={{ width: `${level * 100}%` }} />
        </div>
        <input
          type="range"
          name="volume"
          min={0}
          max={1}
          step={0.01}
          value={level}
          tabIndex={open ? 0 : -1}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label={t(lang, "Volume level")}
          className="neomorph-range relative z-10 h-1.5 w-full cursor-pointer appearance-none bg-transparent"
        />
      </div>
    </div>
  );

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => { haptic(); setOpen((o) => !o); }}
        className={`${buttonClassName} ${open ? "!text-emerald-400" : ""}`}
        aria-label={t(lang, "Volume")}
        aria-expanded={open}
        title={silent ? t(lang, "Muted") : `${t(lang, "Volume")} ${Math.round(volume * 100)}%`}
      >
        {silent ? <MuteIcon className="text-xl" /> : <VolumeIcon className="text-xl" />}
      </button>
      {mounted && createPortal(popover, document.body)}
    </>
  );
}


/** The Surah / Juz name as a button (keeps its inline layout: a div with button semantics). */
// No aria-label: the name is the title the row shows (WCAG 2.5.3 label in
// name), plus a visually hidden "Show in the Surah / Juz list" beside it.
function titleButtonProps(onClick: () => void, tooltip: string) {
  return {
    role: "button",
    tabIndex: 0,
    "data-tooltip": tooltip,
    onClick: () => {
      haptic();
      onClick();
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick();
      }
    },
  } as const;
}

const volumeBtn =
  "grid h-12 w-12 max-[369px]:h-10 max-[369px]:w-10 shrink-0 place-items-center rounded-full bg-black/40 text-sand-100 border border-white/10 hover:text-white hover:bg-black/60 active:scale-90 transition-all cursor-pointer";

/** A corner radius capped at half the short side (rounded-full reports 9999px). */
function radiusOf(r: DOMRect, radius: number) {
  return Math.min(radius, Math.min(r.width, r.height) / 2);
}

/** The flying cover copy. Sits at the destination rect and animates in from the
 *  source on three layers (X, Y, scale) with separate easings, so the path curves:
 *    collapse → sideways first, then drops into the play button;
 *    expand   → lifts off the pill first, then drifts across to the artwork slot. */
function CoverFlight({
  from,
  to,
  target,
  fromRadius,
  toRadius,
  src,
  expand,
  onDone,
}: {
  from: DOMRect;
  to: DOMRect;
  /** Destination element — tracked each frame, as the layout can still shift. */
  target: HTMLElement;
  fromRadius: number;
  toRadius: number;
  src: string | null;
  expand: boolean;
  onDone: () => void;
}) {
  const xRef = useRef<HTMLDivElement>(null);
  const yRef = useRef<HTMLDivElement>(null);
  const sRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const duration = expand ? 620 : 560;
    const fast = "cubic-bezier(0.2, 0.75, 0.3, 1)"; // leads the motion
    const slow = "cubic-bezier(0.55, 0, 0.3, 1)"; // follows
    const anims = [
      xRef.current!.animate(
        [{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }],
        { duration, easing: expand ? slow : fast },
      ),
      yRef.current!.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: "translateY(0)" }],
        { duration, easing: expand ? fast : slow },
      ),
      // The full cover is a rounded rectangle, the compact one a circle — morph
      // size and corners together.
      sRef.current!.animate(
        [
          { width: `${from.width}px`, height: `${from.height}px`, borderRadius: `${radiusOf(from, fromRadius)}px` },
          { width: `${to.width}px`, height: `${to.height}px`, borderRadius: `${radiusOf(to, toRadius)}px` },
        ],
        { duration, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      ),
    ];
    // Keep the flight anchored to where the destination is now (the frame's
    // bottom strip moves the card for ~500ms after the switch). The x/y
    // animations are offsets from this anchor, so the landing stays exact.
    let raf = 0;
    const follow = () => {
      // ⤢ pressed while it was still flying: gone with the player.
      if (target.closest(HIDDEN_DOCK)) {
        onDone();
        return;
      }
      const r = target.getBoundingClientRect();
      const el = xRef.current;
      if (el && r.width > 0) {
        el.style.left = `${r.left + r.width / 2 - to.width / 2}px`;
        el.style.top = `${r.top + r.height / 2 - to.height / 2}px`;
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    let cancelled = false;
    Promise.all(anims.map((an) => an.finished))
      .then(() => !cancelled && onDone())
      .catch(() => undefined);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      anims.forEach((an) => an.cancel());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={xRef}
      aria-hidden="true"
      className="pointer-events-none fixed z-[70] will-change-transform"
      style={{ left: to.left, top: to.top, width: to.width, height: to.height }}
    >
      <div ref={yRef} className="relative h-full w-full will-change-transform">
        <div
          ref={sRef}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden bg-gradient-to-br from-emerald-950 to-slate-900 shadow-[0_12px_30px_rgba(0,0,0,0.6)]"
          style={{ width: to.width, height: to.height, borderRadius: radiusOf(to, toRadius) }}
        >
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
          )}
        </div>
      </div>
    </div>
  );
}

/** The player while ⤢ text only hides it (ImmersiveHomeClient). */
const HIDDEN_DOCK = '[data-player-dock][aria-hidden="true"]';

/** UI languages written in Latin script. */
const LATIN_UI = new Set<UiLang>(["en", "id", "tr", "fr", "ms"]);

const SMALL_SCREEN = "(max-width: 767px)";

// Views sit bottom-centred inside the shell so it can resize around them.
const viewBase = "transition-[opacity,transform,filter] motion-reduce:transition-none";
const viewShown = "opacity-100 blur-0 duration-300 delay-150 ease-out";
const viewHidden = "pointer-events-none opacity-0 blur-[2px] duration-200 ease-in";

/** Very narrow screens (320px): the transport buttons shrink to 40px so all
 *  five (volume, prev, play, next, minimize / expand) fit without clipping. */
const NARROW_BTN = "max-[369px]:h-10 max-[369px]:w-10";

const compactBtn =
  "grid h-12 w-12 max-[369px]:h-10 max-[369px]:w-10 phoneland:h-10 phoneland:w-10 shrink-0 place-items-center rounded-full bg-black/40 text-sand-100 border border-white/10 hover:text-white hover:bg-black/60 active:scale-90 transition-all cursor-pointer";

/** Side-rail Surah name. Fits → static and centred. Too long → slides to its
 *  end and back (pausing at each end) so the whole name can be read; reduced
 *  motion keeps it still and truncated, with the full name as a tooltip. */
function RailTitle({ title }: { title: string }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  useLayoutEffect(() => {
    const box = boxRef.current;
    const text = textRef.current;
    if (!box || !text) return;
    const measure = () => {
      const over = text.scrollWidth - box.clientWidth;
      setShift(over > 1 ? Math.ceil(over) : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(text);
    return () => ro.disconnect();
  }, [title]);
  return (
    <span
      ref={boxRef}
      className={`hidden w-[4.75rem] overflow-hidden whitespace-nowrap text-[11px] font-semibold leading-tight text-sand-100 phoneland:block ${shift ? "text-left [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]" : "text-center"}`}
      title={title}
    >
      <span
        key={title}
        ref={textRef}
        className={`inline-block ${shift ? "px-1 motion-safe:animate-[huda-rail-marquee_var(--rail-dur)_ease-in-out_infinite] motion-reduce:max-w-full motion-reduce:truncate" : ""}`}
        style={shift ? ({ "--rail-shift": `-${shift + 8}px`, "--rail-dur": `${Math.max(5, 3 + shift / 12)}s` } as React.CSSProperties) : undefined}
      >
        {title}
      </span>
    </span>
  );
}

/** « » ayah steps inside the Ayat pill — full pill height (36px). */
// 32px wide (44px hit area via tap-44): with the cover shown, the pill
// must fit «, "பிஸ்மில்லாஹ்" and » beside it on a 375px phone.
const pillStepBtn =
  "tap-44 grid h-full w-8 shrink-0 place-items-center rounded-full text-sand-100 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none";

/** « » ayah steps in the compact footer strip — strip height, tighter. */
const footerStepBtn =
  "relative grid h-7 w-7 shrink-0 place-items-center rounded-full text-sand-100 hover:text-white active:scale-90 transition-all cursor-pointer disabled:opacity-30 disabled:pointer-events-none before:absolute before:-inset-2 before:content-[''] tap-44";
