"use client";

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { QURAN_SURAHS } from "@/lib/data/service";
import {
  fetchSurahVerses,
  isFallbackVerses,
  toArabicNumerals,
  CANONICAL_BISMILLAH,
  type AyahVerse,
} from "@/lib/data/quranVerses";
import {
  fetchSurahWords,
  glyphFontsFor,
  glyphInkPadding,
  glyphStyle,
  isWebKit,
  loadPageFont,
  pageFontReady,
  unloadPageFont,
  type GlyphVerse,
  type QuranScript,
} from "@/lib/data/quranGlyphs";
import { landscapeQuery } from "@/lib/landscape";
import { alongLine, followScroll, stopFollow } from "@/lib/followScroll";
import SurahBanner from "./SurahBanner";
import { READER_SCALES } from "./ImmersiveHeader";
import { BookmarkIcon, CloseIcon, PrayerRugIcon } from "@/components/ui/Icon";
import { isSajdah, isSajdahWord } from "@/lib/data/sajdah";
import { fitWaqfWords, onFontsLoaded, waqfProps } from "@/lib/waqf";
import { READING_SYNCED_EVENT, loadLastRead, saveLastRead, type LastRead } from "@/lib/lastRead";
import { MUSHAF_PAGE_COUNT, MUSHAF_PAGE_STARTS, mushafPageOf } from "@/lib/data/mushafPages";
import { surahNameIn, t, useUiLang, word } from "@/lib/uiLang";

/** A run of ayahs inside one Surah (a whole Surah, or part of one in a Juz). */
export interface ReadingRange {
  surah: number;
  from: number;
  to: number;
}

type AyahRef = { surah: number; ayah: number };

interface ReadingViewProps {
  /** What is being read, in order: one Surah, or a Juz's ayahs Surah by Surah. */
  ranges: ReadingRange[];
  /** Accessible name ("Al-Baqarah", "Juz 2"). */
  label: string;
  reciterId?: string | null;
  /** Ayah being recited, or null when nothing is. */
  active?: AyahRef | null;
  /** Without a known recited ayah (Audio Only: an estimate from the playback
   *  position), the ayah to keep in view while reciting — never highlighted. */
  follow?: AyahRef | null;
  /** Tap an ayah → recite from it. */
  onSeekAyah?: (surah: number, ayah: number) => void;
  /** Tajweed colours (QPC V4 page fonts), as the main verse view. */
  tajweed?: boolean;
  /** Mushaf script: IndoPak is drawn as text (no page fonts, no Tajweed). */
  script?: QuranScript;
  /** Word being recited in the active ayah (0-based, -1 = none). */
  activeWordIndex?: number;
  /** Tap a word → recite from its start (`verse`: its ayah, with the timings). */
  onSeekWord?: (surah: number, ayah: number, startTime: number, verse: AyahVerse) => void;
  /** Mushaf page at the top of the view, as the reader scrolls (`byHand`: since the last page step). */
  onVisiblePageChange?: (page: number, byHand: boolean) => void;
  /** Bump `n` to open `page` at the top of the view (a page step). */
  scrollToPage?: { page: number; n: number; at: number } | null;
  /** Ayah text size, × the default (the reader's text-size setting). */
  textScale?: number;
  /** A two-finger pinch on the text steps the text size. */
  onTextScaleChange?: (v: number) => void;
  /** Recitation running (the recited ayah then counts as read). */
  playing?: boolean;
  /** « Continue reading » at a last read ayah outside what's shown. */
  onOpenAyah?: (surah: number, ayah: number) => void;
  /** The bookmark: « Bookmark » pill goes back to it (over the last read). */
  mark?: AyahRef | null;
  /** Open the bookmark when it's outside what's shown. */
  onOpenMark?: () => void;
  /** Bookmarked ayahs (marked in the text). */
  bookmarks?: AyahRef[];
  /** First ayah still showing at the top of the view, as the reader scrolls. */
  onVisibleAyahChange?: (r: AyahRef) => void;
  /** Bookmarked ayahs ("surah:ayah") whose mark is on screen. */
  onBookmarksInViewChange?: (keys: string[]) => void;
  /** Tap on the dimmed text around it (the rest of the first / last page):
   *  say why it's dimmed — the Surah / Juz starts or ends mid-page. */
  onContextTap?: (ref: AyahRef, ctx: "prev" | "next") => void;
  /** Header hidden (focus reading, or scrolled on): the text runs to the top. */
  focus?: boolean;
  /** The player still showing (always, outside focus reading): the text ends above it. */
  playerShown?: boolean;
  /** Scrolled by hand: on (`true`, forward) or back. */
  onUserScroll?: (forward: boolean) => void;
}

const verseCount = (s: number) => QURAN_SURAHS.find((x) => x.number === s)?.verses ?? 0;
const nextRef = ({ surah, ayah }: AyahRef): AyahRef | null =>
  ayah < verseCount(surah) ? { surah, ayah: ayah + 1 } : surah < 114 ? { surah: surah + 1, ayah: 1 } : null;
const prevRef = ({ surah, ayah }: AyahRef): AyahRef | null =>
  ayah > 1 ? { surah, ayah: ayah - 1 } : surah > 1 ? { surah: surah - 1, ayah: verseCount(surah - 1) } : null;
const before = (a: AyahRef, b: AyahRef) => a.surah < b.surah || (a.surah === b.surah && a.ayah < b.ayah);
/** Every ayah from `a` to `b`, inclusive (empty when b is before a). */
function refsBetween(a: AyahRef | null, b: AyahRef | null): AyahRef[] {
  const out: AyahRef[] = [];
  for (let r = a; r && b && !before(b, r); r = nextRef(r)) out.push(r);
  return out;
}
const pageStart = (page: number): AyahRef => {
  const [surah, ayah] = MUSHAF_PAGE_STARTS[page - 1];
  return { surah, ayah };
};
// Al-Fatihah's Bismillah is ayah 1; At-Tawbah has none.
const hasBismillah = (s: number) => s !== 1 && s !== 9;

/** "prev" / "next": the rest of the first / last page, outside what's read. */
type Ctx = "prev" | "cur" | "next";
type Part = { ref: AyahRef; ctx: Ctx; page: number; from: number; to: number; end: boolean };
type Item = { kind: "head"; surah: number; ctx: Ctx; page: number } | { kind: "part"; part: Part };
/** A page opened by a page step sits this far down: just clear of the faded top edge. */
const PAGE_TOP_PX = 26;

/**
 * Reading mode (like Quran.com's "Reading · Arabic"), on the home scene: the
 * Surah or Juz as Madinah-Mushaf pages over the background — each page closed
 * by a numbered divider, an ayah split where the page breaks it. Where the
 * Surah / Juz starts or ends part-way down a page, the rest of that page shows
 * dimmed, as in a printed Mushaf. The recited word turns gold (as the main
 * verse view) and is kept in view; the player shrinks to its compact pill.
 */
export function ReadingView({
  ranges,
  label,
  reciterId,
  active = null,
  follow = null,
  onSeekAyah,
  tajweed = false,
  script = "uthmani",
  activeWordIndex = -1,
  onSeekWord,
  onVisiblePageChange,
  scrollToPage = null,
  textScale = 1,
  onTextScaleChange,
  playing = false,
  focus = false,
  playerShown = true,
  onUserScroll,
  onOpenAyah,
  mark = null,
  onOpenMark,
  bookmarks = [],
  onVisibleAyahChange,
  onBookmarksInViewChange,
  onContextTap,
}: ReadingViewProps) {
  const lang = useUiLang();
  const scrollRef = useRef<HTMLDivElement>(null);
  // WebKit's extra room before a word with a waqf sign (waqf.ts).
  useLayoutEffect(() => fitWaqfWords(scrollRef.current));
  useEffect(() => onFontsLoaded(() => fitWaqfWords(scrollRef.current)), []);
  const rangesKey = ranges.map((r) => `${r.surah}:${r.from}-${r.to}`).join(",");

  // What's read, plus the ayahs around it that can share its first / last page
  // (one page beyond each end, so an ayah running over a page break is covered;
  // the page filter below keeps only what's really on those pages).
  const plan = useMemo(() => {
    const first: AyahRef = { surah: ranges[0].surah, ayah: ranges[0].from };
    const lastR = ranges[ranges.length - 1];
    const last: AyahRef = { surah: lastR.surah, ayah: lastR.to };
    const cur = ranges.flatMap((r) => refsBetween({ surah: r.surah, ayah: r.from }, { surah: r.surah, ayah: r.to }));
    const p0 = mushafPageOf(first.surah, first.ayah);
    const prevFrom = prevRef(pageStart(p0)); // may run onto p0
    const prev = prevFrom ? refsBetween(prevFrom, prevRef(first)) : [];
    const p1 = mushafPageOf(last.surah, last.ayah);
    const nextTo = p1 + 2 <= MUSHAF_PAGE_COUNT ? prevRef(pageStart(p1 + 2)) : { surah: 114, ayah: 6 };
    const next = refsBetween(nextRef(last), nextTo);
    const all = [
      ...prev.map((ref) => ({ ref, ctx: "prev" as Ctx })),
      ...cur.map((ref) => ({ ref, ctx: "cur" as Ctx })),
      ...next.map((ref) => ({ ref, ctx: "next" as Ctx })),
    ];
    return { all, surahs: [...new Set(all.map((x) => x.ref.surah))] };
  }, [rangesKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const surahsKey = plan.surahs.join(",");

  const [verses, setVerses] = useState<Map<number, AyahVerse[]> | null>(null);
  const [failed, setFailed] = useState(false);
  // A Surah whose text couldn't be fetched comes back as a lone Bismillah
  // (isFallbackVerses): shown blank past ayah 1, so fetch it again shortly.
  const [retry, setRetry] = useState(0);
  useEffect(() => setRetry(0), [surahsKey, reciterId]);
  // The Surahs shown: a new reciter alone keeps the text (and the reader's
  // place) up while its verses load — clearing it scrolled back to the top
  // and glided down through the Surah to the recited ayah again.
  const versesForRef = useRef<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (retry === 0 && versesForRef.current !== surahsKey) {
      versesForRef.current = surahsKey;
      setVerses(null);
      setFailed(false);
      scrollRef.current?.scrollTo({ top: 0 });
    }
    Promise.all(plan.surahs.map((s) => fetchSurahVerses(s, reciterId).then((v) => [s, v] as const))).then(
      (entries) => {
        if (cancelled) return;
        setVerses(new Map(entries));
        if (retry < 5 && entries.some(([, v]) => isFallbackVerses(v))) {
          timer = setTimeout(() => setRetry((n) => n + 1), 1500 * (retry + 1));
        }
      },
      () => !cancelled && setFailed(true)
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [surahsKey, reciterId, retry]); // eslint-disable-line react-hooks/exhaustive-deps

  // Madinah-Mushaf glyph words, like the main verse view: Tajweed palette when
  // on, plain white when off (WebKit: page fonts only while Tajweed is on, see
  // isWebKit). The glyph data always loads: its words' KFGQPC text is what's
  // drawn (Hafs font) wherever a page font isn't — the Tanzil-style text drew
  // U+06DF / U+06ED as dotted circles — and its pages lay out the Mushaf pages.
  // IndoPak: the same words and Mushaf pages, drawn as IndoPak text.
  const indoPak = script === "indopak";
  const useGlyphs = !indoPak && glyphFontsFor(tajweed);
  const [glyphs, setGlyphs] = useState<Map<number, GlyphVerse[]> | null>(null);
  useEffect(() => {
    setGlyphs(null);
    let cancelled = false;
    // Surah headers' Bismillah is 1:1's glyphs (Mushaf page 1).
    const need = [...new Set([1, ...plan.surahs])];
    Promise.all(need.map((s) => fetchSurahWords(s, script).then((g) => [s, g] as const))).then((entries) => {
      if (cancelled) return;
      const map = new Map<number, GlyphVerse[]>();
      for (const [s, g] of entries) if (g) map.set(s, g);
      setGlyphs(map);
    });
    return () => {
      cancelled = true;
    };
  }, [surahsKey, script]); // eslint-disable-line react-hooks/exhaustive-deps

  // Page fonts. Chromium / Firefox: every page, one by one in reading order.
  // WebKit: a whole Surah of COLR page fonts (Al-Baqarah: 49) crashed iPhone
  // Safari ("A problem repeatedly occurred"), so only the page at the top of
  // the view and the next one are drawn from fonts; pages scrolled away from
  // are unloaded again and read as text until they come back.
  const windowed = useMemo(() => isWebKit(), []);
  const [viewPage, setViewPage] = useState<number | null>(null);
  const [loadedPages, setLoadedPages] = useState<ReadonlySet<number>>(new Set());
  const allPagesKey = useMemo(() => {
    if (!glyphs) return "";
    const pages = new Set<number>();
    for (const { ref, ctx } of plan.all) {
      const g = glyphs.get(ref.surah)?.find((v) => v.a === ref.ayah);
      if (!g) continue;
      // Neighbouring text sits only on the first / last page, which the
      // Surah / Juz itself uses too.
      if (ctx === "cur") {
        g.w.forEach((w) => pages.add(w[1]));
        if (g.e) pages.add(g.e[1]);
      }
    }
    return [...pages].sort((a, b) => a - b).join(",");
  }, [glyphs, plan]);
  const wantedKey = useMemo(() => {
    if (!allPagesKey || !useGlyphs) return "";
    const all = allPagesKey.split(",").map(Number);
    if (!windowed) return ["1", ...all].join(",");
    const at = viewPage ?? all[0];
    return [1, ...all.filter((p) => p === at || p === at + 1)].join(",");
  }, [allPagesKey, windowed, viewPage, useGlyphs]);
  const ownedRef = useRef<Set<number>>(new Set()); // fonts this view loaded (WebKit unloads them)
  useEffect(() => {
    // No page fonts wanted (WebKit, Tajweed off): drop the ones loaded here.
    const wanted = new Set(wantedKey ? wantedKey.split(",").map(Number) : []);
    let cancelled = false;
    if (windowed) {
      for (const page of [...ownedRef.current]) {
        if (wanted.has(page)) continue;
        unloadPageFont(page);
        ownedRef.current.delete(page);
      }
    }
    setLoadedPages((prev) => {
      const next = new Set([...prev].filter((p) => wanted.has(p)));
      return next.size === prev.size ? prev : next;
    });
    (async () => {
      for (const page of wanted) {
        if (cancelled) return;
        if (await loadPageFont(page, windowed && page !== 1)) {
          if (cancelled) return;
          if (windowed && page !== 1) ownedRef.current.add(page);
          setLoadedPages((prev) => (prev.has(page) ? prev : new Set(prev).add(page)));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wantedKey, windowed]);
  // Leaving reading mode on WebKit: drop its page fonts.
  useEffect(
    () => () => {
      for (const page of ownedRef.current) unloadPageFont(page);
      ownedRef.current.clear();
    },
    []
  );

  const verseOf = (r: AyahRef) => verses?.get(r.surah)?.find((v) => v.ayahNumber === r.ayah) ?? null;
  const glyphOf = (r: AyahRef) => glyphs?.get(r.surah)?.find((v) => v.a === r.ayah) ?? null;
  // Waiting on the glyph data (not the fonts) keeps the page layout from
  // jumping once it arrives; without glyphs, pages are per ayah.
  const glyphsPending = glyphs === null;

  // Pages: split every ayah by its words' pages, then keep only the parts of
  // the neighbouring ayahs that sit on the first / last page.
  const pages = useMemo(() => {
    if (!verses || glyphsPending) return null;
    const items: Item[] = [];
    for (const { ref, ctx } of plan.all) {
      const g = glyphOf(ref);
      const parts: Part[] = [];
      if (g && g.w.length) {
        let start = 0;
        for (let i = 1; i <= g.w.length; i++) {
          if (i === g.w.length || g.w[i][1] !== g.w[start][1]) {
            parts.push({ ref, ctx, page: g.w[start][1], from: start, to: i - 1, end: i === g.w.length });
            start = i;
          }
        }
      } else {
        parts.push({ ref, ctx, page: mushafPageOf(ref.surah, ref.ayah), from: 0, to: Infinity, end: true });
      }
      if (ref.ayah === 1) items.push({ kind: "head", surah: ref.surah, ctx, page: parts[0].page });
      for (const part of parts) items.push({ kind: "part", part });
    }
    const curPages = items.filter((it) => (it.kind === "part" ? it.part.ctx : it.ctx) === "cur").map((it) => (it.kind === "part" ? it.part.page : it.page));
    const firstPage = Math.min(...curPages);
    const lastPage = Math.max(...curPages);
    const kept = items.filter((it) => {
      const ctx = it.kind === "part" ? it.part.ctx : it.ctx;
      const page = it.kind === "part" ? it.part.page : it.page;
      return ctx === "cur" || (ctx === "prev" ? page === firstPage : page === lastPage);
    });
    const blocks: { page: number; items: Item[] }[] = [];
    for (const it of kept) {
      const page = it.kind === "part" ? it.part.page : it.page;
      if (blocks[blocks.length - 1]?.page !== page) blocks.push({ page, items: [] });
      blocks[blocks.length - 1].items.push(it);
    }
    return blocks;
  }, [verses, glyphs, glyphsPending, plan]); // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the recitation: keep the gold word (or, without word timing, the
  // ayah's start) in the upper-middle of the view — a long ayah otherwise
  // ran on below the player until the next ayah began. Scrolling by hand
  // (drag / wheel, not a tap) pauses following for a few seconds.
  const activeKey = active ? `${active.surah}:${active.ayah}` : null;
  // The ayah the view follows: the recited one, else the estimate.
  const followed = active ?? follow;
  const followKey = followed ? `${followed.surah}:${followed.ayah}` : null;
  const userScrollAtRef = useRef(0);
  // Scrolled away by hand: after 7 s left alone, the view glides back to the
  // recited word (it used to jump there after 4 s); seeking returns at once.
  const awayRef = useRef(false);
  const IDLE_MS = 7000;
  // The page a page step opened, held at the top while its first lines are
  // recited. `reached`: the recitation has come to it (the step's seek lands
  // a moment after the step — until then the recited ayah is the old one).
  const pinnedPageRef = useRef<number | null>(null);
  const pinReachedRef = useRef(false);
  const doneStepRef = useRef<number | null>(null);
  // The page a step is scrolling to: reported as the page while the view
  // travels there (the pages passed on the way are not), until it has
  // arrived and the view moves on, or the reader scrolls by hand.
  const stepRef = useRef<{ page: number; at: number; arrived: boolean } | null>(null);
  const [idleTick, setIdleTick] = useState(0);
  // Teleprompter-style follow (followScroll): the aim point is the recited
  // word's line plus how far along that line the word sits, so the view
  // drifts on with the recitation and the next line is already arriving as
  // the current one is finished — no stepping from line to line.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const mark = (e?: Event) => {
      // Two fingers: a pinch (text size), not scrolling.
      if (e && "touches" in e && (e as TouchEvent).touches.length > 1) return;
      userScrollAtRef.current = Date.now();
      awayRef.current = true;
      pinnedPageRef.current = null;
      stopFollow(el);
      // Left alone: go back even if no new word starts right then.
      clearTimeout(idle);
      idle = setTimeout(() => setIdleTick((n) => n + 1), IDLE_MS + 50);
    };
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(e.key)) mark();
    };
    // A finger down stops a glide under it; only a drag counts as scrolling
    // (a tap is a seek).
    const hold = () => stopFollow(el);
    // Tapping a word / ayah seeks: follow from there.
    const seek = () => (awayRef.current = false);
    el.addEventListener("touchmove", mark, { passive: true });
    el.addEventListener("wheel", mark, { passive: true });
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("click", seek);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("touchmove", mark);
      el.removeEventListener("wheel", mark);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("click", seek);
      window.removeEventListener("keydown", onKey);
      clearTimeout(idle);
      stopFollow(el);
    };
  }, []);
  const prevActiveRef = useRef<AyahRef | null>(null);
  useEffect(() => {
    // The recitation moved other than on to the next ayah (a seek, Prev /
    // Next): follow it wherever it is.
    const prev = prevActiveRef.current;
    prevActiveRef.current = followed;
    if (followed && prev) {
      const n = nextRef(prev);
      const same = prev.surah === followed.surah && prev.ayah === followed.ayah;
      if (!same && !(n && n.surah === followed.surah && n.ayah === followed.ayah)) awayRef.current = false;
    }
  }, [followKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !followKey || !pages) return;
    if (Date.now() - userScrollAtRef.current < IDLE_MS) return;
    const ayah = el.querySelector<HTMLElement>(`[data-key="${followKey}"]`);
    // Before its first word (or without word timing) aim at the ayah's first
    // word, not the ayah box: an ayah starting mid-line otherwise pulled the
    // view back up a line between ayahs.
    const word = el.querySelector<HTMLElement>(
      `[data-key="${followKey}"] [data-word-idx="${active ? Math.max(0, activeWordIndex) : 0}"]`
    );
    const target = word || ayah;
    if (!target) return;
    // A page step about to be made (its pages just arrived): it opens the
    // view; following the old recited ayah first pulled it back.
    if (scrollToPage && doneStepRef.current !== scrollToPage.n && Date.now() - scrollToPage.at <= 8000) return;
    // Only while reciting: stopped, the reader stays wherever they went.
    const glide = awayRef.current;
    if (glide && !playing) return;
    awayRef.current = false;
    const para = word?.closest("p");
    const along = word && para ? alongLine(word, para.querySelectorAll<HTMLElement>("[data-word-idx]")) : 0;
    // A page stepped to (« ») opens at its top, as a turned Mushaf page — not
    // with the previous page's foot above its first ayah — until the
    // recitation reaches the third-way line and following takes over.
    const section = target.closest<HTMLElement>("[data-page]");
    if (pinnedPageRef.current !== null) {
      const onPinned = Number(section?.dataset.page) === pinnedPageRef.current;
      // Not reached yet: the recited ayah is still the one before the step —
      // the stepped page stays put (Prev / Next while paused jumped back).
      if (!pinReachedRef.current && !onPinned) return;
      pinReachedRef.current = true;
      if (!onPinned) pinnedPageRef.current = null;
    }
    // A third of the way down: clear of the faded top edge, with the lines
    // still to come in view below.
    // The recited Surah's heading is as high as following goes, and its
    // first ayah opens with the heading at the top — not the previous
    // Surah's last ayahs above it.
    const [surahNo, ayahNo] = followKey.split(":");
    const head = el.querySelector<HTMLElement>(`[data-head="${surahNo}"]`);
    followScroll(el, () => {
      const box = el.getBoundingClientRect();
      let aim = el.scrollTop + target.getBoundingClientRect().top - box.top + along - box.height * 0.35;
      if (head) {
        const headAim = el.scrollTop + head.getBoundingClientRect().top - box.top - PAGE_TOP_PX;
        aim = ayahNo === "1" ? headAim : Math.max(aim, headAim);
      }
      if (pinnedPageRef.current === null || !section) return aim;
      return Math.max(aim, el.scrollTop + section.getBoundingClientRect().top - box.top - PAGE_TOP_PX);
    }, glide);
  }, [followKey, activeWordIndex, pages, idleTick]); // eslint-disable-line react-hooks/exhaustive-deps

  // Last read: where reading stopped before this view opened (a snapshot, so
  // it doesn't chase the reader); the position saved for next time is the
  // recited ayah while playing, or the ayah at the top of the view after
  // scrolling by hand — never the view merely opening somewhere.
  const [lastRead, setLastRead] = useState<LastRead | null>(null);
  useEffect(() => {
    const load = () => setLastRead(loadLastRead());
    load();
    // A newer place read on another device (the optional account's sync).
    window.addEventListener(READING_SYNCED_EVENT, load);
    return () => window.removeEventListener(READING_SYNCED_EVENT, load);
  }, []);
  useEffect(() => {
    if (playing && active) saveLastRead(active.surah, active.ayah);
  }, [activeKey, playing]); // eslint-disable-line react-hooks/exhaustive-deps
  const bookmarkKeys = new Set(bookmarks.map((b) => `${b.surah}:${b.ayah}`));
  const bookmarksKey = [...bookmarkKeys].join(",");
  // Which bookmark marks are on screen (the player's 🔖 fills for them).
  const inViewCbRef = useRef(onBookmarksInViewChange);
  inViewCbRef.current = onBookmarksInViewChange;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !pages) return;
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const k = (e.target as HTMLElement).dataset.bookmark ?? "";
          if (e.isIntersecting) seen.add(k);
          else seen.delete(k);
        }
        inViewCbRef.current?.([...seen]);
      },
      { root: el }
    );
    const marks = el.querySelectorAll<HTMLElement>("[data-bookmark]");
    marks.forEach((m) => io.observe(m));
    if (!marks.length) inViewCbRef.current?.([]);
    return () => io.disconnect();
  }, [pages, bookmarksKey]);
  // A bookmark just placed (the player's 🔖): its ayah can start above the
  // faded top edge (the first ayah still showing is often only its last
  // line), so the mark wasn't seen — bring the ayah's start into view.
  const prevMarksRef = useRef(bookmarksKey);
  useEffect(() => {
    const before = new Set(prevMarksRef.current.split(",").filter(Boolean));
    prevMarksRef.current = bookmarksKey;
    const el = scrollRef.current;
    const added = [...bookmarkKeys].find((k) => !before.has(k));
    const mark = el && added ? el.querySelector<HTMLElement>(`[data-bookmark="${added}"]`) : null;
    if (!el || !mark) return;
    const box = el.getBoundingClientRect();
    const r = mark.getBoundingClientRect();
    if (r.top >= box.top + 64 && r.bottom <= box.bottom - 24) return;
    stopFollow(el);
    userScrollAtRef.current = Date.now();
    awayRef.current = true;
    el.scrollTo({ top: el.scrollTop + r.top - box.top - 72, behavior: "smooth" });
  }, [bookmarksKey, pages]); // eslint-disable-line react-hooks/exhaustive-deps
  const inView = (r: AyahRef | null) =>
    Boolean(r && plan.all.some(({ ref, ctx }) => ctx === "cur" && ref.surah === r.surah && ref.ayah === r.ayah));

  // « Bookmark » / « Continue reading »: back to the bookmark, else the last
  // read ayah, when it is off screen (or in another Surah / Juz).
  const isMark = Boolean(mark);
  const target = mark ?? lastRead;
  const targetKey = target ? `${target.surah}:${target.ayah}` : null;
  const targetHere = inView(target);
  // Only « Continue reading » can be dismissed; « Bookmark » stays until the
  // bookmark itself is on screen.
  const [continueHidden, setContinueHidden] = useState(false);
  const [targetInView, setTargetInView] = useState(true);
  const continueUp = Boolean(target) && !isMark && !continueHidden && Boolean(pages);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !continueUp) return;
    const timer = setTimeout(() => setContinueHidden(true), 12000);
    const from = el.scrollTop;
    const onScroll = () => {
      if (Date.now() - userScrollAtRef.current < 1000 && Math.abs(el.scrollTop - from) > el.clientHeight / 4)
        setContinueHidden(true);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
    };
  }, [continueUp]);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !pages) return;
    const ayah = targetKey ? el.querySelector<HTMLElement>(`[data-key="${targetKey}"]`) : null;
    if (!ayah) {
      setTargetInView(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setTargetInView(e.isIntersecting), { root: el });
    io.observe(ayah);
    return () => io.disconnect();
  }, [pages, targetKey]);
  // Kept mounted once dismissed so it fades out instead of vanishing.
  const continueFaded = !isMark && continueHidden;
  const showContinue =
    Boolean(target) &&
    (targetHere ? Boolean(pages) && !targetInView : Boolean(isMark ? onOpenMark : onOpenAyah)) &&
    targetKey !== activeKey &&
    // Following an estimate (Audio Only): the last read isn't kept up, so
    // « Continue reading » would point somewhere stale.
    !(!active && follow && !isMark);
  const goToAyah = (r: AyahRef) => {
    const el = scrollRef.current;
    if (!el) return;
    stopFollow(el);
    // Reading on from there: the recitation (if any) doesn't pull the view back.
    userScrollAtRef.current = Date.now();
    awayRef.current = true;
    el.querySelector<HTMLElement>(`[data-key="${r.surah}:${r.ayah}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const handleContinue = () => {
    if (!target) return;
    if (!isMark) setContinueHidden(true);
    if (targetHere) goToAyah(target);
    else if (isMark) onOpenMark?.();
    else onOpenAyah?.(target.surah, target.ayah);
  };
  // A page step (« » / the picker) opens that page at the top of the view,
  // below the faded edge; the recitation following keeps it there (above).
  useEffect(() => {
    const el = scrollRef.current;
    // Only a fresh step: a Surah's view opening later (reading mode reopened)
    // must not jump back to an old one.
    if (!scrollToPage || !pages || !el || Date.now() - scrollToPage.at > 8000) return;
    if (doneStepRef.current === scrollToPage.n) return;
    const node = el.querySelector<HTMLElement>(`[data-page="${scrollToPage.page}"]`);
    if (!node) return;
    doneStepRef.current = scrollToPage.n;
    pinnedPageRef.current = scrollToPage.page;
    pinReachedRef.current = false;
    stopFollow(el);
    stepRef.current = { page: scrollToPage.page, at: Date.now(), arrived: false };
    pageCbRef.current?.(scrollToPage.page, false);
    awayRef.current = false;
    const top = el.scrollTop + node.getBoundingClientRect().top - el.getBoundingClientRect().top - PAGE_TOP_PX;
    el.scrollTo({ top, behavior: "smooth" });
  }, [scrollToPage?.n, pages]); // eslint-disable-line react-hooks/exhaustive-deps

  // Opening on a Surah before its second ayah: its heading at the top (the
  // previous Surah's last ayahs stay above, to scroll back to) — during the
  // Bismillah too, not only once the first ayah starts.
  const openedRef = useRef<string | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !pages || openedRef.current === surahsKey) return;
    openedRef.current = surahsKey;
    if (followed && followed.ayah !== 1) return;
    if (scrollToPage && Date.now() - scrollToPage.at <= 8000) return;
    const surah = followed?.surah ?? plan.all.find((p) => p.ctx === "cur")?.ref.surah;
    const head = el.querySelector<HTMLElement>(`[data-head="${surah}"]`);
    if (head) el.scrollTop += head.getBoundingClientRect().top - el.getBoundingClientRect().top - PAGE_TOP_PX;
  }, [pages, surahsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // A page switching between text and glyphs (or a new text size) changes
  // height; keep the page at the top of the view where it was so the reading
  // doesn't jump.
  const anchorRef = useRef<{ page: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const a = anchorRef.current;
    if (!el || !a) return;
    const node = el.querySelector<HTMLElement>(`[data-page="${a.page}"]`);
    if (!node) return;
    const delta = node.getBoundingClientRect().top - a.top;
    if (Math.abs(delta) > 1) {
      el.scrollTop += delta;
      // Not the reader scrolling (a pinch would flip full screen otherwise).
      resizedAtRef.current = Date.now();
    }
    anchorRef.current = { page: a.page, top: node.getBoundingClientRect().top };
  }, [loadedPages, textScale]);

  // Pinch in / out on the text: step through the text sizes as the fingers
  // spread or close (the page pinch-zoom itself is blocked app-wide).
  const scaleRef = useRef(textScale);
  scaleRef.current = textScale;
  const scaleCbRef = useRef(onTextScaleChange);
  scaleCbRef.current = onTextScaleChange;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let pinch: { dist: number; scale: number } | null = null;
    const step = (want: number) => {
      if (!scaleCbRef.current) return;
      const next = READER_SCALES.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a));
      if (next !== scaleRef.current) {
        scaleRef.current = next;
        scaleCbRef.current(next);
      }
    };
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const start = (e: TouchEvent) => {
      if (e.touches.length === 2) pinch = { dist: dist(e.touches) || 1, scale: scaleRef.current };
    };
    const move = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2 || !scaleCbRef.current) return;
      e.preventDefault();
      step(pinch.scale * (dist(e.touches) / pinch.dist));
    };
    // A trackpad pinch: ctrl + wheel (Chrome, Firefox, Edge)…
    let wheelScale = 0;
    let wheelIdle: ReturnType<typeof setTimeout> | undefined;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      if (!wheelScale) wheelScale = scaleRef.current;
      wheelScale = Math.min(2, Math.max(0.7, wheelScale * Math.exp(-e.deltaY / 100)));
      step(wheelScale);
      clearTimeout(wheelIdle);
      wheelIdle = setTimeout(() => (wheelScale = 0), 300);
    };
    // …and Safari's gesture events (desktop trackpad).
    let gestureFrom = 1;
    const gStart = (e: Event) => {
      e.preventDefault();
      gestureFrom = scaleRef.current;
    };
    const gChange = (e: Event) => {
      e.preventDefault();
      step(gestureFrom * ((e as Event & { scale?: number }).scale ?? 1));
    };
    const end = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end, { passive: true });
    el.addEventListener("touchcancel", end, { passive: true });
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("gesturestart", gStart);
    el.addEventListener("gesturechange", gChange);
    return () => {
      clearTimeout(wheelIdle);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("gesturestart", gStart);
      el.removeEventListener("gesturechange", gChange);
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
  }, []);

  // The view ends just above the player's frame, measured: the fixed 9.5rem
  // left the last lines under it (and it grows with the expanded player).
  useEffect(() => {
    const el = scrollRef.current;
    const frame = document.querySelector<HTMLElement>("[data-player-frame]");
    const host = el?.parentElement;
    if (!el || !frame || !host) return;
    const fit = () => {
      // Player hidden: down to the bottom edge.
      if (!playerShown) return void (el.style.bottom = "max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px))");
      // Phone landscape: the player is a rail at the side, not below — the
      // class's bottom applies (measuring the rail left the text 24px tall).
      if (window.matchMedia(landscapeQuery()).matches) return el.style.removeProperty("bottom");
      const f = frame.getBoundingClientRect();
      if (!f.height) return el.style.removeProperty("bottom");
      el.style.bottom = `${Math.max(0, host.getBoundingClientRect().bottom - f.top + 8)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    ro.observe(host);
    frame.addEventListener("transitionend", fit);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      frame.removeEventListener("transitionend", fit);
      window.removeEventListener("resize", fit);
    };
  }, [playerShown]);

  // Which way the reader scrolls by hand (the follow's own drift doesn't count).
  const userScrollCbRef = useRef(onUserScroll);
  userScrollCbRef.current = onUserScroll;
  const scrollLastRef = useRef(0);
  // Going full screen (or back) moves the view's top edge: keep the text
  // where it was, and don't read that nudge as the reader scrolling.
  const viewTopRef = useRef<number | null>(null);
  const resizedAtRef = useRef(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (viewTopRef.current !== null && top !== viewTopRef.current) {
      el.scrollTop += top - viewTopRef.current;
      scrollLastRef.current = el.scrollTop;
      // The resize (and any clamp at either end) isn't the reader: ignore the
      // scrolls it makes, or a short Surah flips in and out of full screen.
      resizedAtRef.current = Date.now();
    }
    viewTopRef.current = top;
  }, [focus]);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    scrollLastRef.current = el.scrollTop;
    const onScroll = () => {
      const last = scrollLastRef.current;
      const d = el.scrollTop - last;
      const now = Date.now();
      if (now - userScrollAtRef.current >= 1000 || now - resizedAtRef.current < 500)
        return void (scrollLastRef.current = el.scrollTop);
      if (Math.abs(d) < 12) return;
      userScrollCbRef.current?.(d > 0);
      scrollLastRef.current = el.scrollTop;
    };
    // Already at the top (a short Surah may not scroll at all): wheel up = back.
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY < 0 && el.scrollTop <= 0) userScrollCbRef.current?.(false);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("wheel", onWheel);
    };
  }, []);

  // Page shown in the player strip = the page still visible at the top of the
  // view (reading along in one's own voice, not the audio).
  const pageCbRef = useRef(onVisiblePageChange);
  pageCbRef.current = onVisiblePageChange;
  const scrollToPageAtRef = useRef(0);
  scrollToPageAtRef.current = scrollToPage?.at ?? 0;
  const ayahCbRef = useRef(onVisibleAyahChange);
  ayahCbRef.current = onVisibleAyahChange;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !pages?.length) return;
    // Settles ~80ms after scrolling moves (a timer, not rAF: cheap, and it
    // still runs where frames are throttled).
    let timer: ReturnType<typeof setTimeout> | undefined;
    const report = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // A line's worth below the faded top edge.
        const box = el.getBoundingClientRect();
        const top = box.top + 40;
        // Where the eye reads (the line recitation is kept on): the page shown
        // in the player turns over as the next page's text reaches it, not
        // only once the last one has left the top edge.
        const line = box.top + box.height * 0.35;
        let page = pages[0].page;
        let reading = page;
        let found = false;
        for (const node of el.querySelectorAll<HTMLElement>("[data-page]")) {
          const b = node.getBoundingClientRect();
          if (!found && b.bottom > top) {
            page = Number(node.dataset.page);
            anchorRef.current = { page, top: b.top };
            found = true;
          }
          if (b.bottom > line) {
            reading = Number(node.dataset.page);
            break;
          }
        }
        const step = stepRef.current;
        const byHand = userScrollAtRef.current > (step?.at ?? scrollToPageAtRef.current);
        if (step && byHand) stepRef.current = null;
        else if (step) {
          const node = el.querySelector<HTMLElement>(`[data-page="${step.page}"]`);
          // The last pages can't reach the top: the end of the view is arrival.
          const atEnd = el.scrollTop >= el.scrollHeight - el.clientHeight - 2;
          if (node && (node.getBoundingClientRect().top <= box.top + PAGE_TOP_PX + 4 || atEnd)) step.arrived = true;
          // Arrived and the recitation carried the view on: back to reporting.
          if (step.arrived && reading !== step.page && !atEnd) stepRef.current = null;
          else reading = step.page;
        }
        pageCbRef.current?.(reading, byHand);
        setViewPage(page);
        // The first ayah still showing — where reading is, when scrolled by hand.
        for (const node of el.querySelectorAll<HTMLElement>("[data-key]")) {
          if (node.getBoundingClientRect().bottom <= top) continue;
          const [s, a] = (node.dataset.key ?? "").split(":").map(Number);
          if (!s || !a) break;
          ayahCbRef.current?.({ surah: s, ayah: a });
          if (Date.now() - userScrollAtRef.current < IDLE_MS) saveLastRead(s, a);
          break;
        }
      }, 80);
    };
    // The anchor follows every scroll: one settled 80ms earlier was stale
    // mid-scroll, and a page's glyphs loading then pulled the view back.
    const track = () => {
      const a = anchorRef.current;
      const node = a && el.querySelector<HTMLElement>(`[data-page="${a.page}"]`);
      if (a && node) a.top = node.getBoundingClientRect().top;
      report();
    };
    report();
    el.addEventListener("scroll", track, { passive: true });
    window.addEventListener("resize", report);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", track);
      window.removeEventListener("resize", report);
    };
  }, [pages]);

  // The recited word turns gold with a soft glow, as in the main verse view:
  // glyph words through the font's gold palette (Tajweed colours kept), text
  // words through colour. Words not yet recited are dimmed, as there too.
  const wordProps = (r: AyahRef, v: AyahVerse | null, i: number, isActive: boolean, live: boolean, glyph = false, dim = false) => {
    const t = v?.words?.[i];
    const seekable = Boolean(live && onSeekWord && t && t.endTime > t.startTime);
    // Sajdah line: the page fonts draw their own once loaded.
    const sajdah = isSajdahWord(r.surah, r.ayah, i) && !glyph;
    return {
      "data-word-idx": i,
      "aria-current": isActive ? ("true" as const) : undefined,
      className: `quran-word quran-word-gap ${isActive ? "text-amber-300 quran-word-glow" : ""} ${dim ? `quran-word--dim text-white/60 ${glyph ? "quran-word--glyph" : ""}` : ""} ${seekable ? "cursor-pointer" : ""} ${sajdah ? "quran-word--sajdah" : ""}`,
      onClick: seekable
        ? (ev: React.MouseEvent) => {
            ev.stopPropagation();
            if (window.getSelection()?.toString()) return;
            onSeekWord!(r.surah, r.ayah, t!.startTime, v!);
          }
        : undefined,
    };
  };
  const glyphWord = (code: string, page: number, text: string, isActive = false) =>
    loadedPages.has(page) && pageFontReady(page) ? (
      <>
        <span aria-hidden="true" style={{ ...glyphStyle(page, tajweed, isActive), ...glyphInkPadding(code, page) }}>
          {code}
        </span>
        {/* Trailing space: screen readers would run the words together. */}
        <span className="sr-only">{`${text} `}</span>
      </>
    ) : (
      text
    );
  const ayahText = (r: AyahRef, v: AyahVerse) =>
    hasBismillah(r.surah) && r.ayah === 1 ? v.textArabic.replace(CANONICAL_BISMILLAH.textArabic, "").trim() : v.textArabic;

  const renderPart = (p: Part, key: string) => {
    const { ref, ctx } = p;
    const v = verseOf(ref);
    const g = glyphOf(ref);
    const live = ctx === "cur";
    const k = `${ref.surah}:${ref.ayah}`;
    const activeIdx = live && k === activeKey ? activeWordIndex : -1;
    // Unread, as in the ayah view: an ayah after the recited one, or a word
    // after the recited word (all of the recited ayah before its first word).
    // Only while it plays: read silently (stopped / paused), all in full colour.
    const ahead = Boolean(playing && live && active && (ref.surah > active.surah || (ref.surah === active.surah && ref.ayah > active.ayah)));
    const timed = playing && live && k === activeKey && Boolean(v?.words?.some((w) => w.endTime > w.startTime));
    const unread = (i: number) => ahead || (timed && i > activeIdx);
    const bookmarked = live && p.from === 0 && bookmarkKeys.has(k);
    let words: React.ReactNode;
    if (g) {
      words = g.w.slice(p.from, p.to + 1).map(([code, page, text], j) => {
        const i = p.from + j;
        return (
          <Fragment key={i}>
            {j > 0 && <span className="quran-word-sep"> </span>}
            <span {...wordProps(ref, v, i, i === activeIdx, live, loadedPages.has(page) && pageFontReady(page), unread(i))}>
              {glyphWord(code, page, text, i === activeIdx)}
            </span>
          </Fragment>
        );
      });
    } else if (v?.words?.length) {
      words = v.words.map((w, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="quran-word-sep"> </span>}
          <span {...wordProps(ref, v, i, i === activeIdx, live, false, unread(i))} {...waqfProps(w.word)}>
            {w.word}
          </span>
        </Fragment>
      ));
    } else {
      // No glyph data (offline, still loading): Tanzil-encoded text — Amiri,
      // not the Hafs font's dotted circles for U+06DF (globals.css).
      words = v ? indoPak ? ayahText(ref, v) : <span className="quran-tanzil">{ayahText(ref, v)}</span> : null;
    }
    return (
      <Fragment key={key}>
        <span
          data-key={live ? k : undefined}
          onClick={
            live
              ? onSeekAyah && (() => onSeekAyah(ref.surah, ref.ayah))
              : onContextTap && (() => onContextTap(ref, ctx as "prev" | "next"))
          }
          aria-hidden={live ? undefined : true}
          className={live ? (onSeekAyah ? "cursor-pointer" : undefined) : `opacity-35 select-none ${onContextTap ? "cursor-help" : "pointer-events-none"}`}
        >
          {bookmarked && (
            <span
              data-bookmark={k}
              role="img"
              aria-label={word("bookmark", lang)}
              title={word("bookmark", lang)}
              className="inline-block align-[0.4em] mx-1 text-[0.55em] text-amber-300 drop-shadow-[0_0_6px_rgba(252,211,77,0.6)] select-none"
            >
              <BookmarkIcon filled />
            </span>
          )}
          {words}
          {/* Icon, ayah number and « Sajdah » keep to one line. */}
          <span className={p.end ? "quran-word-tail whitespace-nowrap" : "whitespace-nowrap"}>
            {/* Ayah of prostration: the Sajdah icon, in place of the font's ۩. */}
            {p.end && isSajdah(ref.surah, ref.ayah) && (
              <PrayerRugIcon
                role="img"
                aria-label={t(lang, "Sajdah")}
                className="ml-2 mr-4 inline-block align-[-0.12em] text-[0.95em] text-amber-300 select-none"
              />
            )}
            {p.end &&
              (g?.e && loadedPages.has(g.e[1]) && pageFontReady(g.e[1]) ? (
                <span aria-label={`${word("ayah", lang)} ${ref.ayah}`} className="mx-1.5 select-none" style={glyphStyle(g.e[1], tajweed)}>
                  {g.e[0]}
                </span>
              ) : (
                <span
                  aria-label={`${word("ayah", lang)} ${ref.ayah}`}
                  // IndoPak end-of-ayah waqf marks (e.g. ؕ U+0615, ۙ U+06D9) overflow
                  // the last word's box toward the ornament, and the number itself IS
                  // the rosette (wider for 2–3 digits). Use an em-based gap — bigger on
                  // the preceding-word side (inline-start in RTL) — so clearance scales
                  // with the reader size instead of a fixed px that shrinks away.
                  className={`font-arabic align-middle text-[1.1em] text-amber-300 select-none [letter-spacing:0] ${
                    indoPak ? "ms-[0.55em] me-[0.3em]" : "mx-1.5"
                  }`}
                >
                  {toArabicNumerals(ref.ayah)}
                </span>
              ))}
            {p.end && isSajdah(ref.surah, ref.ayah) && (
              <span
                dir="ltr"
                aria-hidden="true"
                className={`ml-2 mr-0.5 inline-block rounded-full bg-amber-300/25 px-3 py-1.5 align-middle ${
                  "font-sans"
                } text-[11px] sm:text-xs font-semibold leading-none text-amber-300 select-none [letter-spacing:0]`}
              >
                {t(lang, "Sajdah")}
              </span>
            )}
          </span>
        </span>{" "}
      </Fragment>
    );
  };

  const bismillahGlyphs = glyphs?.get(1)?.find((v) => v.a === 1) ?? null;
  const renderHead = (surah: number, ctx: Ctx, key: string) => {
    return (
      <div
        key={key}
        data-head={ctx === "cur" ? surah : undefined}
        aria-hidden={ctx === "cur" ? undefined : true}
        onClick={ctx !== "cur" && onContextTap ? () => onContextTap({ surah, ayah: 1 }, ctx) : undefined}
        className={`px-3 pt-8 pb-5 sm:px-4 text-center ${ctx === "cur" ? "" : `opacity-35 select-none ${onContextTap ? "cursor-help" : ""}`}`}
      >
        <SurahBanner surah={surah} />
        {hasBismillah(surah) && (
          <p lang="ar" dir="rtl" className={`font-arabic ${indoPak ? "quran-indopak" : ""} mt-6 text-2xl sm:text-3xl text-sand-50/90 quran-arabic-shadow`}>
            {bismillahGlyphs
              ? bismillahGlyphs.w.map(([code, page, text], i) => (
                  <Fragment key={i}>
                    {i > 0 && " "}
                    <span>{glyphWord(code, page, text)}</span>
                  </Fragment>
                ))
              : CANONICAL_BISMILLAH.textArabic}
          </p>
        )}
      </div>
    );
  };

  // A page's items: Surah headers on their own lines, ayah text flowing between.
  const renderPage = (items: Item[]) => {
    const out: React.ReactNode[] = [];
    let run: Part[] = [];
    const flush = () => {
      if (!run.length) return;
      const parts = run;
      run = [];
      out.push(
        <p
          key={`t${out.length}`}
          lang="ar"
          dir="rtl"
          className={`font-arabic ${indoPak ? "quran-indopak" : ""} text-center [--word-gap:max(0.375rem,0.35em)] text-[calc(1.6rem*var(--reader-scale,1))] sm:text-[calc(2.25rem*var(--reader-scale,1))] leading-[2.3] sm:leading-[2.4] text-white quran-arabic-shadow`}
        >
          {parts.map((p, i) => renderPart(p, `${p.ref.surah}:${p.ref.ayah}:${p.from}:${i}`))}
        </p>
      );
    };
    for (const it of items) {
      if (it.kind === "part") run.push(it.part);
      else {
        flush();
        out.push(renderHead(it.surah, it.ctx, `h${it.surah}`));
      }
    }
    flush();
    return out;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      aria-label={t(lang, "Reading {label}", { label })}
      className="absolute inset-0 z-20 pointer-events-none"
    >
      {/* Scrolls between the header and the compact player; edges fade out.
          Phone landscape: the player is a rail on the left, so the text runs to
          the bottom and clears the rail on both sides (stays centred). */}
      <div
        ref={scrollRef}
        style={{ "--reader-scale": textScale } as React.CSSProperties}
        className={`no-scrollbar pointer-events-auto absolute inset-x-0 ${focus ? "top-[calc(max(env(safe-area-inset-top),var(--vv-top,0px))+0.5rem)]" : "top-[calc(max(env(safe-area-inset-top),var(--vv-top,0px))+5.5rem)]"} bottom-[calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px))+9.5rem)] phoneland:bottom-[calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px))+0.5rem)] phoneland:inset-x-[6.75rem] overflow-y-auto overscroll-contain scroll-py-12 [mask-image:linear-gradient(to_bottom,transparent,rgb(0_0_0/0.35)_1.5rem,black_4rem,black_calc(100%-2rem),transparent)]`}
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-8 pt-8 pb-12 min-h-full flex flex-col justify-center">
          {failed ? (
            <p className="py-16 text-center text-sm text-sand-200/70">
              {t(lang, "This couldn't be loaded right now.")}
            </p>
          ) : !pages ? (
            <div className="space-y-4" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-xl bg-white/10" />
              ))}
            </div>
          ) : (
            pages.map((b) => (
              <section key={b.page} data-page={b.page} aria-label={`${word("page", lang)} ${b.page}`}>
                {renderPage(b.items)}
                {/* Page divider with its number, as a Mushaf page foot */}
                <div className="my-5 flex items-center gap-3 select-none" aria-hidden="true">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/45" />
                  <span className="rounded-full border border-white/25 bg-black/35 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-sand-100">
                    {b.page}
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/45" />
                </div>
              </section>
            ))
          )}
        </div>
      </div>

      {/* « Continue reading » */}
      {showContinue && target && (
        <div
          aria-hidden={continueFaded || focus || undefined}
          className={`pointer-events-none absolute inset-x-0 top-[calc(max(env(safe-area-inset-top),var(--vv-top,0px))+5.75rem)] z-10 flex justify-center px-4 transition-[opacity,visibility] duration-500 ${continueFaded || focus ? "opacity-0 invisible" : ""}`}
        >
          <div className="pointer-events-auto flex items-center rounded-full border border-amber-300/40 bg-black/45 backdrop-blur-md text-sand-50 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300">
            <button
              type="button"
              onClick={handleContinue}
              className={`flex items-center gap-2 py-1.5 pl-3.5 ${isMark ? "pr-3.5" : "pr-2"} text-xs sm:text-sm font-medium cursor-pointer hover:text-white`}
            >
              <BookmarkIcon filled className="text-amber-300" />
              <span>
                {isMark ? word("bookmark", lang) : t(lang, "Continue reading")} ·{" "}
                {targetHere
                  ? `${word("ayah", lang)} ${target.ayah}`
                  : `${surahNameIn(target.surah, lang)} ${target.surah}:${target.ayah}`}
              </span>
            </button>
            {!isMark && (
              <button
                type="button"
                onClick={() => setContinueHidden(true)}
                aria-label={t(lang, "Dismiss")}
                className="grid h-7 w-7 mr-1 place-items-center rounded-full text-sand-200 hover:text-white cursor-pointer"
              >
                <CloseIcon className="text-sm" />
              </button>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
