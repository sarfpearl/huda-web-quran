"use client";

import { landscapeQuery } from "@/lib/landscape";
import { SetUiLangContext, UI_LANG_KEY, UiLangContext, isUiLang, surahNameIn, t, word, type UiLang } from "@/lib/uiLang";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import type { BayanWithRelations } from "@/types/bayan";
import { ImmersiveBackground } from "./ImmersiveBackground";
import { SceneOverlay, useSceneDim } from "./SceneOverlay";
import { ImmersiveHeader, READER_SCALES, defaultReaderScale } from "./ImmersiveHeader";
import { CompactBayanPlayer } from "./CompactBayanPlayer";
import { TopicPickerModal } from "./TopicPickerModal";
import { HomeSettingsProvider } from "./SettingsPages";
import { CenterVerseDisplay, VISIBLE_AREA_EVENT } from "./CenterVerseDisplay";
import { ReadingView, type ReadingRange } from "./ReadingView";
import { MushafPagePicker } from "./MushafPagePicker";
import { MUSHAF_PAGE_COUNT, MUSHAF_PAGE_STARTS, mushafPageOf } from "@/lib/data/mushafPages";
import { reciterHasSurah } from "@/lib/data/quranReciters";
import { hasAyahTimings } from "@/lib/data/ayahTimings";
import { InstallGuide, InstallGuideButton } from "./InstallGuide";
import { SupportSheet } from "@/components/support/SupportSheet";
import { SupportGift } from "@/components/support/SupportGift";
import { afterSplash, afterStage, onOnboardingDone } from "@/lib/onboarding";
import { FeedbackLantern } from "@/components/feedback/FeedbackLantern";
import { FirstVisitTour } from "./FirstVisitTour";
import { showTourTip } from "@/lib/tour/steps";
import { TOUR_SESSION_EVENT, clearTourPlay, isTourActive, isTourPlay, openingPause, tourEndedThisVisit, type TourSessionDetail } from "@/lib/tour/session";
import { useTourRestore } from "@/lib/tour/useTourRestore";
import type { QuranScript } from "@/lib/data/quranGlyphs";
import { isQuranScript, PAGES_NOTE, SCRIPT_STORAGE_KEY } from "@/lib/data/quranScript";
import { STANDALONE_SILENT, useAudioPlayer, type EndMode, type MeaningCue } from "@/contexts/AudioPlayerContext";
import {
  MEANING_AUDIO_PUBLISHED,
  hasMeaningAudio,
  istiadhahMeaningUrl,
  isMeaningLang,
  meaningAudioUrl,
  meaningStopsFor,
  useMeaningAudioPrefs,
  useMeaningStopsReady,
  effectiveMeaningVoice,
} from "@/lib/data/meaningAudio";
import { getNextMeaningBoundary, useMeaningTimings } from "@/lib/data/meaningTimings";
import { ShareMenu } from "@/components/record/ShareMenu";
import {
  AlertIcon,
  ArrowExpandIcon,
  ArrowLeftDoubleIcon,
  ArrowRightDoubleIcon,
  BookOpenIcon,
  BookmarkIcon,
  BookmarkAddIcon,
  BookmarkCheckIcon,
  BookmarkMinusIcon,
  CopyIcon,
  ImamQuranIcon,
  MuteIcon,
  PlayIcon,
  QuranIcon,
  RotateLeftIcon,
  ShareIcon,
  TranslateIcon,
  VolumeIcon,
  WifiIcon,
} from "@/components/ui/Icon";
import { haptic } from "@/lib/haptics";
import {
  browserTranslationLang,
  detectTranslationLang,
  isTranslationLang,
  placeTranslationLang,
  PLACE_EVENT,
  type PlaceDetail,
  type TranslationLang,
} from "@/lib/data/translations";
import { READING_SYNCED_EVENT, bookmarkId, loadBookmarks, saveBookmarks, type Bookmark } from "@/lib/lastRead";
import { alog } from "@/lib/audioDebug";
import {
  readResumePlace,
  shouldRestorePlace,
  takeResumeClose,
  type ResumePlace,
} from "@/lib/player/resume-place";
import { accountHint } from "@/lib/auth/account";
import { startSync } from "@/lib/auth/sync";
import { deepLinkMeta, deepLinkPath, type DeepLink } from "@/lib/deepLink";
import { siteConfig } from "@/lib/site";
import {
  isQuranTrack,
  isQuranTrackId,
  isSurahTrackId,
  getSurahByTrackId,
  getQuranJuzByTrackId,
  SURAH_TRACKS,
  QURAN_SURAHS,
  QURAN_JUZ,
  QURAN_TRACKS,
  getSurahTracksForReciter,
  quranSurahToTrack,
  quranJuzToTrackForReciter,
  buildJuzAyahUrls,
  buildJuzPreludes,
  setSurahNameLang,
  getJuzAyahPairs,
  getDefaultReciter,
  getReciterById,
  reciterHasWordTiming,
  reciterHasWordTimingFor,
  wordSyncUnavailableReason,
  resolveActiveReciter,
  RECITER_STORAGE_KEY,
  quranThumbUrl,
  type QuranReciter,
} from "@/lib/data/service";
import {
  useQuranVerseSync,
  getVoiceProgressInVerse,
  getVoiceProgressInSegment,
  fetchSurahVerses,
  getRecitationTimeline,
  getAyahClipWordSync,
  ayahClipTimeOf,
  ayahClipSurahTime,
  resumeWordAt,
  wordStartTime,
  ayahClipWindow,
  nextWordBoundary,
  nextTimelineBoundary,
  CANONICAL_ISTIADHAH,
  CANONICAL_BISMILLAH,
  type AyahVerse,
  type RecitationSegment,
  type QuranWordTiming,
} from "@/lib/data/quranVerses";
import { SURAH_NAMES } from "@/lib/data/surahNames";
import { SURAH_PRELUDE_TIMINGS } from "@/lib/data/surahPreludeTimings";
import { isWebKit } from "@/lib/data/quranGlyphs";
import { SyncQADebugHUD } from "./SyncQADebugHUD";
import { useIsMobile } from "@/components/ui/ActionSheet";
import { useOnline } from "@/lib/useOnline";

/** A notice pill's icon: small, gold. */
const NI = "h-4 w-4 shrink-0 text-amber-300";
import {
  useQuranEngagement,
  quranContentOf,
  EngagementOverlay,
  PlayerStatsFrame,
  PlayerLikeButton,
} from "./QuranEngagement";

// Reading mode's text size (see readerScale below).
const READER_SCALE_KEY = "huda:reader-scale-v2";

/**
 * The Surah each Juz begins in (many Juz start mid-surah). Only Maher has a
 * dedicated 30-Juz recording; when the listener picks another reciter for a
 * Juz we continue in that reciter's voice from the Juz's starting Surah,
 * rather than resetting to Al-Fatihah.
 */
const JUZ_START_SURAH: Record<number, number> = {
  1: 1, 2: 2, 3: 2, 4: 3, 5: 4, 6: 4, 7: 5, 8: 6, 9: 7, 10: 8,
  11: 9, 12: 11, 13: 12, 14: 15, 15: 17, 16: 18, 17: 21, 18: 23, 19: 25, 20: 27,
  21: 29, 22: 33, 23: 36, 24: 39, 25: 41, 26: 46, 27: 51, 28: 58, 29: 67, 30: 78,
};

/** 75 → "1:15", 3725 → "1:02:05". */
const formatClock = (sec: number) => {
  const t = Math.max(0, Math.floor(sec));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

// Ayah meaning shown or not (handleToggleMeaning).
const SHOW_MEANING_KEY = "huda:show-meaning";

/** `?play=1` on a deep link (the website's « Listen »): read once and drop it from the address. */
function takePlayParam(): boolean {
  const url = new URL(window.location.href);
  if (url.searchParams.get("play") !== "1") return false;
  url.searchParams.delete("play");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  return true;
}

export function ImmersiveHomeClient({ deepLink = null }: { deepLink?: DeepLink | null } = {}) {
  const player = useAudioPlayer();
  const [mounted, setMounted] = useState(false);
  const [visualMode, setVisualMode] = useState<"video" | "image">("video");
  const [sceneDim, setSceneDim] = useSceneDim();
  // The ayah-meaning language (English, Tamil, Urdu…).
  const [translationLang, setTranslationLang] = useState<TranslationLang>("en");
  // The Surah-name announcement says the name's meaning in this language too.
  useEffect(() => setSurahNameLang(translationLang), [translationLang]);
  // The app's own labels: English unless picked otherwise — never follows
  // the meaning language (picking a Tamil meaning keeps an English app).
  const [language, setLanguage] = useState<UiLang>("en");
  // Avoid overwriting the head script's <html lang> before savedUi is read.
  const uiLangReadyRef = useRef(false);
  useEffect(() => {
    if (!uiLangReadyRef.current) return;
    document.documentElement.lang = language;
  }, [language]);
  const chooseLanguage = (l: UiLang) => {
    setLanguage(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem(UI_LANG_KEY, l);
    } catch {
      /* ignore */
    }
  };
  // Greet the visitor on open; the ayah takes over once playback first starts.
  const [hasPlayed, setHasPlayed] = useState(false);
  // A Play tried in the app tour doesn't count (useTourRestore put the greeting back).
  const tourKeepsGreetingRef = useRef(false);
  useEffect(() => {
    if (player.isPlaying) tourKeepsGreetingRef.current = false;
    if (tourKeepsGreetingRef.current) return;
    if (player.isPlaying || player.isLoading || Boolean(player.current)) {
      setHasPlayed(true);
      setContinuePlace(null);
    }
  }, [player.isPlaying, player.isLoading, player.current]);
  const [selectedReciter, setSelectedReciter] = useState<QuranReciter>(getDefaultReciter);

  // Memoize surah tracks for the selected reciter
  const surahTracksForCurrentReciter = useMemo(
    () => getSurahTracksForReciter(selectedReciter),
    [selectedReciter]
  );

  // A reload (F5 / pull-to-refresh) of a deep link the app itself wrote while
  // playing lands on the plain home screen; opening a shared link still cues it.
  useEffect(() => {
    if (!deepLink) return;
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    // (The entry is the document's: after a page change inside the site — a website « Listen » —
    // it can be the reload of an earlier page, not of this link.)
    if (nav?.type === "reload" && nav.name === window.location.href) window.location.replace("/web-quran");
  }, [deepLink]);

  // Load persisted preferences ONCE on mount. This must NOT depend on
  // `selectedReciter`: re-running it re-applies the saved reciter from
  // localStorage, which fights the track-sync effect below (that forces the
  // Juz reciter) and produces an infinite setSelectedReciter render loop —
  // the reciter avatar was remounting thousands of times/sec on Juz tracks.
  useEffect(() => {
    setMounted(true);
    try {
      mountLastRawRef.current = localStorage.getItem("huda-player:last");
      // Visual mode isn't restored: every open of the app starts in video mode.
      // The language picked before, else a first-visit guess (browser
      // language, time zone — refined by the place below; translations.ts).
      const savedLang = localStorage.getItem("huda-translation-lang");
      setTranslationLang(isTranslationLang(savedLang) ? savedLang : detectTranslationLang());
      const savedUi = localStorage.getItem(UI_LANG_KEY);
      if (isUiLang(savedUi)) {
        setLanguage(savedUi);
        document.documentElement.lang = savedUi;
      } else {
        document.documentElement.lang = "en";
      }
      // Reciter is NOT restored: every page load lands on Al-Fatihah with the
      // default reciter (Sheikh Mishari Al-afasi), Surah tab.
      // …unless the link names one: /?reciter=<id> (the website's reciter cards).
      const wanted = new URLSearchParams(window.location.search).get("reciter");
      if (wanted) {
        hadReciterParamRef.current = true;
        const r = getReciterById(wanted);
        if (r.id === wanted || r.id !== getDefaultReciter().id) setSelectedReciter(r);
        const url = new URL(window.location.href);
        url.searchParams.delete("reciter");
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
    uiLangReadyRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Expose the debug play helper with the current reciter. Separate from the
  // mount-init effect so it can track `selectedReciter` without ever calling
  // setSelectedReciter (which would re-introduce the loop above).
  useEffect(() => {
    if (typeof window === "undefined") return;
    (window as any).__hudaPlaySurah = (surahNum: number) => {
      const tracks = getSurahTracksForReciter(selectedReciter);
      if (tracks[surahNum - 1]) {
        player.playBayan(tracks[surahNum - 1], tracks);
      }
    };
  }, [player, selectedReciter]);

  // Keep selectedReciter in sync if player.current changes to a Surah track with a different reciter, or a Quran Juz track
  useEffect(() => {
    if (player.current && (isSurahTrackId(player.current.id) || isQuranTrackId(player.current.id))) {
      const active = resolveActiveReciter(player.current);
      if (active.id !== selectedReciter.id) {
        setSelectedReciter(active);
        // Only persist Surah reciter preference (do not overwrite saved Surah reciter with Juz reciter)
        if (isSurahTrackId(player.current.id)) {
          try {
            localStorage.setItem(RECITER_STORAGE_KEY, active.id);
          } catch {
            /* ignore */
          }
        }
      }
    }
  }, [player.current, selectedReciter.id]);

  const [overrideBayan, setOverrideBayan] = useState<BayanWithRelations | null>(null);
  const hadReciterParamRef = useRef(false);
  const mountLastRawRef = useRef<string | null>(null);
  const resumeAppliedRef = useRef(false);
  const [restoredJuz, setRestoredJuz] = useState<{ juz: number; index: number } | null>(null);
  const [restoredSurahId, setRestoredSurahId] = useState<string | null>(null);
  const [continuePlace, setContinuePlace] = useState<ResumePlace | null>(null);
  // Restore only a fast live card-tap reload; a kill-and-reopen keeps the
  // normal home page and offers the saved place via « Continue ».
  useEffect(() => {
    if (!mounted || resumeAppliedRef.current) return;
    resumeAppliedRef.current = true;
    const close = takeResumeClose();
    if (deepLink || hadReciterParamRef.current || player.current) return;
    const now = Date.now();
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const navType = nav?.type ?? "unknown";
    const gapText = close ? `${((now - close.at) / 1000).toFixed(1)}s` : "-";
    if (!shouldRestorePlace(close, now)) {
      alog(`resume place not restored: live=${close ? close.live : "-"} gap=${gapText} nav=${navType}`);
      const saved = readResumePlace(now, Infinity);
      if (saved && getReciterById(saved.reciter).id === saved.reciter) {
        setContinuePlace(saved);
      }
      return;
    }
    const place = readResumePlace(now);
    if (!place) return;
    const reciter = getReciterById(place.reciter);
    if (reciter.id !== place.reciter) return;
    const ageS = Math.round((now - place.at) / 1000);
    if (place.kind === "surah") {
      const tracks = getSurahTracksForReciter(reciter);
      const track = tracks[place.surah - 1];
      if (!track) return;
      setSelectedReciter(reciter);
      setRestoredSurahId(track.id);
      player.cueBayan(track, tracks, { startAt: place.position });
      alog(`resume place restored: surah ${place.surah} t=${Math.floor(place.position)}s reciter=${reciter.id} age=${ageS}s gap=${gapText} nav=${navType}`);
      return;
    }
    const juz = getQuranJuzByTrackId(`quran-juz-${place.juz}`);
    const urls = juz ? buildJuzAyahUrls(juz.id, reciter.id) : null;
    if (!juz || !urls || urls.length === 0) return;
    const index = Math.min(place.index, urls.length - 1);
    setSelectedReciter(reciter);
    setRestoredJuz({ juz: juz.id, index });
    alog(`resume place restored: juz ${juz.id} idx=${index} reciter=${reciter.id} age=${ageS}s gap=${gapText} nav=${navType}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);
  // Drop the local « Continue » place when another device syncs a newer LAST_KEY.
  useEffect(() => {
    const onSynced = () => {
      try {
        if (localStorage.getItem("huda-player:last") !== mountLastRawRef.current) {
          setContinuePlace(null);
        }
      } catch {
        /* ignore */
      }
    };
    window.addEventListener(READING_SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(READING_SYNCED_EVENT, onSynced);
  }, []);
  // Current ayah's text + translation while a Juz plays per-ayah (word-sync reciter).
  const [juzAyahVerse, setJuzAyahVerse] = useState<AyahVerse | null>(null);
  // Short-lived info notice (e.g. Audio Only reciter → plays from Ayah 1).
  // Each notice carries the icon that fits its message (NI sizes it).
  const [notice, setNotice] = useState<{ id: number; text: string; icon?: React.ReactNode } | null>(null);
  const showNotice = (text: string, icon?: React.ReactNode) => setNotice({ id: Date.now(), text, icon });
  useEffect(() => {
    if (!notice) return;
    // Long notices (the script's pages note) stay up long enough to read.
    const t = setTimeout(() => setNotice(null), Math.max(4500, notice.text.length * 60));
    return () => clearTimeout(t);
  }, [notice]);

  // Offline: what's loaded keeps playing, but the next Surah / ayah file can't
  // load — it just spins (iOS doesn't even fire an error). Say why, and say so
  // again when the connection is back (the player resumes by itself).
  const online = useOnline();
  const waitingOffline = !online && player.isLoading;
  const waitedOfflineRef = useRef(false);
  useEffect(() => {
    if (waitingOffline) {
      waitedOfflineRef.current = true;
      showNotice(t(language, "No internet connection. The recitation continues once you're back online."), <WifiIcon slashed className={NI} />);
    } else if (online && waitedOfflineRef.current) {
      waitedOfflineRef.current = false;
      showNotice(t(language, "Back online"), <WifiIcon className={NI} />);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingOffline, online]);
  // The home-screen app got no sound at all (the player gave up after a
  // reload): the reason belongs in front of the listener — the error line
  // alone sits in the expanded player.
  useEffect(() => {
    if (player.error && player.error === t(language, STANDALONE_SILENT)) showNotice(player.error, <MuteIcon className={NI} />);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.error]);


  // Selected track (defaults to Surah 1: Al-Fatihah, or active player track / category track)
  const activeBayan = useMemo(() => {
    if (player.current) {
      return player.current;
    }
    if (overrideBayan) return overrideBayan;
    // A Juz link: the player holds that Juz (in the selected reciter's voice),
    // so its Play starts the Juz — not Al-Fatihah, nor « Continue »'s Surah.
    if (deepLink?.kind === "juz" && !hasPlayed) {
      const juz = getQuranJuzByTrackId(`quran-juz-${deepLink.juz}`);
      const urls = juz ? buildJuzAyahUrls(juz.id, selectedReciter.id) : null;
      if (juz && urls && urls.length > 0) return quranJuzToTrackForReciter(juz, selectedReciter, urls[0]);
    }
    if (restoredJuz) {
      const juz = getQuranJuzByTrackId(`quran-juz-${restoredJuz.juz}`);
      const urls = juz ? buildJuzAyahUrls(juz.id, selectedReciter.id) : null;
      if (juz && urls && urls.length > 0) return quranJuzToTrackForReciter(juz, selectedReciter, urls[0]);
    }
    // Default initial landing: Surah 1 (Al-Fatihah) for active reciter — or a
    // Surah link's Surah, so /surah/36 doesn't first render (and download)
    // Al-Fatihah's scene and clip.
    const landing = deepLink?.kind === "surah" ? deepLink.surah : 1;
    return (
      surahTracksForCurrentReciter[landing - 1] ??
      SURAH_TRACKS[0] ??
      null
    );
  }, [overrideBayan, player, surahTracksForCurrentReciter, deepLink, hasPlayed, selectedReciter, restoredJuz]);

  // Resolve active Surah metadata if activeBayan is a Surah track
  const activeSurah = useMemo(() => {
    if (activeBayan && isSurahTrackId(activeBayan.id)) {
      return getSurahByTrackId(activeBayan.id) ?? null;
    }
    return null;
  }, [activeBayan]);

  // Resolve active Juz metadata if activeBayan is a Quran Juz track
  const activeJuz = useMemo(() => {
    if (activeBayan && isQuranTrackId(activeBayan.id)) {
      return getQuranJuzByTrackId(activeBayan.id) ?? null;
    }
    return null;
  }, [activeBayan]);

  const handleStepSurah = (dir: 1 | -1) => {
    if (!activeSurah) return;
    const num = ((activeSurah.number - 1 + dir + 114) % 114) + 1;
    const track = surahTracksForCurrentReciter[num - 1];
    if (track) player.playBayan(track, surahTracksForCurrentReciter);
  };

  const handleToggleVisualMode = () => {
    setVisualMode((prev) => (prev === "video" ? "image" : "video"));
  };

  // Once the location is known (TimeLocationWidget), a visitor who never
  // picked a language and whose browser named none of ours gets the language
  // of where they are — e.g. Kerala → Malayalam, even with an English browser.
  // Not saved: only a language picked by hand is remembered.
  useEffect(() => {
    const onPlace = (e: Event) => {
      const { countryCode, stateCode } = (e as CustomEvent<PlaceDetail>).detail ?? {};
      let saved: string | null = null;
      try {
        saved = localStorage.getItem("huda-translation-lang");
      } catch {
        /* ignore */
      }
      if (isTranslationLang(saved) || browserTranslationLang()) return;
      const lang = placeTranslationLang(countryCode, stateCode);
      if (lang) setTranslationLang(lang);
    };
    window.addEventListener(PLACE_EVENT, onPlace);
    return () => window.removeEventListener(PLACE_EVENT, onPlace);
  }, []);

  const handleChooseTranslation = (lang: TranslationLang) => {
    setTranslationLang(lang);
    try {
      localStorage.setItem("huda-translation-lang", lang);
    } catch {
      /* ignore */
    }
  };

  const handleSeekToVerse = (targetTimeOrIndex: number) => {
    if (typeof targetTimeOrIndex === "number") {
      if (!player.current && activeBayan) {
        setHasPlayed(true);
        const activeSurahTracks = surahTracksForCurrentReciter;
        const contextList = isSurahTrackId(activeBayan.id)
          ? activeSurahTracks
          : [activeBayan];
        player.playBayan(activeBayan, contextList, { startAt: targetTimeOrIndex });
      } else {
        // An ayah's timed start can lie before the previous ayah's meaning
        // stop: landing there read the previous ayah's meaning after « Next
        // Ayah ». Start just past that stop (before this ayah's voice).
        const cue = meaningHoldRef.current?.find((c) => c.at > targetTimeOrIndex);
        const past = cue && cue.showAt !== undefined && targetTimeOrIndex > cue.showAt ? cue.at + 0.02 : null;
        player.seek(past ?? targetTimeOrIndex);
      }
    }
  };

  // Picking a Juz from the browser plays it ayah-by-ayah in the CURRENTLY-
  // selected reciter's voice — including Sheikh Maher — so the ayah progress
  // bar, word highlight and verse text work uniformly for every reciter. Only a
  // reciter with no per-ayah audio at all falls back to Maher's full-Juz file.
  const handleSelectJuz = (juzId: number, startIndex = 0, reciter: QuranReciter = selectedReciter) => {
    const juz = getQuranJuzByTrackId(`quran-juz-${juzId}`);
    if (!juz) return;
    const ayahUrls = buildJuzAyahUrls(juz.id, reciter.id);
    if (ayahUrls && ayahUrls.length > 0) {
      const displayTrack = quranJuzToTrackForReciter(juz, reciter, ayahUrls[0]);
      const clamped = Math.max(0, Math.min(startIndex, ayahUrls.length - 1));
      player.playAyahSequence(displayTrack, ayahUrls, clamped, buildJuzPreludes(juz.id, reciter.id));
      return;
    }
    // This reciter has no per-ayah recording to build the Juz from. Never
    // play another reciter's voice under their name: say so instead.
    showNotice(
      t(language, "Juz {juz} isn't available in {reciter}'s voice. Choose another reciter for Juz (e.g. Maher Al-Muaiqly).", {
        juz: juz.id,
        reciter: reciter.displayName,
      }),
      <ImamQuranIcon className={NI} />
    );
  };

  // The content browser: a Juz from its start, or from its ¼ / ½ / ¾ mark
  // (the Juz already playing just moves there).
  const handleBrowseJuz = (juzId: number, from?: [number, number]) => {
    if (!from) return handleSelectJuz(juzId);
    const i = Math.max(0, getJuzAyahPairs(juzId).findIndex(([s, a]) => s === from[0] && a === from[1]));
    if (activeJuz?.id === juzId && player.ayahSequence) player.jumpToAyah(i);
    else handleSelectJuz(juzId, i);
  };

  // A Juz that ends in "next" mode → the next Juz (Juz 30 stops); in
  // "shuffle" → a random other Juz. ("repeat" restarts in the player.)
  const juzEndRef = useRef<(mode: EndMode) => boolean>(() => false);
  juzEndRef.current = (mode) => {
    if (!activeJuz) return false;
    if (mode === "shuffle") {
      const pick = 1 + Math.floor(Math.random() * 29);
      handleSelectJuz(pick >= activeJuz.id ? pick + 1 : pick);
      return true;
    }
    if (mode === "next" && activeJuz.id < 30) {
      handleSelectJuz(activeJuz.id + 1);
      return true;
    }
    return false;
  };
  const { setSequenceEndHandler } = player;
  useEffect(() => {
    setSequenceEndHandler((mode) => juzEndRef.current(mode));
    return () => setSequenceEndHandler(null);
  }, [setSequenceEndHandler]);

  const handleSelectReciter = (reciter: QuranReciter) => {
    if (reciter.id === selectedReciter.id) return;

    const isPlayingJuz = Boolean(activeBayan && isQuranTrackId(activeBayan.id));

    // Rule (owner, 2026-12-15): a reciter change never goes back to the
    // start. Switching to a WORD SYNC reciter carries on WORD by word — the
    // word being recited is said again from its start in the new voice, or,
    // once its voice has finished, the next word (the next ayah after the
    // ayah's last word). Switching to an AUDIO ONLY reciter carries on by
    // AYAH — the ayah being recited again from its start (the next one once
    // it has finished): a Juz plays per-ayah clips, a Surah has the reciter's
    // measured ayah windows (ayahTimings.ts). Only an Audio Only reciter
    // without those restarts the Surah, and says so.
    const wordSync = reciterHasWordTiming(reciter);
    const keepAyah = wordSync || isPlayingJuz || hasAyahTimings(reciter.id);
    const noticeRestart = () => {
      const what = isPlayingJuz
        ? `${word("juz", language)} ${activeJuz?.id ?? ""}`.trim()
        : activeSurah
          ? language === "en" ? activeSurah.name : surahNameIn(activeSurah.number, language)
          : t(language, "The Surah");
      showNotice(
        t(language, "{reciter} is Audio Only — {what} will play again from the beginning.", { reciter: reciter.displayName, what }),
        <RotateLeftIcon className={NI} />
      );
    };
    if (!keepAyah) noticeRestart();

    try {
      localStorage.setItem(RECITER_STORAGE_KEY, reciter.id);
    } catch {
      /* ignore */
    }

    // ── Changing reciter while a JUZ is playing ──────────────────────────
    // Every reciter (including Maher) streams the Juz's EXACT ayahs in their own
    // voice, ayah-by-ayah from everyayah.com, so the ayah progress bar / word
    // highlight stay consistent. If a per-ayah sequence is already playing,
    // carry on at the same word (see the rule above) instead of restarting.
    // Where: the Juz index, and the word in it (null: the ayah's start, with
    // its preludes — still in a prelude, or no word timing).
    const juzPos = ((): { index: number; word: number | null } | null => {
      const seq = player.ayahSequence;
      if (!keepAyah || !isPlayingJuz || !activeJuz || !seq) return null;
      if (seq.preType) return { index: seq.index, word: null };
      const pair = getJuzAyahPairs(activeJuz.id)[seq.index];
      const verse = pair && juzAyahVerse?.surahNumber === pair[0] && juzAyahVerse.ayahNumber === pair[1] ? juzAyahVerse : null;
      const at = ayahClipSurahTime(verse, player.currentTime, player.isLoading ? 0 : player.duration);
      const k = at === null ? null : resumeWordAt(verse, at);
      if (k === null) return { index: seq.index, word: null };
      const total = verse?.words?.length ?? 0;
      // Audio Only: no word timing in the new voice — the ayah from its start.
      if (k < total) return { index: seq.index, word: wordSync ? k : null };
      const count = getJuzAyahPairs(activeJuz.id).length;
      return seq.index + 1 < count ? { index: seq.index + 1, word: null } : { index: seq.index, word: Math.max(0, total - 1) };
    })();
    if (isPlayingJuz && activeJuz) {
      const ayahUrls = buildJuzAyahUrls(activeJuz.id, reciter.id);
      if (ayahUrls && ayahUrls.length > 0) {
        const resumeIndex = Math.min(juzPos?.index ?? 0, ayahUrls.length - 1);
        const startUrl = ayahUrls[resumeIndex] ?? ayahUrls[0];
        const displayTrack = quranJuzToTrackForReciter(activeJuz, reciter, startUrl);
        const play = (startAt?: (dur: number) => number) => {
          setSelectedReciter(reciter);
          player.playAyahSequence(displayTrack, ayahUrls, resumeIndex, buildJuzPreludes(activeJuz.id, reciter.id), startAt);
        };
        const pair = getJuzAyahPairs(activeJuz.id)[resumeIndex];
        const k = juzPos?.word ?? null;
        if (k === null || !pair) {
          play();
          return;
        }
        // Mid-ayah: the word's start in the NEW reciter's clip of the ayah.
        fetchSurahVerses(pair[0], reciter.id)
          .then((vs) => {
            const v = vs.find((x) => x.ayahNumber === pair[1]) ?? null;
            const from = k > 0 ? wordStartTime(v, k) : null;
            play((dur) => (from === null ? 0 : ayahClipTimeOf(v, from, dur) ?? 0));
          })
          .catch(() => play(() => 0));
        return;
      }
      // Reciter has no per-ayah audio → fall through to whole-surah playback
      // (in the NEW reciter's own voice) at the Surah the Juz was on — said so.
      showNotice(t(language, "{reciter} has no Juz recording — playing the Surah instead.", { reciter: reciter.displayName }), <QuranIcon className={NI} />);
    }

    // Which Surah to (re)start from in the new reciter's voice:
    //  - Playing a Juz (no per-ayah audio for this reciter) → the Juz's own
    //    starting Surah, instead of jumping to Al-Fatihah.
    //  - Playing a Surah → the same Surah (keep the listener's place).
    // Juz playing ayah-by-ayah but the new reciter has no per-ayah audio → keep
    // the place: continue the SURAH + ayah (+ word) the Juz was on in
    // full-surah audio.
    const juzPair = juzPos && activeJuz ? getJuzAyahPairs(activeJuz.id)[juzPos.index] ?? null : null;
    const currentSurahNum = juzPair
      ? juzPair[0]
      : isPlayingJuz
      ? (activeJuz ? (JUZ_START_SURAH[activeJuz.id] ?? 1) : 1)
      : (activeSurah?.number ??
        (activeBayan && isSurahTrackId(activeBayan.id)
          ? parseInt(activeBayan.id.replace("quran-surah-", ""), 10)
          : 1));
    const targetSurah =
      QURAN_SURAHS.find((s) => s.number === currentSurahNum) ?? QURAN_SURAHS[0];
    const newTrack = quranSurahToTrack(targetSurah, reciter);
    const reciterSurahTracks = getSurahTracksForReciter(reciter);

    // Carry on at the same word (the rule above). Each reciter paces
    // differently, so the old reciter's timestamp would land somewhere else —
    // resolve the word's start in the NEW reciter's own timeline first, then
    // start the new track right there (skipping the Bismillah prelude).
    // Juz → from the top.
    const surahPos = ((): { ayah: number; word: number } => {
      if (!keepAyah) return { ayah: 0, word: 0 };
      if (juzPair) return { ayah: juzPair[1], word: juzPos?.word ?? 0 };
      const cur = currentVerse?.ayahNumber ?? 0;
      if (isPlayingJuz || player.isPrelude || cur < 1) return { ayah: 0, word: 0 };
      const seg = segments.find((sg) => sg.type === "ayah" && sg.ayahNumber === cur);
      const k = hasWordTiming ? resumeWordAt(seg, player.currentTime) : null;
      if (k === null) return { ayah: cur, word: 0 };
      const total = seg?.words?.length ?? 0;
      if (k < total) return { ayah: cur, word: wordSync ? k : 0 };
      return cur < (targetSurah.verses || cur) ? { ayah: cur + 1, word: 0 } : { ayah: cur, word: wordSync ? Math.max(0, total - 1) : 0 };
    })();
    const resumeAyah = surahPos.ayah;
    const wasPlaying = player.isPlaying;

    // Swap the displayed track only together with the audio — setting it before
    // the timings fetch resolves showed the new track at t=0 (ayah 1) briefly.
    const start = (startAt?: number | ((dur: number) => number)) => {
      const opts =
        typeof startAt === "function" || (startAt && startAt > 0) ? { startAt } : undefined;
      // Reciter, displayed track and audio switch together (one render).
      setSelectedReciter(reciter);
      setOverrideBayan(newTrack);
      if (wasPlaying) player.playBayan(newTrack, reciterSurahTracks, opts);
      else player.cueBayan(newTrack, reciterSurahTracks, opts);
    };

    if (resumeAyah < 1 || (resumeAyah === 1 && surahPos.word === 0)) {
      start();
      return;
    }
    fetchSurahVerses(targetSurah.number, reciter.id)
      .then((newVerses) => {
        // Audio Only whose ayah timings didn't load: from the start, said so.
        if (!wordSync && !newVerses.every((v) => v.ayahTimed)) {
          noticeRestart();
          start();
          return;
        }
        // +50ms: an ayah's start equals the previous ayah's end, so landing
        // exactly on it briefly resolved to the previous ayah. A word: its
        // own start (+20ms, as a tapped word).
        const startFor = (dur: number) => {
          const seg = getRecitationTimeline(targetSurah.number, newVerses, false, dur, reciter).find(
            (sg) => sg.type === "ayah" && sg.ayahNumber === resumeAyah
          );
          if (!seg) return 0;
          const w = surahPos.word > 0 ? wordStartTime(seg, surahPos.word) : null;
          return w !== null ? Math.max(w, seg.startTime) + 0.02 : seg.startTime + 0.05;
        };
        // Absolute timestamps from the new reciter's own timings. No length
        // cap: SURAH_DURATIONS is Sudais's — a slower voice (Al-Husary's
        // Aal-Imran runs ~25% longer) had its later ayahs cut off as "past the
        // end", so the switch fell back to the Surah's start (owner,
        // 2026-12-15).
        start(startFor(0));
      })
      .catch(() => {
        if (!wordSync) noticeRestart();
        start();
      });
  };

  // Keyboard shortcuts (home player):
  //   Space        play / pause
  //   ← / →        previous / next ayah
  //   Shift+← / →  previous / next Surah (or Juz)
  //   M            mute / unmute
  // Presses the player's own visible buttons, so every shortcut behaves exactly
  // like clicking. Works even while a player button has focus (after a click):
  // Space is intercepted there so the focused button isn't pressed as well.
  // Ignored while typing, inside dialogs, on the seek ring (it has its own
  // keys), and with Ctrl / Cmd / Alt held.
  const toggleMuteRef = useRef(player.toggleMute);
  toggleMuteRef.current = player.toggleMute;
  useEffect(() => {
    const target = (e: KeyboardEvent): string[] | "mute" | null => {
      if (e.key === " " || e.code === "Space") return e.shiftKey ? null : ["Play", "Pause"];
      if (e.key === "ArrowRight") return e.shiftKey ? ["Next Surah", "Next Juz", "Next"] : ["Next Ayah"];
      if (e.key === "ArrowLeft") return e.shiftKey ? ["Previous Surah", "Previous Juz", "Previous"] : ["Previous Ayah"];
      if ((e.key === "m" || e.key === "M") && !e.shiftKey) return "mute";
      return null;
    };
    const blocked = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return true;
      const t = e.target as HTMLElement | null;
      return Boolean(
        t && (t.isContentEditable || t.closest("input, textarea, select, [role=slider], [role=dialog]"))
      );
    };
    let swallowSpaceUp = false;
    const onKeyDown = (e: KeyboardEvent) => {
      const wanted = target(e);
      if (!wanted || blocked(e)) return;
      if (wanted === "mute") {
        e.preventDefault();
        if (!e.repeat) toggleMuteRef.current();
        return;
      }
      const btn = [...document.querySelectorAll<HTMLButtonElement>("[data-player-dock] button")].find(
        (b) => wanted.includes(b.getAttribute("aria-label") ?? "") && !b.closest('[aria-hidden="true"]') && !b.disabled
      );
      if (!btn) return;
      e.preventDefault();
      if (wanted[0] === "Play") {
        // A focused button would also fire on Space's keyup — swallow it.
        swallowSpaceUp = true;
        if (e.repeat) return;
      }
      btn.click();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (swallowSpaceUp && (e.key === " " || e.code === "Space")) {
        swallowSpaceUp = false;
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, []);

  // Player container — the Comments / View count row aligns to the card's edges.
  const playerWrapRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const keyboardOpen = useVisibleArea(sceneRef);
  // View count / live / comments for the Surah or Juz on screen.
  const engagement = useQuranEngagement(quranContentOf(activeBayan?.id));
  // Phones and tablets (same breakpoint the action sheets use).
  const compactScreen = useIsMobile();
  // Compact player → the frame's bottom strip (name + Ayat steps) opens.
  const [playerCollapsed, setPlayerCollapsed] = useState(false);
  const [playerFooter, setPlayerFooter] = useState<HTMLDivElement | null>(null);
  const isJuz = Boolean(activeBayan && isQuranTrackId(activeBayan.id));
  // Lock screen / headset Next on a Juz's last ayah: on to the next Juz
  // (30 → 1), like the player's >| button.
  const nextJuzRef = useRef<(() => void) | null>(null);
  nextJuzRef.current = isJuz && activeJuz ? () => handleSelectJuz(activeJuz.id >= 30 ? 1 : activeJuz.id + 1) : null;
  const { setAyahSequenceNext } = player;
  useEffect(() => {
    setAyahSequenceNext(() => nextJuzRef.current?.());
    return () => setAyahSequenceNext(null);
  }, [setAyahSequenceNext]);
  // Voice Sync QA HUD is a developer tool — hidden for end users. Open the
  // app with ?qa=1 in the URL to show it.
  const [showQaHud, setShowQaHud] = useState(false);
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get("qa") === "1") setShowQaHud(true);
    } catch {
      /* ignore */
    }
  }, []);

  // Load the current ayah's text + translation while a Juz plays per-ayah, so
  // the center display shows the Arabic + meaning (word-sync reciters only —
  // the CenterVerseDisplay itself is gated to reciterWordSync).
  const ayahSeqIndex = player.ayahSequence?.index ?? -1;
  // The Juz's current [surah, ayah] for the background, which reuses the
  // Surah's thematic sets. Before the per-ayah sequence starts (and for a
  // full-Juz recording, which has none) it is the Juz's first ayah.
  const juzScenePair = useMemo(
    () => (activeJuz ? getJuzAyahPairs(activeJuz.id)[Math.max(ayahSeqIndex, 0)] ?? null : null),
    [activeJuz, ayahSeqIndex]
  );
  useEffect(() => {
    if (ayahSeqIndex < 0 || !activeJuz) {
      setJuzAyahVerse(null);
      return;
    }
    const pair = getJuzAyahPairs(activeJuz.id)[ayahSeqIndex];
    if (!pair) {
      setJuzAyahVerse(null);
      return;
    }
    const [surah, ayah] = pair;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // A Word Sync reciter's timings that didn't load (network blip): the
    // whole ayah glowed gold until the next ayah — try again a few times.
    const load = (attempt: number) =>
      fetchSurahVerses(surah, selectedReciter.id)
        .then((verses) => {
          if (cancelled) return;
          const v = verses.find((x) => x.ayahNumber === ayah) ?? null;
          setJuzAyahVerse(v);
          const missed = v && !v.wordSegments && !v.noWordTiming && reciterHasWordTiming(getReciterById(selectedReciter.id));
          if (missed && attempt < 3) timer = setTimeout(() => load(attempt + 1), 1500 * (attempt + 1));
        })
        .catch(() => {
          if (!cancelled) setJuzAyahVerse(null);
        });
    load(0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ayahSeqIndex, activeJuz, selectedReciter.id]);

  // Juz clock: a per-ayah Juz has no single audio file, so estimate each ayah's
  // length (word-sync reciters: the dataset's ayah window, where everyayah cuts
  // the same recording; others: the verse's default timestamps) and sum them.
  const hasAyahSeq = Boolean(player.ayahSequence);
  const [juzAyahDurations, setJuzAyahDurations] = useState<number[] | null>(null);
  useEffect(() => {
    if (!isJuz || !activeJuz || !hasAyahSeq) {
      setJuzAyahDurations(null);
      return;
    }
    const pairs = getJuzAyahPairs(activeJuz.id);
    const surahs = [...new Set(pairs.map(([sn]) => sn))];
    let cancelled = false;
    Promise.all(surahs.map((sn) => fetchSurahVerses(sn, selectedReciter.id).then((v) => [sn, v] as const)))
      .then((entries) => {
        if (cancelled) return;
        const bySurah = new Map(entries);
        setJuzAyahDurations(
          pairs.map(([sn, an]) => {
            const v = bySurah.get(sn)?.find((x) => x.ayahNumber === an);
            // The everyayah clip is cut at the dataset's ayah window.
            const win = v?.datasetWindow;
            if (win && win.to > win.from) return win.to - win.from;
            const d = (v?.timestampTo ?? 0) - (v?.timestampFrom ?? 0);
            return d > 0 ? d : 6;
          })
        );
      })
      .catch(() => !cancelled && setJuzAyahDurations(null));
    return () => {
      cancelled = true;
    };
  }, [isJuz, activeJuz, hasAyahSeq, selectedReciter.id]);

  // Self-correcting: record each ayah's REAL file length as it plays and scale
  // the not-yet-played estimates by the observed real/estimate ratio (the word
  // windows omit each file's lead/trail silence, so raw estimates run short).
  const [juzMeasured, setJuzMeasured] = useState<Record<number, number>>({});
  useEffect(() => setJuzMeasured({}), [juzAyahDurations]);
  const seqIdx = player.ayahSequence?.index ?? -1;
  useEffect(() => {
    if (seqIdx < 0 || !(player.duration > 0) || player.isLoading || player.ayahSequence?.preType) return;
    setJuzMeasured((m) => (m[seqIdx] === player.duration ? m : { ...m, [seqIdx]: player.duration }));
  }, [seqIdx, player.duration, player.isLoading, player.ayahSequence?.preType]);

  const juzTiming = useMemo(() => {
    const seq = player.ayahSequence;
    if (!juzAyahDurations || !seq) return null;
    let realSum = 0;
    let estSum = 0;
    for (const [k, v] of Object.entries(juzMeasured)) {
      realSum += v;
      estSum += juzAyahDurations[Number(k)] ?? 0;
    }
    const ratio = estSum > 0 ? realSum / estSum : 1;
    const durOf = (i: number) => juzMeasured[i] ?? (juzAyahDurations[i] ?? 0) * ratio;
    let total = 0;
    let before = 0;
    for (let i = 0; i < juzAyahDurations.length; i++) {
      const d = durOf(i);
      total += d;
      if (i < seq.index) before += d;
    }
    const inAyah = seq.preType ? 0 : Math.min(player.currentTime, durOf(seq.index));
    return { elapsed: before + inAyah, total };
  }, [juzAyahDurations, juzMeasured, player.ayahSequence, player.currentTime]);

  // The lock screen shows the same Juz time.
  const { reportJuzTiming } = player;
  useEffect(() => {
    reportJuzTiming(isJuz ? juzTiming : null);
  }, [reportJuzTiming, isJuz, juzTiming]);
  useEffect(() => () => reportJuzTiming(null), [reportJuzTiming]);

  // While a Juz prelude clip plays (Surah name / Isti'adhah / Bismillah before an ayah),
  // show that text instead of the upcoming ayah.
  const juzPreType = isJuz ? player.ayahSequence?.preType ?? null : null;
  const juzSurahNumber = useMemo(() => {
    if (!isJuz || !player.ayahSequence) return null;
    return (
      player.ayahSequence.surahNumber ??
      (activeJuz ? getJuzAyahPairs(activeJuz.id)[player.ayahSequence.index]?.[0] ?? null : null)
    );
  }, [isJuz, player.ayahSequence, activeJuz]);

  const juzPreSegment = useMemo<RecitationSegment | null>(() => {
    if (!juzPreType) return null;
    if (juzPreType === "name") {
      const surahNum = juzSurahNumber;
      const nameInfo = surahNum && surahNum >= 1 && surahNum <= 114 ? SURAH_NAMES[surahNum - 1] : null;
      const textArabic = nameInfo?.[0] ?? "سُورَةُ";
      const wordsArr = textArabic.trim().split(/\s+/).filter(Boolean);
      const timings = surahNum && surahNum >= 1 && surahNum <= 114 ? SURAH_PRELUDE_TIMINGS[surahNum - 1] : null;
      const clipDur = player.duration > 0 ? player.duration : 0;
      const timedWords: QuranWordTiming[] = wordsArr.map((word, idx) => {
        const t = timings?.[idx];
        const startTime = t ? t[0] : idx * 0.65;
        const rawEnd = t ? t[1] : (idx + 1) * 0.65;
        const endTime = idx === wordsArr.length - 1 && clipDur > 0 ? Math.max(clipDur, rawEnd) : rawEnd;
        return {
          word,
          startTime,
          endTime,
        };
      });
      const segEnd = clipDur > 0 ? clipDur : (timings ? timings[timings.length - 1][1] : 2.0);
      return {
        id: `juz-prelude-name-${surahNum ?? 1}`,
        type: "name",
        startTime: 0,
        endTime: segEnd,
        textArabic,
        textEnglish: nameInfo?.[1] ?? "",
        textTamil: nameInfo?.[2] ?? "",
        surahNumber: surahNum || 1,
        ayahNumber: 0,
        words: timedWords,
      };
    }
    const c = juzPreType === "istiadhah" ? CANONICAL_ISTIADHAH : CANONICAL_BISMILLAH;
    return {
      id: `juz-prelude-${juzPreType}`,
      type: juzPreType,
      startTime: 0,
      endTime: 0,
      textArabic: c.textArabic,
      textEnglish: c.textEnglish,
      textTamil: c.textTamil,
      words: [],
    };
  }, [juzPreType, juzSurahNumber, player.duration]);

  // Exact word highlight for the spoken Surah name clip in Juz mode
  const juzNameWordSync = useMemo(() => {
    if (!isJuz || juzPreType !== "name" || !juzPreSegment) {
      return { hasWordTiming: false, activeWordIndex: -1 };
    }
    const res = getVoiceProgressInSegment(juzPreSegment, player.currentTime, true);
    return { hasWordTiming: true, activeWordIndex: res.activeWordIndex };
  }, [isJuz, juzPreType, juzPreSegment, player.currentTime]);

  // Word-by-word highlight for the per-ayah Juz: the everyayah clip is the
  // reciter's recording cut at the ayah's QDC voice window, so clip time maps
  // straight onto the ayah's raw word segments (repeats included) — see
  // getAyahClipWordSync. A clip of another length (another take) gets no word
  // highlight rather than a stretched, wrong one.
  const juzWordSync = useMemo(() => {
    if (!isJuz || !juzAyahVerse || !reciterHasWordTiming(selectedReciter) || player.ayahSequence?.preType) {
      return { hasWordTiming: false, activeWordIndex: -1 };
    }
    return getAyahClipWordSync(juzAyahVerse, player.currentTime, player.isLoading ? 0 : player.duration);
  }, [isJuz, juzAyahVerse, selectedReciter, player.currentTime, player.duration, player.isLoading, player.ayahSequence?.preType]);

  // A Surah whose streamed recording doesn't match this reciter's word timings
  // plays audio-only: say so once, so a missing verse text isn't a mystery.
  const syncGapKey = !isJuz && activeSurah && wordSyncUnavailableReason(selectedReciter, activeSurah.number)
    ? `${selectedReciter.id}:${activeSurah.number}`
    : null;
  const lastSyncGapRef = useRef<string | null>(null);
  useEffect(() => {
    if (!syncGapKey || !player.isPlaying || lastSyncGapRef.current === syncGapKey) return;
    lastSyncGapRef.current = syncGapKey;
    showNotice(
      t(language, "Word Sync isn't available for this Surah in {reciter}'s recording — audio only.", { reciter: selectedReciter.displayName }),
      <VolumeIcon className={NI} />
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncGapKey, player.isPlaying]);

  // Meaning audio: the recitation stops for an ayah's meaning at the ayah's
  // measured end (the cue's `at`), but the next ayah's timed words often start
  // before it (a quarter of all boundaries; Alafasy 93:6 by 1 s, Abdul Basit by
  // up to 2 s) — the screen moved on to the next ayah, then back for the
  // meaning, as if the next ayah were recited first. Until the stop, the screen
  // holds the ayah whose meaning comes next (the cues of the last render).
  const meaningHoldRef = useRef<MeaningCue[] | null>(null);
  const heldCue = (() => {
    const cues = meaningHoldRef.current;
    if (!cues?.length || isJuz || player.isPrelude || player.meaningClip) return null;
    const t = player.currentTime;
    const cue = cues.find((c) => c.at > t);
    return cue && cue.showAt !== undefined && t > cue.showAt ? cue : null;
  })();
  const syncClock = heldCue?.showAt ?? player.currentTime;

  const {
    verses,
    segments,
    activeIndex,
    activeSegmentIndex,
    currentSegment,
    currentVerse,
    voiceProgress,
    activeWord,
    activeWordIndex,
    hasWordTiming,
    timingMode,
    timingSource,
    currentVideo,
    showTranslation,
    setShowTranslation,
    handlePrevVerse,
    handleNextVerse,
    jumpToVerse,
  } = useQuranVerseSync({
    surahNumber: isJuz ? null : (activeSurah?.number ?? null),
    categorySlug: activeBayan?.category?.slug || "quran-recitation",
    currentTime: syncClock,
    duration: player.duration,
    isPlaying: player.isPlaying,
    onSeekToVerse: handleSeekToVerse,
    isJuz,
    reciter: selectedReciter,
    isPrelude: player.isPrelude,
    preludeType: player.preludeType,
    preludeCurrentTime: player.preludeCurrentTime,
    preludeDuration: player.preludeDuration,
  });

  // Reading mode (header 📖) — declared here so the meaning audio can key off
  // it; its derived flags live further down with the rest of the reading UI.
  const [readingMode, setReadingMode] = useState(false);

  // ── Meaning audio ───────────────────────────────────────────────────────
  // After each ayah, its meaning (the translation shown) is read aloud in the
  // one voice (Cruz, REQ-005), then the recitation goes on. English and Tamil only.
  const [meaningPrefs, setMeaningPrefs] = useMeaningAudioPrefs();
  // The voice that plays in this language — every clip, timing and share uses it.
  const meaningVoice = effectiveMeaningVoice(meaningPrefs.voice, translationLang);
  const meaningKey = player.meaningClip?.key;
  const [meaningSurah, meaningAyah] = useMemo(() => {
    if (!meaningKey) return [undefined, undefined];
    // The preludes' clips: the Bismillah reads 1:1, the Isti'adhah is "1:0".
    if (meaningKey === "bismillah") return [1, 1];
    if (meaningKey === "istiadhah") return [1, 0];
    const [s, a] = meaningKey.split(":").map(Number);
    return [s, a];
  }, [meaningKey]);
  const { words: activeMeaningWords } = useMeaningTimings(
    meaningVoice,
    translationLang,
    meaningSurah,
    meaningAyah,
    Boolean(player.meaningClip)
  );

  // Light each word on the frame its voice starts, not at the next ~4 Hz
  // timeupdate: tell the player the next moment the highlight can change.
  const { setTimeBoundary } = player;
  const juzClipWindow = isJuz ? ayahClipWindow(juzAyahVerse) : null;
  useEffect(() => {
    if (!player.isPlaying) return setTimeBoundary(null);
    if (player.meaningClip) {
      return setTimeBoundary(getNextMeaningBoundary(activeMeaningWords, player.meaningCurrentTime));
    }
    if (!isJuz) {
      // Held for a meaning: nothing changes on screen until its stop.
      if (heldCue) return setTimeBoundary(heldCue.at);
      const clock = player.isPrelude ? player.preludeCurrentTime : player.currentTime;
      return setTimeBoundary(
        player.isPrelude ? nextWordBoundary(currentSegment, clock) : nextTimelineBoundary(segments, currentSegment, clock),
      );
    }
    // Per-ayah Juz clip: clip time ↔ the ayah's Surah-time window (scaled).
    if (juzPreType === "name" && juzPreSegment) {
      return setTimeBoundary(nextWordBoundary(juzPreSegment, player.currentTime));
    }
    if (!juzClipWindow || player.ayahSequence?.preType || !juzWordSync.hasWordTiming) return setTimeBoundary(null);
    const winDur = juzClipWindow.end - juzClipWindow.start;
    const dur = player.duration > 0 ? player.duration : winDur;
    const surahTime = juzClipWindow.start + player.currentTime * (winDur / dur);
    const next = nextWordBoundary(juzAyahVerse, surahTime);
    setTimeBoundary(next === null ? null : ayahClipTimeOf(juzAyahVerse, next, player.duration));
  }, [
    setTimeBoundary, isJuz, segments, currentSegment, juzAyahVerse, juzClipWindow, juzWordSync.hasWordTiming,
    player.isPlaying, player.isPrelude, player.preludeCurrentTime, player.currentTime, player.duration, player.ayahSequence?.preType,
    player.meaningClip, player.meaningCurrentTime, activeMeaningWords,
    juzPreType, juzPreSegment, heldCue,
  ]);
  // Translation off = Arabic only: no meaning voice either. Reading mode shows
  // only the Arabic Mushaf text (the Translate button is hidden there), so the
  // meaning is never read aloud while reading.
  const meaningOn = MEANING_AUDIO_PUBLISHED && showTranslation && meaningPrefs.on && isMeaningLang(translationLang) && !readingMode;
  // meaningStops.json is a lazy chunk: re-run the cues below once it arrives.
  const meaningStopsReady = useMeaningStopsReady(meaningOn);
  // Its switch and mode: in Settings › Translation and the header's sheet.
  const meaningAudioSettings = MEANING_AUDIO_PUBLISHED
    ? {
        on: meaningPrefs.on,
        only: meaningPrefs.only,
        onToggle: () => {
          if (!meaningPrefs.on) player.unlockMeaning();
          setMeaningPrefs({ on: !meaningPrefs.on });
        },
        onChooseOnly: (only: boolean) => {
          player.unlockMeaning();
          setMeaningPrefs({ only });
        },
      }
    : undefined;
  const meaningFor = (surah: number, ayah: number) => {
    const url = meaningOn ? meaningAudioUrl(meaningVoice, translationLang, surah, ayah) : null;
    return url ? { url, key: `${surah}:${ayah}` } : null;
  };
  // Whole-Surah track: the player stops the recitation between each ayah's
  // voice and the next one's (cues it checks every frame, so the next ayah's
  // first sound doesn't slip out) and reads its meaning there. Where an
  // ayah's voice really ends is measured on each reciter's recording
  // (meaningStops.json — the word timings alone cut some reciters' last word
  // short and let others' next ayah start first); without it, just after the
  // last timed word. The last ayah's meaning comes with the track's end.
  // Needs word timings — an Audio Only reciter's ayah ends are estimates.
  // The reciter's, for the whole Surah: `hasWordTiming` is the ayah being
  // recited, false on one whose words aren't timed (Alafasy 93:6) — that
  // dropped every cue and its meaning was never read.
  const surahWordSync = Boolean(activeSurah && reciterHasWordTimingFor(selectedReciter, activeSurah.number));
  const { setMeaningCues, setAyahMeaning } = player;
  const cueSurah = meaningOn && !isJuz && activeSurah && surahWordSync ? activeSurah : null;
  const meaningCues = useMemo(() => {
    if (!cueSurah) return null;
    const stops = meaningStopsFor(selectedReciter.id, cueSurah.number);
    const cues: MeaningCue[] = [];
    // (Not the previous Surah's segments, still there for a moment: their
    // times would place this Surah's meanings at the wrong ayahs.)
    const own = `ayah-${cueSurah.number}:`;
    for (const g of segments) {
      if (g.type !== "ayah" || !g.ayahNumber || g.ayahNumber >= cueSurah.verses || !g.id.startsWith(own)) continue;
      const m = meaningFor(cueSurah.number, g.ayahNumber);
      if (!m) continue;
      const lastWordEnd = g.words?.length ? Math.max(...g.words.map((w) => w.endTime)) : g.endTime;
      const at = stops?.[g.ayahNumber - 1] ?? Math.min(g.endTime, lastWordEnd + 0.15);
      // The screen stays on this ayah meanwhile (`at` can lie past its end).
      // Meaning only still recites Al-Fatihah's first ayah, its Bismillah.
      const recite = cueSurah.number === 1 && g.ayahNumber === 1;
      cues.push({ ...m, at, showAt: Math.max(g.startTime, Math.min(at, g.endTime) - 0.05), recite });
    }
    return cues;
    // meaningFor reads meaningOn, the voice and the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cueSurah, segments, selectedReciter.id, meaningVoice, translationLang, meaningStopsReady]);
  // (Meaning only skips the recitation: nothing to hold the screen over.)
  meaningHoldRef.current = meaningPrefs.only ? null : meaningCues;
  useEffect(() => {
    setMeaningCues(meaningCues);
    return () => setMeaningCues(null);
  }, [setMeaningCues, meaningCues]);

  // A drop on the player's bar starts from the start of the recited word it
  // lands in (whole-Surah track: the Surah's own word timings).
  const { setRecitationSnap } = player;
  const segmentsRef = useRef(segments);
  segmentsRef.current = segments;
  useEffect(() => {
    setRecitationSnap((t) => {
      const seg = segmentsRef.current?.find((g) => t >= g.startTime && t < g.endTime);
      let start = seg ? seg.startTime : t;
      for (const w of seg?.words ?? []) if (w.startTime <= t) start = Math.max(start, w.startTime);
      return start;
    });
    return () => setRecitationSnap(null);
  }, [setRecitationSnap]);

  // The player asks at the end of each per-ayah Juz clip (`index`), and when
  // a whole-Surah track ends (null: its last ayah).
  const meaningAtEndRef = useRef<(index: number | null) => { url: string; key: string } | null>(() => null);
  meaningAtEndRef.current = (index) => {
    if (index === null) {
      if (isJuz || !activeSurah || !surahWordSync) return null;
      // Read once per pass: the player keeps track.
      return meaningFor(activeSurah.number, activeSurah.verses);
    }
    if (!isJuz || !activeJuz) return null;
    const pair = getJuzAyahPairs(activeJuz.id)[index];
    return pair ? meaningFor(pair[0], pair[1]) : null;
  };
  useEffect(() => {
    setAyahMeaning((index) => meaningAtEndRef.current(index));
    return () => setAyahMeaning(null);
  }, [setAyahMeaning]);

  // Meaning only: the player skips the recitation and reads each ayah's
  // meaning in turn — where every ayah has one: a whole-Surah track with its
  // cues (Word Sync), or a per-ayah Juz all of whose Surahs have clips.
  // Known before the cues load, so the next Surah's recitation stays silent.
  const meaningOnlyWanted = meaningOn && meaningPrefs.only;
  const meaningOnlyActive =
    meaningOnlyWanted &&
    (isJuz
      ? Boolean(activeJuz && player.ayahSequence) &&
        getJuzAyahPairs(activeJuz!.id).every(([s]) => hasMeaningAudio(meaningVoice, translationLang, s))
      : Boolean(
          activeSurah &&
            reciterHasWordTimingFor(selectedReciter, activeSurah.number) &&
            hasMeaningAudio(meaningVoice, translationLang, activeSurah.number)
        ));
  const { setMeaningOnly, setBismillahMeaning } = player;
  useEffect(() => {
    setMeaningOnly(meaningOnlyActive);
  }, [setMeaningOnly, meaningOnlyActive]);
  // A Surah opens with the Bismillah recited, then its meaning (1:1's clip) —
  // with meaning audio on at all (Ayah + meaning too, the owner's wish), not
  // only with meaning only.
  const bismillahUrl = meaningOn ? meaningAudioUrl(meaningVoice, translationLang, 1, 1) : null;
  useEffect(() => {
    setBismillahMeaning(bismillahUrl ? { url: bismillahUrl, key: "bismillah" } : null);
  }, [setBismillahMeaning, bismillahUrl]);
  useEffect(() => () => setMeaningOnly(false), [setMeaningOnly]);
  // Al-Fatihah opens with the Isti'adhah: its meaning too, before the Bismillah.
  const { setIstiadhahMeaning } = player;
  const istiadhahUrl = meaningOn ? istiadhahMeaningUrl(meaningVoice, translationLang) : null;
  useEffect(() => {
    setIstiadhahMeaning(istiadhahUrl ? { url: istiadhahUrl, key: "istiadhah" } : null);
  }, [setIstiadhahMeaning, istiadhahUrl]);
  // The voice or the language changed while a meaning is heard: that meaning
  // again in the new one (its words light by its own timings) — or, in a
  // language without a voice, the recitation goes on. Before, the old clip
  // went on under the new words: Tamil heard while English words lit.
  const { replaceMeaning } = player;
  const meaningUrlNow = !meaningKey
    ? null
    : meaningKey === "bismillah"
      ? bismillahUrl
      : meaningKey === "istiadhah"
        ? istiadhahUrl
        : meaningSurah && meaningAyah !== undefined
          ? meaningFor(meaningSurah, meaningAyah)?.url ?? null
          : null;
  useEffect(() => {
    if (meaningKey) replaceMeaning(meaningKey, meaningUrlNow);
  }, [replaceMeaning, meaningKey, meaningUrlNow]);
  // Wanted where it can't be: say once that the recitation plays instead
  // (no Word Sync in this voice has its own notice, below).
  const meaningOnlyGapKey =
    meaningOnlyWanted && !meaningOnlyActive && (isJuz ? activeJuz?.id : activeSurah && reciterHasWordTimingFor(selectedReciter, activeSurah.number) && activeSurah.number)
      ? `${isJuz ? "juz" : "surah"}-${isJuz ? activeJuz?.id : activeSurah?.number}`
      : null;
  const lastMeaningOnlyGapRef = useRef<string | null>(null);
  useEffect(() => {
    if (!meaningOnlyGapKey || !player.isPlaying || lastMeaningOnlyGapRef.current === meaningOnlyGapKey) return;
    lastMeaningOnlyGapRef.current = meaningOnlyGapKey;
    showNotice(t(language, "Meaning only isn't ready for this Surah yet — reciting."), <TranslateIcon className={NI} />);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meaningOnlyGapKey, player.isPlaying]);

  // A Surah without word timings in this voice: say once why it stays silent.
  const meaningGapKey =
    meaningOn && !isJuz && activeSurah && !surahWordSync && hasMeaningAudio(meaningVoice, translationLang, activeSurah.number)
      ? `${selectedReciter.id}:${activeSurah.number}`
      : null;
  const lastMeaningGapRef = useRef<string | null>(null);
  useEffect(() => {
    if (!meaningGapKey || !player.isPlaying || lastMeaningGapRef.current === meaningGapKey) return;
    lastMeaningGapRef.current = meaningGapKey;
    showNotice(t(language, "The meaning is read aloud with Word Sync reciters. Choose one to hear it."), <ImamQuranIcon className={NI} />);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meaningGapKey, player.isPlaying]);

  // Tap a word → jump the recitation to its start. Surah timings share the
  // player clock; a per-ayah Juz file is ayah-relative and scaled (as above).
  const handleSeekToWord = (_idx: number, word: { startTime: number }) => {
    if (player.isPrelude) return;
    if (!isJuz) {
      // A first word can start a few ms before the ayah window the verse sync
      // uses (e.g. 1:6 word 1 at 27.585s, ayah from 27.66s); seeking there would
      // show the previous ayah, so land just inside the current ayah.
      const ayahStart = currentSegment?.startTime ?? currentVerse?.timestampFrom ?? 0;
      // …and past where the previous ayah's voice was measured to end (its
      // meaning stop, meaningStops.json): landing before it read that
      // ayah's meaning again (1:2 word 1 at 6.04 s, Alafasy's stop at 6.06 s).
      const ayahNo = currentSegment?.ayahNumber;
      const prevStop = activeSurah && ayahNo && ayahNo > 1 ? meaningStopsFor(selectedReciter.id, activeSurah.number)?.[ayahNo - 2] : undefined;
      player.seek(Math.max(word.startTime, ayahStart + 0.02, (prevStop ?? 0) + 0.02));
      // Paused: a tapped word recites from there (owner, 2026-11-23).
      if (!player.isPlaying && player.current) player.resume();
      return;
    }
    if (juzPreSegment) return;
    const at = ayahClipTimeOf(juzAyahVerse, word.startTime, player.duration);
    if (at !== null) {
      player.seek(at);
      if (!player.isPlaying && player.current) player.resume();
    }
  };

  // Tajweed colours: on by default everywhere (Safari / iOS included);
  // switching them off is remembered per browser.
  const [showTajweed, setShowTajweed] = useState(false);
  useEffect(() => {
    // WebKit: page-font glyphs without text-shadows (see globals.css).
    if (isWebKit()) document.documentElement.dataset.wkGlyphLite = "";
    try {
      // "huda:tajweed2": only an explicit off sticks (the old key held "1" / "0").
      if (localStorage.getItem("huda:tajweed2") !== "0") setShowTajweed(true);
    } catch {
      /* storage unavailable */
    }
  }, []);
  // Mushaf script (Uthmani / IndoPak, quranScript.ts): the one picked before,
  // else Uthmani (no time-zone / place guess any more).
  // IndoPak has no Tajweed colours.
  const [quranScript, setQuranScript] = useState<QuranScript>("uthmani");
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(SCRIPT_STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    if (isQuranScript(saved)) {
      setQuranScript(saved);
    }
  }, []);
  const handleChooseScript = (s: QuranScript) => {
    setQuranScript(s);
    if (s !== quranScript) showNotice(t(language, PAGES_NOTE));
    try {
      localStorage.setItem(SCRIPT_STORAGE_KEY, s);
    } catch {
      /* storage unavailable */
    }
  };
  const tajweedShown = showTajweed && quranScript !== "indopak";

  // Reading mode's text size (× base), remembered per browser. Starts at the
  // device's default (125% on a phone / tablet). A new key from 2026-10-07:
  // the old one held 100% / 115% picks made before that default existed.
  const [readerScale, setReaderScale] = useState(1);
  const [readerScaleDefault, setReaderScaleDefault] = useState(1);
  useEffect(() => {
    const initial = defaultReaderScale();
    setReaderScaleDefault(initial);
    let v = initial;
    try {
      const saved = Number(localStorage.getItem(READER_SCALE_KEY));
      if (READER_SCALES.includes(saved)) v = saved;
    } catch {
      /* storage unavailable */
    }
    setReaderScale(v);
  }, []);
  const handleReaderScale = (v: number) => {
    setReaderScale(v);
    try {
      localStorage.setItem(READER_SCALE_KEY, String(v));
    } catch {
      /* storage unavailable */
    }
  };
  const handleToggleTajweed = () => {
    setShowTajweed((prev) => {
      // Tried in the app tour: not kept.
      if (!isTourActive()) try {
        localStorage.setItem("huda:tajweed2", prev ? "0" : "1");
      } catch {
        /* storage unavailable */
      }
      return !prev;
    });
  };

  // Reading mode (header 📖): the playing Surah's / Juz's full text as Mushaf
  // pages on the scene instead of the single ayah, the player shrunk to its
  // compact pill. (The `readingMode` state is declared up by the meaning audio.)
  const readingJuz = readingMode && isJuz ? activeJuz ?? null : null;
  const readingSurah = readingMode && !isJuz ? activeSurah?.number ?? null : null;
  const readingActive = readingSurah !== null || readingJuz !== null;
  // Focus reading (header ⤢ next to Aa): the text alone — header and player
  // hidden, one ⤡ to bring them back. Ends with reading mode.
  const [readerFocus, setReaderFocus] = useState(false);
  // Phone landscape, ayah view: a tap on the scene hides the header, the
  // rail and the pills (the verse alone, with the room they took); another
  // tap — or the header's ⤡ — brings them back.
  const [phoneLandscape, setPhoneLandscape] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(landscapeQuery());
    const update = () => setPhoneLandscape(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const [landFocus, setLandFocus] = useState(false);
  // Every screen size now (owner, 2026-11-23): a phone held upright has its
  // ⤢ in the player card's row.
  const landFocusOn = !readingActive && landFocus;
  useEffect(() => {
    if (readingActive) setLandFocus(false);
  }, [readingActive]);
  useEffect(() => {
    if (!phoneLandscape || readingActive) return;
    const onClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (
        !target ||
        target.closest(
          'button, a, input, textarea, select, label, [role="dialog"], [role="slider"], [data-action-sheet], [data-player-dock], [data-scene-header], [data-home-pills], .quran-word.cursor-pointer',
        )
      )
        return;
      // A sheet or popover is open: that tap closes it, nothing more.
      if (document.querySelector('[data-action-sheet], [role="dialog"]')) return;
      setLandFocus((v) => !v);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [phoneLandscape, readingActive]);
  // Playing in phone landscape: the chrome hides as playback starts, and
  // after 10s without a touch once a tap has brought it back; a pause shows
  // it again (and keeps it).
  const landWasPlayingRef = useRef(player.isPlaying);
  useEffect(() => {
    const was = landWasPlayingRef.current;
    landWasPlayingRef.current = player.isPlaying;
    if (!phoneLandscape || readingActive || was === player.isPlaying) return;
    setLandFocus(player.isPlaying);
  }, [player.isPlaying, phoneLandscape, readingActive]);
  useEffect(() => {
    if (!phoneLandscape || readingActive || !player.isPlaying || landFocus) return;
    const IDLE_MS = 10_000;
    let timer = 0;
    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // A sheet or popover still open: wait for it.
        if (document.querySelector('[data-action-sheet], [role="dialog"]')) return arm();
        setLandFocus(true);
      }, IDLE_MS);
    };
    arm();
    window.addEventListener("pointerdown", arm, true);
    window.addEventListener("keydown", arm, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", arm, true);
      window.removeEventListener("keydown", arm, true);
    };
  }, [phoneLandscape, readingActive, player.isPlaying, landFocus]);
  // The verse stage re-measures the room once the chrome has hidden / shown.
  useEffect(() => {
    const id = window.setTimeout(() => window.dispatchEvent(new Event(VISIBLE_AREA_EVENT)), 60);
    return () => window.clearTimeout(id);
  }, [landFocusOn]);
  const focusOn = (readingActive && readerFocus) || landFocusOn;
  // Text only, any screen: a tap anywhere but a word (or a control) brings
  // everything back, like ⤡ (owner, 2026-11-23). Phone landscape has its own
  // tap-to-toggle above.
  useEffect(() => {
    if (!focusOn || (phoneLandscape && !readingActive)) return;
    const onClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target || target.closest('button, a, input, textarea, select, label, [role="dialog"], [role="slider"], [data-action-sheet], .quran-word.cursor-pointer'))
        return;
      if (window.getSelection()?.toString()) return;
      if (document.querySelector('[data-action-sheet], [role="dialog"]')) return;
      setReaderFocus(false);
      setLandFocus(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [focusOn, phoneLandscape, readingActive]);
  // ⤢ hides everything but the scene and the ayah (its translation too, when
  // on); ⤡ brings it all back. In the header where there's room, in the
  // player card's row on a phone held upright. The first ⤢ by hand: the
  // lantern points at ⤡, so the way back is known (once per browser).
  // 📖 Reading mode: the whole Surah's / Juz's text.
  const readingToggle = (className: string, iconClass: string) =>
    ((activeSurah && !isJuz) || (isJuz && activeJuz)) && (
      <button
        type="button"
        onClick={() => {
          const on = !readingMode;
          setReadingMode(on);
          showNotice(
            t(language, on ? "Reading mode on" : "Ayah mode on"),
            on ? <BookOpenIcon className={NI} /> : <QuranIcon className={NI} />
          );
        }}
        aria-pressed={readingMode}
        data-tour="reading"
        aria-label={readingMode ? t(language, "Exit reading mode") : t(language, "Reading mode")}
        data-tooltip={readingMode ? t(language, "Exit reading mode") : t(language, "Reading mode")}
        // On: the same line book, in gold (owner: no filled icon) — no
        // coloured ring (nor the focus ring a tap left on it).
        className={`${className} shrink-0 place-items-center transition-all cursor-pointer focus-visible:outline-none ${
          readingMode ? "text-amber-300 hover:text-amber-200" : "text-sand-100 hover:text-white"
        }`}
      >
        <BookOpenIcon className={iconClass} />
      </button>
    );
  const focusToggle = {
    on: focusOn,
    onToggle: () => {
      if (!focusOn) showTourTip("show-controls");
      if (readingActive) setReaderFocus((v) => !v);
      else setLandFocus((v) => !v);
    },
  };
  // Text only hides the player too, in reading mode as well (owner,
  // 2026-11-23); a tap off the text or ⤡ brings it back.
  const playerAway = focusOn;
  useEffect(() => {
    if (!readingActive) setReaderFocus(false);
  }, [readingActive]);

  useEffect(() => {
    if (!focusOn) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      setReaderFocus(false);
      setLandFocus(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [focusOn]);
  const readingKey = readingJuz ? `juz-${readingJuz.id}` : readingSurah !== null ? `surah-${readingSurah}` : null;

  // Audio Only playback (no word sync for this reciter × Surah / Juz) shows no
  // verse on the scene, so open the full text in reading mode by default —
  // once per reciter × track, so turning it off sticks until the track changes.
  // Closed again on its own when the playback gains word sync.
  const audioOnlyKey = !hasPlayed
    ? null
    : isJuz
    ? activeJuz && !(reciterHasWordTiming(selectedReciter) && player.ayahSequence)
      ? `${selectedReciter.id}:juz-${activeJuz.id}`
      : null
    : activeSurah && !reciterHasWordTimingFor(selectedReciter, activeSurah.number)
    ? `${selectedReciter.id}:surah-${activeSurah.number}`
    : null;
  const audioOnlyRef = useRef<{ key: string | null; auto: boolean }>({ key: null, auto: false });
  useEffect(() => {
    const prev = audioOnlyRef.current;
    if (audioOnlyKey === prev.key) return;
    if (audioOnlyKey) {
      setReadingMode(true);
      audioOnlyRef.current = { key: audioOnlyKey, auto: true };
    } else {
      if (prev.auto) setReadingMode(false);
      audioOnlyRef.current = { key: null, auto: false };
    }
  }, [audioOnlyKey]);
  // A Juz's ayahs, and the Surah-by-Surah ranges the reader shows.
  const juzPairs = useMemo(() => (readingJuz ? getJuzAyahPairs(readingJuz.id) : []), [readingJuz]);
  const readingRanges = useMemo<ReadingRange[]>(() => {
    if (readingSurah !== null) {
      const n = QURAN_SURAHS.find((x) => x.number === readingSurah)?.verses ?? 1;
      return [{ surah: readingSurah, from: 1, to: n }];
    }
    const out: ReadingRange[] = [];
    for (const [surah, ayah] of juzPairs) {
      const last = out[out.length - 1];
      if (last?.surah === surah) last.to = ayah;
      else out.push({ surah, from: ayah, to: ayah });
    }
    return out;
  }, [readingSurah, juzPairs]);
  // The recited ayah. Juz: only a per-ayah Juz knows it (Maher's full-Juz file doesn't).
  // Audio Only Surah: no timings to place the ayah, so none is lit.
  const readingAyah = readingSurah !== null
    ? player.isPrelude || !currentVerse || audioOnlyKey ? null : { surah: readingSurah, ayah: currentVerse.ayahNumber }
    : player.ayahSequence && !player.ayahSequence.preType && juzPairs[player.ayahSequence.index]
    ? { surah: juzPairs[player.ayahSequence.index][0], ayah: juzPairs[player.ayahSequence.index][1] }
    : null;
  // Audio Only Surah: the reader still follows the recitation, to the ayah the
  // playback position suggests (an estimate, so it isn't lit).
  const readingFollow =
    readingSurah !== null && audioOnlyKey && !player.isPrelude && currentVerse && currentVerse.ayahNumber > 0
      ? { surah: readingSurah, ayah: currentVerse.ayahNumber }
      : null;
  const readingWordIndex = readingSurah !== null
    ? hasWordTiming && !player.isPrelude ? activeWordIndex : -1
    : !juzPreSegment ? juzWordSync.activeWordIndex : -1;
  const juzIndexOf = (surah: number, ayah: number) => juzPairs.findIndex(([s, a]) => s === surah && a === ayah);

  const handleReadSeek = (ayahNumber: number) => {
    const idx = segments.findIndex((sg) => sg.type === "ayah" && sg.ayahNumber === ayahNumber);
    if (idx >= 0) jumpToVerse(idx);
  };
  // Tap an ayah / word in the reader. Surah: seek (a word lands inside its
  // ayah — a first word can start a few ms before the ayah window, see
  // handleSeekToWord; a tap during the prelude ends it, player.seek does).
  // Per-ayah Juz: jump to that ayah's file. Paused (reading in one's own
  // voice): a tapped word starts the recitation.
  const handleReaderSeekAyah = (surah: number, ayah: number) => {
    if (readingSurah !== null) handleReadSeek(ayah);
    else if (player.ayahSequence) {
      const i = juzIndexOf(surah, ayah);
      if (i >= 0) player.jumpToAyah(i);
    }
  };
  const handleReaderSeekWord = (surah: number, ayah: number, startTime: number, verse: AyahVerse) => {
    if (readingSurah !== null) {
      const seg = segments.find((sg) => sg.type === "ayah" && sg.ayahNumber === ayah);
      player.seek(Math.max(startTime, (seg?.startTime ?? 0) + 0.02));
    } else if (player.ayahSequence) {
      // Per-ayah Juz: from the tapped word, not the ayah's start — in the
      // clip now playing, or the tapped ayah's clip once it has loaded.
      const i = juzIndexOf(surah, ayah);
      if (i < 0) return;
      if (i === player.ayahSequence.index && !player.ayahSequence.preType) {
        const at = ayahClipTimeOf(verse, startTime, player.duration);
        if (at !== null) player.seek(at);
        else player.jumpToAyah(i);
      } else {
        player.jumpToAyah(i, (dur) => ayahClipTimeOf(verse, startTime, dur) ?? 0);
      }
    } else {
      handleReaderSeekAyah(surah, ayah);
    }
    if (!player.isPlaying) player.resume();
  };

  // Tap on the dimmed text at the top / bottom of the first / last page:
  // why it's dimmed — the Juz / Surah starts (or ends) part-way down that
  // Mushaf page; the rest of the page belongs to the one before (after).
  const handleContextTap = (ref: { surah: number; ayah: number }, ctx: "prev" | "next") => {
    const name = (n: number) => surahNameIn(n, language);
    if (readingJuz) {
      const other = readingJuz.id + (ctx === "prev" ? -1 : 1);
      const edge = ctx === "prev" ? juzPairs[0] : juzPairs[juzPairs.length - 1];
      if (!edge) return;
      const at = `${name(edge[0])} ${edge[0]}:${edge[1]}`;
      showNotice(
        t(
          language,
          ctx === "prev" ? "This is Juz {other}. Juz {juz} starts mid-page, at {at}." : "This is Juz {other}. Juz {juz} ends mid-page, at {at}.",
          { other, juz: readingJuz.id, at }
        ),
        ctx === "prev" ? <ArrowLeftDoubleIcon className={NI} /> : <ArrowRightDoubleIcon className={NI} />
      );
      return;
    }
    if (readingSurah === null) return;
    showNotice(
      t(language, ctx === "prev" ? "This is {other}. {surah} starts mid-page." : "This is {other}. {surah} ends mid-page.", {
        other: name(ref.surah),
        surah: name(readingSurah),
      }),
      ctx === "prev" ? <ArrowLeftDoubleIcon className={NI} /> : <ArrowRightDoubleIcon className={NI} />
    );
  };

  // Reading mode's « Page N »: the page on screen. « » and the page picker
  // start the recitation at the first ayah beginning on a page — for a Surah,
  // in another Surah when the page belongs to one; a Juz keeps to its own
  // pages (and without per-ayah audio only scrolls there).
  const [pagePickerOpen, setPagePickerOpen] = useState(false);
  // Player's Surah / Juz name → open the content browser at it.
  const [browserOpenRequest, setBrowserOpenRequest] = useState(0);
  // Every open of the app, the content browser slides in so a first-time
  // visitor sees there's a Surah / Juz list — last in the onboarding sequence
  // (splash → location → install guide → tour, lib/onboarding), 7 seconds after
  // the tour ends or is skipped, so the home screen is seen first; not
  // if playback has started by then, nor once the visitor taps or types
  // anything in the meantime.
  const hasPlayedRef = useRef(hasPlayed);
  hasPlayedRef.current = hasPlayed;
  const cameByLink = Boolean(deepLink);
  useEffect(() => {
    if (cameByLink) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    const onInteract = () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener("pointerdown", onInteract, true);
      window.removeEventListener("keydown", onInteract, true);
    };
    // Location too: the install step is skipped at once on desktop, in the
    // installed app and while snoozed, which mustn't let this pass the prompt.
    Promise.all([afterSplash(), afterStage("location"), afterStage("install"), afterStage("tour")]).then(() => {
      if (cancelled) return;
      // Only taps after the onboarding count — its own buttons don't.
      window.addEventListener("pointerdown", onInteract, true);
      window.addEventListener("keydown", onInteract, true);
      timer = setTimeout(() => {
        onInteract();
        // Not over the big player the tour has just ended on (owner).
        if (!hasPlayedRef.current && !tourEndedThisVisit()) setBrowserOpenRequest((n) => n + 1);
      }, 7000);
    });
    return onInteract;
    // Not over a Surah / Juz the visitor came to by a link.
  }, [cameByLink]);

  // Direct deep link hash to open the search / content browser modal (#search, #browse)
  useEffect(() => {
    const checkHash = () => {
      if (typeof window !== "undefined" && (window.location.hash === "#search" || window.location.hash === "#browse")) {
        setBrowserOpenRequest((n) => n + 1);
      }
    };
    checkHash();
    window.addEventListener("hashchange", checkHash);
    return () => window.removeEventListener("hashchange", checkHash);
  }, []);
  // The page on screen follows the reader's scrolling (ReadingView reports it);
  // before the first report, the recited ayah's page.
  const [visiblePage, setVisiblePage] = useState<number | null>(null);
  useEffect(() => setVisiblePage(null), [readingKey]);
  const [scrollToPage, setScrollToPage] = useState<{ page: number; n: number; at: number } | null>(null);
  // A page asked for (« » / the picker) is the page at once — not once the
  // view has scrolled there and reported it — and holds over scroll reports
  // until the view reports that page, or the reader scrolls by hand. Valid in
  // the Surah / Juz it was asked from and the one it opens — and, for quick
  // steps over a Surah's edge, those the steps before it passed through (the
  // player catches up with them a moment later).
  const [pageRequest, setPageRequest] = useState<{ page: number; keys: (string | null)[] } | null>(null);
  const requestPage = (page: number, opens: string | null) =>
    setPageRequest((r) => ({
      page,
      keys: [...new Set([...(r && r.keys.includes(readingKey) ? r.keys : []), readingKey, opens])],
    }));
  // A view fading out (AnimatePresence) still reports its own pages: only the
  // current Surah / Juz's view counts.
  const readingKeyRef = useRef(readingKey);
  readingKeyRef.current = readingKey;
  const handleVisiblePageChange = (viewKey: string | null, page: number, byHand: boolean) => {
    if (viewKey !== readingKeyRef.current) return;
    setVisiblePage(page);
    setPageRequest((r) => (r && (byHand || r.page === page) ? null : r));
  };
  const juzPageRange: [number, number] | null = juzPairs.length
    ? [mushafPageOf(juzPairs[0][0], juzPairs[0][1]), mushafPageOf(...juzPairs[juzPairs.length - 1])]
    : null;
  const readingPage = !readingActive
    ? 1
    : pageRequest && pageRequest.keys.includes(readingKey)
    ? pageRequest.page
    : visiblePage ??
      // Audio Only: the followed ayah's page (a reciter change resumes
      // mid-Surah — « Page » showed the Surah's first page until it scrolled).
      ((readingAyah ?? readingFollow)
        ? mushafPageOf((readingAyah ?? readingFollow)!.surah, (readingAyah ?? readingFollow)!.ayah)
        : readingRanges[0]
        ? mushafPageOf(readingRanges[0].surah, readingRanges[0].from)
        : 1);
  // Bookmark: ONE ayah marked by hand (the player's 🔖+), as a Mushaf's
  // ribbon — a new one replaces it. Surah or Juz by what's playing; reading
  // mode's « Bookmark » pill goes back to it.
  // Reading mode: tapping places one at the recited ayah while playing, else
  // at the first ayah on screen; with bookmarks on screen, tapping takes them
  // out. Otherwise it marks / unmarks the ayah being recited.
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  useEffect(() => {
    const load = () => setBookmarks(loadBookmarks().slice(0, 1));
    load();
    // The optional account brought a newer bookmark from another device.
    window.addEventListener(READING_SYNCED_EVENT, load);
    // Signed in on this browser: keep the reading and settings in step.
    if (accountHint()) startSync();
    return () => window.removeEventListener(READING_SYNCED_EVENT, load);
  }, []);
  const updateBookmarks = (next: Bookmark[]) => {
    setBookmarks(next);
    saveBookmarks(next);
  };
  const [visibleAyah, setVisibleAyah] = useState<{ surah: number; ayah: number } | null>(null);
  useEffect(() => setVisibleAyah(null), [readingKey]);
  const inReading = (b: Bookmark) =>
    readingJuz ? b.kind === "juz" && b.juz === readingJuz.id : b.kind === "surah" && b.surah === readingSurah;
  const readingBookmarks = readingActive ? bookmarks.filter(inReading) : [];
  // Bookmarks whose mark is on screen: the 🔖 shows filled and takes them out.
  const [bookmarksInView, setBookmarksInView] = useState<string[]>([]);
  const pageBookmarks = readingBookmarks.filter((b) => bookmarksInView.includes(`${b.surah}:${b.ayah}`));
  useEffect(() => setBookmarksInView([]), [readingKey]);
  // The ayah on air outside reading mode (Juz: only a per-ayah Juz knows it).
  const activeJuzPairs = useMemo(() => (activeJuz ? getJuzAyahPairs(activeJuz.id) : []), [activeJuz]);
  const onAirAyah: { surah: number; ayah: number } | null = isJuz
    ? player.ayahSequence && activeJuzPairs[player.ayahSequence.index]
      ? { surah: activeJuzPairs[player.ayahSequence.index][0], ayah: activeJuzPairs[player.ayahSequence.index][1] }
      : activeJuzPairs[0]
      ? { surah: activeJuzPairs[0][0], ayah: activeJuzPairs[0][1] }
      : null
    : activeSurah
    ? { surah: activeSurah.number, ayah: currentVerse?.ayahNumber || 1 }
    : null;
  const bookmarkFor = (at: { surah: number; ayah: number }): Bookmark =>
    isJuz && activeJuz
      ? { kind: "juz", juz: activeJuz.id, ...at, at: Date.now() }
      : { kind: "surah", ...at, at: Date.now() };
  const onAirBookmarked = Boolean(onAirAyah && bookmarks.some((b) => bookmarkId(b) === bookmarkId(bookmarkFor(onAirAyah))));
  // « Bookmark added · Al-Baqarah 2:31 »
  const bookmarkNotice = (added: boolean, at: { surah: number; ayah: number }) =>
    showNotice(
      `${t(language, added ? "Bookmark added" : "Bookmark removed")} · ${surahNameIn(at.surah, language)} ${at.surah}:${at.ayah}`,
      added ? <BookmarkCheckIcon className={NI} /> : <BookmarkMinusIcon className={NI} />,
    );
  const handleToggleBookmark = () => {
    if (!readingActive) {
      if (!onAirAyah) return;
      const id = bookmarkId(bookmarkFor(onAirAyah));
      updateBookmarks(
        onAirBookmarked ? bookmarks.filter((b) => bookmarkId(b) !== id) : [bookmarkFor(onAirAyah)]
      );
      // Ayah view: nothing on the text shows the mark (reading mode draws
      // it on the page), so say it — with where (owner, 2026-11-23).
      bookmarkNotice(!onAirBookmarked, onAirAyah);
      return;
    }
    if (pageBookmarks.length) {
      const drop = new Set(pageBookmarks.map(bookmarkId));
      updateBookmarks(bookmarks.filter((b) => !drop.has(bookmarkId(b))));
      bookmarkNotice(false, pageBookmarks[0]);
      return;
    }
    const at = player.isPlaying && readingAyah ? readingAyah : visibleAyah ?? readingAyah;
    if (!at) return;
    const b: Bookmark = readingJuz
      ? { kind: "juz", juz: readingJuz.id, ...at, at: Date.now() }
      : { kind: "surah", ...at, at: Date.now() };
    updateBookmarks([b]);
    bookmarkNotice(true, at);
  };
  const bookmarkOn = readingActive ? pageBookmarks.length > 0 : onAirBookmarked;
  const mainBookmark = bookmarks[0] ?? null;
  const showBookmarkPill = Boolean(mainBookmark && !onAirBookmarked);
  // « Continue »: the Surah last listened to, where it was left (saved while
  // playing — the Al-Fatihah cued on open doesn't count). Gone once anything
  // is played.
  const cl = player.continueListening;
  const continuePlaceReciter = continuePlace ? getReciterById(continuePlace.reciter) : null;
  const validContinuePlace =
    continuePlace && continuePlaceReciter && continuePlaceReciter.id === continuePlace.reciter
      ? continuePlace
      : null;
  const continuePlaceSurah =
    validContinuePlace?.kind === "surah" && validContinuePlace.position >= 5 ? validContinuePlace : null;
  const continuePlaceJuz = validContinuePlace?.kind === "juz" ? validContinuePlace : null;
  const continueAt = !validContinuePlace && cl && isSurahTrackId(cl.bayan.id) && cl.position >= 5 ? cl : null;
  const showContinuePill = Boolean(
    continuePlaceJuz ||
      continuePlaceSurah ||
      (continueAt && !(restoredSurahId && continueAt.bayan.id === restoredSurahId)),
  );
  const continueReciter = continueAt ? resolveActiveReciter(continueAt.bayan) : null;
  const continueSavedSlug = continueAt?.bayan.speaker?.slug;
  // Saved reciter is hidden now: the saved position belongs to another recording.
  const continueStart = continuePlaceSurah
    ? continuePlaceSurah.position
    : !continueAt
      ? 0
      : continueSavedSlug && continueReciter && continueSavedSlug !== continueReciter.id
        ? 0
        : continueAt.position;
  const continueJuzPair = continuePlaceJuz
    ? (() => {
        const pairs = getJuzAyahPairs(continuePlaceJuz.juz);
        if (!pairs.length) return null;
        return pairs[Math.min(continuePlaceJuz.index, pairs.length - 1)];
      })()
    : null;
  const handleContinueListening = () => {
    if (continuePlaceJuz && continuePlaceReciter) {
      const pairs = getJuzAyahPairs(continuePlaceJuz.juz);
      const idx = pairs.length ? Math.min(continuePlaceJuz.index, pairs.length - 1) : 0;
      setSelectedReciter(continuePlaceReciter);
      setContinuePlace(null);
      handleSelectJuz(continuePlaceJuz.juz, idx, continuePlaceReciter);
      return;
    }
    if (continuePlaceSurah && continuePlaceReciter) {
      const tracks = getSurahTracksForReciter(continuePlaceReciter);
      const track = tracks[continuePlaceSurah.surah - 1];
      if (!track) return;
      setSelectedReciter(continuePlaceReciter);
      setContinuePlace(null);
      player.playBayan(track, tracks, { startAt: continuePlaceSurah.position });
      return;
    }
    if (!continueAt || !continueReciter) return;
    const tracks = getSurahTracksForReciter(continueReciter);
    const track = tracks.find((t) => t.id === continueAt.bayan.id) ?? continueAt.bayan;
    player.playBayan(track, tracks, { startAt: continueStart });
  };
  // Open a bookmark: reading mode, reciting from its ayah.
  const handleOpenBookmark = (b: Bookmark) => {
    setReadingMode(true);
    if (b.kind === "surah") {
      openSurahAt(b.surah, b.ayah);
      return;
    }
    const i = Math.max(0, getJuzAyahPairs(b.juz!).findIndex(([s, a]) => s === b.surah && a === b.ayah));
    if (activeJuz?.id === b.juz && player.ayahSequence) player.jumpToAyah(i);
    else handleSelectJuz(b.juz!, i);
  };

  const readingFirstPage = juzPageRange?.[0] ?? 1;
  const readingLastPage = juzPageRange?.[1] ?? MUSHAF_PAGE_COUNT;
  // The page the next « » steps from: set as a step is made, so taps
  // quicker than a render (or the scroll report) don't step from a stale page.
  const pageNowRef = useRef(readingPage);
  pageNowRef.current = readingPage;
  const handleGoToPage = (page: number) => {
    const p = Math.min(readingLastPage, Math.max(readingFirstPage, page));
    pageNowRef.current = p;
    if (readingJuz) {
      const [ps, pa] = MUSHAF_PAGE_STARTS[p - 1];
      // First Juz ayah on or after the page's start.
      const i = juzPairs.findIndex(([s, a]) => s > ps || (s === ps && a >= pa));
      if (player.ayahSequence && i >= 0) player.jumpToAyah(i);
      requestPage(p, readingKey);
      setScrollToPage((prev) => ({ page: p, n: (prev?.n ?? 0) + 1, at: Date.now() }));
      return;
    }
    const [surahNum, ayah] = MUSHAF_PAGE_STARTS[p - 1];
    // A Surah the reciter doesn't have isn't opened (the player says so): the
    // page stays where it is.
    if (surahNum !== activeSurah?.number && !reciterHasSurah(selectedReciter, surahNum)) {
      pageNowRef.current = readingPage;
      openSurahAt(surahNum, ayah);
      return;
    }
    requestPage(p, `surah-${surahNum}`);
    openSurahAt(surahNum, ayah);
    setScrollToPage((prev) => ({ page: p, n: (prev?.n ?? 0) + 1, at: Date.now() }));
  };
  // « »: one page on from the latest page; nothing past the first / last.
  const handleStepPage = (d: -1 | 1) => {
    const p = pageNowRef.current + d;
    if (p < readingFirstPage || p > readingLastPage) return;
    handleGoToPage(p);
  };
  // Only the latest call starts its Surah: a slower verse fetch of an earlier
  // one (quick « » over a Surah's edge) must not start after it.
  const openSurahSeqRef = useRef(0);
  // Recite a Surah from an ayah: a seek within the playing Surah, else that
  // Surah's track cued (or played, when playing) at the ayah.
  const openSurahAt = (surahNum: number, ayah: number, cue = false, autoplay = false) => {
    const seq = ++openSurahSeqRef.current;
    if (!cue && surahNum === activeSurah?.number) {
      handleReadSeek(ayah);
      return;
    }
    const track = surahTracksForCurrentReciter[surahNum - 1];
    if (!track) return;
    const wasPlaying = player.isPlaying || autoplay;
    const start = (startAt?: (dur: number) => number) => {
      if (seq !== openSurahSeqRef.current) return;
      const opts = startAt ? { startAt } : undefined;
      if (wasPlaying) player.playBayan(track, surahTracksForCurrentReciter, opts);
      else player.cueBayan(track, surahTracksForCurrentReciter, opts);
    };
    if (ayah <= 1) {
      start();
      return;
    }
    // Resolve the ayah's start in this reciter's own timeline (as a reciter
    // switch does); +50ms lands inside it, not on the previous ayah's end.
    fetchSurahVerses(surahNum, selectedReciter.id)
      .then((v) =>
        start((dur) => {
          const seg = getRecitationTimeline(surahNum, v, false, dur, selectedReciter).find(
            (sg) => sg.type === "ayah" && sg.ayahNumber === ayah
          );
          return seg ? seg.startTime + 0.05 : 0;
        })
      )
      .catch(() => start());
  };

  // Deep link (/surah/36/3, lib/deepLink — the website's Listen buttons):
  // cue that Surah at that ayah once, on open, and start it by itself as soon
  // as the onboarding is over. A first visit's last onboarding tap starts it
  // (that tap is the user gesture browsers want before sound); a returning
  // listener with nothing to answer gets play() at once, and only if the
  // browser refuses, a single « ▶ Surah N:A » pill to tap.
  // A Juz link offers « ▶ Juz 30 » instead (a Juz starts playing).
  const deepLinkAppliedRef = useRef(false);
  const livePlayerRef = useRef(player);
  livePlayerRef.current = player;
  // "wait": onboarding still on; "want": over, but the cue is still loading.
  const deepLinkPlayRef = useRef<"wait" | "want" | null>(null);
  const [deepLinkTap, setDeepLinkTap] = useState(false);
  const tryDeepLinkPlayRef = useRef<() => void>(() => {});
  tryDeepLinkPlayRef.current = () => {
    if (!deepLinkPlayRef.current || deepLink?.kind !== "surah") return;
    // Returning listener: the steps finish under the splash — start once the
    // ayah is on screen.
    if (!document.documentElement.classList.contains("huda-ready")) {
      void afterSplash().then(() => tryDeepLinkPlayRef.current());
      return;
    }
    const p = livePlayerRef.current;
    if (p.isPlaying) {
      deepLinkPlayRef.current = null;
      return;
    }
    // The cue (the ayah's start needs its timings) is not in yet: the effect
    // below starts it when it is.
    if (!p.current || getSurahByTrackId(p.current.id)?.number !== deepLink.surah) {
      deepLinkPlayRef.current = "want";
      return;
    }
    deepLinkPlayRef.current = null;
    p.resume();
    // Refused (no gesture) — the browser rejects play() at once; a slow
    // network only delays it. Then offer the one tap.
    window.setTimeout(() => {
      const q = livePlayerRef.current;
      if (!q.isPlaying && !q.isLoading && q.current && getSurahByTrackId(q.current.id)?.number === deepLink.surah)
        setDeepLinkTap(true);
    }, 2500);
  };
  useEffect(() => {
    if (deepLinkPlayRef.current === "want") tryDeepLinkPlayRef.current();
  }, [player.current?.id]);
  useEffect(() => {
    if (player.isPlaying) setDeepLinkTap(false);
  }, [player.isPlaying]);
  const deepLinkTapAt =
    deepLinkTap && deepLink?.kind === "surah" && player.current && getSurahByTrackId(player.current.id)?.number === deepLink.surah
      ? deepLink
      : null;
  useEffect(() => {
    if (!mounted || deepLinkAppliedRef.current || deepLink?.kind !== "surah") return;
    deepLinkAppliedRef.current = true;
    // Something already loaded: the page was remounted inside this tab, not
    // opened from the link (Back closing a sheet can land on /surah/1 while
    // /surah/1/7 plays, and Safari swaps the page) — keep what is playing
    // instead of starting the Surah again from that ayah.
    if (player.current) return;
    // A website « Listen » link (?play=1): a Surah link now starts by itself
    // (below), so the parameter is only dropped from the address.
    takePlayParam();
    // Cue even though the landing already shows this Surah: nothing is loaded yet.
    openSurahAt(deepLink.surah, deepLink.ayah, true);
    deepLinkPlayRef.current = "wait";
    // No cleanup: the applied-once guard above would not register it again.
    onOnboardingDone(() => tryDeepLinkPlayRef.current());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);
  // The same for a Juz link: start the Juz instead of offering « ▶ Juz N ».
  const juzAutoRef = useRef(false);
  useEffect(() => {
    if (!mounted || juzAutoRef.current || deepLink?.kind !== "juz" || player.current) return;
    juzAutoRef.current = true;
    if (takePlayParam()) handleSelectJuz(deepLink.juz);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);
  const juzLink = deepLink?.kind === "juz" && !hasPlayed ? deepLink.juz : null;
  // The browser refused to start by itself (a « Listen » link on Safari / iOS
  // without an unlocked element): one tap to play, not silence.
  const refusedPill = player.playRefused && !player.isPlaying;
  // The home pills fade away (keeping their room) while the recitation plays.
  const pillsQuiet = player.isPlaying || player.isLoading;

  // By a link, the tour is only offered (FirstVisitTour's chip) once the
  // recitation has been heard: its first ayah has ended, or 15 s of playing.
  const [tourChipDue, setTourChipDue] = useState(false);
  const liveAyah = isJuz ? juzAyahVerse?.ayahNumber : currentVerse?.ayahNumber;
  const firstHeardAyahRef = useRef<number | null>(null);
  useEffect(() => {
    if (!cameByLink || tourChipDue || !player.isPlaying || player.isPrelude || !liveAyah) return;
    if (firstHeardAyahRef.current === null) firstHeardAyahRef.current = liveAyah;
    else if (liveAyah !== firstHeardAyahRef.current) {
      setTourChipDue(true);
      return;
    }
    const id = window.setTimeout(() => setTourChipDue(true), 15000);
    return () => window.clearTimeout(id);
  }, [cameByLink, tourChipDue, player.isPlaying, player.isPrelude, liveAyah]);

  // The address follows what is playing (a refresh or a shared link comes
  // back to it): /surah/N/ayah, or /juz/N. "/web-quran" stays until something plays.
  const playingLink: DeepLink | null = !player.current
    ? null
    : isQuranTrackId(player.current.id) && activeJuz
      ? { kind: "juz", juz: activeJuz.id }
      : isSurahTrackId(player.current.id) && activeSurah
        ? { kind: "surah", surah: activeSurah.number, ayah: !player.isPrelude && currentVerse?.ayahNumber ? currentVerse.ayahNumber : 1 }
        : null;
  const playingPath = playingLink && (hasPlayed || deepLink) ? deepLinkPath(playingLink) : null;
  useEffect(() => {
    if (!playingPath || !playingLink) return;
    // A Play tried in the app tour: the address stays (changing it remounts
    // the home screen, which started the tour again); the tour puts it back.
    if (isTourActive()) return;
    if (window.location.pathname !== playingPath) window.history.replaceState(null, "", playingPath + window.location.search);
    document.title = `${deepLinkMeta(playingLink).title} · ${siteConfig.name}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingPath]);
  // Back closing a dialog (useBackToClose) lands on the entry under it, whose
  // address is where playback was when the dialog opened — put the current one back.
  const playingPathRef = useRef(playingPath);
  playingPathRef.current = playingPath;
  const playingLinkRef = useRef(playingLink);
  playingLinkRef.current = playingLink;
  // The app tour's Play: the opening only, then it stops by itself; Skip
  // while it plays lets it play on, and the address catches up (REQ-007).
  // Timed to the opening's last sound (re-timed on every clock tick).
  const ayah1End = useMemo(() => segments.find((sg) => sg.type === "ayah" && sg.ayahNumber === 1)?.endTime ?? null, [segments]);
  useEffect(() => {
    if (!player.isPlaying || !isTourPlay()) return;
    const plan = openingPause({
      isPrelude: player.isPrelude,
      preludeType: player.preludeType,
      preludeTime: player.preludeCurrentTime,
      preludeDuration: player.preludeDuration,
      surah: activeSurah?.number ?? null,
      time: player.currentTime,
      ayah1End,
      rate: player.playbackRate,
    });
    if (plan.kind === "wait") return;
    const stop = () => {
      if (!isTourPlay()) return;
      clearTourPlay();
      player.pause();
    };
    if (plan.kind === "now") return stop();
    const t = window.setTimeout(stop, plan.ms);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.isPlaying, player.isPrelude, player.preludeType, player.preludeCurrentTime, player.currentTime, ayah1End]);
  useEffect(() => {
    const onTour = (e: Event) => {
      const d = (e as CustomEvent<TourSessionDetail>).detail;
      if (d?.phase !== "end" || !d.keepAudio) return;
      window.setTimeout(() => {
        const path = playingPathRef.current;
        const link = playingLinkRef.current;
        if (!path || !link) return;
        if (window.location.pathname !== path) window.history.replaceState(null, "", path + window.location.search);
        document.title = `${deepLinkMeta(link).title} · ${siteConfig.name}`;
      }, 0);
    };
    window.addEventListener(TOUR_SESSION_EVENT, onTour);
    return () => window.removeEventListener(TOUR_SESSION_EVENT, onTour);
  }, []);
  useEffect(() => {
    const onPop = () => {
      const path = playingPathRef.current;
      if (path && window.location.pathname !== path) window.history.replaceState(null, "", path + window.location.search);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Ayah meaning (translation) on / off is remembered per browser (owner's
  // choice); off until it was first turned on.
  useEffect(() => {
    try {
      if (localStorage.getItem(SHOW_MEANING_KEY) === "1") setShowTranslation(true);
    } catch {
      /* storage unavailable */
    }
  }, [setShowTranslation]);
  const handleToggleMeaning = () => {
    setShowTranslation((prev) => {
      // Tried in the app tour: not kept.
      if (!isTourActive()) try {
        localStorage.setItem(SHOW_MEANING_KEY, prev ? "0" : "1");
      } catch {
        /* storage unavailable */
      }
      return !prev;
    });
  };
  // The app tour puts all of this back after each tried step (REQ-007).
  useTourRestore({
    player, showTranslation, setShowTranslation, showTajweed, setShowTajweed,
    landFocus, setLandFocus, readerFocus, setReaderFocus, hasPlayed, setHasPlayed,
    keepGreeting: tourKeepsGreetingRef,
  });

  // Record: each ayah's recitation length in this reciter's file (start to the
  // next ayah's start, so pauses count), for the 10-minute estimate.
  const recordAyahSeconds = useMemo(() => {
    const ayahs = segments.filter((sg) => sg.type === "ayah" && sg.ayahNumber);
    return ayahs.map((sg, i) => Math.max(0, (ayahs[i + 1]?.startTime ?? sg.endTime) - sg.startTime));
  }, [segments]);

  // Share: the Surah at the ayah on screen (/surah/36/3), or the Juz (/juz/30)
  // — the link opens there, with its own preview card. Phones get the system
  // share sheet; elsewhere the link is copied.
  const shareLink: DeepLink | null =
    isJuz && activeJuz
      ? { kind: "juz", juz: activeJuz.id }
      : activeSurah
        ? { kind: "surah", surah: activeSurah.number, ayah: onAirAyah?.ayah ?? 1 }
        : null;
  const handleShare = async () => {
    if (!shareLink) return;
    haptic();
    const url = `${window.location.origin}${deepLinkPath(shareLink)}`;
    const title = deepLinkMeta(shareLink).title;
    // The notice in the UI language (the share card itself stays English).
    const shownTitle =
      language === "en"
        ? title
        : shareLink.kind === "juz"
          ? `${word("juz", language)} ${shareLink.juz} · ${QURAN_JUZ[shareLink.juz - 1]?.title ?? ""}`
          : shareLink.ayah > 1
            ? `${surahNameIn(shareLink.surah, language)} ${shareLink.surah}:${shareLink.ayah}`
            : `${surahNameIn(shareLink.surah, language)} · ${word("surah", language)} ${shareLink.surah}`;
    if (typeof navigator.share === "function") {
      const data: ShareData = { title: `${title} · ${siteConfig.name}`, text: title, url };
      // Carry the Surah's (or Juz's) artwork so the share card shows the scene,
      // not the site's bare globe icon. Fetched here, so a target that can't
      // take files (canShare false) still shares the link on its own.
      try {
        const art = shareLink.kind === "juz"
          ? quranThumbUrl("juz", shareLink.juz)
          : quranThumbUrl("surah", shareLink.surah);
        const res = await fetch(art);
        if (res.ok) {
          const blob = await res.blob();
          const file = new File(
            [blob],
            shareLink.kind === "juz" ? `juz-${shareLink.juz}.webp` : `surah-${shareLink.surah}.webp`,
            { type: blob.type || "image/webp" },
          );
          if (navigator.canShare?.({ files: [file] })) data.files = [file];
        }
      } catch {
        /* no artwork: share the link alone */
      }
      try {
        await navigator.share(data);
      } catch {
        /* closed the share sheet */
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showNotice(t(language, "Link copied · {title}", { title: shownTitle }), <CopyIcon className={NI} />);
    } catch {
      showNotice(url, <ShareIcon className={NI} />);
    }
  };

  const installGuideButton = (
    // Very narrow screens: left out so the player's strips fit.
    <InstallGuideButton className="max-[369px]:hidden relative grid h-7 w-7 sm:h-8 sm:w-8 shrink-0 place-items-center rounded-full text-base sm:text-lg text-sand-200 transition-opacity hover:opacity-80 active:opacity-60 before:absolute before:-inset-2 before:content-['']" />
  );

  return (
    // Reduce Motion (OS setting): framer animations keep their fades but drop
    // the slides, scales and morphs (CSS animations: globals.css).
    <MotionConfig reducedMotion="user">
    <UiLangContext.Provider value={language}>
    <SetUiLangContext.Provider value={chooseLanguage}>
    <div
      ref={sceneRef}
      // 99% alpha: iOS 26 Safari clips opaque fixed layers short of its bars.
      // Black, not slate: Safari tints its bars with this colour. bleed-clear:
      // transparent in the iOS 26 Safari tab (see .safari-bleed in globals.css).
      className="bleed-clear fixed inset-0 z-10 overflow-hidden bg-black/[0.99] text-sand-50 select-none"
    >
      <div data-scene-bleed className="absolute inset-0 pointer-events-none">
      {/* Edge-to-Edge Dynamic Scene Background (Category or Verse-Aware Surah Video) */}
      <ImmersiveBackground
        categorySlug={activeBayan?.category?.slug || "quran-recitation"}
        activeSurahNumber={activeSurah?.number ?? null}
        activeJuzNumber={activeJuz?.id ?? null}
        juzSurahNumber={juzScenePair?.[0] ?? null}
        juzAyahNumber={juzScenePair?.[1] ?? null}
        ayahNumber={currentVerse?.ayahNumber ?? null}
        videoSrc={currentVideo}
        // Always the MAIN recitation clock: the prelude clip's own 0→5s clock
        // read as surah progress swept through every chapter video (flicker).
        currentTime={player.currentTime}
        duration={player.duration}
        isPlaying={player.isPlaying}
        visualMode={visualMode}
      />

      {/* Flat black overlay over the whole scene, image or video (owner,
          2026-11-12: even dim edge to edge, not a scrim behind the text). */}
      <SceneOverlay opacity={sceneDim[visualMode]} />
      </div>

      {/* Center Quran Verses Stage (Pure Arabic Calligraphy + English/Tamil Translation).
          Phones / tablets: the open comments panel (and the keyboard) take the
          room the verse needs, so the verse fades out instead of spilling over
          the list and under the header. Kept mounted so its fit stays current. */}
      <div
        className={`absolute inset-0 z-20 pointer-events-none transition-opacity duration-300 ${
          readingActive || (compactScreen && engagement.composerOpen) ? "invisible opacity-0" : "opacity-100"
        }`}
        aria-hidden={readingActive || (compactScreen && engagement.composerOpen) ? true : undefined}
      >
      <CenterVerseDisplay
        // Remount on leaving reading mode: on WebKit the reader unloads the
        // page fonts it used, which this view reloads on mount.
        key={readingActive ? "reading" : "scene"}
        currentVerse={isJuz ? (juzPreSegment ? null : juzAyahVerse) : currentVerse}
        currentSegment={isJuz ? juzPreSegment : currentSegment}
        currentTime={player.isPrelude ? player.preludeCurrentTime : syncClock}
        isPlaying={player.isPlaying}
        language={language}
        translationLang={translationLang}
        showTranslation={showTranslation}
        activeWordIndex={
          isJuz
            ? juzPreType === "name"
              ? juzNameWordSync.activeWordIndex
              : juzWordSync.activeWordIndex
            : activeWordIndex
        }
        hasWordTiming={
          isJuz
            ? juzPreType === "name"
              ? juzNameWordSync.hasWordTiming
              : !juzPreSegment && juzWordSync.hasWordTiming
            : hasWordTiming
        }
        reciterWordSync={
          isJuz
            ? (juzPreType ? true : reciterHasWordTiming(selectedReciter))
            : reciterHasWordTimingFor(selectedReciter, activeSurah?.number)
        }
        isJuz={isJuz}
        showGreeting={!hasPlayed}
        onSeekToWord={handleSeekToWord}
        tajweed={tajweedShown}
        script={quranScript}
        meaningSpeaking={Boolean(player.meaningClip)}
        meaningOn={meaningOn}
        onSeekToMeaningWord={(key, offset) => void player.playMeaningFrom(key, offset)}
        meaningVoice={meaningVoice}
        meaningCurrentTime={player.meaningCurrentTime}
      />
      </div>

      {/* Floating Top Header with Top-Right Hamburger Menu & Mode Toggle */}
      <ImmersiveHeader
        visualMode={visualMode}
        // While the player strip shows, image / video is in Settings › Background
        // (the strip has no room for it); the header has it otherwise.
        onToggleVisualMode={engagement.content ? undefined : handleToggleVisualMode}
        language={language}
        translationLang={translationLang}
        onChooseTranslation={handleChooseTranslation}
        showMeaning={showTranslation}
        meaningAudio={meaningAudioSettings}
        // Reading mode is Arabic only: no translation to choose there.
        onToggleMeaning={readingActive ? undefined : handleToggleMeaning}
        // …and gets a text-size control in its place.
        focus={focusToggle}
        showTajweed={tajweedShown}
        onToggleTajweed={handleToggleTajweed}
        script={quranScript}
        onChooseScript={handleChooseScript}
        selectedReciter={selectedReciter}
        onSelectReciter={handleSelectReciter}
        isQuranActive={Boolean(activeSurah || (activeBayan && isQuranTrackId(activeBayan.id)))}
        isJuz={isJuz}
        qaHud={
          showQaHud && !isJuz && (
            <SyncQADebugHUD
              currentTime={player.isPrelude ? player.preludeCurrentTime : syncClock}
              activeSurah={activeSurah}
              currentVerse={currentVerse}
              currentSegment={currentSegment}
              activeVerseIndex={activeIndex}
              totalVerses={verses.length}
              voiceProgress={voiceProgress}
              activeWord={activeWord}
              selectedReciter={selectedReciter}
              timingMode={timingMode}
              timingSource={timingSource}
            />
          )
        }
      >
        {/* Reading mode toggle — a phone held upright: in the card's row */}
        {readingToggle("max-md:hidden phoneland:!grid pointer-events-auto grid h-9 w-9 min-[360px]:h-10 min-[360px]:w-10 min-[400px]:h-11 min-[400px]:w-11 sm:h-12 sm:w-12 rounded-full bg-black/[0.08] backdrop-blur-[6px] border border-white/15 shadow-lg hover:bg-black/20 hover:border-white/30 active:scale-90", "h-5 w-5")}
        {/* Its Settings page edits the same preferences as the header. */}
        <HomeSettingsProvider
          value={{
            translationLang,
            onChooseTranslation: handleChooseTranslation,
            showMeaning: showTranslation,
            onToggleMeaning: handleToggleMeaning,
            textSize: { value: readerScale, onChange: handleReaderScale, initial: readerScaleDefault },
            showTajweed: tajweedShown,
            onToggleTajweed: handleToggleTajweed,
            script: quranScript,
            onChooseScript: handleChooseScript,
            visualMode,
            onToggleVisualMode: handleToggleVisualMode,
            sceneDim: { values: sceneDim, onChange: setSceneDim },
            reciterName: selectedReciter.displayName,
            meaningAudio: meaningAudioSettings,
          }}
        >
          <TopicPickerModal
            openRequest={browserOpenRequest}
            surahTracks={surahTracksForCurrentReciter}
            onSelectJuz={handleBrowseJuz}
            onOpenAyah={openSurahAt}
          />
        </HomeSettingsProvider>
      </ImmersiveHeader>

      {/* Typing a comment: dim the verse so the comments read cleanly over it */}
      {keyboardOpen && engagement.composerOpen && (
        <div className="absolute inset-0 z-[35] bg-black/50 pointer-events-none" aria-hidden="true" />
      )}

      {/* Reading mode: the whole Surah over the scene, recited ayah lit */}
      <AnimatePresence>
        {readingActive && readingKey && !(compactScreen && engagement.composerOpen) && (
          <ReadingView
            key={readingKey}
            ranges={readingRanges}
            label={readingJuz ? `Juz ${readingJuz.id}` : activeSurah?.name ?? ""}
            reciterId={selectedReciter.id}
            active={readingAyah}
            follow={readingFollow}
            onSeekAyah={handleReaderSeekAyah}
            tajweed={tajweedShown}
            script={quranScript}
            activeWordIndex={readingWordIndex}
            onSeekWord={handleReaderSeekWord}
            onVisiblePageChange={(page, byHand) => handleVisiblePageChange(readingKey, page, byHand)}
            scrollToPage={scrollToPage}
            textScale={readerScale}
            onTextScaleChange={handleReaderScale}
            playing={player.isPlaying}
            onOpenAyah={openSurahAt}
            mark={bookmarks[0] ?? null}
            onOpenMark={() => bookmarks[0] && handleOpenBookmark(bookmarks[0])}
            bookmarks={readingBookmarks}
            onVisibleAyahChange={setVisibleAyah}
            onBookmarksInViewChange={setBookmarksInView}
            onContextTap={handleContextTap}
            focus={focusOn}
            playerShown={!playerAway}
            // Scrolling on by hand: focus reading (text only, ⤡ to come back);
            // back: every control again.
            onUserScroll={setReaderFocus}
          />
        )}
      </AnimatePresence>

      {/* Main view: « Bookmark » back to the bookmarked ayah, in reading mode
          (when the ayah on air isn't the bookmark itself), and « Continue »
          where the last Surah listened to was left — only while the
          recitation is stopped (a clean scene while it plays or buffers). */}
      {/* Always there (0 tall when empty): CenterVerseDisplay measures it to
          keep the greeting / ayah below the pills. */}
      <div
        data-home-pills
        className={`${landFocusOn || readingActive ? "hidden " : ""}pointer-events-none absolute inset-x-0 top-[calc(max(env(safe-area-inset-top),var(--vv-top,0px))+5.75rem)] z-30`}
      >
      <AnimatePresence>
        {!readingActive && refusedPill && !engagement.composerOpen && (
          <motion.div
            key="play-refused"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="flex justify-center px-4"
          >
            <button
              type="button"
              onClick={() => {
                haptic();
                player.togglePlay();
              }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-emerald-300/50 bg-black/55 backdrop-blur-md py-2.5 px-5 text-sm sm:text-base font-semibold text-sand-50 shadow-lg hover:text-white cursor-pointer"
            >
              <PlayIcon className="text-emerald-300" />
              <span>
                {t(language, "Play recitation")}
                {activeSurah ? ` · ${surahNameIn(activeSurah.number, language)}${deepLink?.kind === "surah" && deepLink.surah === activeSurah.number ? ` ${deepLink.surah}:${deepLink.ayah}` : ""}` : ""}
              </span>
            </button>
          </motion.div>
        )}
        {/* Owner, 2026-12-15: play / pause must not re-wrap the ayah. The
            pills show only while stopped, but their room stays taken while it
            plays (faded out, not removed): the stage keeps one height, so the
            ayah keeps its size and line breaks. */}
        {!readingActive && !refusedPill && (showBookmarkPill || showContinuePill || juzLink || deepLinkTapAt) && !engagement.composerOpen && (
          <motion.div
            key="main-bookmark"
            initial={{ opacity: 0, y: -8 }}
            animate={pillsQuiet ? { opacity: 0, y: -8 } : { opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            inert={pillsQuiet}
            aria-hidden={pillsQuiet || undefined}
            className={`flex flex-wrap justify-center gap-2 px-4${pillsQuiet ? " [&_*]:!pointer-events-none" : ""}`}
          >
            {deepLinkTapAt && (
              <button
                type="button"
                onClick={() => {
                  haptic();
                  setDeepLinkTap(false);
                  player.resume();
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-emerald-300/40 bg-black/45 backdrop-blur-md py-1.5 px-3.5 text-xs sm:text-sm font-medium text-sand-50 shadow-lg hover:text-white cursor-pointer"
              >
                <PlayIcon className="text-emerald-300" />
                <span>
                  {surahNameIn(deepLinkTapAt.surah, language)} {deepLinkTapAt.surah}:{deepLinkTapAt.ayah}
                </span>
              </button>
            )}
            {juzLink && (
              <button
                type="button"
                onClick={() => {
                  haptic();
                  handleSelectJuz(juzLink);
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-emerald-300/40 bg-black/45 backdrop-blur-md py-1.5 px-3.5 text-xs sm:text-sm font-medium text-sand-50 shadow-lg hover:text-white cursor-pointer"
              >
                <PlayIcon className="text-emerald-300" />
                <span>
                  {word("juz", language)} {juzLink} · {QURAN_JUZ[juzLink - 1]?.title}
                </span>
              </button>
            )}
            {/* The ayah link's own pill stands alone (one clear tap). */}
            {showContinuePill && !deepLinkTapAt && (
              <button
                type="button"
                onClick={() => {
                  haptic();
                  handleContinueListening();
                }}
                className="pointer-events-auto flex items-center gap-2 rounded-full border border-emerald-300/40 bg-black/45 backdrop-blur-md py-1.5 px-3.5 text-xs sm:text-sm font-medium text-sand-50 shadow-lg hover:text-white cursor-pointer"
              >
                <PlayIcon className="text-emerald-300" />
                <span>
                  {t(language, "Continue")} ·{" "}
                  {continuePlaceJuz
                    ? `${word("juz", language)} ${continuePlaceJuz.juz}${continueJuzPair ? ` · ${continueJuzPair[0]}:${continueJuzPair[1]}` : ""}`
                    : continuePlaceSurah
                      ? `${
                          language === "en" && continuePlaceReciter
                            ? getSurahTracksForReciter(continuePlaceReciter)[continuePlaceSurah.surah - 1]?.title ??
                              surahNameIn(continuePlaceSurah.surah, language)
                            : surahNameIn(continuePlaceSurah.surah, language)
                        }${continueStart > 0 ? ` ${formatClock(continueStart)}` : ""}`
                      : continueAt
                        ? `${
                            language === "en"
                              ? continueAt.bayan.title
                              : surahNameIn(getSurahByTrackId(continueAt.bayan.id)?.number ?? 1, language)
                          }${continueStart > 0 ? ` ${formatClock(continueStart)}` : ""}`
                        : ""}
                </span>
              </button>
            )}
            {showBookmarkPill && mainBookmark && !deepLinkTapAt && (
            <button
              type="button"
              onClick={() => {
                haptic();
                handleOpenBookmark(mainBookmark);
              }}
              className="pointer-events-auto flex items-center gap-2 rounded-full border border-amber-300/40 bg-black/45 backdrop-blur-md py-1.5 px-3.5 text-xs sm:text-sm font-medium text-sand-50 shadow-lg hover:text-white cursor-pointer"
            >
              <BookmarkIcon filled className="text-amber-300" />
              <span>
                {word("bookmark", language)} · {surahNameIn(mainBookmark.surah, language)}{" "}
                {mainBookmark.surah}:{mainBookmark.ayah}
              </span>
            </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      </div>

      {/* Phone landscape: the notice (e.g. « Reading mode on ») at the bottom
          centre — the player there is a rail on the left. */}
      {notice && !keyboardOpen && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px))+1rem)] z-40 hidden justify-center px-4 phoneland:flex">
          <div
            key={`land-${notice.id}`}
            role="status"
            aria-live="polite"
            className="flex max-w-[680px] items-center gap-3 rounded-2xl bg-[#14110a]/90 backdrop-blur-[14px] border border-amber-300/70 px-5 py-3 text-sm sm:text-base font-medium text-white notice-pop"
          >
            {notice.icon ?? <AlertIcon className={NI} />}
            <span>{notice.text}</span>
          </div>
        </div>
      )}
      {/* Bottom Floating Player — the skip link's target (MainLayout). Phone
          landscape: a rail on the left edge, centred but never under the header
          (the feedback lantern hangs on the right). */}
      <div
        data-player-dock
        id="player"
        role="region"
        aria-label="Player"
        tabIndex={-1}
        aria-hidden={playerAway ? true : undefined}
        className={`outline-none absolute bottom-[calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px))+1rem)] sm:bottom-[calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px))+1.5rem)] inset-x-0 z-40 flex flex-col items-center px-4 pointer-events-none transition-opacity duration-300 phoneland:inset-x-auto phoneland:left-[max(env(safe-area-inset-left),0.75rem)] phoneland:bottom-auto phoneland:top-[max(calc(max(env(safe-area-inset-top),var(--vv-top,0px))+4.75rem),calc(50%-5.5rem))] phoneland:px-0 ${
          playerAway ? "invisible opacity-0" : ""
        }`}
      >
        {/* Above the player without adding to its height: the ayah kept
            its size only until a notice came (it was fitted anew). */}
        {notice && !keyboardOpen && (
          <div className="absolute inset-x-0 bottom-full mb-3 flex justify-center px-4 phoneland:hidden">
            <div
              key={notice.id}
              role="status"
              aria-live="polite"
              className="flex w-auto max-w-[680px] items-center gap-3 rounded-2xl bg-[#14110a]/90 backdrop-blur-[14px] border border-amber-300/70 px-5 py-3 text-sm sm:text-base font-medium text-white notice-pop"
            >
              {notice.icon ?? <AlertIcon className={NI} />}
              <span>{notice.text}</span>
            </div>
          </div>
        )}
        {/* Live comments + composer (the Live / view count strip frames the player below) */}
        <EngagementOverlay e={engagement} lang={language} />
        {/* Typing a comment: the keyboard leaves no room, so only the comments
            and the box sit above it; the player returns when it closes. */}
        <div className={keyboardOpen && engagement.composerOpen ? "hidden" : "contents"}>
        <PlayerStatsFrame
          e={engagement}
          lang={language}
          playerRef={playerWrapRef}
          footerRef={setPlayerFooter}
          footerOpen={playerCollapsed}
          leading={
            <div className="flex items-center gap-3 max-[419px]:gap-2">
            {/* Phones under 420px (360px Androids): the gaps a little tighter,
                so Live, views and comments all fit beside the 5 icons. */}
            {/* Image / video background: Settings › Background */}
            {/* Reopens the Add to Home Screen guide after it was dismissed —
                compact player: leads the bottom strip instead */}
            {!playerCollapsed && installGuideButton}
            {/* Favourites (♥) — the Surahs / Juz this browser liked */}
            <TopicPickerModal
              variant="favourites"
              triggerClassName="pointer-events-auto relative grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-sand-200 transition-opacity hover:opacity-80 active:opacity-60 before:absolute before:-inset-2 before:content-[''] cursor-pointer"
              surahTracks={surahTracksForCurrentReciter}
              onSelectJuz={handleBrowseJuz}
            />
            {/* 🔖 add (bookmark +) / remove (filled) the ayah being read */}
            {onAirAyah && (
              <button
                type="button"
                onClick={() => {
                  haptic();
                  handleToggleBookmark();
                }}
                aria-pressed={bookmarkOn}
                data-tour="bookmark"
                aria-label={bookmarkOn ? t(language, "Remove bookmark") : t(language, "Add bookmark")}
                data-tooltip={bookmarkOn ? t(language, "Remove bookmark") : t(language, "Add bookmark")}
                className={`pointer-events-auto relative grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full transition-opacity hover:opacity-80 active:opacity-60 before:absolute before:-inset-2 before:content-[''] cursor-pointer ${bookmarkOn ? "text-amber-300" : "text-sand-200"}`}
              >
                {bookmarkOn ? <BookmarkIcon filled className="text-base sm:text-lg" /> : <BookmarkAddIcon className="text-base sm:text-lg" />}
              </button>
            )}
            {/* Share: the link, or a recorded video (src/components/record) */}
            {shareLink && (
              <ShareMenu
                onShareLink={handleShare}
                record={
                  !isJuz && activeSurah
                    ? {
                        surah: activeSurah.number,
                        surahTitle: surahNameIn(activeSurah.number, language),
                        verseCount: activeSurah.verses ?? verses.length,
                        currentAyah: onAirAyah?.ayah ?? 1,
                        ayahSeconds: recordAyahSeconds,
                        meaning:
                          MEANING_AUDIO_PUBLISHED && showTranslation && meaningPrefs.on && isMeaningLang(translationLang)
                            ? { voice: meaningVoice, lang: translationLang }
                            : null,
                        startAt: (ayah) => {
                          setReadingMode(false);
                          jumpToVerse(ayah - 1);
                          if (player.current) player.resume();
                        },
                      }
                    : undefined
                }
                language={language}
                className="pointer-events-auto relative grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full text-sand-200 transition-opacity hover:opacity-80 active:opacity-60 before:absolute before:-inset-2 before:content-[''] cursor-pointer"
              />
            )}
            {/* A phone held upright: the header has no room for 📖 and ⤢
                (its last spot is the profile picture), so they sit here. */}
            {readingToggle("md:hidden pointer-events-auto relative grid h-7 w-7 rounded-full hover:opacity-80 active:opacity-60 before:absolute before:-inset-2 before:content-['']", "text-base sm:text-lg")}
            <button
              type="button"
              onClick={focusToggle.onToggle}
              data-tour="text-only"
              aria-label={t(language, "Show only the text")}
              data-tooltip={t(language, "Show only the text")}
              className="md:hidden pointer-events-auto relative grid h-7 w-7 place-items-center rounded-full text-sand-200 transition-opacity hover:opacity-80 active:opacity-60 before:absolute before:-inset-2 before:content-[''] cursor-pointer"
            >
              <ArrowExpandIcon className="text-base sm:text-lg" />
            </button>
            </div>
          }
        >
          <div ref={playerWrapRef} className="pointer-events-auto flex max-w-[calc(100vw-2rem)] justify-center">
            {/* Compact Integrated Glassmorphism Player with Ayah Controls */}
            {activeBayan && (
              <CompactBayanPlayer
                bayan={activeBayan}
                onPlayIdle={
                  juzLink
                    ? () => handleSelectJuz(juzLink)
                    : restoredJuz
                      ? () => handleSelectJuz(restoredJuz.juz, restoredJuz.index)
                      : undefined
                }
                surahTracks={surahTracksForCurrentReciter}
                activeSurah={activeSurah}
                currentVerse={isJuz ? null : currentVerse}
                currentSegment={isJuz ? null : currentSegment}
                segments={isJuz ? [] : segments}
                totalVerses={isJuz ? 1 : (activeSurah?.verses ?? verses.length)}
                activeVerseIndex={isJuz ? 0 : activeIndex}
                language={language}
                showTranslation={showTranslation}
                onToggleShowTranslation={handleToggleMeaning}
                onPrevVerse={
                  isJuz
                    ? player.ayahSequence
                      ? () => {
                          const cur = player.ayahSequence?.index ?? 0;
                          if (cur > 0) player.jumpToAyah(cur - 1);
                        }
                      : undefined
                    : verses.length > 1 ? handlePrevVerse : undefined
                }
                onNextVerse={
                  isJuz
                    ? player.ayahSequence
                      ? () => {
                          const cur = player.ayahSequence?.index ?? 0;
                          const total = player.ayahSequence?.total ?? 1;
                          if (cur + 1 < total) {
                            player.jumpToAyah(cur + 1);
                          } else if (activeJuz) {
                            handleSelectJuz(activeJuz.id >= 30 ? 1 : activeJuz.id + 1, 0);
                          }
                        }
                      : undefined
                    : verses.length > 1 ? handleNextVerse : undefined
                }
                trackKind={isJuz ? "Juz" : activeSurah ? "Surah" : null}
                juzTiming={isJuz ? juzTiming : null}
                // Juz: |< / >| move between Juz (1 ↔ 30 wraps), not between ayahs.
                // Surah: the player's own next/previous need a loaded track, so
                // before the first play step from the landing Surah (114 ↔ 1 wraps).
                onPrevTrack={
                  isJuz && activeJuz
                    ? () => handleSelectJuz(activeJuz.id <= 1 ? 30 : activeJuz.id - 1)
                    : !player.current && activeSurah
                      ? () => handleStepSurah(-1)
                      : undefined
                }
                onNextTrack={
                  isJuz && activeJuz
                    ? () => handleSelectJuz(activeJuz.id >= 30 ? 1 : activeJuz.id + 1)
                    : !player.current && activeSurah
                      ? () => handleStepSurah(1)
                      : undefined
                }
                onSeekToVerse={jumpToVerse}
                viewSlot={<PlayerLikeButton e={engagement} lang={language} />}
                footerSlot={playerFooter}
                footerLeading={installGuideButton}
                onCollapsedChange={setPlayerCollapsed}
                forceCompact={readingActive}
                onTitleClick={() => setBrowserOpenRequest((n) => n + 1)}
                pageNav={
                  readingActive
                    ? {
                        page: readingPage,
                        first: readingFirstPage,
                        last: readingLastPage,
                        onStep: handleStepPage,
                        onOpenPicker: () => setPagePickerOpen(true),
                      }
                    : null
                }
              />
            )}
          </div>
        </PlayerStatsFrame>
        </div>
      </div>

      {/* Reading mode → « Page N »: choose a Mushaf page */}
      <MushafPagePicker
        open={pagePickerOpen && readingActive}
        currentPage={readingPage}
        range={[readingFirstPage, readingLastPage]}
        onPick={handleGoToPage}
        onClose={() => setPagePickerOpen(false)}
      />

      {/* First visit on a phone browser: how to add HuDa to the Home Screen */}
      <InstallGuide />

      {/* ⤢ text only: the edge lantern and gift tab go too (kept mounted, and
          kept direct children of the scene — they measure it as their parent). */}
      {/* Feedback: a faint lantern at the screen edge (components/feedback) */}
      <FeedbackLantern playing={player.isPlaying} hidden={focusOn} />
      {/* Help keep HuDa free: the gift tab at the left edge (components/support) */}
      <SupportGift playing={player.isPlaying} suppressed={readingActive} hidden={focusOn} />
      {/* First visit: a lantern shows what each control does */}
      <FirstVisitTour arrivedByLink={cameByLink} offerChip={tourChipDue} chipHidden={focusOn} />
      <SupportSheet />
    </div>
    </SetUiLangContext.Provider>
    </UiLangContext.Provider>
    </MotionConfig>
  );
}

/**
 * Keeps the scene's controls inside the part of the screen that is actually
 * visible: Safari's toolbars and the on-screen keyboard can cover the bottom of
 * the fixed scene. Publishes the covered heights as --vv-top / --vv-bottom on
 * the scene (plus the visible --vv-height) and returns whether the keyboard is up.
 */
function useVisibleArea(sceneRef: React.RefObject<HTMLDivElement | null>): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const scene = sceneRef.current;
    const vv = window.visualViewport;
    if (!scene || !vv) return;
    let frame = 0;
    // Tallest visible height seen at this width — the keyboard shrinks it a lot.
    let full = { width: 0, height: 0 };
    // Home-screen app (iOS black-translucent status bar): the fixed scene comes
    // up a status bar short of the screen, leaving a black strip at the bottom.
    // Stretch it to the physical screen height (iOS only).
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isIOS =
      typeof navigator !== "undefined" &&
      (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (standalone && isIOS) {
          // Only when the window fills the screen: an iPad window (Stage
          // Manager, Split View, Slide Over) is smaller than the screen, and
          // a scene stretched to the screen's height there overflowed it —
          // iPadOS then zoomed the page in / out to fit, cropped it, or left
          // a black area (or no verses at all) after a resize. The stretch
          // only makes up the status-bar strip, so it is capped near that.
          const long = Math.max(screen.width, screen.height);
          const short = Math.min(screen.width, screen.height);
          const portrait = window.innerHeight >= window.innerWidth;
          const fills = Math.abs(window.innerWidth - (portrait ? short : long)) <= 2;
          const target = portrait ? long : short;
          scene.style.minHeight =
            fills && target > window.innerHeight && target - window.innerHeight <= 80 ? `${target}px` : "";
        }
        const r = scene.getBoundingClientRect();
        // Only the keyboard covers part of a home-screen app (no browser
        // toolbars): with nothing to type in, a smaller visual viewport is a
        // stale reading from the app-switch animation — it pushed the player
        // up to the middle of an iPad screen after coming back from another app.
        const a = document.activeElement as HTMLElement | null;
        const typing = !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
        const covered = !standalone || typing;
        const top = covered ? Math.max(0, Math.round(vv.offsetTop - r.top)) : 0;
        let bottom = covered ? Math.max(0, Math.round(r.bottom - (vv.offsetTop + vv.height))) : 0;
        // When not actively typing in an input field, clamp bottom inset so a closing or stale keyboard
        // does not leave the player dock floating in the middle of the screen
        if (!typing && bottom > 80) bottom = 0;
        const moved =
          scene.style.getPropertyValue("--vv-top") !== `${top}px` ||
          scene.style.getPropertyValue("--vv-bottom") !== `${bottom}px`;
        scene.style.setProperty("--vv-top", `${top}px`);
        scene.style.setProperty("--vv-bottom", `${bottom}px`);
        scene.style.setProperty("--vv-height", `${Math.round(vv.height)}px`);
        // The player dock sits on --vv-bottom: it moves without changing size,
        // so the verse stage (CenterVerseDisplay) is told to measure it again.
        if (moved) window.dispatchEvent(new Event(VISIBLE_AREA_EVENT));
        if (vv.width !== full.width || vv.height > full.height) full = { width: vv.width, height: vv.height };
        setKeyboardOpen(full.height - vv.height > 150);
      });
    };
    // A window resized while the app was in the background (another app in
    // front, the App Switcher) reports no resize on return: measure again
    // when it shows, and whenever the page box itself changes size.
    // The window can still be animating back into place when the page
    // shows: measure again once it has settled.
    let settle: ReturnType<typeof setTimeout>[] = [];
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      update();
      settle.forEach(clearTimeout);
      settle = [300, 1000].map((ms) => setTimeout(update, ms));
    };
    const ro = new ResizeObserver(update);
    ro.observe(document.documentElement);
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("visibilitychange", onShow);
      settle.forEach(clearTimeout);
    };
  }, [sceneRef]);
  return keyboardOpen;
}

