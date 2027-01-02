"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getSupabaseRpcClient } from "@/lib/supabase/rpc";
import { getSessionId } from "@/lib/audio/session";
import {
  QURAN_JUZ,
  QURAN_SURAHS,
  getQuranJuzByTrackId,
  isQuranTrackId,
  isSurahTrackId,
  SURAH_TRACK_ID_PREFIX,
} from "@/lib/data/quran";
import { CheckIcon, CloseIcon, CommentIcon, FavouriteIcon, ViewCountIcon, SentIcon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { ActionSheet, useIsMobile } from "@/components/ui/ActionSheet";
import { HoverTooltips } from "@/components/player/HoverTooltips";
import { surahNameIn, t, word, type UiLang } from "@/lib/uiLang";

/*
 * View count, live listeners and comments for the Surah / Juz on screen.
 *  - useQuranEngagement()   shared state (polls Supabase, posts/deletes).
 *  - EngagementOverlay      above the player: the general comments + composer
 *                           (shown while 💬 is open; outside press closes).
 *  - PlayerStatsFrame       glass frame around the player whose top strip
 *                           shows Live (left) and view count + comments (right).
 *  - PlayerLikeButton       ♥ like (with count) inside the expanded player.
 * Every number comes from Supabase (supabase/migrations/…_quran_views_comments.sql).
 */

export type QuranKind = "surah" | "juz";
export interface QuranContent {
  kind: QuranKind;
  id: number;
}

interface ViewStats {
  content: { kind: QuranKind; id: number; seconds: number; users: number; live: number };
  site: { seconds: number; users: number; live: number; top_surah: number | null; top_surah_users: number | null };
}

interface QuranComment {
  id: string;
  name: string;
  body: string;
  created_at: string;
  mine: boolean;
  /** Top-level comment this replies to (null / absent = top-level). */
  parent_id?: string | null;
  likes?: number;
  liked?: boolean;
}

type Lang = UiLang;

const NAME_KEY = "huda-comment-name";
/** Comments are one general stream for everyone (not per Surah / Juz). */
const GENERAL = { kind: "general", ref: 0 } as const;
const COMMENTS_POLL_MS = 60_000;
const STATS_POLL_MS = 120_000;
const VISIBLE_STALE_MS = 30_000;

/** What's on screen: a Surah track, or a Juz track (counted as that Juz). */
export function quranContentOf(trackId: string | null | undefined): QuranContent | null {
  if (!trackId) return null;
  if (isSurahTrackId(trackId)) {
    const n = Number(trackId.slice(SURAH_TRACK_ID_PREFIX.length));
    return n >= 1 && n <= 114 ? { kind: "surah", id: n } : null;
  }
  if (isQuranTrackId(trackId)) {
    const juz = getQuranJuzByTrackId(trackId);
    return juz ? { kind: "juz", id: juz.id } : null;
  }
  return null;
}

export const contentLabel = (c: { kind: QuranKind | "general"; id: number } | null, lang: Lang = "en") =>
  !c
    ? "—"
    : c.kind === "general"
      ? t(lang, "General")
      : c.kind === "juz"
        ? lang !== "en"
          ? `${word("juz", lang)} ${c.id}`
          : `Juz ${c.id}${QURAN_JUZ[c.id - 1] ? ` · ${QURAN_JUZ[c.id - 1].title}` : ""}`
        : lang !== "en"
          ? surahNameIn(c.id, lang)
          : QURAN_SURAHS[c.id - 1]?.name ?? `Surah ${c.id}`;

const surahName = (n: number | null | undefined, lang: Lang = "en") =>
  !n ? "—" : lang !== "en" ? surahNameIn(n, lang) : QURAN_SURAHS[n - 1]?.name ?? `Surah ${n}`;
export const compactCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n);

function formatHours(seconds: number, lang: Lang = "en"): string {
  if (seconds < 3600) return t(lang, "{n} min", { n: Math.round(seconds / 60) });
  const h = seconds / 3600;
  return t(lang, "{n} hrs", { n: h >= 100 ? Math.round(h).toLocaleString() : h.toFixed(1) });
}

interface PollingOptions {
  /** When false, no initial call, interval, or visibility refresh runs. */
  enabled?: boolean;
  /** On tab becoming visible (or back online), skip if last run is newer than this. */
  minVisibleRefreshMs?: number;
}

/** Runs `fn` now, every `ms` while the tab is visible and online, and again
 *  when a hidden tab becomes visible (if older than `minVisibleRefreshMs`). */
function usePolling(fn: () => void, ms: number, options: PollingOptions = {}) {
  const { enabled = true, minVisibleRefreshMs = 0 } = options;
  const lastRunRef = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    // Freshly enabled or new callback (e.g. Surah switch): treat as never loaded.
    lastRunRef.current = 0;
    const canPoll = () =>
      document.visibilityState === "visible" &&
      (typeof navigator === "undefined" || navigator.onLine !== false);
    const run = () => {
      lastRunRef.current = Date.now();
      fn();
    };
    const maybeRun = () => {
      if (!canPoll()) return;
      if (minVisibleRefreshMs > 0 && lastRunRef.current > 0 && Date.now() - lastRunRef.current < minVisibleRefreshMs) {
        return;
      }
      run();
    };
    if (canPoll()) run();
    const t = window.setInterval(() => {
      if (canPoll()) run();
    }, ms);
    document.addEventListener("visibilitychange", maybeRun);
    window.addEventListener("online", maybeRun);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", maybeRun);
      window.removeEventListener("online", maybeRun);
    };
  }, [fn, ms, enabled, minVisibleRefreshMs]);
}

// ── Shared state ────────────────────────────────────────────────────────────

// Module-level cache for the single general comments stream so navigating
// (e.g. /web-quran → /surah/1 on Play) keeps the last good badge/list without flashing 0.
let cachedComments: { comments: QuranComment[]; total: number } | null = null;

export function useQuranEngagement(content: QuranContent | null) {
  const kind = content?.kind ?? null;
  const ref = content?.id ?? null;
  const [comments, setComments] = useState<QuranComment[]>(() => cachedComments?.comments ?? []);
  const [commentsTotal, setCommentsTotal] = useState<number>(() => cachedComments?.total ?? 0);
  const commentsRef = useRef(comments);
  const commentsTotalRef = useRef(commentsTotal);
  commentsRef.current = comments;
  commentsTotalRef.current = commentsTotal;
  const applyComments = useCallback((nextComments: QuranComment[], nextTotal: number) => {
    cachedComments = { comments: nextComments, total: nextTotal };
    commentsRef.current = nextComments;
    commentsTotalRef.current = nextTotal;
    setComments(nextComments);
    setCommentsTotal(nextTotal);
  }, []);
  const [stats, setStats] = useState<ViewStats | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewsOpen, setViewsOpen] = useState(false);
  const [name, setNameState] = useState("");
  const [configured, setConfigured] = useState(false);
  const [likes, setLikes] = useState<{ count: number; liked: boolean } | null>(null);

  useEffect(() => {
    setConfigured(Boolean(getSupabaseRpcClient()));
    try {
      setNameState(localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setStats(null);
    setLikes(null);
  }, [kind, ref]);

  const setName = useCallback((n: string) => {
    setNameState(n);
    try {
      if (n) localStorage.setItem(NAME_KEY, n);
      else localStorage.removeItem(NAME_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const loadComments = useCallback(() => {
    const supabase = getSupabaseRpcClient();
    if (!supabase) return;
    supabase
      .rpc("get_quran_comments", { p_kind: GENERAL.kind, p_ref: GENERAL.ref, p_limit: 50, p_viewer: getSessionId() })
      .then(({ data, error }) => {
        if (error || !data || !Array.isArray(data.comments)) return;
        const nextComments = (data.comments as QuranComment[]).slice().reverse();
        const nextTotal = typeof data.total === "number" ? data.total : commentsTotalRef.current;
        applyComments(nextComments, nextTotal);
      }, () => {});
  }, [applyComments]);

  const loadStats = useCallback(() => {
    const supabase = getSupabaseRpcClient();
    if (!supabase || !kind || !ref) return setStatsFailed(true);
    supabase.rpc("get_quran_view_stats", { p_kind: kind, p_ref: ref }).then(
      ({ data, error }) => {
        if (error || !data) setStatsFailed(true);
        else {
          setStats(data as ViewStats);
          setStatsFailed(false);
        }
      },
      () => setStatsFailed(true)
    );
  }, [kind, ref]);

  const loadLikes = useCallback(() => {
    const supabase = getSupabaseRpcClient();
    if (!supabase || !kind || !ref) return;
    supabase
      .rpc("get_quran_likes", { p_viewer: getSessionId(), p_kind: kind, p_ref: ref })
      .then(({ data, error }) => {
        if (!error && data) setLikes(data as { count: number; liked: boolean });
      }, () => {});
  }, [kind, ref]);

  // Comments & View count close on any press outside them (another control
  // included). Their own panels and toggles carry data-engagement-keep.
  useEffect(() => {
    if (!composerOpen && !viewsOpen) return;
    const onDown = (ev: PointerEvent) => {
      const t = ev.target as Element | null;
      if (t?.closest?.("[data-engagement-keep]")) return;
      setComposerOpen(false);
      setViewsOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [composerOpen, viewsOpen]);

  // Load comments once on mount so the badge shows the real count before the
  // sheet is opened (no interval while closed).
  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    loadComments();
  }, [loadComments]);

  // Comments poll only while the sheet is open (loads once on open); stats and
  // likes poll every 2 min. All three respect visibility, online state, and the
  // 30 s stale threshold on tab return.
  usePolling(loadComments, COMMENTS_POLL_MS, { enabled: composerOpen, minVisibleRefreshMs: VISIBLE_STALE_MS });
  usePolling(loadStats, STATS_POLL_MS, { minVisibleRefreshMs: VISIBLE_STALE_MS });
  usePolling(loadLikes, STATS_POLL_MS, { minVisibleRefreshMs: VISIBLE_STALE_MS });

  /** Like / un-like (optimistic; reverts if the server says no). */
  const toggleLike = useCallback(async () => {
    const supabase = getSupabaseRpcClient();
    if (!supabase || !kind || !ref) return;
    let before: { count: number; liked: boolean } | null = null;
    setLikes((l) => {
      before = l;
      const cur = l ?? { count: 0, liked: false };
      return { liked: !cur.liked, count: Math.max(0, cur.count + (cur.liked ? -1 : 1)) };
    });
    try {
      const { data, error } = await supabase.rpc("toggle_quran_like", {
        p_viewer: getSessionId(),
        p_kind: kind,
        p_ref: ref,
      });
      if (error || !data?.ok) setLikes(before);
      else setLikes({ count: data.count, liked: data.liked });
    } catch {
      setLikes(before);
    }
  }, [kind, ref]);

  /** Returns an error message, "held" (saved, shows after review), or null on success. */
  const post = useCallback(
    async (body: string, parentId?: string | null): Promise<"rate" | "duplicate" | "failed" | "held" | null> => {
      const supabase = getSupabaseRpcClient();
      if (!supabase) return "failed";
      try {
        const { data, error } = await supabase.rpc("add_quran_comment", {
          p_viewer: getSessionId(),
          p_kind: GENERAL.kind,
          p_ref: GENERAL.ref,
          p_name: name,
          p_body: body,
          // Only sent for replies, so posting works before the replies migration.
          ...(parentId ? { p_parent: parentId } : {}),
        });
        if (error || !data?.ok) {
          if (data?.error === "rate_limited") return "rate";
          return data?.error === "duplicate" ? "duplicate" : "failed";
        }
        // A comment with a link is saved hidden until an admin approves it.
        if (data.held) return "held";
        applyComments([...commentsRef.current, data.comment as QuranComment], commentsTotalRef.current + 1);
        loadComments();
        return null;
      } catch {
        return "failed";
      }
    },
    [name, loadComments, applyComments]
  );

  const remove = useCallback(async (id: string) => {
    const supabase = getSupabaseRpcClient();
    if (!supabase) return;
    const before = commentsRef.current;
    // A top-level comment takes its replies with it (the server cascades too).
    const filtered = before.filter((x) => x.id !== id && x.parent_id !== id);
    setComments(filtered);
    const { data, error } = await supabase.rpc("delete_quran_comment", { p_viewer: getSessionId(), p_id: id });
    if (error || data !== true) setComments(before);
    else {
      applyComments(
        commentsRef.current.filter((x) => x.id !== id && x.parent_id !== id),
        Math.max(0, commentsTotalRef.current - 1)
      );
      loadComments();
    }
  }, [loadComments, applyComments]);

  /** Like / un-like a comment (optimistic; reverts if the server says no). */
  const toggleCommentLike = useCallback(async (id: string) => {
    const supabase = getSupabaseRpcClient();
    if (!supabase) return;
    let before: QuranComment | undefined;
    const patch = (fn: (c: QuranComment) => QuranComment) =>
      setComments((list) => list.map((c) => (c.id === id ? fn(c) : c)));
    patch((c) => {
      before = c;
      const liked = Boolean(c.liked);
      return { ...c, liked: !liked, likes: Math.max(0, (c.likes ?? 0) + (liked ? -1 : 1)) };
    });
    const revert = () => before && patch(() => before as QuranComment);
    try {
      const { data, error } = await supabase.rpc("toggle_quran_comment_like", { p_viewer: getSessionId(), p_id: id });
      if (error || !data?.ok) revert();
      else {
        const next = commentsRef.current.map((c) => (c.id === id ? { ...c, liked: data.liked, likes: data.count } : c));
        applyComments(next, commentsTotalRef.current);
        loadComments();
      }
    } catch {
      revert();
    }
  }, [loadComments, applyComments]);

  return {
    content,
    configured,
    comments,
    commentsTotal,
    stats,
    statsFailed,
    composerOpen,
    setComposerOpen,
    viewsOpen,
    setViewsOpen,
    name,
    setName,
    post,
    remove,
    toggleCommentLike,
    likes,
    toggleLike,
  };
}

export type QuranEngagement = ReturnType<typeof useQuranEngagement>;

// ── Icons ───────────────────────────────────────────────────────────────────


const SendIcon = ({ className }: { className?: string }) => (
  <SentIcon className={className} />
);

const LiveDot = ({ on }: { on: boolean }) => (
  <span
    className={cn(
      "h-3 w-3 shrink-0 rounded-full",
      on ? "bg-red-500 animate-pulse [animation-iteration-count:3] shadow-[0_0_6px_rgba(239,68,68,0.9)]" : "bg-sand-300/50"
    )}
  />
);

// ── In-player view count (replaces the old ♥ button) ────────────────────────

/** ♥ in the expanded player (replaced the in-player view count). The count
 *  shows once somebody has liked this Surah / Juz. */
export function PlayerLikeButton({ e, lang = "en" }: { e: QuranEngagement; lang?: Lang }) {
  if (!e.content) return null;
  const liked = Boolean(e.likes?.liked);
  const count = e.likes?.count ?? 0;
  const tip = liked ? t(lang, "Unlike") : t(lang, "Like");
  return (
    <button
      type="button"
      onClick={() => void e.toggleLike()}
      disabled={!e.configured}
      aria-pressed={liked}
      aria-label={count > 0 ? `${tip} · ${count}` : tip}
      data-tooltip={tip}
      className={cn(
        "tap-44 flex h-9 min-w-9 items-center justify-center gap-1 rounded-full bg-black/40 border border-white/10 text-[11px] font-bold tabular-nums transition-all cursor-pointer hover:bg-black/60 active:scale-90 disabled:cursor-default disabled:active:scale-100",
        count > 0 && "px-2.5",
        liked ? "text-emerald-400" : "text-sand-200/80 hover:text-emerald-300"
      )}
    >
      <FavouriteIcon filled={liked} className="text-xs sm:text-sm" />
      {count > 0 && <span>{compactCount(count)}</span>}
    </button>
  );
}

// ── Above the player ────────────────────────────────────────────────────────

/**
 * Live geometry of the player card (the container's first child): its width
 * and the left/right insets of the visible view's content (cover / first
 * button … last button), so the stats strip lines up with them. Follows the
 * card resizing and the compact ⇄ expanded switch.
 */
function usePlayerGeometry(container: RefObject<HTMLElement | null> | undefined) {
  const [geo, setGeo] = useState<{ width: number; left: number; right: number; radius: number } | null>(null);
  useEffect(() => {
    const wrap = container?.current;
    if (!wrap || typeof ResizeObserver === "undefined") return;
    let card: Element | null = null;
    const measure = () => {
      if (!card) return setGeo(null);
      const c = card.getBoundingClientRect();
      if (c.width <= 0) return setGeo(null);
      // The visible view is the one that isn't `inert` (the player hides the
      // other with it; it once used aria-hidden, and this still looked for
      // that, so the strip fell back to 8px edges).
      const view = ([...card.children] as HTMLElement[]).find((v) => !v.inert && v.getAttribute("aria-hidden") !== "true");
      let left = 0;
      let right = 0;
      if (view) {
        // Layout sizes, not rects: the views are centred in the card, and a
        // rect would include the transform mid-crossfade (a transient value
        // that nothing re-measured, leaving the strip padded ~190px).
        const cs = getComputedStyle(view);
        const side = Math.max(0, (card.clientWidth - view.offsetWidth) / 2);
        left = side + parseFloat(cs.paddingLeft);
        right = side + parseFloat(cs.paddingRight);
      }
      // The compact pill is rounder than the full card; the frame's bottom
      // corners follow it so the two outlines never split into a double line.
      const radius = parseFloat(getComputedStyle(card).borderBottomLeftRadius) || 0;
      const next = { width: Math.round(c.width), left: Math.round(left), right: Math.round(right), radius };
      setGeo((g) => (g && g.width === next.width && g.left === next.left && g.right === next.right && g.radius === next.radius ? g : next));
    };
    const ro = new ResizeObserver(measure);
    const sync = () => {
      const el = wrap.firstElementChild;
      if (el !== card) {
        if (card) ro.unobserve(card);
        card = el;
        if (el) ro.observe(el);
      }
      measure();
    };
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(wrap, { childList: true, subtree: true, attributes: true, attributeFilter: ["inert", "aria-hidden", "class", "style"] });
    // The shell animates its size after a switch; re-measure once it settles.
    wrap.addEventListener("transitionend", measure);
    return () => {
      ro.disconnect();
      mo.disconnect();
      wrap.removeEventListener("transitionend", measure);
    };
  }, [container]);
  return geo;
}

/**
 * How compact a strip must be to fit its width: 0 = full; each level up drops
 * something (the caller decides what). Steps up while the content overflows,
 * and back down once the strip is as wide as the level below needed — the
 * width it overflowed at — so it never flickers between two levels.
 */
function useFitLevel(el: HTMLElement | null, max: number, padFor: (level: number) => number) {
  const padRef = useRef(padFor);
  padRef.current = padFor;
  const pad = padFor(0);
  const [level, setLevel] = useState(0);
  const levelRef = useRef(0);
  // What each step took away (the "Live" word, the Live button…): widths
  // the row would need back to step down. Only the difference is kept, not
  // a total — a total measured while the row was briefly wider (loading)
  // kept Live hidden on a strip with room for it (397px vs 393px).
  const freed = useRef<number[]>([]);
  const stepFrom = useRef<{ level: number; last: number } | null>(null);
  // The element itself (not a ref), so a strip that is swapped for a new
  // node is watched again.
  useLayoutEffect(() => {
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const l = levelRef.current;
      if (el.clientWidth <= 0) return;
      // What the items need (widths + gaps), against the room inside the
      // padding: a flex row's end padding isn't in scrollWidth, so items
      // running into it went unseen (the comment count past the ^ button).
      const cs = getComputedStyle(el);
      const items = ([...el.children] as HTMLElement[]).filter((c) => c.offsetWidth > 0 && getComputedStyle(c).position !== "absolute");
      const used = items.reduce((w, c) => w + c.offsetWidth, 0) + (parseFloat(cs.columnGap) || 0) * Math.max(0, items.length - 1);
      // Just stepped up: note what that step freed — in the last group only
      // (the one the levels thin out), so the other group changing at the
      // same moment (icons arriving while the page loads) can't inflate it.
      const last = items[items.length - 1]?.offsetWidth ?? 0;
      const from = stepFrom.current;
      if (from && from.level === l - 1) freed.current[l - 1] = Math.max(0, from.last - last);
      stepFrom.current = null;
      // The level's own padding, not the computed one (it eases over 500ms).
      const room = (lv: number) => el.clientWidth - padRef.current(lv);
      let next = l;
      if (used > room(l) + 1 && l < max) {
        stepFrom.current = { level: l, last };
        next = l + 1;
      } else if (l > 0 && freed.current[l - 1] != null && used + freed.current[l - 1] <= room(l - 1)) {
        next = l - 1;
      }
      if (next !== l) {
        levelRef.current = next;
        setLevel(next);
      }
    };
    // The strip's own width, and its groups' (a button coming or going, a
    // count growing).
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    measure();
    return () => ro.disconnect();
  }, [el, max, level, pad]);
  return level;
}

function Metric({ label, value, live, lang = "en" }: { label: string; value: string; live?: boolean; lang?: Lang }) {
  return (
    <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-lg font-semibold text-white tabular-nums">
        {live && <LiveDot on />}
        {value}
      </div>
      <div className={"text-[11px] text-sand-200/70"}>{label}</div>
    </div>
  );
}

/** Latin and Tamil initials → the Arabic letter with the closest sound. */
const ARABIC_INITIAL: Record<string, string> = {
  a: "ا", b: "ب", c: "ك", d: "د", e: "ا", f: "ف", g: "غ", h: "ه", i: "ا", j: "ج", k: "ك", l: "ل", m: "م",
  n: "ن", o: "ا", p: "ب", q: "ق", r: "ر", s: "س", t: "ت", u: "ا", v: "ف", w: "و", x: "ك", y: "ي", z: "ز",
  அ: "ا", ஆ: "ا", இ: "ا", ஈ: "ا", உ: "ا", ஊ: "ا", எ: "ا", ஏ: "ا", ஐ: "ا", ஒ: "ا", ஓ: "ا", ஔ: "ا",
  க: "ك", ங: "ن", ச: "س", ஞ: "ن", ட: "ت", ண: "ن", த: "ت", ந: "ن", ப: "ب", ம: "م", ய: "ي", ர: "ر",
  ல: "ل", வ: "و", ழ: "ل", ள: "ل", ற: "ر", ன: "ن", ஜ: "ج", ஷ: "ش", ஸ: "س", ஹ: "ه",
};
const ARABIC_LETTERS = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";

function nameHash(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return h;
}

/** Avatar letter: the name's own Arabic initial, else its mapped sound. */
function arabicInitial(name: string): string {
  const first = [...name.trim()][0] ?? "";
  if (/[\u0621-\u064A]/.test(first)) return first;
  return ARABIC_INITIAL[first.toLowerCase()] ?? ARABIC_LETTERS[nameHash(name) % ARABIC_LETTERS.length];
}

/** Ink box of a letter in the avatar font, measured once per letter. */
const inkCache = new Map<string, { x: number; y: number }>();
const AVATAR_BOX = 100; // SVG units
const AVATAR_FONT = 56; // SVG units (≈ 18px in the 32px avatar)

/**
 * Where to put the glyph origin so its ink (not its line box) is centred.
 * Arabic letters sit very differently on the baseline (غ rises, س and ي
 * drop), so CSS centring leaves each one off by a different amount.
 */
function inkOrigin(letter: string, font: string): { x: number; y: number } | null {
  const key = `${font}|${letter}`;
  const hit = inkCache.get(key);
  if (hit) return hit;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return null;
  ctx.font = font;
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText(letter);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  if (!(w > 0 && h > 0)) return null;
  const c = AVATAR_BOX / 2;
  const o = {
    x: c - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
    y: c + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
  };
  inkCache.set(key, o);
  return o;
}

/** Round "profile picture": Arabic initial on a colour picked from the name. */
function CommentAvatar({ name, small = false }: { name: string; small?: boolean }) {
  const hue = nameHash(name.trim().toLowerCase()) % 360;
  const initial = arabicInitial(name);
  // Isolated ه is a tiny loop; its joined form هـ reads at avatar size.
  const letter = initial === "ه" ? "هـ" : initial;
  const ref = useRef<HTMLSpanElement>(null);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const cs = getComputedStyle(el);
      setOrigin(inkOrigin(letter, `${cs.fontWeight} ${AVATAR_FONT}px ${cs.fontFamily}`));
    };
    measure();
    // Re-measure once the Arabic web font has loaded (metrics change).
    document.fonts?.ready.then(() => {
      if (!cancelled) {
        inkCache.clear();
        measure();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [letter]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      lang="ar"
      className={cn(
        "block shrink-0 overflow-hidden rounded-full border border-white/15 font-arabic font-bold text-white shadow-[0_2px_8px_rgba(0,0,0,0.4)]",
        small ? "h-6 w-6" : "h-8 w-8"
      )}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 55% 42%), hsl(${(hue + 40) % 360} 60% 28%))` }}
    >
      <svg viewBox={`0 0 ${AVATAR_BOX} ${AVATAR_BOX}`} className="h-full w-full">
        {origin ? (
          <text x={origin.x} y={origin.y} fontSize={AVATAR_FONT} fill="currentColor" direction="ltr">
            {letter}
          </text>
        ) : (
          // Before measuring (first paint): approximate centring.
          <text x="50%" y="50%" fontSize={AVATAR_FONT} fill="currentColor" textAnchor="middle" dominantBaseline="central">
            {letter}
          </text>
        )}
      </svg>
    </span>
  );
}

function CommentBubble({
  c,
  lang,
  onDelete,
  onLike,
  onReply,
  isReply = false,
}: {
  c: QuranComment;
  lang: Lang;
  onDelete: (id: string) => void;
  onLike: (id: string) => void;
  onReply: (c: QuranComment) => void;
  isReply?: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!confirm) return;
    const t = window.setTimeout(() => setConfirm(false), 3000);
    return () => window.clearTimeout(t);
  }, [confirm]);
  const likes = c.likes ?? 0;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -12 }}
      className={cn("flex max-w-full items-start gap-2", isReply && "ml-10")}
    >
      <CommentAvatar name={c.name} small={isReply} />
      <div className="flex min-w-0 flex-col items-start">
      {/* Same bubble for everyone (min-h = avatar height, so a one-line
          comment lines up with it); delete lives in the action row. */}
      <div className="flex min-h-8 max-w-full items-center rounded-2xl bg-black/35 backdrop-blur-[8px] px-3 py-1.5 text-xs leading-snug shadow-[0_4px_14px_rgba(0,0,0,0.35)]">
        <p className="min-w-0 break-words text-sand-50">
          <span className="mr-1.5 font-bold text-emerald-300">{c.name}</span>
          {c.body}
        </p>
      </div>
      {/* ♥ like · Reply */}
      <div className="mt-0.5 flex items-center gap-3 pl-3 text-[11px] font-semibold text-sand-200/60">
        <button
          type="button"
          onClick={() => onLike(c.id)}
          aria-pressed={Boolean(c.liked)}
          aria-label={`${c.liked ? t(lang, "Unlike") : t(lang, "Like")}${likes ? `: ${likes}` : ""}`}
          className={cn(
            "flex items-center gap-1 py-0.5 transition-colors active:scale-90",
            c.liked ? "text-emerald-400" : "hover:text-white"
          )}
        >
          <FavouriteIcon filled={Boolean(c.liked)} className="text-[11px]" />
          {likes > 0 && <span className="tabular-nums">{compactCount(likes)}</span>}
        </button>
        <button
          type="button"
          onClick={() => onReply(c)}
          className={"py-0.5 hover:text-white"}
        >
          {t(lang, "Reply")}
        </button>
        {/* Own comments: Delete → Delete? (confirm within 3 s) */}
        {c.mine &&
          (confirm ? (
            <button
              type="button"
              onClick={() => onDelete(c.id)}
              className={"rounded-full bg-red-500/80 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-red-500"}
            >
              {t(lang, "Delete?")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirm(true)}
              aria-label={t(lang, "Delete my comment")}
              className={"py-0.5 hover:text-red-300"}
            >
              {t(lang, "Delete")}
            </button>
          ))}
      </div>
      </div>
    </motion.li>
  );
}

/** Comments: a bottom action sheet at every screen size (list + composer). */
export function EngagementOverlay({ e, lang = "en" }: { e: QuranEngagement; lang?: Lang }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { composerOpen, setComposerOpen, viewsOpen, setViewsOpen, name, setName } = e;
  // Replying to this comment (its name is shown above the box).
  const [replyTo, setReplyTo] = useState<QuranComment | null>(null);
  // Just saved the name: greet them and point at the comment step.
  const [justNamed, setJustNamed] = useState(false);

  // Threads: top-level comments oldest → newest, each followed by its replies.
  const tops = e.comments.filter((c) => !c.parent_id);
  const repliesOf = (id: string) => e.comments.filter((c) => c.parent_id === id);

  // Stick to the newest top-level comment (a reply lands in its thread instead).
  useLayoutEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [tops.length, composerOpen]);

  useEffect(() => {
    if (!composerOpen) {
      setReplyTo(null);
      setJustNamed(false);
    }
  }, [composerOpen]);

  const startReply = (c: QuranComment) => {
    setReplyTo(c);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (composerOpen) inputRef.current?.focus();
    else setMessage(null);
  }, [composerOpen, name]);

  useEffect(() => {
    if (!composerOpen && !viewsOpen) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setComposerOpen(false);
        setViewsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [composerOpen, viewsOpen, setComposerOpen, setViewsOpen]);

  if (!e.content) return null;

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    if (!name) {
      // First message sets the display name.
      setName(value.slice(0, 40));
      setJustNamed(true);
      setText("");
      return;
    }
    setBusy(true);
    setMessage(null);
    const err = await e.post(value, replyTo?.id);
    setBusy(false);
    if (err === "held") {
      setMessage(t(lang, "Thanks — comments with a link show after review."));
      setText("");
      setReplyTo(null);
    } else if (err === "duplicate") setMessage(t(lang, "You've already posted this."));
    else if (err) setMessage(err === "rate" ? t(lang, "Please wait a moment.") : t(lang, "Couldn't post. Try again."));
    else {
      setText("");
      setReplyTo(null);
      setJustNamed(false);
    }
  };

  const bubble = (c: QuranComment, isReply = false) => (
    <CommentBubble
      key={c.id}
      c={c}
      lang={lang}
      isReply={isReply}
      onDelete={e.remove}
      onLike={e.toggleCommentLike}
      onReply={startReply}
    />
  );
  const commentItems = (
    <AnimatePresence initial={false}>
      {tops.flatMap((c) => [bubble(c), ...repliesOf(c.id).map((r) => bubble(r, true))])}
    </AnimatePresence>
  );
  const composer = (
    <form
      data-engagement-keep
      onSubmit={submit}
      className="pointer-events-auto flex h-12 w-full min-w-0 shrink-0 items-center gap-2 rounded-full bg-[#1a1a1a]/90 backdrop-blur-[10px] border border-white/10 pl-4 pr-1.5 shadow-lg"
    >
      {name && (
        <button
          type="button"
          onClick={() => {
            setName("");
            setJustNamed(false);
          }}
          title={t(lang, "Change name")}
          className="max-w-[28%] shrink-0 truncate text-xs font-bold text-emerald-300 hover:underline"
        >
          {name}
        </button>
      )}
      <input
        ref={inputRef}
        value={text}
        onChange={(ev) => setText(ev.target.value)}
        maxLength={name ? 500 : 40}
        disabled={!e.configured}
        placeholder={
          !e.configured
            ? t(lang, "Not available right now.")
            : !name
              ? t(lang, "Your name first…")
              : replyTo
                ? `${t(lang, "Reply to")} ${replyTo.name}…`
                : justNamed
                  ? t(lang, "Hi {name} — now write your comment…", { name })
                  : t(lang, "Say something…")
        }
        aria-label={name ? t(lang, "Say something…") : t(lang, "Your name first…")}
        className="min-w-0 flex-1 bg-transparent text-base sm:text-sm text-white placeholder:text-sand-200/45 focus:outline-none"
      />
      <button
        type="submit"
        disabled={busy || !text.trim() || !e.configured}
        aria-label={name ? t(lang, "Send") : t(lang, "Save name")}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20 text-white transition-colors hover:bg-white/30 disabled:opacity-40"
      >
        {name ? <SendIcon className="text-base" /> : <CheckIcon className="text-base" />}
      </button>
    </form>
  );
  const errorLine = message && composerOpen && (
    <p className="mt-1 pl-4 text-xs text-amber-300" role="alert">{message}</p>
  );

  return (
    <ActionSheet
      open={composerOpen}
      onClose={() => setComposerOpen(false)}
      label={t(lang, "Comments")}
      keepAttr="data-engagement-keep"
      className="h-[70dvh]"
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Header: "Comments (17)" · close (same button as the reciter sheet) */}
        <div className="flex shrink-0 items-center justify-between gap-3 px-1 pb-2">
          <h2 className={"text-base font-bold text-white"}>
            {t(lang, "Comments")} <span className="tabular-nums">({e.commentsTotal})</span>
          </h2>
          <button
            type="button"
            onClick={() => setComposerOpen(false)}
            aria-label={t(lang, "Close comments")}
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-sand-300 hover:text-white hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
          >
            <CloseIcon className="text-sm" />
          </button>
        </div>
        <ul
          ref={listRef}
          aria-label={t(lang, "Comments")}
          // Soft fade under the header and above the box instead of a hard cut;
          // the padding keeps the first / last comment clear of the fade.
          className="no-scrollbar -mx-1 flex min-h-0 flex-1 flex-col items-start gap-1.5 overflow-y-auto overscroll-contain px-1 pt-5 pb-5 [mask-image:linear-gradient(to_bottom,transparent,black_28px,black_calc(100%-24px),transparent)]"
        >
          {e.comments.length > 0 ? (
            commentItems
          ) : (
            <li className="m-auto text-sm text-sand-200/50">…</li>
          )}
        </ul>
        {replyTo && (
          <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2 px-3 text-xs text-sand-200/70">
            <span className={"min-w-0 truncate"}>
              {t(lang, "Replying to")} <span className="font-bold text-emerald-300">{replyTo.name}</span>
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              aria-label={t(lang, "Cancel reply")}
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-white/10 hover:text-white"
            >
              <CloseIcon className="text-[11px]" />
            </button>
          </div>
        )}
        {composer}
        {errorLine}
        <div data-tail-spacer="" />
      </div>
    </ActionSheet>
  );
}

/**
 * Glass frame around the player: a top strip with Live (left) and Overall
 * view count (right), lined up with the player's content edges; the player
 * card sits inside, sharing the frame's sides and bottom.
 */
/** Top and bottom strips of the player frame share one height. */
const STRIP_H = "h-8 sm:h-9";

export function PlayerStatsFrame({
  e,
  lang = "en",
  playerRef,
  leading,
  footerRef,
  footerOpen = false,
  children,
}: {
  e: QuranEngagement;
  lang?: Lang;
  /** The player container passed as children's ref — measured for alignment. */
  playerRef: RefObject<HTMLElement | null>;
  /** Control at the strip's left edge (the image/video toggle). */
  leading?: React.ReactNode;
  /** Bottom strip (same look as the top one); the player portals into it. */
  footerRef?: (el: HTMLDivElement | null) => void;
  /** Show the bottom strip (compact player). */
  footerOpen?: boolean;
  children: React.ReactNode;
}) {
  const geo = usePlayerGeometry(playerRef);
  const { stats, viewsOpen, setViewsOpen, composerOpen, setComposerOpen } = e;
  // Not a Quran track: no strip, no frame. The element tree stays the same
  // either way so the player never remounts.
  const show = Boolean(e.content);
  const withFooter = show && footerOpen;
  // Folded strip: keep its Ayat buttons out of the tab order (React 18 has no
  // `inert` prop, so set it on the node like the player's hidden view).
  const footerWrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (footerWrapRef.current) footerWrapRef.current.inert = !withFooter;
  }, [withFooter]);
  // The strips line up with the player's first / last button (the card's
  // corners are no longer a full pill, so no extra room is needed for them).
  // With the bottom strip the card floats inside the frame, inset by CARD_INSET.
  const CARD_INSET = 10;
  const inset = withFooter ? CARD_INSET : 0;
  // The row's edges (owner, 2026-11-23): ♡ and the comment count sit 22px in
  // from the frame on every device and in both player sizes — the 5 icons
  // hug the left, the 3 the right, and a wider card only widens the gap
  // between them. (Measured from the frame's outer edge: its 1px border is
  // outside the padding. ♡'s button has 6px of room round its icon.)
  const EDGE = 22 - 1;
  const stripInsets = { paddingLeft: EDGE - 6, paddingRight: EDGE };
  // Narrow frame (compact player on a small screen): the top strip sheds, in
  // turn, the "Live" word and wide gaps, then the Live button (its count is in
  // the views details too), then the extra edge room — never overflows.
  const topStripRef = useRef<HTMLDivElement | null>(null);
  const [stripEl, setStripEl] = useState<HTMLDivElement | null>(null);
  const stripRef = useCallback((node: HTMLDivElement | null) => {
    topStripRef.current = node;
    setStripEl(node);
  }, []);
  const fullPad = stripInsets.paddingLeft + stripInsets.paddingRight;
  const fit = useFitLevel(stripEl, 3, (l) => (l >= 3 && !withFooter ? 16 + 2 * inset : fullPad));
  const topInsets = fit >= 3 && !withFooter ? { paddingLeft: 8 + inset, paddingRight: 8 + inset } : stripInsets;

  const toggleViews = () => {
    setViewsOpen((v) => !v);
    setComposerOpen(false);
  };
  // Popover on larger screens, bottom action sheet on phones.
  const isMobile = useIsMobile();
  const viewsBody = (
    <>
    <div className="mb-3 flex items-center justify-between">
      <h3 className={"text-sm font-bold text-white"}>{t(lang, "View count")}</h3>
      <button
        type="button"
        onClick={() => setViewsOpen(false)}
        className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-sand-200 hover:bg-white/20 hover:text-white"
        aria-label={t(lang, "Close")}
      >
        <CloseIcon className="text-sm" />
      </button>
    </div>
    {stats ? (
      <div className="space-y-3">
        <div>
          <p className={"mb-2 text-[11px] font-bold uppercase tracking-widest text-emerald-400"}>{contentLabel(e.content, lang)}</p>
          <div className="grid grid-cols-3 gap-2">
            <Metric lang={lang} label={t(lang, "Listeners")} value={compactCount(stats.content.users)} />
            <Metric lang={lang} label={t(lang, "Listening now")} value={compactCount(stats.content.live)} live />
            <Metric lang={lang} label={t(lang, "Listening time")} value={formatHours(stats.content.seconds, lang)} />
          </div>
        </div>
        <div>
          <p className={"mb-2 text-[11px] font-bold uppercase tracking-widest text-emerald-400"}>{t(lang, "All Surahs & Juz")}</p>
          <div className="grid grid-cols-3 gap-2">
            <Metric lang={lang} label={t(lang, "Listeners")} value={compactCount(stats.site.users)} />
            <Metric lang={lang} label={t(lang, "Listening now")} value={compactCount(stats.site.live)} live />
            <Metric lang={lang} label={t(lang, "Listening time")} value={formatHours(stats.site.seconds, lang)} />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-amber-300/10 border border-amber-300/25 px-3 py-2.5">
          <div>
            <div className={"text-[11px] text-amber-200/80"}>{t(lang, "Most listened Surah")}</div>
            <div className={"text-sm font-semibold text-white"}>{surahName(stats.site.top_surah, lang)}</div>
          </div>
          {stats.site.top_surah_users != null && (
            <div className={"text-right text-xs text-sand-200/80 tabular-nums"}>
              {compactCount(stats.site.top_surah_users)} {t(lang, "Listeners").toLowerCase()}
            </div>
          )}
        </div>
      </div>
    ) : (
      <p className="text-sm text-sand-200/70">{e.statsFailed ? t(lang, "Not available right now.") : "…"}</p>
    )}
    </>
  );
  const stat =
    "tap-44 flex items-center gap-1.5 max-[419px]:gap-1 rounded-md text-[11px] sm:text-xs font-medium text-white tabular-nums transition-opacity hover:opacity-80 active:opacity-60";

  return (
    <div data-player-frame className="relative max-w-full">
      {/* View count details — outside the frame: a backdrop-filter inside another
          backdrop-filter can't blur what lies behind the outer one. */}
      <AnimatePresence>
        {viewsOpen && !isMobile && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            data-engagement-keep
            aria-label={t(lang, "View count")}
            className="pointer-events-auto absolute bottom-full right-0 z-20 mb-2 max-h-[60vh] w-full max-w-[380px] overflow-y-auto rounded-[28px] sm:rounded-[32px] bg-black/[0.08] backdrop-blur-[6px] border border-white/15 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
          >
            {viewsBody}
          </motion.div>
        )}
      </AnimatePresence>
      {/* Phones: the same details as a bottom action sheet */}
      <ActionSheet open={viewsOpen && isMobile} onClose={() => setViewsOpen(false)} label={t(lang, "View count")} keepAttr="data-engagement-keep">
        <div className="overflow-y-auto">{viewsBody}</div>
      </ActionSheet>
    <div
      data-player-frame={show || undefined}
      data-footer={withFooter || undefined}
      className={cn(
        "pointer-events-auto relative flex max-w-full flex-col transition-[border-radius] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
        show &&
          "rounded-[28px] border border-white/15 bg-black/[0.08] backdrop-blur-[6px] shadow-[0_20px_50px_rgba(0,0,0,0.6)]",
        // Phone landscape: the strips are gone, so the player card is the only box.
        show && "phoneland:!border-0 phoneland:!bg-transparent phoneland:!shadow-none phoneland:!backdrop-blur-none",
        // Compact player (bottom strip open): phone-sized corners at every size.
        show && !withFooter && "sm:rounded-[40px]"
      )}
      // No bottom strip: the card is the frame's bottom edge, so the corners
      // follow it. With the strip, the frame keeps its own rounded corners.
      style={show && geo && !withFooter ? { borderBottomLeftRadius: geo.radius, borderBottomRightRadius: geo.radius } : undefined}
    >
      <div
        className={cn("relative w-0 min-w-full items-center justify-between gap-3 max-[419px]:gap-2 transition-[padding] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none", STRIP_H, show ? "flex" : "hidden", "phoneland:!hidden")}
        style={topInsets}
        ref={stripRef}
      >
        <HoverTooltips container={topStripRef} />
        {leading ?? <span />}
        <div data-tour="community" className={cn("flex shrink-0 items-center", fit >= 1 ? "gap-2.5 max-[419px]:gap-2" : "gap-3 sm:gap-4")}>
          {fit < 2 && (
          <button
            type="button"
            data-engagement-keep
            onClick={toggleViews}
            // The name starts with what the button shows (WCAG 2.5.3 label in name).
            aria-label={`${fit < 1 ? `${t(lang, "Live")} ` : ""}${stats ? compactCount(stats.content.live) : "–"}, ${t(lang, "Listening now")}`}
            data-tooltip={t(lang, "Listening now")}
            className={stat}
          >
            <LiveDot on={Boolean(stats && stats.content.live > 0)} />
            {/* The space keeps "Live 0" two words in the text the name must contain. */}
            {fit < 1 && <span>{t(lang, "Live")}</span>}{fit < 1 && " "}
            <span>{stats ? compactCount(stats.content.live) : "–"}</span>
          </button>
          )}
          <button
            type="button"
            data-engagement-keep
            onClick={toggleViews}
            aria-expanded={viewsOpen}
            aria-label={`${stats ? compactCount(stats.content.users) : "–"}, ${t(lang, "Overall view count")}`}
            data-tooltip={t(lang, "View count")}
            className={cn(stat, viewsOpen && "text-emerald-300")}
          >
            <ViewCountIcon className="text-xs sm:text-sm" />
            <span>{stats ? compactCount(stats.content.users) : "–"}</span>
          </button>
          {/* Comments (moved here from the header): opens the comment box */}
          <button
            type="button"
            data-engagement-keep
            onClick={() => {
              setComposerOpen((o) => !o);
              setViewsOpen(false);
            }}
            aria-pressed={composerOpen}
            aria-label={`${e.commentsTotal > 99 ? "99+" : e.commentsTotal}, ${t(lang, "Comments")}`}
            data-tooltip={t(lang, "Comments")}
            className={cn(stat, composerOpen && "text-emerald-300")}
          >
            <CommentIcon className="text-xs sm:text-sm" />
            <span>{e.commentsTotal > 99 ? "99+" : e.commentsTotal}</span>
          </button>
        </div>
      </div>
      {/* The card overlaps the frame's border so sides/bottom read as one line;
          with the bottom strip open it eases inward by CARD_INSET. */}
      <div
        data-card-wrap
        className={cn(show && "-mx-px", show && !withFooter && "-mb-px", "transition-[padding] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none")}
        style={{ paddingLeft: inset, paddingRight: inset }}
      >
        {children}
      </div>
      {/* Bottom strip: Surah / Juz name + Ayat steps, portalled in by the player.
          Always mounted; it grows open (0fr → 1fr) in step with the player
          shrinking to its pill, and folds away when the player expands. */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          show ? "" : "hidden",
          withFooter ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
          // Phone landscape: the player is a side rail of play / prev / next only.
          "phoneland:!hidden"
        )}
        aria-hidden={!withFooter}
        data-footer-wrap
        ref={footerWrapRef}
      >
        <div className="min-h-0 overflow-hidden">
          {/* w-0 min-w-full: the strip takes the card's width and never widens
              the frame (a long Tamil title truncates instead), so the player is
              the same width in every language. */}
          <div ref={footerRef} className={cn("relative flex w-0 min-w-full items-center", STRIP_H)} style={stripInsets} />
        </div>
      </div>
    </div>
    </div>
  );
}
