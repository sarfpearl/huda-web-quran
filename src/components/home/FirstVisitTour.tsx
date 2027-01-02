"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { useUiLang, isRtl } from "@/lib/uiLang";
import { tourT } from "@/lib/i18n/tour";
import { afterSplash, afterStage, endTourInvite, finishStage } from "@/lib/onboarding";
import { useDialogFocus } from "@/lib/useDialogFocus";
import {
  OPEN_TOUR_EVENT,
  TIP_STEPS,
  TOUR_INTRO_NOTE,
  TOUR_STATE_EVENT,
  TOUR_EXPAND_PLAYER_EVENT,
  TOUR_DONE_KEY,
  TOUR_STEPS,
  TOUR_TIP_EVENT,
  TRY_PROMPT,
  TRY_PROMPT_LABEL,
  NO_TRY_LINES,
  TEXT_ONLY_BACK,
  TEXT_ONLY_HIDDEN,
  type TourStep,
} from "@/lib/tour/steps";
import { beginTourSession, endTourSession, endTourStep, isTourActive, isTourPlay } from "@/lib/tour/session";
import { blockerRects, placeCard, sheetTopFor, type Box } from "@/lib/tour/holes";
import { keepSteps, restartsOnClose } from "@/lib/tour/order";
import { cardStays, expectedPanel, rememberPanel } from "@/lib/tour/panels";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";
import { isTourClipOn, onTourClip, onTourClipPart, playTourClip, prepareTourClip, stopTourClip, tourClipPart, type TourClipPart } from "@/lib/tour/clip";
import { LanternArt } from "@/components/feedback/FeedbackLantern";
import { closeAllSheets, useOnlyOneSheet } from "@/lib/useOnlyOneSheet";
import { CheckIcon, CloseIcon, TouchInteractionIcon } from "@/components/ui/Icon";

/*
 * First-visit tour: once per browser, right after the onboarding prompts
 * (lib/onboarding: splash → location → install guide → tour) and before the
 * content browser slides in. The feedback lantern's fanoos (the same lantern)
 * glides from control to control, its light on each one and the rest of the
 * screen dimmed, with one short line about each (owner, 2026-11-17: no
 * thread between controls; 2026-11-28: the opening and closing cards hang on
 * a thread from a line under the greeting). Controls are visited top to
 * bottom as they sit on this screen. Skip on every step; Settings › App tour shows it again. The steps
 * are data (lib/tour/steps); a control that isn't on screen is left out.
 */

// Lets the home screen settle (pills, player) after the last prompt closes.
const START_DELAY_MS = 900;
const EDGE = 16; // from the screen's edges
const CARD_MAX = 340;
// The lantern (LanternArt): its width, and how tall it hangs from its hook.
const LANTERN_W = 34;
const LANTERN_H = 58;
const LANTERN_BOX_H = 64;
// Lantern ↔ control and lantern ↔ card.
const NEAR = 6;
// The yellow ring round the control sits this far outside it; under a
// control the lantern's hook ring sits on the ring's lowest point (owner,
// 2026-11-28: merged into the yellow ring, no thread of its own).
const HALO_PAD = 5;
// The string between the ring and the lantern (design review D5: ≥ 8 px).
const RING_STRING = 10;
const CARD_GAP = 10;
// The lantern's glide: an ease-in-out move (smootherstep — it speeds up and
// slows down gently, with no jolt at either end), 0.5–0.9 s by distance. A
// spring either ran past and came back (a push) or crept in at the end
// (slow) — owner, 2026-11-28: "ease in, ease out".
const GLIDE_MIN_S = 0.5;
const GLIDE_MAX_S = 0.9;
/** Tablet / desktop (≥ 768 px): card, lantern and ring glide together, 0.3 s. */
const WIDE_PX = 768;
const WIDE_GLIDE_S = 0.3;
/** A control that moves by no more than this (px) between two looks is
 *  followed at once, not glided to (it is moving itself). */
const FOLLOW_PX = 40;
const GLIDE_S_PER_PX = 1 / 1000;
// The lantern hangs from the hook like a pendulum: the move's speeding up
// and slowing down swings it against the move, and it swings on after,
// losing 2% a second (owner: never quickly). On top runs a steady 5° sway
// on the same beat, so it never stops — the two add up to one smooth swing
// (no nudging that made it seem to wait at each side). Its natural
// frequency² (1/s²), the steady sway (rad), the slow-down (1/s, = 2%/s),
// and the pull per px/s²; short moves get a stronger pull (up to ×2.8) so a
// hop between neighbouring buttons still swings. Same beat as the hanging
// lantern's (SWING_PERIOD_S), so both swing alike.
const SWING_W2 = (2 * Math.PI / 1.8) ** 2;
const SWING_REST = (5 * Math.PI) / 180;
const SWING_DAMP = 2 * Math.log(1 / 0.98);
const SWING_PULL = 0.0007;
/** Above this swing (rad, ≈13°) extra damping grows with the square of the excess. */
const SWING_SOFT = 0.22;
const SWING_OVER_DAMP = 600;
/** The furthest it swings (rad, ≈23°): it turns back there, never rests on it. */
const SWING_LIMIT = 0.4;
const SWING_REF_PX = 300;
// The most it leans either way (rad).
const TILT_MAX = 0.5;
// The opening / closing card: the line under the greeting, and the thread
// from it down to the lantern's hook.
const RAIL_GAP = 14;
const THREAD = 34;
// Its swing: the first push, the sway it settles to, one swing's length,
// and when it starts (as the lantern has grown at the thread's end).
const SWING_START_DEG = 14;
const SWING_REST_DEG = 5;
const SWING_PERIOD_S = 1.8;
const SWING_DELAY_MS = 1300;
/** OK on the closing card: how long the backwards opening takes before the tour closes. */
const CLOSE_MS = 3500;
// On the first card it floats down into place from this far above.
const DROP_IN_PX = 28;

const noop = () => {};
// A visitor who came by a deep link (/surah/36/3) hears the recitation first,
// no tour on arrival (owner, 2026-11-28): a small chip offers it once the
// first ayah has ended (or 15 s), on at most two visits, then never again.
const CHIP_KEY = "huda-tour-chip-offers";
const CHIP_MAX_VISITS = 2;
// An ignored chip goes by itself after this.
const CHIP_SHOW_MS = 25000;
// The crescent alone (no room for the card): its size, px.
const MINI_MOON = 40;

function chipOffers() {
  try {
    return Number(localStorage.getItem(CHIP_KEY)) || 0;
  } catch {
    return CHIP_MAX_VISITS;
  }
}
/** `?tour-invite` on a deep link: shows the invite even after the tour or
 *  its two offers (checking it on a browser that has seen them), uncounted. */
const chipForced = () => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("tour-invite");
function countChipOffer() {
  if (chipForced()) return;
  try {
    localStorage.setItem(CHIP_KEY, String(chipOffers() + 1));
  } catch {
    /* private mode */
  }
}

type Rect = { x: number; y: number; w: number; h: number; r: string };
type Point = { x: number; y: number };
/** The ring round the control, relative to the lantern's hook (ox, oy), its
 *  size, its corner radius, how much of the gold line it still is (line:
 *  1 = the opening card's line, 0 = the ring) and its opacity. */
type RingState = { ox: number; oy: number; w: number; h: number; rad: number; line: number; op: number };
const ringLerp = (a: RingState, b: RingState, s: number): RingState => ({
  ox: a.ox + (b.ox - a.ox) * s,
  oy: a.oy + (b.oy - a.oy) * s,
  w: a.w + (b.w - a.w) * s,
  h: a.h + (b.h - a.h) * s,
  rad: a.rad + (b.rad - a.rad) * s,
  line: a.line + (b.line - a.line) * s,
  op: a.op + (b.op - a.op) * s,
});
/** A control's corner radius (px) for its ring: a px value, else round. */
/** A hole in the veil: a box and its corner radii (top-left, top-right,
 *  bottom-right, bottom-left), as the panel itself draws them. */
type Hole = { x: number; y: number; w: number; h: number; rad: [number, number, number, number] };

/** The veil with rounded holes over the open panel and the ayah (evenodd:
 *  they are left out of it, with the panel's own round corners). */
function veilHole(holes: Hole[], vw: number, vh: number): string {
  // Past the right and bottom: the veil reaches under Safari's bars (globals.css).
  let d = `M0 0H${vw + 300}V${vh + 300}H0Z`;
  for (const b of holes) {
    const x1 = Math.max(0, b.x);
    const y1 = Math.max(0, b.y);
    const x2 = Math.min(vw, b.x + b.w);
    const y2 = Math.min(vh, b.y + b.h);
    if (x2 - x1 < 1 || y2 - y1 < 1) continue;
    const m = Math.min(x2 - x1, y2 - y1) / 2;
    const [tl, tr, br, bl] = b.rad.map((r) => Math.max(0, Math.min(r, m)));
    const f = (n: number) => Math.round(n * 10) / 10;
    d += `M${f(x1 + tl)} ${f(y1)}H${f(x2 - tr)}A${f(tr)} ${f(tr)} 0 0 1 ${f(x2)} ${f(y1 + tr)}V${f(y2 - br)}A${f(br)} ${f(br)} 0 0 1 ${f(x2 - br)} ${f(y2)}H${f(x1 + bl)}A${f(bl)} ${f(bl)} 0 0 1 ${f(x1)} ${f(y2 - bl)}V${f(y1 + tl)}A${f(tl)} ${f(tl)} 0 0 1 ${f(x1 + tl)} ${f(y1)}Z`;
  }
  return `path(evenodd, "${d}")`;
}

/** An element's four corner radii in px. */
function cornerRadii(el: HTMLElement): [number, number, number, number] {
  const cs = getComputedStyle(el);
  const px = (v: string) => parseFloat(v) || 0;
  return [px(cs.borderTopLeftRadius), px(cs.borderTopRightRadius), px(cs.borderBottomRightRadius), px(cs.borderBottomLeftRadius)];
}

/** A panel has finished opening: fully shown, no animation running on it
 *  (while it scales and fades in or out, its glass shows the page through:
 *  the veil stays over it till then). */
function settled(el: HTMLElement): boolean {
  if (shownOpacity(el) < 0.99) return false;
  if (el.classList.contains("huda-corner-out")) return false;
  const anims = el.getAnimations?.() ?? [];
  return !anims.some((a) => a.playState === "running");
}

/** Sheets opened in the tour start below the docked card: the bottom sheets,
 *  and on phones / tablets the browse / account sheet (useIsMobile's query). */
function sheetCapCss(top: number): string {
  const cap = `max-height: calc(100dvh - ${top}px - env(safe-area-inset-top)) !important;`;
  // A capped sheet scrolls (the reciter list scrolls its choice into view):
  // its search row scrolls with it, so the list never runs under its clear
  // glass (owner's iPhone, 2026-12-13: search over Word Sync / Audio Only).
  return `[data-action-sheet] { ${cap} }
[data-action-sheet] [data-sticky-search] { position: relative !important; }
@media (max-width: 1023px), (pointer: coarse) and (max-width: 1366px) { [data-tour-sheet~="browse"] { ${cap} } }`;
}

function ringRadius(r: string, w: number, h: number, pad: number): number {
  const v = parseFloat(r);
  const round = Math.min(w, h) / 2;
  return (r.trim().endsWith("px") && Number.isFinite(v) ? Math.min(v, round) : round) + pad;
}

function isDone() {
  try {
    return localStorage.getItem(TOUR_DONE_KEY) === "1";
  } catch {
    return false;
  }
}
function markDone() {
  try {
    localStorage.setItem(TOUR_DONE_KEY, "1");
  } catch {
    /* private mode: shown again next visit */
  }
}

/** The step's control as it is on screen, or null when it isn't shown. */
const tipKey = (name: string) => `huda-tip-${name}`;
function tipSeen(name: string) {
  try {
    return localStorage.getItem(tipKey(name)) === "1";
  } catch {
    return false;
  }
}
function markTipSeen(name: string) {
  try {
    localStorage.setItem(tipKey(name), "1");
  } catch {
    /* private mode: shown again next visit */
  }
}

/** How visible an element is: its own and its ancestors' opacity together. */
function shownOpacity(el: HTMLElement): number {
  let o = 1;
  for (let n: HTMLElement | null = el; n && o > 0; n = n.parentElement) o *= Number(getComputedStyle(n).opacity) || 0;
  return o;
}

/** The step's control on screen. Two of them (the player's big Play and the
 *  small one it folds into, cross-fading): the more visible one. */
function findTarget(name: string): HTMLElement | null {
  let best: HTMLElement | null = null;
  let bestO = 0;
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    // A `display: contents` wrapper has no box: its first child is the control.
    const node = getComputedStyle(el).display === "contents" ? (el.firstElementChild as HTMLElement | null) : el;
    if (!node) continue;
    const r = node.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
    if (node.checkVisibility && !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (node.closest("[aria-hidden=true], [inert]")) continue;
    const o = shownOpacity(node);
    if (o > bestO + 0.01) {
      best = node;
      bestO = o;
    }
    if (o >= 0.99) break;
  }
  return best;
}

function rectOf(el: HTMLElement): Rect {
  const r = el.getBoundingClientRect();
  // Half past the screen's edge (the feedback lantern): only the part on screen.
  const x = Math.max(0, r.left);
  const w = Math.min(innerWidth, r.right) - x;
  return { x, y: r.top, w, h: r.height, r: getComputedStyle(el).borderRadius || "9999px" };
}

const present = (s: TourStep) => !s.target || Boolean(findTarget(s.target));

/** The steps in screen order: everything along the top first, then on down
 *  (row by row, in reading direction) — a phone's player icons sit at the
 *  bottom, a desktop's in the header (owner, 2026-11-28). The opening and
 *  closing cards stay first and last. */
function inScreenOrder(list: TourStep[], rtl: boolean): TourStep[] {
  const ROW = 32;
  const placed = list.map((step, i) => {
    const el = step.target ? findTarget(step.target) : null;
    const r = el?.getBoundingClientRect();
    return { step, i, y: r ? r.top + r.height / 2 : 0, x: r ? r.left + r.width / 2 : 0, has: Boolean(r) };
  });
  const head = placed.filter((p) => !p.has && p.i === 0);
  const tail = placed.filter((p) => !p.has && p.i !== 0);
  const middle = placed
    .filter((p) => p.has)
    .sort((a, b) => Math.round(a.y / ROW) - Math.round(b.y / ROW) || (rtl ? b.x - a.x : a.x - b.x) || a.i - b.i);
  // Download (Add to Home Screen) leads the row under the greeting (owner's
  // order); with the player folded to its pill it sits lower, so keep it first.
  const inst = middle.findIndex((p) => p.step.target === "install");
  const fav = middle.findIndex((p) => p.step.target === "favourites");
  if (inst > fav && fav >= 0) middle.splice(fav, 0, ...middle.splice(inst, 1));
  return [...head, ...middle, ...tail].map((p) => p.step);
}

/** The greeting's lines lit while their clip plays: As-salamu alaykum (both
 *  scripts), or the tagline under it. */
function litRect(part: "salam" | "tagline"): { left: number; top: number; right: number; height: number } | null {
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour-lit="${part}"]`)) {
    const x = el.getBoundingClientRect();
    if (x.width < 4 || x.height < 4) continue;
    l = Math.min(l, x.left);
    t = Math.min(t, x.top);
    r = Math.max(r, x.right);
    b = Math.max(b, x.bottom);
  }
  return l === Infinity ? null : { left: l, top: t, right: r, height: b - t };
}

/** The greeting (As-salamu alaykum + its tagline): the opening and closing
 *  cards hang from a line under it. */
function greetingRect(): DOMRect | null {
  const el = document.querySelector<HTMLElement>('[data-tour-anchor="greeting"]');
  const r = el?.getBoundingClientRect();
  if (!el || !r || r.height < 8 || r.bottom <= 0 || r.top >= innerHeight) return null;
  if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
  return r;
}

// ── Tap-to-try (REQ-007) ──
// A TRY step cuts a hole in the tour's tap-blocking layer over the real
// control: the user's own tap does the real thing (a real gesture, so
// iPhone lets Play make sound). The tour only watches for the result and
// shows its confirmation; nothing is clicked for the user.

/** The sheet / panel a TRY step opened (it carries `data-tour-sheet`). */
function openedPanel(step: TourStep | undefined, root: HTMLElement | null): HTMLElement | null {
  if (!step?.try || !step.target) return null;
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour-sheet~="${step.target}"]`)) {
    if (root?.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) return el;
  }
  return null;
}

/** The step's tap worked: its sheet opened, its control expanded, the
 *  controls hid, or the recitation plays. */
function tryWorked(step: TourStep, playing: boolean, root: HTMLElement | null): boolean {
  switch (step.try) {
    case "sheet":
      return Boolean(openedPanel(step, root));
    case "expanded": {
      for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${step.target}"]`)) {
        if (el.getAttribute("aria-expanded") === "true" || el.querySelector('[aria-expanded="true"]')) return true;
      }
      return false;
    }
    case "text-only":
      return Boolean(findTarget("show-controls"));
    case "play":
      return playing;
    default:
      return false;
  }
}

/** Any bottom sheet on screen (outside the tour). */
function anySheet(root: HTMLElement | null): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>("[data-action-sheet]")) {
    if (root?.contains(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) return el;
  }
  return null;
}

/** The tapped element is (inside) the step's control. */
function onTarget(step: TourStep, node: EventTarget | null): boolean {
  if (!step.target || !(node instanceof Node)) return false;
  for (const el of document.querySelectorAll(`[data-tour="${step.target}"]`)) if (el.contains(node)) return true;
  return false;
}

/** env(safe-area-inset-top), px. */
function safeTop(): number {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h || 0;
}

export function FirstVisitTour({
  arrivedByLink = false,
  offerChip = false,
  chipHidden = false,
}: {
  arrivedByLink?: boolean;
  offerChip?: boolean;
  /** ⤢ text only: everything but the ayah is hidden — the invite too. */
  chipHidden?: boolean;
} = {}) {
  const lang = useUiLang();
  const reduce = useReducedMotion();
  const [steps, setSteps] = useState<TourStep[] | null>(null);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [card, setCard] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ w: 0, h: 0 });
  const [greet, setGreet] = useState<{ top: number; bottom: number; w: number } | null>(null);
  /** The line the opening / closing card hangs from (its y), for the thread. */
  const railY = useRef<number | null>(null);
  const pendulumRef = useRef<HTMLDivElement>(null);
  /** The hanging lamp (inside the pendulum). */
  const hangLampRef = useRef<HTMLDivElement>(null);
  /** This card hangs from the line ({quiet}: the closing card, reached from
   *  a step — the line and thread are just there and the gliding lantern
   *  docks on the thread, no opening again; owner, 2026-11-28). */
  const hangMode = useRef<{ hung: boolean; quiet: boolean }>({ hung: false, quiet: false });
  /** The gliding lantern's tilt now (rad), which the quiet hanging lamp follows. */
  const tiltNow = useRef(0);
  /** The hanging lantern's angle now (rad), handed to the glide on Begin. */
  const hangAngle = useRef(0);
  /** Where the line and thread were, kept a moment after Begin so they
   *  draw back into the knot instead of vanishing. */
  const hangAt = useRef<{ left: number; top: number; w: number } | null>(null);
  const [leaving, setLeaving] = useState<{ left: number; top: number; w: number; n: number } | null>(null);
  /** OK on the closing card: the opening plays backwards (card → drop →
   *  lantern → thread → line → knot), then the tour closes (owner, 2026-11-28). */
  const [closing, setClosing] = useState(false);
  const closingTimer = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const lanternRef = useRef<HTMLDivElement>(null);
  /** The ring round the control and the thread from it down to the lantern:
   *  both placed by the lantern's frame loop, so they move as one piece with
   *  it (owner, 2026-12-13: no ring first and lantern after). */
  const haloRef = useRef<HTMLDivElement>(null);
  const ringThreadRef = useRef<HTMLDivElement>(null);
  /** The opening / closing card's line, thread and knot. */
  const hangGroupRef = useRef<HTMLDivElement>(null);
  /** Where the ring is going this step, relative to the hook (render → loop). */
  const ringGoal = useRef<RingState | null>(null);
  /** The pool of light (centre, radii): goes with the ring, same move. */
  const lightGoal = useRef<{ tx: number; ty: number; rx: number; ry: number } | null>(null);
  const lightNow = useRef<{ cur: number[]; from: number[]; key: string; t0: number; dur: number } | null>(null);
  /** The ring now, and the move it is in. */
  const ringNow = useRef<{ cur: RingState; from: RingState; to: RingState; key: string; t0: number; dur: number } | null>(null);
  /** Where the lantern's hook is going (this step) — read by the frame loop. */
  const goal = useRef<Point | null>(null);
  /** The step that goal belongs to (a new step glides; the same one follows). */
  const goalStep = useRef(-1);
  /** The lantern's hook now, and its speed (px/s). */
  const motion = useRef<{
    cur: Point;
    move: { fx: number; fy: number; tx: number; ty: number; vx: number; vy: number; t0: number; dur: number; gain: number };
    swing: { a: number; w: number };
  } | null>(null);
  const open = steps !== null;
  /** A one-off tip (TIP_STEPS) is showing, not the tour: closing it leaves
   *  the tour's own "done" and the onboarding stage alone. */
  const tipRef = useRef(false);
  useDialogFocus(open, dialogRef);
  // Nothing else stays open under the tour (the install guide, the content
  // browser…): its opening closes them; it ignores the others' own opening.
  useOnlyOneSheet(open, noop);

  // Tap-to-try: the player (Play's step is tried when it plays), the step's
  // tried state (sticky for this visit of the step), the panel it opened,
  // and the sheets made look-only (inert) meanwhile.
  const player = useAudioPlayer();
  const playingNow = player.isPlaying && !player.isLoading && !player.error;
  const playerRef = useRef(player);
  playerRef.current = player;
  const playingRef = useRef(playingNow);
  playingRef.current = playingNow;
  const wasPlayingRef = useRef(player.isPlaying);
  wasPlayingRef.current = player.isPlaying;
  const [tried, setTried] = useState(false);
  const triedRef = useRef(false);
  /** The step's own control was tapped (its result counts only after that). */
  const clickedRef = useRef(false);
  /** The step's panel has been seen open (its closing by itself resets the step). */
  const panelSeenRef = useRef(false);
  /** The Play step's clip was started by the user's tap. */
  const clipTriedRef = useRef(false);
  /** The clip is playing (the greeting is lit meanwhile). */
  const [clipOn, setClipOn] = useState(false);
  useEffect(() => onTourClip(setClipOn), []);
  /** Greeting, then tagline: the line lit while its clip plays. */
  const [clipPart, setClipPart] = useState<TourClipPart>(null);
  useEffect(() => onTourClipPart(setClipPart), []);
  /** The lit line itself (the card keeps clear of the whole greeting, `verse`). */
  const [litBox, setLitBox] = useState<Box | null>(null);
  /** The panel the step's tap opened (`of`: that step's control). */
  const [openPanel, setPanel] = useState<(Box & { dock: boolean; rad: Hole["rad"]; lit: boolean; of?: string }) | null>(null);
  /** The control the user tapped (a click on the step before isn't this step's). */
  const clickedForRef = useRef<string | null>(null);
  /** Where the card was before the tap; held there while the panel is open (D13). */
  const heldRef = useRef<{ step: number; x: number; y: number; compact: boolean; hook: { x: number; y: number }; ok: boolean } | null>(null);
  const lastHookRef = useRef({ x: 0, y: 0 });
  /** The play step: the greeting on screen (lit while the clip plays). */
  const [verse, setVerse] = useState<Box | null>(null);
  /** When the card last docked over a sheet or left it. */
  const dockSeen = useRef({ dock: 0, at: 0, step: -1 });
  /** Where the card was placed last render (a hop only when it moves). */
  const lastCardAt = useRef({ x: 0, y: 0, compact: false });
  /** When a popover (not a sheet) last opened or closed. */
  const popSeen = useRef({ on: false, at: 0, step: -1, moved: false, n: 0 });
  /** Text only: the show-controls button, the second hole. */
  const [showCtl, setShowCtl] = useState<Rect | null>(null);
  /** The control can't be tried in the tour (`data-tour-no-try`): why. */
  const [noTry, setNoTry] = useState<string | null>(null);
  /** The control's last rect: text only hides it, the lantern stays put. */
  const lastRectRef = useRef<Rect | null>(null);
  const inertRef = useRef<HTMLElement[]>([]);
  /** Next / Back waits for a sheet to leave (or the controls to come back). */
  const pendingGo = useRef(0);
  const endingRef = useRef(false);
  const safeTopRef = useRef(0);
  const compactRef = useRef(false);
  /** The Play step's clip: the compact card fits under the lit greeting. */
  const clipCompactRef = useRef(false);
  const clearInert = useCallback(() => {
    for (const el of inertRef.current) el.removeAttribute("inert");
    inertRef.current = [];
  }, []);
  const resetTry = useCallback(() => {
    triedRef.current = false;
    clickedRef.current = false;
    panelSeenRef.current = false;
    clipTriedRef.current = false;
    setTried(false);
    setPanel(null);
    setVerse(null);
    setShowCtl(null);
    setNoTry(null);
  }, []);

  // Read when the tour starts (a language change mustn't restart it).
  const langRef = useRef(lang);
  langRef.current = lang;
  const start = useCallback(() => {
    tipRef.current = false;
    endingRef.current = false;
    // Home screen: a snapshot now, everything put back after each step.
    if (!isTourActive()) beginTourSession(wasPlayingRef.current);
    const list = inScreenOrder(TOUR_STEPS.filter(present), isRtl(langRef.current));
    setIndex(0);
    setSteps(list);
  }, []);

  // First visit: after the onboarding prompts. Otherwise the stage passes at once.
  useEffect(() => {
    const viaSearch = window.location.hash === "#search" || window.location.hash === "#browse";
    // By a deep link: nothing over the recitation; the chip below offers it.
    if (isDone() || viaSearch || arrivedByLink) {
      finishStage("tour");
      return;
    }
    let cancelled = false;
    let timer = 0;
    Promise.all([afterSplash(), afterStage("location"), afterStage("install")]).then(() => {
      if (!cancelled) timer = window.setTimeout(start, START_DELAY_MS);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);

  // The deep-link chip: once per visit, when the home screen says it's due.
  const [chip, setChip] = useState(false);
  const chipOfferedRef = useRef(false);
  useEffect(() => {
    // Not while ⤢ text only hides the controls (phone landscape goes there
    // by itself): offered once they're back.
    if (!arrivedByLink || !offerChip || chipHidden || chipOfferedRef.current) return;
    chipOfferedRef.current = true;
    if (!chipForced() && (isDone() || chipOffers() >= CHIP_MAX_VISITS)) return;
    // Armed: shown (and counted) once there's a free spot for it, below.
    setChip(true);
  }, [arrivedByLink, offerChip, chipHidden]);
  // The feedback lantern's peek waits for the invite (lib/onboarding): none
  // this visit → at once; else once it's gone and any tour it opened is over.
  // The edge lanterns (feedback, support) stay in place but don't swing out
  // by themselves until it's gone (owner, 2026-11-28).
  const chipArmedRef = useRef(false);
  const tourFromChipRef = useRef(false);
  useEffect(() => {
    const none = !arrivedByLink || (!chipForced() && (isDone() || chipOffers() >= CHIP_MAX_VISITS));
    if (none && !chipArmedRef.current) endTourInvite();
  }, [arrivedByLink]);
  useEffect(() => {
    if (chip) chipArmedRef.current = true;
    else if (chipArmedRef.current && !steps && !tourFromChipRef.current) endTourInvite(true);
  }, [chip, steps]);
  // Where the invite goes: never over the ayah, the player, the navigation
  // or the edge lantern (owner, 2026-11-28). The crescent belongs in the sky,
  // so up under the navigation first — the right, then by the time — else
  // down beside the player (right, left); on a phone, above the player or
  // under the header. The first free spot wins, measured while shown (the
  // ayah changes, the player grows, the window turns); it moves only when its
  // spot is taken. With no room for the card at all (a phone, the player
  // open, most ayahs), the crescent alone glows in a small free spot — the
  // gap in the header, the player's corner — and a tap on it opens the card
  // (the visitor asked for it, so it may cover for that moment).
  type ChipPos = { side: boolean; x: number; y: number; free: boolean; mini: { x: number; y: number } | null };
  const [chipPos, setChipPos] = useState<ChipPos | null>(null);
  const [chipOpen, setChipOpen] = useState(false);
  const chipOpenRef = useRef(false);
  chipOpenRef.current = chipOpen;
  const chipRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<string | null>(null);
  const miniSpotRef = useRef<string | null>(null);
  const miniRef = useRef<HTMLButtonElement>(null);
  const cardSizeRef = useRef<{ w: number; h: number } | null>(null);
  // Glides to a new spot only once it's shown at its first one.
  const [chipSettled, setChipSettled] = useState(false);
  const placed = Boolean(chipPos?.free || chipOpen);
  useEffect(() => {
    if (!placed) return setChipSettled(false);
    const id = window.setTimeout(() => setChipSettled(true), 300);
    return () => window.clearTimeout(id);
  }, [placed]);
  useEffect(() => {
    if (!chip) {
      setChipOpen(false);
      return setChipPos(null);
    }
    spotRef.current = null;
    miniSpotRef.current = null;
    cardSizeRef.current = null;
    // The time it stays counts from when it's first seen.
    let hide = 0;
    const seen = () => {
      if (hide) return;
      countChipOffer();
      hide = window.setTimeout(() => setChip(false), CHIP_SHOW_MS);
    };
    const box = (el: Element | null | undefined, pad = 0) => {
      const r = el?.getBoundingClientRect();
      return r && r.width > 0 && r.height > 0
        ? { l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad }
        : null;
    };
    type Box = NonNullable<ReturnType<typeof box>>;
    const overlap = (a: Box, o: Box) =>
      Math.max(0, Math.min(a.r, o.r) - Math.max(a.l, o.l)) * Math.max(0, Math.min(a.b, o.b) - Math.max(a.t, o.t));
    // The ayah (and its translation) as drawn: its box is the whole stage,
    // so the drawn pieces — the leaves — are what counts.
    const ayahBox = (pad: number) => {
      const body = document.querySelector("[data-verse-stage] > div");
      if (!body) return null;
      let u: Box | null = null;
      for (const leaf of body.querySelectorAll("*")) {
        if (leaf.childElementCount) continue;
        const r = leaf.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        if (leaf instanceof HTMLElement && leaf.checkVisibility && !leaf.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        u = u
          ? { l: Math.min(u.l, r.left), t: Math.min(u.t, r.top), r: Math.max(u.r, r.right), b: Math.max(u.b, r.bottom) }
          : { l: r.left, t: r.top, r: r.right, b: r.bottom };
      }
      return u && { l: u.l - pad, t: u.t - pad, r: u.r + pad, b: u.b + pad };
    };
    const measure = () => {
      if (document.hidden) return;
      const el = chipRef.current;
      if (!el) return;
      const side = innerWidth >= 768;
      // The card's size as laid out (kept from when it was, while only the
      // crescent shows).
      const size = el.classList.contains("huda-invite-wait") && cardSizeRef.current ? cardSizeRef.current : { w: el.offsetWidth, h: el.offsetHeight };
      cardSizeRef.current = size;
      const { w, h } = size;
      const vw = innerWidth;
      const vh = innerHeight;
      const header = box(document.querySelector("[data-scene-header]"));
      const frame = box(document.querySelector("[data-player-frame]"));
      const lastBtn = box(findTarget("account"));
      const time = box(document.querySelector('[data-tour="prayer"] > *'));
      const right = Math.min(vw - EDGE, lastBtn?.r ?? vw - EDGE);
      const left = Math.max(EDGE, time?.l ?? EDGE);
      const gap = vw >= 1200 ? 24 : 16;
      const below = (header?.b ?? EDGE) + gap;
      const feedback = box(findTarget("feedback"), 8);
      const obstacles = [
        // Its line boxes run taller than the letters: a phone's row needs less.
        ayahBox(side ? 12 : 4),
        frame && { ...frame, t: frame.t - 8 },
        header,
        feedback && { ...feedback, r: vw },
      ].filter(Boolean) as Box[];
      const clampX = (x: number) => Math.max(EDGE, Math.min(vw - EDGE - w, x));
      const clampY = (y: number) => Math.max(EDGE, Math.min(vh - EDGE - h, y));
      const playerBelow = frame && frame.t > vh / 2;
      const spots: [string, number, number][] = side
        ? [
            ["top-right", right - w, below],
            ["top-left", left, below],
            ...(playerBelow
              ? ([
                  ["player-right", right - w, frame!.b - h],
                  ["player-left", left, frame!.b - h],
                ] as [string, number, number][])
              : []),
            ["bottom-right", right - w, vh - EDGE - h],
          ]
        : [
            ["above-player", (vw - w) / 2, (playerBelow ? frame!.t - 8 : vh - EDGE) - h],
            ["under-header", (vw - w) / 2, below],
          ];
      const placed = spots.map(([name, x, y]) => {
        const r = { l: clampX(x), t: clampY(y), r: clampX(x) + w, b: clampY(y) + h };
        return { name, x: r.l, y: r.t, hit: obstacles.reduce((n, o) => n + overlap(r, o), 0) };
      });
      const current = placed.find((p) => p.name === spotRef.current);
      const pick =
        current && current.hit === 0 ? current : placed.find((p) => p.hit === 0) ?? placed.reduce((a, b) => (b.hit < a.hit ? b : a));
      spotRef.current = pick.name;
      const free = pick.hit === 0;
      // No room for the card: the crescent alone, in the first free small spot.
      let mini: { x: number; y: number } | null = null;
      if (!free && !chipOpenRef.current) {
        const M = MINI_MOON;
        // With its label: as laid out, or about that before the first layout.
        const MW = miniRef.current?.offsetWidth || M + 90;
        const buttons = header
          ? [...document.querySelectorAll("[data-scene-header] button, [data-scene-header] a")].map((b) => box(b, 4)).filter(Boolean) as Box[]
          : [];
        const minis: [string, number, number][] = [];
        if (time) {
          const nextL = Math.min(...buttons.filter((b) => b.l > time.r).map((b) => b.l), vw - EDGE);
          if (nextL - time.r >= MW + 16) minis.push(["header-gap", (time.r + nextL) / 2 - MW / 2, (time.t + time.b) / 2 - M / 2]);
        }
        if (frame && playerBelow) {
          minis.push(["player-end", frame.r - MW - 12, frame.t - M - 10], ["player-start", frame.l + 12, frame.t - M - 10]);
        }
        minis.push(["under-header", right - MW, below]);
        const miniObstacles = [obstacles[0], obstacles[1], obstacles[3], time && { ...time, l: time.l - 4, r: time.r + 4 }, ...buttons].filter(
          Boolean
        ) as Box[];
        const tried = minis.map(([name, x, y]) => {
          const r = { l: x, t: y, r: x + MW, b: y + M };
          const inView = x >= 4 && y >= 4 && x + MW <= vw - 4 && y + M <= vh - 4;
          return { name, x, y, ok: inView && miniObstacles.every((o) => overlap(r, o) === 0) };
        });
        const keep = tried.find((t) => t.name === miniSpotRef.current && t.ok);
        const m = keep ?? tried.find((t) => t.ok);
        miniSpotRef.current = m?.name ?? null;
        if (m) mini = { x: Math.round(m.x), y: Math.round(m.y) };
      }
      // Seen: the card or the crescent is on screen. Neither has room (a long
      // ayah fills a phone): it waits, out of sight, and fades in once there is.
      if (free || mini || chipOpenRef.current) seen();
      setChipPos((p) =>
        p && p.side === side && p.x === pick.x && p.y === pick.y && p.free === free && p.mini?.x === mini?.x && p.mini?.y === mini?.y
          ? p
          : { side, x: pick.x, y: pick.y, free, mini }
      );
    };
    measure();
    // Again once the layout (side or stacked) has rendered at its own size.
    const raf = requestAnimationFrame(measure);
    const id = window.setInterval(measure, 400);
    addEventListener("resize", measure);
    document.addEventListener("visibilitychange", measure);
    return () => {
      window.clearTimeout(hide);
      window.clearInterval(id);
      cancelAnimationFrame(raf);
      removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", measure);
    };
  }, [chip, lang]);
  // The card opened from the crescent: placed again at once (its best spot).
  useEffect(() => {
    if (chipOpen) spotRef.current = null;
  }, [chipOpen]);

  // One-off tips: once per browser, never over the tour, and only once the
  // control is on screen (the action that shows it has only just run).
  useEffect(() => {
    const onTip = (e: Event) => {
      const name = (e as CustomEvent<string>).detail;
      const tip = TIP_STEPS[name];
      // Never over or right after the tour (its text-only step hides the
      // controls itself and brings them back).
      if (!tip || tipSeen(name) || isTourActive()) return;
      window.setTimeout(() => {
        if (isTourActive()) return;
        if (tip.target && !findTarget(tip.target)) return;
        setSteps((cur) => {
          if (cur) return cur;
          markTipSeen(name);
          tipRef.current = true;
          endingRef.current = false;
          setIndex(0);
          return [tip];
        });
      }, 350);
    };
    window.addEventListener(TOUR_TIP_EVENT, onTip);
    return () => window.removeEventListener(TOUR_TIP_EVENT, onTip);
  }, []);

  // The whole tour, on tablet / desktop: the big player folds to its pill
  // (the greeting holds its place — CenterVerseDisplay — so the first and
  // last cards still hang under it) and opens again 2s after the tour. Once
  // folded, the order is worked out again (the lantern stays put).
  const folded = open;
  useEffect(() => {
    if (!folded || tipRef.current) return;
    const reorder = () => {
      if (tipRef.current) return;
      const here = stepRef.current;
      // Mid-fold a control may be out of sight: its step is kept, not lost.
      const shown = inScreenOrder(TOUR_STEPS.filter(present), isRtl(langRef.current));
      const list = keepSteps(stepsRef.current ?? [], shown);
      const at = here ? list.indexOf(here) : -1;
      if (at < 0) return;
      setSteps(list);
      setIndex(at);
    };
    window.dispatchEvent(new CustomEvent(TOUR_STATE_EVENT, { detail: true }));
    const timer = window.setTimeout(reorder, 900);
    // Again once the full player has surely folded to its pill (its Play
    // and Download come into view only then).
    const again = window.setTimeout(reorder, 2000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(again);
      window.dispatchEvent(new CustomEvent(TOUR_STATE_EVENT, { detail: false }));
    };
  }, [folded]);

  // Settings › App tour.
  useEffect(() => {
    window.addEventListener(OPEN_TOUR_EVENT, start);
    return () => window.removeEventListener(OPEN_TOUR_EVENT, start);
  }, [start]);

  /** The tour leaves the screen (after its closing animation, if any). */
  const unmountTour = useCallback(() => {
    tipRef.current = false;
    window.clearTimeout(closingTimer.current);
    window.clearTimeout(pendingGo.current);
    pendingGo.current = 0;
    setClosing(false);
    setSteps(null);
    setRect(null);
    goal.current = null;
    motion.current = null;
    // A second tour (Settings) starts afresh, not from the old ring / light.
    ringGoal.current = null;
    ringNow.current = null;
    lightGoal.current = null;
    lightNow.current = null;
    lastRectRef.current = null;
    resetTry();
  }, [resetTry]);

  const step = steps?.[index];
  const last = steps ? index === steps.length - 1 : false;
  const stepRef = useRef(step);
  stepRef.current = step;

  /**
   * Skip / OK / Escape: all of it inside the tap, in this order — the step's
   * sheets close, the home screen is put back (audio paused), then the
   * stage ends (finishStage may start a deep link's audio: after the pause,
   * still inside the gesture). Then the closing animation, or gone at once.
   */
  const endTour = useCallback(
    (animate = false) => {
      if (endingRef.current) return;
      endingRef.current = true;
      window.clearTimeout(pendingGo.current);
      pendingGo.current = 0;
      const wasTip = tipRef.current;
      // Skip while the tour's Play plays: the recitation plays on (owner).
      const keepAudio = isTourPlay() && playingRef.current;
      if (!wasTip) {
        endTourStep(stepRef.current?.target ?? null, keepAudio);
        closeAllSheets();
      }
      clearInert();
      if (!wasTip) {
        endTourSession(keepAudio);
        markDone();
        finishStage("tour");
        if (tourFromChipRef.current) {
          tourFromChipRef.current = false;
          endTourInvite();
        }
      }
      if (animate) {
        setClosing(true);
        closingTimer.current = window.setTimeout(unmountTour, CLOSE_MS);
      } else unmountTour();
    },
    [clearInert, unmountTour]
  );
  useEffect(() => () => window.clearTimeout(closingTimer.current), []);
  /** OK on the last card: on the hanging card, everything draws back first. */
  const finish = (hungNow: boolean) => {
    if (closing) return;
    const animate = hungNow && !reduce;
    endTour(animate);
    // Then the compact player opens into the full one (owner, 2026-12-13).
    window.setTimeout(() => window.dispatchEvent(new Event(TOUR_EXPAND_PLAYER_EVENT)), animate ? CLOSE_MS : 150);
  };

  // Left mid-tour (another page, the tab closed, a reload): put back, but
  // not marked done — it is offered again (S11.3).
  useEffect(() => {
    const bail = () => {
      if (!isTourActive()) return;
      endTourStep(null);
      closeAllSheets();
      clearInert();
      endTourSession();
    };
    // Back from the back-forward cache: the session ended at pagehide, so the
    // tour still on screen closes (not marked done: it is offered again).
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted && !isTourActive() && !tipRef.current) unmountTour();
    };
    addEventListener("pagehide", bail);
    addEventListener("pageshow", onShow);
    return () => {
      removeEventListener("pagehide", bail);
      removeEventListener("pageshow", onShow);
      bail();
    };
  }, [clearInert, unmountTour]);

  // The window resized (phone ↔ desktop layout): the controls moved, so the
  // order is worked out again; the lantern stays on the control it is on.
  useEffect(() => {
    if (!open) return;
    let timer = 0;
    const reorder = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (tipRef.current) return;
        const here = stepRef.current;
        const shown = inScreenOrder(TOUR_STEPS.filter(present), isRtl(langRef.current));
        const list = keepSteps(stepsRef.current ?? [], shown);
        const at = here ? list.indexOf(here) : -1;
        // Its control is hidden for now (text only tried, the address bar
        // folding on a phone): the tour stays on this step.
        if (here && at < 0) return;
        setSteps(list);
        if (at >= 0) setIndex(at);
        else setIndex((i) => Math.min(i, list.length - 1));
      }, 350);
    };
    addEventListener("resize", reorder);
    return () => {
      window.clearTimeout(timer);
      removeEventListener("resize", reorder);
    };
  }, [open]);

  // A new step starts untried (Back to a tried step shows its prompt again).
  useLayoutEffect(() => {
    lastRectRef.current = null;
    compactRef.current = false;
    resetTry();
    if (step) safeTopRef.current = safeTop();
  }, [step, resetTry]);

  /** The tap worked: the confirmation replaces the prompt (once per visit). */
  const check = useCallback(() => {
    const s = stepRef.current;
    if (!s?.try || triedRef.current || !clickedRef.current) return;
    if (!tryWorked(s, playingRef.current || clipTriedRef.current, dialogRef.current)) return;
    triedRef.current = true;
    setTried(true);
  }, []);
  useEffect(() => {
    if (playingNow) check();
  }, [playingNow, check]);
  // The user's own tap on the control (window, capture: before the control's
  // own handler runs); its result is looked for once it has run.
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      const s = stepRef.current;
      if (!s?.try || !onTarget(s, e.target)) return;
      clickedRef.current = true;
      clickedForRef.current = s.target ?? null;
      // Play: the tour's one "As-salamu alaykum" clip instead of the
      // recitation (owner, 2026-12-13) — started here, inside the tap; the
      // player itself is not touched. (Already playing: the tap is its own.)
      const p = playerRef.current;
      if (s.try === "play" && !p.isPlaying && !p.isLoading) {
        e.preventDefault();
        e.stopPropagation();
        clipTriedRef.current = true;
        // Its ⏸ (the button shows it while the clip plays): stops it.
        if (isTourClipOn()) stopTourClip();
        else playTourClip(langRef.current);
      }
      requestAnimationFrame(check);
      window.setTimeout(check, 250);
    };
    addEventListener("click", onClick, true);
    return () => removeEventListener("click", onClick, true);
  }, [open, check]);

  // Follow the control: layout shifts, rotation, the keyboard, resize.
  useLayoutEffect(() => {
    if (!step) return;
    const measure = () => {
      if (document.hidden) return;
      setView((v) => (v.w === innerWidth && v.h === innerHeight ? v : { w: innerWidth, h: innerHeight }));
      const el = step.target ? findTarget(step.target) : null;
      let r = el ? rectOf(el) : null;
      const sc = step.try === "text-only" ? findTarget("show-controls") : null;
      const scr = sc ? rectOf(sc) : null;
      // Text only tried: everything is hidden but ⤡ — the lantern points at it.
      if (triedRef.current && scr) r = scr;
      // Else a hidden control keeps the lantern where it was.
      if (!r && triedRef.current && lastRectRef.current) r = lastRectRef.current;
      if (r) lastRectRef.current = r;
      setRect((p) => (p && r && p.x === r.x && p.y === r.y && p.w === r.w && p.h === r.h && p.r === r.r ? p : r));
      if (step.try) {
        setShowCtl((p) => (p && scr && p.x === scr.x && p.y === scr.y && p.w === scr.w && p.h === scr.h ? p : scr));
        // No location yet: tapping prayer would ask for it — not in the tour.
        const why = (el?.closest("[data-tour-no-try]") ?? el?.querySelector("[data-tour-no-try]"))?.getAttribute("data-tour-no-try") ?? null;
        setNoTry((p) => (p === why ? p : why));
        // The sheet / panel it opened (or any sheet that came up with it):
        // look-only (inert), focus back on the card, the card docked above it.
        // Only once this step's control was tapped: one still closing from
        // the step before isn't its panel (D14: the card glides straight on,
        // the lantern with it).
        const own = clickedRef.current && clickedForRef.current === step.target;
        const opened = own ? (openedPanel(step, dialogRef.current) ?? anySheet(dialogRef.current)) : null;
        if (opened) {
          const b = opened.getBoundingClientRect();
          // A bottom sheet, or a panel too tall to place the card beside it
          // (the browse / account slide-over): docked. A popover (tajweed):
          // the card goes past it instead, so it covers none of it.
          // A bottom sheet (phones: all of them): docked, the card above it.
          // A panel elsewhere (desktop's tall reciter / browse panels, the
          // tajweed popover): the card goes past it — below, or beside it.
          // (A sheet pinned to the bottom counts from its first frame, while
          // it still slides in: else the card jumped to the top and back.)
          const cs = getComputedStyle(opened);
          const pinned = cs.position === "fixed" && cs.bottom === "0px";
          const dock =
            Boolean(opened.closest("[data-action-sheet]")) || ((b.bottom >= innerHeight - 2 || pinned) && b.width >= innerWidth * 0.8);
          const rad = cornerRadii(opened);
          // A popover's glass shows the page through while it animates: its
          // hole waits till it has opened. A bottom sheet's is cut at once (it
          // slides up whole; holding it made the screen flicker).
          const lit = dock || settled(opened);
          setPanel((p) =>
            p && p.x === b.left && p.y === b.top && p.w === b.width && p.h === b.height && p.dock === dock && p.lit === lit && p.rad.join() === rad.join() && p.of === step.target
              ? p
              : { x: b.left, y: b.top, w: b.width, h: b.height, dock, rad, lit, of: step.target }
          );
          // Next time at this size, the card is placed clear of it before the tap.
          if (lit && !dock && step.target && openedPanel(step, dialogRef.current) === opened)
            rememberPanel(step.target, { w: innerWidth, h: innerHeight }, { x: b.left, y: b.top, w: b.width, h: b.height });
          let added = false;
          for (const node of document.querySelectorAll<HTMLElement>('[role="dialog"], [data-action-sheet], [data-tour-sheet]')) {
            if (dialogRef.current?.contains(node) || node.hasAttribute("inert")) continue;
            node.setAttribute("inert", "");
            inertRef.current.push(node);
            added = true;
          }
          if (added && !dialogRef.current?.contains(document.activeElement)) primaryRef.current?.focus({ preventScroll: true });
          panelSeenRef.current = true;
        } else {
          setPanel((p) => (p ? null : p));
          // Its panel closed by itself (the app's idle close): the step starts
          // over — its prompt, the Tap-it chip, the ring on the control.
          if (panelSeenRef.current && triedRef.current && restartsOnClose(step.try) && !pendingGo.current && !endingRef.current) {
            panelSeenRef.current = false;
            clearInert();
            resetTry();
          }
        }
        // Play: the greeting, lit while the clip plays (owner, 2026-12-13).
        // Then the tagline, its line lit (owner, 2026-12-13).
        if (step.try === "play") prepareTourClip(langRef.current);
        const gr = step.try === "play" ? greetingRect() : null;
        const box = (r: { left: number; top: number; right: number; height: number }) => ({
          x: Math.max(0, r.left - 12),
          y: r.top - 10,
          w: Math.min(innerWidth, r.right + 12) - Math.max(0, r.left - 12),
          h: r.height + 20,
        });
        const v = gr ? box(gr) : null;
        setVerse((p) => (p && v && p.x === v.x && p.y === v.y && p.w === v.w && p.h === v.h ? p : v));
        const part = tourClipPart();
        const lr = gr && part ? litRect(part) : null;
        const l = lr ? box(lr) : v;
        setLitBox((p) => (p && l && p.x === l.x && p.y === l.y && p.w === l.w && p.h === l.h ? p : l));
        check();
      }
      const g = step.target ? null : greetingRect();
      setGreet((p) =>
        !g ? null : p && p.top === g.top && p.bottom === g.bottom && p.w === g.width ? p : { top: g.top, bottom: g.bottom, w: g.width }
      );
      const c = cardRef.current;
      if (c) setCard((p) => (p.w === c.offsetWidth && p.h === c.offsetHeight ? p : { w: c.offsetWidth, h: c.offsetHeight }));
    };
    measure();
    const id = window.setInterval(measure, 400);
    // A tap moves things (the player folds when Play is tapped): every frame
    // for a moment, so the ring and the lantern follow the control at once.
    let frame = 0;
    let until = 0;
    const follow = () => {
      measure();
      frame = performance.now() < until ? requestAnimationFrame(follow) : 0;
    };
    const onMove = (e?: Event) => {
      // (Not the tour's own card and veil easing in.)
      if (e?.target instanceof Node && dialogRef.current?.contains(e.target)) return;
      until = performance.now() + 1500;
      if (!frame) frame = requestAnimationFrame(follow);
    };
    addEventListener("resize", measure);
    visualViewport?.addEventListener("resize", measure);
    addEventListener("click", onMove, true);
    document.addEventListener("transitionend", onMove, true);
    document.addEventListener("animationend", onMove, true);
    // A panel starting to close (its own timer): its hole goes at once.
    document.addEventListener("animationstart", onMove, true);
    document.addEventListener("visibilitychange", measure);
    return () => {
      window.clearInterval(id);
      cancelAnimationFrame(frame);
      removeEventListener("resize", measure);
      visualViewport?.removeEventListener("resize", measure);
      removeEventListener("click", onMove, true);
      document.removeEventListener("transitionend", onMove, true);
      document.removeEventListener("animationend", onMove, true);
      document.removeEventListener("animationstart", onMove, true);
      document.removeEventListener("visibilitychange", measure);
    };
  }, [step, lang, check, clearInert, resetTry, clipPart]);

  // The card's size, before the frame is painted: its content changed (the
  // Play clip ended: compact → whole card) and it is placed by its real size
  // at once — one fade-in at the right place, clear of the lantern (D15),
  // not a second move when the 400 ms measure catches up.
  useLayoutEffect(() => {
    const c = cardRef.current;
    if (c) setCard((p) => (p.w === c.offsetWidth && p.h === c.offsetHeight ? p : { w: c.offsetWidth, h: c.offsetHeight }));
  }, [index, lang, tried, clipOn, verse, noTry, openPanel]);

  // A control that has gone since the tour began is stepped over.
  const go = useCallback(
    (dir: 1 | -1) => {
      if (!steps) return;
      let i = index + dir;
      while (i > 0 && i < steps.length - 1 && !present(steps[i])) i += dir;
      if (i < 0) return;
      if (i >= steps.length) return endTour();
      setIndex(i);
    },
    [steps, index, endTour]
  );
  const goRef = useRef(go);
  goRef.current = go;
  /**
   * Next / Back, inside the tap: the home screen is put back and the step's
   * sheets close first; the lantern glides on once they're gone (it needs
   * the header back to find the next control).
   */
  const advance = (dir: 1 | -1) => {
    if (pendingGo.current || !step || endingRef.current) return;
    const hidden = step.try === "text-only" && triedRef.current;
    const hadPanel = Boolean(openedPanel(step, dialogRef.current)) || (step.try === "expanded" && triedRef.current);
    if (!tipRef.current) {
      endTourStep(step.target ?? null);
      closeAllSheets();
    }
    clearInert();
    // With a panel closing, the card holds still (tried) until the next step
    // takes over — no detour back to where it was before the tap (owner).
    if (!hadPanel || hidden) resetTry();
    // Tablet / desktop: the card, lantern and ring glide on at once while the
    // panel closes (D14); a phone waits for its sheet to go.
    const wait = hidden ? 160 : hadPanel && innerWidth < WIDE_PX ? 220 : 0;
    if (!wait) return go(dir);
    // Text only: the controls fade back in; until they're seen, the next
    // steps' controls would count as gone and be stepped over. So wait for
    // this step's own control to be back (≤ 1.5 s), then a moment more.
    const own = step.target;
    let waited = 0;
    const later = () => {
      waited += wait;
      if (hidden && own && !findTarget(own) && waited < 1500) {
        pendingGo.current = window.setTimeout(later, 100);
        return;
      }
      pendingGo.current = window.setTimeout(
        () => {
          pendingGo.current = 0;
          goRef.current(dir);
        },
        hidden ? 200 : 0
      );
    };
    pendingGo.current = window.setTimeout(later, wait);
  };

  // Tap-to-try, keyboard: the real control is reachable with Tab from the
  // card's buttons and back (the tour isn't a modal on these steps); Escape
  // skips wherever focus is.
  useEffect(() => {
    if (!open || !step?.try) return;
    const onKey = (e: KeyboardEvent) => {
      const root = dialogRef.current;
      if (!root) return;
      const active = document.activeElement as HTMLElement | null;
      if (e.key === "Escape" && !root.contains(active)) {
        e.preventDefault();
        endTour();
        return;
      }
      if (e.key !== "Tab") return;
      const control = step.target ? findTarget(step.target) : null;
      const focusable = control?.matches("button, a[href], [tabindex]")
        ? control
        : control?.querySelector<HTMLElement>("button, a[href], [tabindex]:not([tabindex='-1'])") ?? null;
      const buttons = Array.from(cardRef.current?.querySelectorAll<HTMLElement>("button") ?? []);
      const list = focusable ? [...buttons, focusable] : buttons;
      if (!list.length) return;
      const at = list.findIndex((el) => el === active || el.contains(active));
      const next = at < 0 ? list[0] : list[(at + (e.shiftKey ? -1 : 1) + list.length) % list.length];
      e.preventDefault();
      e.stopPropagation();
      next.focus();
    };
    addEventListener("keydown", onKey, true);
    return () => removeEventListener("keydown", onKey, true);
  }, [open, step, endTour]);

  useEffect(() => {
    if (!open) return;
    primaryRef.current?.focus({ preventScroll: true });
  }, [open, index]);

  // The lantern's glide, drawn straight to the DOM every frame (no React
  // renders): it floats down into place on the first card, then each step it
  // glides to the next control, leaning against the move and settling with a
  // small sway.
  useEffect(() => {
    const g0 = goal.current;
    if (!open || !g0) return;
    motion.current ??= {
      cur: { x: g0.x, y: g0.y - DROP_IN_PX },
      move: { fx: g0.x, fy: g0.y - DROP_IN_PX, tx: g0.x, ty: g0.y, vx: 0, vy: 0, t0: performance.now(), dur: GLIDE_MIN_S, gain: 1 },
      swing: { a: 0, w: 0 },
    };
    const { cur, move, swing } = motion.current;
    let frame = 0;
    let last = performance.now();
    const t0 = last;
    let followStep = goalStep.current;
    const draw = (tilt: number, arrived = true) => {
      const el = lanternRef.current;
      if (!el) return;
      el.style.transform = `translate(${cur.x - LANTERN_W / 2}px, ${cur.y}px) rotate(${tilt}rad)`;
      // On the hanging card the hanging lamp stands in for it — on the quiet
      // (closing) one only once it has glided onto the thread.
      const { hung, quiet } = hangMode.current;
      const docked = hung && (!quiet || arrived);
      el.style.opacity = docked ? "0" : "1";
      if (quiet && hangLampRef.current) hangLampRef.current.style.opacity = docked ? "1" : "0";
      // The closing card's line and thread: once the ring has become them.
      if (quiet && hangGroupRef.current) hangGroupRef.current.style.opacity = arrived ? "1" : "0";
      drawRing(tilt);
    };
    // The ring hangs on the hook: placed from the lantern's own position, so
    // the two never part (and the thread between them stays tied).
    const drawRing = (tilt = 0) => {
      const r = ringNow.current?.cur;
      const halo = haloRef.current;
      const thread = ringThreadRef.current;
      if (!r || !halo) return;
      const x = cur.x + r.ox;
      const y = cur.y + r.oy;
      Object.assign(halo.style, {
        left: `${x}px`,
        top: `${y}px`,
        width: `${r.w}px`,
        height: `${Math.max(1, r.h)}px`,
        borderRadius: `${r.rad}px`,
        opacity: `${r.op}`,
        backgroundColor: `rgba(252, 211, 77, ${(0.75 * r.line ** 3).toFixed(3)})`,
      });
      if (!thread) return;
      // The string: from the ring's lower edge down to the hook (lantern
      // under it), or from the lantern's foot down to the ring's top edge
      // (lantern over it) — following the foot as the lantern swings.
      // (A ring cut by the screen's edge: the string runs slanted from its middle.)
      const tieX = Math.min(x + r.w * 0.7, Math.max(x + r.w * 0.3, cur.x));
      const footX = cur.x - LANTERN_H * Math.sin(tilt);
      const footY = cur.y + LANTERN_H * Math.cos(tilt);
      let from: Point | null = null;
      let to: Point | null = null;
      if (cur.y - (y + r.h) > 0.5) {
        from = { x: tieX, y: y + r.h };
        to = { x: cur.x, y: cur.y };
      } else if (r.line < 0.5 && y - footY > 0.5) {
        from = { x: footX, y: footY };
        to = { x: tieX, y };
      }
      const show = r.op > 0.02 && from !== null && to !== null;
      thread.style.opacity = show ? `${r.op}` : "0";
      if (show && from && to) {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        thread.style.transform = `translate(${from.x - 0.5}px, ${from.y}px) rotate(${Math.atan2(-dx, dy)}rad)`;
        thread.style.height = `${Math.hypot(dx, dy)}px`;
      }
    };
    // The ring's move: the lantern's own (same start, length and easing).
    const stepRing = (now: number, moveStarted: boolean) => {
      const goalNow = ringGoal.current;
      if (!goalNow) return;
      const key = JSON.stringify(goalNow);
      let st = ringNow.current;
      if (!st) {
        // First appearance: it comes in with the lantern (from no ring).
        const start = { ...goalNow, op: 0 };
        st = ringNow.current = { cur: start, from: start, to: goalNow, key, t0: move.t0, dur: move.dur };
      } else if (key !== st.key) {
        // From the opening card's line: the ring starts as that very line.
        const from = st.to.line >= 1 && st.cur.line >= 1 ? { ...st.cur, op: 1 } : { ...st.cur };
        Object.assign(st, { from, to: goalNow, key, t0: moveStarted ? move.t0 : now, dur: moveStarted ? move.dur : GLIDE_MIN_S });
      }
      const u = reduce ? 1 : Math.min(1, Math.max(0, (now - st.t0) / 1000 / st.dur));
      const s5 = u * u * u * (10 - 15 * u + 6 * u * u);
      st.cur = ringLerp(st.from, st.to, s5);
      // The tap hand and the ring's pulse wait until the ring has arrived.
      dialogRef.current?.toggleAttribute("data-ring-moving", u < 1);
      // Turned into the closing card's line: the card's own line takes over.
      if (u >= 1 && st.to.line >= 1) st.cur = { ...st.cur, op: 0 };
    };
    // The light: from where it is to this step's, on the lantern's move.
    const stepLight = (now: number, moveStarted: boolean) => {
      const lg = lightGoal.current;
      const root = dialogRef.current;
      if (!lg || !root) return;
      const to = [lg.tx, lg.ty, lg.rx, lg.ry];
      const key = to.join(",");
      let st = lightNow.current;
      if (!st) st = lightNow.current = { cur: to, from: to, key, t0: now, dur: GLIDE_MIN_S };
      else if (key !== st.key) Object.assign(st, { from: st.cur, key, t0: moveStarted ? move.t0 : now, dur: moveStarted ? move.dur : GLIDE_MIN_S });
      const u = reduce ? 1 : Math.min(1, Math.max(0, (now - st.t0) / 1000 / st.dur));
      const s5 = u * u * u * (10 - 15 * u + 6 * u * u);
      const from = st.from;
      st.cur = to.map((v, i) => from[i] + (v - from[i]) * s5);
      const [tx, ty, rx, ry] = st.cur;
      root.style.setProperty("--tx", `${tx}px`);
      root.style.setProperty("--ty", `${ty}px`);
      root.style.setProperty("--rx", `${rx}px`);
      root.style.setProperty("--ry", `${ry}px`);
    };
    const tick = (now: number) => {
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      const g = goal.current;
      let ax = 0;
      let arrived = true;
      let moveStarted = false;
      if (g) {
        // Where the glide is at time `at`: a quintic from rest-or-moving to a
        // gentle stop (ease-in-out; with no start speed it is smootherstep).
        // A new move starts with the speed the lantern has, so tapping Next
        // fast never stops it dead and starts it again (owner, 2026-11-28).
        const at = (when: number) => {
          const u = reduce ? 1 : Math.min(1, Math.max(0, (when - move.t0) / 1000 / move.dur));
          const T = move.dur;
          const h5 = u * u * u * (10 - 15 * u + 6 * u * u);
          const h5d = 30 * u * u * (1 - u) * (1 - u);
          const h5dd = 60 * u * (1 - u) * (1 - 2 * u);
          const h1 = u - 6 * u ** 3 + 8 * u ** 4 - 3 * u ** 5;
          const h1d = 1 - 18 * u * u + 32 * u ** 3 - 15 * u ** 4;
          const h1dd = -36 * u + 96 * u * u - 60 * u ** 3;
          const dx = move.tx - move.fx;
          const dy = move.ty - move.fy;
          return {
            u,
            x: move.fx + dx * h5 + T * move.vx * h1,
            y: move.fy + dy * h5 + T * move.vy * h1,
            vx: u >= 1 ? 0 : (dx * h5d + T * move.vx * h1d) / T,
            vy: u >= 1 ? 0 : (dy * h5d + T * move.vy * h1d) / T,
            ax: u >= 1 ? 0 : (dx * h5dd + T * move.vx * h1dd) / (T * T),
          };
        };
        const fdx = g.x - move.tx;
        const fdy = g.y - move.ty;
        // The control itself moved a little (the player folding up as Play
        // is tapped): the lantern — and the ring on it — move with it, frame
        // by frame, as one piece; no new glide that would lag behind (N1).
        if ((fdx || fdy) && goalStep.current === followStep && Math.hypot(fdx, fdy) <= FOLLOW_PX) {
          move.fx += fdx;
          move.fy += fdy;
          move.tx = g.x;
          move.ty = g.y;
          cur.x += fdx;
          cur.y += fdy;
        }
        moveStarted = g.x !== move.tx || g.y !== move.ty;
        followStep = goalStep.current;
        if (moveStarted) {
          // A new move, from wherever the lantern is now, at the speed it has.
          const nowAt = at(now);
          const dist = Math.hypot(g.x - cur.x, g.y - cur.y);
          Object.assign(move, {
            fx: cur.x,
            fy: cur.y,
            tx: g.x,
            ty: g.y,
            vx: reduce ? 0 : nowAt.vx,
            vy: reduce ? 0 : nowAt.vy,
            t0: now,
            // Tablet / desktop: one quick move with the card (owner, 2026-12-13).
            dur: innerWidth >= WIDE_PX ? WIDE_GLIDE_S : Math.min(GLIDE_MAX_S, Math.max(GLIDE_MIN_S, 0.45 + dist * GLIDE_S_PER_PX)),
            gain: Math.min(2.8, Math.pow(Math.max(1, SWING_REF_PX / Math.max(60, Math.abs(g.x - cur.x))), 0.75)),
          });
        }
        const p = at(now);
        arrived = p.u >= 1;
        cur.x = p.x;
        cur.y = p.y;
        // Its sideways speeding up / slowing down (px/s²).
        ax = p.ax;
      }
      stepRing(now, moveStarted);
      stepLight(now, moveStarted);
      if (!reduce) {
        // The hook pulling right swings the lantern's foot left (CSS rotate:
        // positive = foot to the left), and back when it slows down.
        // Past ~13° the air holds it back harder, so quick taps never pile
        // the swing up to the stop (which held it at one side for a moment).
        const over = Math.max(0, Math.abs(swing.a) - SWING_SOFT);
        const damp = SWING_DAMP + SWING_OVER_DAMP * over * over;
        swing.w += (-SWING_W2 * swing.a - damp * swing.w + SWING_PULL * move.gain * ax) * dt;
        swing.a += swing.w * dt;
        if (Math.abs(swing.a) > SWING_LIMIT) {
          swing.a = Math.sign(swing.a) * SWING_LIMIT;
          if (swing.w * swing.a > 0) swing.w = 0;
        }
      }
      const rest = SWING_REST * Math.sin((2 * Math.PI * (now - t0)) / 1000 / SWING_PERIOD_S);
      // Straight from the swing — a soft cap (tanh) flattened each turn, so it
      // seemed to wait at either side (owner, 2026-11-28).
      const tilt = reduce ? 0 : Math.max(-TILT_MAX, Math.min(TILT_MAX, swing.a + rest));
      tiltNow.current = tilt;
      draw(tilt, arrived);
      frame = requestAnimationFrame(tick);
    };
    // Drawn once now too: frames don't run in a background tab.
    draw(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, reduce]);

  // The hanging lantern's swing, worked out every frame so it never stops
  // and starts again: a push as it appears, settling to a steady medium
  // sway (≈ ±5°) — like a lamp just hung on a thread.
  const hangKey = steps && !rect && greet ? index : -1;
  // Begin (or Back from the last card): the lantern lets go of its thread
  // and glides off at the angle it was swinging at; the thread draws up
  // and the line draws back into the knot.
  const hanging = hangKey >= 0;
  const wasHanging = useRef(false);
  useEffect(() => {
    const was = wasHanging.current;
    wasHanging.current = hanging;
    if (!was || hanging || !hangAt.current) return;
    if (motion.current) {
      motion.current.swing.a = hangAngle.current;
      motion.current.swing.w = 0;
    }
    setLeaving({ ...hangAt.current, n: Date.now() });
    const t = window.setTimeout(() => setLeaving(null), 800);
    return () => window.clearTimeout(t);
  }, [hanging]);
  useEffect(() => {
    const el = pendulumRef.current;
    if (hangKey < 0 || !el || reduce) return;
    const t0 = performance.now() + SWING_DELAY_MS;
    const quiet = hangKey > 0;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.max(0, (now - t0) / 1000);
      const amp = SWING_REST_DEG + (SWING_START_DEG - SWING_REST_DEG) * Math.exp(-t / 1.6);
      // The closing card's lamp swings on with the glide it came in on.
      const deg = quiet ? (tiltNow.current * 180) / Math.PI : amp * Math.sin((2 * Math.PI * t) / SWING_PERIOD_S);
      el.style.transform = `rotate(${deg}deg)`;
      hangAngle.current = (deg * Math.PI) / 180;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [hangKey, reduce]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      endTour();
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const forward = (e.key === "ArrowRight") !== isRtl(lang);
      advance(forward ? 1 : -1);
    }
  };

  if (typeof document === "undefined") return null;
  if (!open || !step) {
    if (!chip || chipHidden) return null;
    const pos = chipPos;
    const showCard = Boolean(pos && (pos.free || chipOpen));
    const showMini = Boolean(pos?.mini && !showCard);
    const moonArt = (
      <>
        <span className="huda-invite-ripple" />
        <span className="huda-invite-halo" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <span key={i} className={`huda-invite-spark huda-invite-spark-${i}`} />
        ))}
        <CrescentArt />
      </>
    );
    return createPortal(
      <div data-safari-overlay="" className="pointer-events-none fixed inset-0 z-[260] overflow-hidden">
        {showMini && (
          <button
            type="button"
            onClick={() => setChipOpen(true)}
            aria-label={tourT(lang, "Take a 30-second tour?")}
            data-tip={tourT(lang, "Take a 30-second tour?")}
            ref={miniRef}
            className="huda-invite-mini pointer-events-auto absolute cursor-pointer"
            style={{ left: pos!.mini!.x, top: pos!.mini!.y }}
          >
            <span className="huda-invite-moon block">{moonArt}</span>
            <span className="huda-invite-mini-label">
              {tourT(lang, "App tour")}
              <span aria-hidden="true" className="rtl:-scale-x-100">›</span>
            </span>
          </button>
        )}
        <div
          ref={chipRef}
          role="group"
          aria-label={tourT(lang, "Take a 30-second tour?")}
          dir={isRtl(lang) ? "rtl" : "ltr"}
          className={`huda-invite absolute ${pos?.side ? "huda-invite-side" : "huda-invite-stacked"}${chipSettled ? " huda-invite-glide" : ""}${showCard ? "" : " huda-invite-wait"}`}
          style={{ top: pos?.y ?? 0, left: pos?.x ?? 0 }}
        >
          <div className="huda-invite-moon" aria-hidden="true">
            {moonArt}
          </div>
          <div className="huda-invite-card pointer-events-auto">
            <span className="huda-invite-accent" aria-hidden="true" />
            <MosqueArt />
            <button
              type="button"
              onClick={() => setChip(false)}
              aria-label={tourT(lang, "Not now")}
              data-tip={tourT(lang, "Not now")}
              className="huda-invite-close absolute end-2 top-2 flex items-center justify-center rounded-full text-sand-50/60 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
            <p className="huda-invite-title font-semibold text-sand-50">{tourT(lang, "Take a 30-second tour?")}</p>
            <p className="huda-invite-text text-sand-50/70">
              {tourT(lang, "Discover the features that make your Quran reading experience better.")}
            </p>
            <button
              type="button"
              onClick={() => {
                tourFromChipRef.current = true;
                setChip(false);
                start();
              }}
              className="huda-invite-go relative inline-flex items-center gap-1.5 rounded-full font-semibold text-[#2a1a05] cursor-pointer"
            >
              {tourT(lang, "Begin")}
              <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
            </button>
          </div>
        </div>
        <style>{CHIP_CSS}</style>
      </div>,
      document.body
    );
  }

  // Where the light, the lantern and the card go: the lantern just under a
  // control in the top half of the screen (the card under it), just over one
  // in the bottom half (the card over it); in the middle for the first and
  // last cards.
  const vw = view.w || innerWidth;
  const vh = view.h || innerHeight;
  const cardW = Math.min(CARD_MAX, vw - EDGE * 2);
  const cardH = card.h || 190;
  let cardX = (vw - cardW) / 2;
  let cardY: number;
  let hook: Point;
  /** No room either side, or docked over an open sheet: title and beads hidden. */
  let compact = false;
  /** A phone: the card centred, no room beside it (lib/tour/holes). */
  const narrowNow = vw - cardW < 2 * EDGE + 48;
  // Only this step's own panel (one closing from the step before is not).
  const panel = openPanel && openPanel.of === step.target ? openPanel : null;
  const dock = Boolean(panel?.dock);
  // A sheet opening or closing: the card glides to its new place quickly
  // (no wait), instead of the step-to-step glide (owner, 2026-12-13).
  // The same for any panel opening or closing (D13: a glide, never a fade).
  const panelKey = panel ? (dock ? 2 : 1) : 0;
  // (Its panel gone with Next / Back: the usual step-to-step glide, D14.)
  if (dockSeen.current.dock !== panelKey)
    dockSeen.current = { dock: panelKey, at: performance.now(), step: panelKey || dockSeen.current.step === index ? index : -1 };
  const docking = dockSeen.current.step === index && performance.now() - dockSeen.current.at < 700;
  // A popover opening or closing (tajweed): the card never passes over it —
  // it fades in at its new place instead of gliding across (design D8).
  // The same when the greeting lights up for the Play clip, and goes dark.
  /** The Play step's clip plays: the greeting is lit. */
  const verseLit = step.try === "play" && clipOn && Boolean(verse) && !closing;
  const popNow = verseLit;
  if (rect) {
    // Under a control in the top half, over one in the bottom half; never
    // over the control or a panel it opened (lib/tour/holes).
    const p = placeCard({
      view: { w: vw, h: vh },
      control: rect,
      cardW,
      cardH,
      // A popover: kept clear of; a docked sheet: the card may stay put beside
      // it. Before the tap, where its panel will open (D13).
      panel: panel ?? expectedPanel(step.try === "sheet" || step.try === "expanded" ? step.target : undefined, rect, { w: vw, h: vh }),
      dock,
      safeTop: safeTopRef.current,
      edge: EDGE,
      lanternW: LANTERN_W,
      // Its whole drawing box (the art is 58 px; the box 64): the string's
      // ≥ 8 px are clear of the box too.
      lanternH: LANTERN_BOX_H,
      haloPad: HALO_PAD,
      string: RING_STRING,
      near: NEAR,
      gap: CARD_GAP,
    });
    hook = p.hook;
    cardX = p.card.x;
    cardY = p.card.y;
    // Once compact for lack of room, it stays so on this step (its smaller
    // size would fit, then not, and flicker).
    if (p.compact && !p.dock) compactRef.current = true;
    compact = compactRef.current && !p.dock;
    // The tap's panel opened: the card stays exactly where it was before the
    // tap while the panel leaves it clear (D13 — placed clear of it already,
    // expectedPanel; a sheet is kept below it, sheetCapCss). Else (a phone)
    // it glides to its new place.
    if (panel) {
      let h = heldRef.current;
      if (!h || h.step !== index) {
        const pre = lastCardAt.current;
        h = heldRef.current = { step: index, x: pre.x, y: pre.y, compact: pre.compact, hook: lastHookRef.current, ok: true };
      }
      if (h.ok && !cardStays({ x: h.x, y: h.y, w: cardW, h: cardH }, panel, narrowNow)) h.ok = false;
      if (h.ok) {
        cardX = h.x;
        cardY = h.y;
        hook = h.hook;
        compact = h.compact;
      }
    } else heldRef.current = null;
    // Next / Back tapped, a phone's sheet closing first: the card waits where
    // it is, then glides once to the next step (no detour back).
    if (pendingGo.current) {
      cardX = lastCardAt.current.x;
      cardY = lastCardAt.current.y;
      compact = lastCardAt.current.compact;
      hook = lastHookRef.current;
    }
    // The clip plays: the card keeps off the lit greeting — below it if
    // there's room before the lantern, else above it.
    // ≥ 24 px between them at every width (design D9): below, above, else
    // the compact card below it — never beside it, away from the lantern and
    // ring on Play (they move together, D10).
    if (!verseLit) clipCompactRef.current = false;
    if (verseLit && verse) {
      const V = verse;
      const CLEAR = 24;
      // Compact once while it plays (its smaller size would fit, then not).
      if (clipCompactRef.current) compact = true;
      const over = (y: number, x = cardX) =>
        y < V.y + V.h + CLEAR && y + cardH > V.y - CLEAR && x < V.x + V.w + CLEAR && x + cardW > V.x - CLEAR;
      if (over(cardY)) {
        const under = V.y + V.h + CLEAR;
        const above = V.y - CLEAR - cardH;
        const lanternTop = p.below ? Infinity : hook.y;
        const bottomLimit = Math.min(vh - EDGE, lanternTop - 4);
        const topLimit = Math.max(EDGE, safeTopRef.current + 8);
        if (under + cardH <= bottomLimit) cardY = under;
        else if (above >= topLimit) cardY = above;
        else {
          // The compact card (title and beads hidden) under it, while the
          // clip plays (the whole card again once it has ended).
          clipCompactRef.current = true;
          compact = true;
          cardY = under;
        }
      }
    }
  } else {
    // Hung from a line under the greeting when it fits (the greeting, its
    // tagline and the line in view above it); else in the middle.
    const rail = greet ? greet.bottom + RAIL_GAP : null;
    const hungY = rail === null ? null : rail + THREAD + LANTERN_H + CARD_GAP;
    if (rail !== null && hungY !== null && hungY + cardH <= vh - EDGE) {
      cardY = hungY;
      hook = { x: vw / 2, y: rail + THREAD };
    } else {
      cardY = Math.max(EDGE + LANTERN_H + CARD_GAP + 40, (vh - cardH) / 2 + 30);
      hook = { x: vw / 2, y: cardY - CARD_GAP - LANTERN_H };
    }
  }
  // Only when the card really moves or changes size (D11: where it stays,
  // no flicker); its new size then settles in place, unseen.
  if (popSeen.current.on !== popNow) {
    const moved =
      Math.abs(cardX - lastCardAt.current.x) > 1 || Math.abs(cardY - lastCardAt.current.y) > 1 || compact !== lastCardAt.current.compact;
    popSeen.current = { on: popNow, at: performance.now(), step: index, moved, n: popSeen.current.n + 1 };
  } else if (
    popSeen.current.moved &&
    popSeen.current.step === index &&
    performance.now() - popSeen.current.at < 700 &&
    (Math.abs(cardX - lastCardAt.current.x) > 1 || Math.abs(cardY - lastCardAt.current.y) > 1)
  ) {
    // Its new size measured a moment later moves it again (1024, D12): it
    // fades in once more at that place, never a jump.
    popSeen.current = { ...popSeen.current, at: performance.now(), n: popSeen.current.n + 1 };
  }
  const hopping = !docking && popSeen.current.moved && popSeen.current.step === index && performance.now() - popSeen.current.at < 700;
  lastCardAt.current = { x: cardX, y: cardY, compact };
  lastHookRef.current = hook;
  const hung = !rect && greet !== null && hook.y === greet.bottom + RAIL_GAP + THREAD;
  railY.current = hung ? greet!.bottom + RAIL_GAP : null;
  const quiet = hung && index > 0;
  hangMode.current = { hung, quiet };
  if (hung) hangAt.current = { left: vw / 2, top: greet!.bottom + RAIL_GAP, w: Math.min(cardW * 0.75, 260) };
  goal.current = hook;
  goalStep.current = index;
  // The ring: round the control; on the opening / closing card, the line the
  // lantern hangs from (the ring grows out of it, and back into it).
  {
    const railWNow = Math.min(cardW * 0.75, 260);
    // A sheet or panel open: the ring goes (it would sit on the panel's own
    // buttons, e.g. its close button), the lantern with it.
    ringGoal.current = rect && !panel
      ? {
          ox: rect.x - HALO_PAD - hook.x,
          oy: rect.y - HALO_PAD - hook.y,
          w: rect.w + HALO_PAD * 2,
          h: rect.h + HALO_PAD * 2,
          rad: ringRadius(rect.r, rect.w, rect.h, HALO_PAD),
          line: 0,
          op: 1,
        }
      : rect && ringGoal.current
        ? { ...ringGoal.current, op: 0 }
        : hung
        ? { ox: -railWNow / 2, oy: -THREAD, w: railWNow, h: 1, rad: 0, line: 1, op: quiet ? 1 : 0 }
        : { ...(ringGoal.current ?? { ox: 0, oy: 0, w: 0, h: 0, rad: 0, line: 0 }), op: 0 };
  }
  // The pool of light: on the control, else round the lantern and its card.
  const tx = rect ? rect.x + rect.w / 2 : vw / 2;
  // Hung: the light takes in the greeting above as well.
  const lightTop = hung ? greet!.top : cardY;
  const ty = rect ? rect.y + rect.h / 2 : hung ? (lightTop + cardY + cardH) / 2 : cardY + cardH / 2 - 20;
  const rx = rect ? Math.max(rect.w * 0.95, 46) + 26 : hung ? Math.max(cardW, greet!.w) * 0.8 : cardW * 0.9;
  const ry = rect ? Math.max(rect.h * 0.95, 40) + 26 : hung ? (cardY + cardH - lightTop) * 0.75 : cardH * 1.25;
  lightGoal.current = { tx, ty, rx, ry };
  const railW = Math.min(cardW * 0.75, 260);
  // The drop of light leaves from the lamp's centre (below the knot).
  const dropTop = THREAD + Math.round(LANTERN_H * 0.55);
  const dropFall = Math.max(0, cardY + cardH / 2 - (railY.current ?? 0) - dropTop);
  const total = steps!.length;
  // A sheet opened in the tour starts below the card: on tablet / desktop
  // below the card where it hangs, so the card needn't move (D13).
  const capTop = sheetTopFor({ w: vw, h: vh }, rect, cardH, HALO_PAD);
  const sheetTop = !narrowNow && rect && rect.y + rect.h / 2 < vh / 2 ? Math.max(capTop, Math.round(cardY + cardH + 12)) : capTop;
  const titleId = "huda-tour-title";
  // The holes: the control on a TRY step (and, text only, the show-controls
  // button); everything else outside the card swallows taps.
  // A step that can't be tried now (no location yet) reads like a read-only one.
  const canTry = Boolean(step.try) && !noTry;
  const hiddenNow = step.try === "text-only" && tried && Boolean(showCtl);
  const holes: Box[] = [];
  if (canTry && rect && !closing) {
    holes.push(rect);
    if (showCtl) holes.push(showCtl);
  }
  const blockers = blockerRects({ w: vw, h: vh }, holes, 4);
  const isIntro = step === TOUR_STEPS[0];
  const showDone = canTry && tried && Boolean(step.done);
  // Text only: while hidden, "tap here to bring them back"; once back, "back".
  const doneText = step.try === "text-only" ? (hiddenNow ? TEXT_ONLY_HIDDEN : TEXT_ONLY_BACK) : step.done;
  /** The pointing hand on the control: where to tap now. */
  const pointAt = rect && !closing && canTry && (!tried || hiddenNow) ? rect : null;
  const textId = "huda-tour-text";
  // Left out of the veil, at full brightness: a panel once it has finished
  // opening (with its own round corners), and the greeting while the Play clip plays.
  const veilHoles: Hole[] = [];
  if (panel?.lit) veilHoles.push(panel);
  if (verseLit && (litBox ?? verse)) veilHoles.push({ ...(litBox ?? verse)!, rad: [16, 16, 16, 16] });

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      // A modal would hide the real control from screen readers on a TRY step.
      aria-modal={canTry ? undefined : "true"}
      aria-labelledby={titleId}
      aria-describedby={textId}
      dir={isRtl(lang) ? "rtl" : "ltr"}
      onKeyDown={onKeyDown}
      data-safari-overlay=""
      className={`huda-tour${quiet ? " huda-tour-quiet" : ""}${closing ? " huda-tour-closing" : ""} fixed inset-0 z-[300] select-none outline-none`}
      // The light (--tx, --ty, --rx, --ry) is set by the lantern's frame loop.
    >
      <style>{TOUR_CSS}</style>
      {/* A sheet opened in the tour leaves room above it for the docked card
          (the tour only: not under a one-card tip). */}
      {total > 1 && (
        <style>{sheetCapCss(sheetTop)}</style>
      )}
      {/* The night around the lantern's light; taps on it do nothing. */}
      {/* The night around the lantern's light; an opened sheet or panel is
          left out of it, at full brightness (owner, 2026-12-13). */}
      <div
        // Text only tried: the night lifts, so the clear picture shows.
        className={`huda-tour-veil${hiddenNow ? " huda-tour-veil-clear" : ""} absolute inset-0`}
        aria-hidden="true"
        style={veilHoles.length ? { clipPath: veilHole(veilHoles, vw, vh) } : undefined}
      />
      {blockers.map((b, i) => (
        <div key={i} className="huda-tour-block absolute" aria-hidden="true" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />
      ))}
      {/* The ring and its thread to the lantern: placed every frame with it. */}
      <div
        ref={haloRef}
        className={`huda-tour-halo pointer-events-none absolute${pointAt ? " huda-tour-halo-try" : ""}`}
        aria-hidden="true"
        style={{ opacity: 0 }}
      />
      <div ref={ringThreadRef} className="huda-tour-ring-thread pointer-events-none absolute left-0 top-0 w-px" aria-hidden="true" style={{ opacity: 0 }} />
      {/* Where to tap: a small tapping hand on the control's corner. */}
      {pointAt && (
        <div
          className="huda-tour-point pointer-events-none absolute grid place-items-center rounded-full"
          aria-hidden="true"
          style={{
            // Beside the control (clear of the lantern under or over it):
            // its right side, or its left one at the screen's right edge.
            left: pointAt.x + pointAt.w + 24 <= vw ? pointAt.x + pointAt.w - 6 : Math.max(4, pointAt.x - 22),
            top: Math.max(4, Math.min(vh - 32, pointAt.y + pointAt.h / 2 - 14)),
          }}
        >
          <TouchInteractionIcon className="h-[18px] w-[18px]" />
        </div>
      )}

      {/* Opening / closing card: a line draws out from a knot at its centre
          under the greeting, the lantern drops on a thread tied to the knot
          and swings to rest like a pendulum, then the card comes (owner,
          2026-11-28, after a hanging-charm video). Order: a dot under the
          tagline → it parts into the line both ways → the thread comes down
          from the centre → the lantern grows at its end → a drop of light
          falls from it as soon as it has grown → the card opens out of
          the drop. */}
      {hung && (
        <div key={`hang-${index}`} ref={hangGroupRef} className="pointer-events-none absolute" style={{ left: vw / 2, top: railY.current ?? 0 }} aria-hidden="true">
          <div className="huda-tour-rail absolute top-0 h-px" style={{ width: railW, left: -railW / 2 }} />
          <div ref={pendulumRef} className="huda-tour-pendulum absolute top-0" style={{ left: -LANTERN_W / 2, width: LANTERN_W }}>
            <div className="huda-tour-thread mx-auto w-px" style={{ height: THREAD }} />
            <div ref={hangLampRef} className="huda-tour-grow" style={quiet ? { opacity: 0 } : undefined}>
              <LanternArt glow />
            </div>
          </div>
          {/* A drop of light falls from the lantern to where the card comes. */}
          <span className="huda-tour-fall absolute" style={{ top: dropTop, "--fall": `${dropFall}px` } as React.CSSProperties} />
          {/* Where it lands: a soft ring of light as the card opens out of it. */}
          <span className="huda-tour-splash absolute" style={{ top: dropTop + dropFall }} />
          <span className="huda-tour-knot absolute" />
        </div>
      )}

      {/* Just after Begin: the thread draws up and the line back into the knot. */}
      {/* (To a control, the line itself becomes its ring — no drawing back.) */}
      {!hung && !rect && leaving && (
        <div key={`leave-${leaving.n}`} className="pointer-events-none absolute" style={{ left: leaving.left, top: leaving.top }} aria-hidden="true">
          <div className="huda-tour-rail huda-tour-rail-out absolute top-0 h-px" style={{ width: leaving.w, left: -leaving.w / 2 }} />
          <div className="huda-tour-thread huda-tour-thread-out absolute top-0 w-px" style={{ left: -0.5, height: THREAD }} />
          <span className="huda-tour-knot huda-tour-knot-out absolute" />
        </div>
      )}

      {/* The lantern, placed every frame by its glide (above); the hanging
          one stands in for it on the opening / closing card. */}
      <div
        ref={lanternRef}
        className="pointer-events-none absolute left-0 top-0"
        style={{ width: LANTERN_W, transformOrigin: `${LANTERN_W / 2}px 0` }}
        aria-hidden="true"
      >
        {/* A sheet or panel is open: faded out (it would hang over its
            buttons), and back in gently once it closes. */}
        <div className="huda-tour-lantern" style={{ opacity: panel ? 0 : 1 }}>
          <LanternArt glow />
        </div>
      </div>

      <div
        ref={cardRef}
        className={`huda-tour-card${docking ? " huda-tour-card-dock" : ""}${hopping ? (popSeen.current.n % 2 ? " huda-tour-card-hop" : " huda-tour-card-hop2") : ""} absolute`}
        style={{ width: cardW, transform: `translate3d(${cardX}px, ${cardY}px, 0)`, pointerEvents: closing ? "none" : "auto" }}
      >
        <div className={`${hung ? (closing ? "huda-tour-card-out " : quiet ? "" : "huda-tour-card-in ") : ""}relative overflow-hidden rounded-[22px] border border-amber-200/25 bg-[#0d0b08]/[0.92] px-5 pb-4 pt-4 text-sand-50 shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,236,190,0.08)] backdrop-blur-xl flex max-h-[70dvh] flex-col`}
          // clip, not hidden: focus moving into the card can't scroll the
          // corner flower's overflow into view (hidden where clip is unknown).
          style={{ overflow: "clip" }}
        >
          {/* A soft flower (rounded petals) peeking in from the top-right
              corner; it stays in the corner, clear of the title and text. */}
          <svg
            className="pointer-events-none absolute -right-[46px] -top-[46px] h-[124px] w-[124px] text-amber-200/[0.16]"
            viewBox="0 0 120 120"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            aria-hidden="true"
          >
            <ellipse key="o0" cx="60" cy="30" rx="11" ry="26" transform="rotate(0 60 60)" />
            <ellipse key="o1" cx="60" cy="30" rx="11" ry="26" transform="rotate(45 60 60)" />
            <ellipse key="o2" cx="60" cy="30" rx="11" ry="26" transform="rotate(90 60 60)" />
            <ellipse key="o3" cx="60" cy="30" rx="11" ry="26" transform="rotate(135 60 60)" />
            <ellipse key="o4" cx="60" cy="30" rx="11" ry="26" transform="rotate(180 60 60)" />
            <ellipse key="o5" cx="60" cy="30" rx="11" ry="26" transform="rotate(225 60 60)" />
            <ellipse key="o6" cx="60" cy="30" rx="11" ry="26" transform="rotate(270 60 60)" />
            <ellipse key="o7" cx="60" cy="30" rx="11" ry="26" transform="rotate(315 60 60)" />
            <ellipse key="i0" cx="60" cy="44" rx="6" ry="14" transform="rotate(22.5 60 60)" />
            <ellipse key="i1" cx="60" cy="44" rx="6" ry="14" transform="rotate(67.5 60 60)" />
            <ellipse key="i2" cx="60" cy="44" rx="6" ry="14" transform="rotate(112.5 60 60)" />
            <ellipse key="i3" cx="60" cy="44" rx="6" ry="14" transform="rotate(157.5 60 60)" />
            <ellipse key="i4" cx="60" cy="44" rx="6" ry="14" transform="rotate(202.5 60 60)" />
            <ellipse key="i5" cx="60" cy="44" rx="6" ry="14" transform="rotate(247.5 60 60)" />
            <ellipse key="i6" cx="60" cy="44" rx="6" ry="14" transform="rotate(292.5 60 60)" />
            <ellipse key="i7" cx="60" cy="44" rx="6" ry="14" transform="rotate(337.5 60 60)" />
            <circle cx="60" cy="60" r="7" />
            <circle cx="60" cy="60" r="2.5" fill="currentColor" />
          </svg>

          <div aria-live="polite" className="relative min-h-0 overflow-y-auto">
            {total > 1 && !compact && (
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200/60">
                {tourT(lang, "{n} of {total}", { n: index + 1, total })}
              </p>
            )}
            {/* Compact (docked over a sheet, or no room): the title is still read out. */}
            <h2 id={titleId} className={compact ? "sr-only" : "text-[17px] font-semibold leading-snug text-amber-100"}>
              {tourT(lang, step.title)}
            </h2>
            {showDone ? (
              <p key="done" id={textId} className="huda-tour-swap mt-1.5 flex min-h-[44px] items-start gap-1.5 text-[13.5px] leading-relaxed text-sand-50">
                <CheckIcon className="mt-[3px] h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>{tourT(lang, doneText!)}</span>
              </p>
            ) : (
              <div key="text" className={canTry ? "min-h-[44px]" : undefined}>
                {/* Can't be tried now (no location yet): only the line saying why. */}
                <p id={textId} className="mt-1.5 text-[13.5px] leading-relaxed text-sand-100/85">
                  {tourT(lang, noTry && NO_TRY_LINES[noTry] ? NO_TRY_LINES[noTry] : step.text)}
                </p>
                {canTry && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-2.5 py-1 text-[12.5px] font-semibold text-amber-200">
                    <TouchInteractionIcon className="h-3.5 w-3.5 shrink-0" />
                    <span aria-hidden="true">{tourT(lang, TRY_PROMPT)}</span>
                    <span className="sr-only">{tourT(lang, TRY_PROMPT_LABEL)}</span>
                  </p>
                )}
                {isIntro && <p className="mt-2 text-[12.5px] leading-snug text-sand-200/80">{tourT(lang, TOUR_INTRO_NOTE)}</p>}
              </div>
            )}
          </div>

          {/* Beads (a tasbih), one per step: the lit one is here. A one-card
              tip has none, nor a counter. */}
          <div className={`relative mt-3.5 shrink-0 items-center gap-[5px] ${total > 1 && !compact ? "flex" : "hidden"}`} aria-hidden="true">
            {steps!.map((_, i) => (
              <span
                key={i}
                className={`huda-tour-bead h-[5px] rounded-full ${
                  i === index ? "w-4 bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]" : i < index ? "w-[5px] bg-amber-200/50" : "w-[5px] bg-white/15"
                }`}
              />
            ))}
          </div>

          <div className="relative mt-3.5 flex shrink-0 items-center gap-2">
            {total > 1 && (
              <button
                type="button"
                onClick={() => endTour()}
                aria-label={tourT(lang, "Skip the tour")}
                className="-ms-2 min-h-11 min-w-11 rounded-full px-2.5 py-2 text-[13px] font-medium text-sand-200/70 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
              >
                {tourT(lang, "Skip")}
              </button>
            )}
            <span className="flex-1" />
            {index > 0 && (
              <button
                type="button"
                onClick={() => advance(-1)}
                className="min-h-11 rounded-full border border-white/15 px-3.5 py-2.5 text-[13px] font-medium text-sand-100 transition-colors hover:border-white/30 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
              >
                {tourT(lang, "Back")}
              </button>
            )}
            <button
              ref={primaryRef}
              type="button"
              onClick={() => (last ? finish(hung) : advance(1))}
              className="min-h-11 rounded-full bg-amber-300 px-5 py-2.5 text-[13px] font-semibold text-[#1a1206] shadow-[0_4px_18px_rgba(252,211,77,0.35)] transition-transform hover:bg-amber-200 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 cursor-pointer"
            >
              {tourT(lang, last ? "OK" : index === 0 ? "Begin" : "Next")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}


const TOUR_CSS = `
.huda-tour-knot { left: -3px; top: -3px; width: 6px; height: 6px; border-radius: 9999px; background: #fcd34d;
  box-shadow: 0 0 8px rgba(252,211,77,0.85); animation: huda-knot 0.3s ease-out both; }
.huda-tour-rail { background: linear-gradient(90deg, transparent, rgba(252,211,77,0.75) 30%, rgba(252,211,77,0.75) 70%, transparent);
  box-shadow: 0 0 6px rgba(252,211,77,0.35); transform-origin: center; animation: huda-rail 0.55s cubic-bezier(0.3, 0.7, 0, 1) 0.3s both; }
.huda-tour-pendulum { transform-origin: 50% 0; }
.huda-tour-thread { background: linear-gradient(to bottom, rgba(252,211,77,0.8), rgba(252,211,77,0.55));
  transform-origin: top; animation: huda-thread 0.4s ease-in-out 0.9s both; }
.huda-tour-grow { transform-origin: 50% 0; animation: huda-grow 1.1s cubic-bezier(0.22, 1, 0.36, 1) 1.3s both; }
.huda-tour-fall { left: -2.5px; width: 5px; height: 5px; border-radius: 9999px; background: #fde68a;
  box-shadow: 0 0 10px 2px rgba(252,211,77,0.8); animation: huda-fall 0.55s cubic-bezier(0.55, 0, 1, 0.45) 1.95s both; }
/* The drop lands where the card's centre will be, and grows into the card. */
.huda-tour-card-in { animation: huda-card-in 1s cubic-bezier(0.3, 0.7, 0, 1) 2.5s both; }
.huda-tour-rail-out { animation: huda-rail-out 0.5s cubic-bezier(0.5, 0, 0.75, 0) 0.12s both; }
.huda-tour-thread-out { animation: huda-thread-out 0.22s ease-in both; }
.huda-tour-knot-out { animation: huda-knot-out 0.3s ease-in 0.5s both; }
/* The closing card, reached from a step: the line and thread are just
   there, the drop already rests where the card is — no opening again. */
.huda-tour-quiet .huda-tour-rail, .huda-tour-quiet .huda-tour-knot, .huda-tour-quiet .huda-tour-thread,
.huda-tour-quiet .huda-tour-grow { animation: none; }
.huda-tour-quiet .huda-tour-fall { animation: none; transform: translateY(var(--fall, 16px)); }
.huda-tour-quiet .huda-tour-splash { animation: none; opacity: 0; }
/* OK on the closing card — the opening backwards: the card closes into a
   drop (0–0.6s), the drop rises into the lantern (0.6–1.15s), the lantern
   shrinks into the thread's end (1.2–1.9s), the thread draws up (1.9–2.3s),
   the line draws into the knot (2.3–2.8s), the knot goes (2.8–3.1s), then
   the night lifts. */
.huda-tour-card-out { animation: huda-card-out 0.6s cubic-bezier(0.7, 0, 0.84, 0) both; }
.huda-tour-closing .huda-tour-splash { animation: huda-splash-out 0.6s cubic-bezier(0.7, 0, 0.84, 0) both; }
.huda-tour-closing .huda-tour-fall { animation: huda-rise 0.55s cubic-bezier(0.45, 0, 0.55, 1) 0.6s both; }
.huda-tour-closing .huda-tour-grow { animation: huda-grow-out 0.7s cubic-bezier(0.64, 0, 0.78, 0) 1.2s both; }
.huda-tour-closing .huda-tour-thread { animation: huda-thread-out 0.4s ease-in-out 1.9s both; }
.huda-tour-closing .huda-tour-rail { animation: huda-rail-out 0.5s cubic-bezier(0.5, 0, 0.75, 0) 2.3s both; }
.huda-tour-closing .huda-tour-knot { animation: huda-knot-out 0.3s ease-in 2.8s both; }
.huda-tour.huda-tour-closing { animation: huda-tour-out 0.45s ease-in 3.05s both; }
@keyframes huda-card-out { 0% { clip-path: circle(75% at 50% 50%); opacity: 1; } 96% { opacity: 1; }
  100% { clip-path: circle(0px at 50% 50%); opacity: 0; } }
@keyframes huda-splash-out { 0% { transform: scale(9); opacity: 0; } 85% { opacity: 1; } 100% { transform: scale(0.3); opacity: 0; } }
@keyframes huda-rise { 0% { transform: translateY(var(--fall, 16px)); opacity: 1; } 88% { opacity: 1; transform: translateY(0) scale(1); }
  100% { transform: translateY(0) scale(0.6); opacity: 0; } }
@keyframes huda-grow-out { from { transform: none; opacity: 1; } 40% { opacity: 1; } to { transform: scale(0); opacity: 0; } }
@keyframes huda-tour-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes huda-rail-out { from { transform: scaleX(1); opacity: 1; } to { transform: scaleX(0); opacity: 0.4; } }
@keyframes huda-thread-out { from { transform: scaleY(1); } to { transform: scaleY(0); } }
@keyframes huda-knot-out { from { transform: scale(1); opacity: 1; } to { transform: scale(0); opacity: 0; } }
@keyframes huda-knot { from { transform: scale(0); opacity: 0; } to { transform: scale(1); opacity: 1; } }
@keyframes huda-rail { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes huda-thread { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes huda-grow { from { transform: scale(0); opacity: 0; } 60% { opacity: 1; } to { transform: none; opacity: 1; } }
@keyframes huda-fall { 0% { transform: translateY(0) scale(0.6); opacity: 0; } 12% { opacity: 1; transform: translateY(0) scale(1); }
  100% { transform: translateY(var(--fall, 16px)); opacity: 1; } }
/* Fully hidden until the drop lands (a 3px start showed as a stray dot). */
@keyframes huda-card-in { 0% { clip-path: circle(0px at 50% 50%); opacity: 0; } 4% { opacity: 1; }
  100% { clip-path: circle(75% at 50% 50%); opacity: 1; } }
.huda-tour-splash { left: -6px; width: 12px; height: 12px; margin-top: -6px; border-radius: 9999px;
  border: 1px solid rgba(253,230,138,0.9); box-shadow: 0 0 14px 3px rgba(252,211,77,0.55);
  animation: huda-splash 0.9s cubic-bezier(0.2, 0.7, 0.3, 1) 2.5s both; }
@keyframes huda-splash { 0% { transform: scale(0.3); opacity: 0; } 15% { opacity: 1; } 100% { transform: scale(9); opacity: 0; } }
/* Tap-to-try (REQ-007): only the blockers (and the card) take taps; the
   holes over the real controls let the user's own tap through. */
.huda-tour { pointer-events: none; }
.huda-tour-block { pointer-events: auto; touch-action: none; }
.huda-tour-veil { transition: opacity 0.4s ease; }
.huda-tour-veil-clear { opacity: 0.12; }
.huda-tour-lantern { transition: opacity 0.25s ease; }
.huda-tour-swap { animation: huda-tour-swap 0.15s ease-out both; }
@keyframes huda-tour-swap { from { opacity: 0; } to { opacity: 1; } }
@property --tx { syntax: "<length>"; inherits: true; initial-value: 50vw; }
@property --ty { syntax: "<length>"; inherits: true; initial-value: 40vh; }
@property --rx { syntax: "<length>"; inherits: true; initial-value: 60vmax; }
@property --ry { syntax: "<length>"; inherits: true; initial-value: 60vmax; }
.huda-tour {
  animation: huda-tour-in 0.6s ease-out both;
}
.huda-tour-veil {
  background: radial-gradient(var(--rx) var(--ry) at var(--tx) var(--ty),
    rgba(255, 214, 140, 0.10) 0%, rgba(255, 190, 100, 0.05) 42%, rgba(9, 6, 3, 0.62) 72%, rgba(4, 3, 2, 0.86) 100%);
}
.huda-tour-halo {
  box-shadow: 0 0 0 1px rgba(253, 230, 138, 0.55), 0 0 22px 4px rgba(251, 191, 36, 0.32);
}
.huda-tour-ring-thread { transform-origin: 50% 0; background: linear-gradient(to bottom, rgba(252,211,77,0.8), rgba(252,211,77,0.55)); }
/* A TRY step's control pulses softly; a read-only one's ring stays still. */
.huda-tour-halo-try { animation: huda-tour-breathe 1.6s ease-in-out infinite; }
.huda-tour[data-ring-moving] .huda-tour-halo-try { animation: none; }
.huda-tour[data-ring-moving] .huda-tour-point { opacity: 0; animation: none; transition: none; }
.huda-tour-point { width: 28px; height: 28px; color: #1a1206; background: #fcd34d;
  box-shadow: 0 0 0 2px rgba(13,11,8,0.85), 0 4px 14px rgba(252,211,77,0.55); animation: huda-tour-tap 1.6s ease-in-out infinite;
  transition: opacity 0.2s ease-out; }
@keyframes huda-tour-tap { 0%, 60%, 100% { transform: scale(1); } 30% { transform: scale(0.8); } }
/* The lantern leads, the card follows (owner, 2026-12-02): the card waits a
   moment, then eases in and out like the lantern's glide, landing just after it. */
.huda-tour-card { left: 0; top: 0; transition: transform 0.7s cubic-bezier(0.45, 0, 0.25, 1) 0.25s; }
@media (min-width: 768px) {
  .huda-tour-card { transition: transform 0.3s cubic-bezier(0.45, 0, 0.25, 1); }
}
.huda-tour-card.huda-tour-card-dock { transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1); }
.huda-tour-card.huda-tour-card-hop { transition: none; animation: huda-tour-hop 0.24s ease-out both; }
/* (Two names: a second move restarts the fade.) */
.huda-tour-card.huda-tour-card-hop2 { transition: none; animation: huda-tour-hop2 0.24s ease-out both; }
@keyframes huda-tour-hop2 { from { opacity: 0; } to { opacity: 1; } }
@keyframes huda-tour-hop { from { opacity: 0; } to { opacity: 1; } }
.huda-tour-bead { transition: width 0.4s ease, background-color 0.4s ease; }
@keyframes huda-tour-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes huda-tour-breathe { 0%, 100% { box-shadow: 0 0 0 1px rgba(253, 230, 138, 0.5), 0 0 18px 3px rgba(251, 191, 36, 0.26); }
  50% { box-shadow: 0 0 0 1px rgba(253, 230, 138, 0.75), 0 0 28px 7px rgba(251, 191, 36, 0.4); } }
@media (prefers-reduced-motion: reduce) {
  .huda-tour, .huda-tour-halo, .huda-tour-card, .huda-tour-card.huda-tour-card-dock, .huda-tour-bead, .huda-tour-lantern, .huda-tour-veil { transition: none; }
  .huda-tour-halo, .huda-tour-swap, .huda-tour-point, .huda-tour-card.huda-tour-card-hop, .huda-tour-card.huda-tour-card-hop2 { animation: none; }
  .huda-tour-rail, .huda-tour-knot, .huda-tour-thread, .huda-tour-grow, .huda-tour-card-in { animation: none; }
  .huda-tour-fall, .huda-tour-splash, .huda-tour-rail-out, .huda-tour-thread-out, .huda-tour-knot-out { display: none; }
}
`;

/** The invite's crescent (gold, lit from the right). */
function CrescentArt() {
  return (
    <svg viewBox="0 0 48 48" className="huda-invite-crescent relative block h-full w-full overflow-visible">
      <defs>
        <linearGradient id="huda-crescent-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff0c2" />
          <stop offset="55%" stopColor="#f3c869" />
          <stop offset="100%" stopColor="#c98f2c" />
        </linearGradient>
      </defs>
      <path
        d="M30.5 6.5A19 19 0 1 0 41.5 36 15.5 15.5 0 1 1 30.5 6.5Z"
        fill="url(#huda-crescent-gold)"
      />
    </svg>
  );
}

/** A faint mosque on the card's lower corner (decoration). */
function MosqueArt() {
  return (
    <svg viewBox="0 0 72 40" aria-hidden="true" className="huda-invite-mosque pointer-events-none absolute bottom-0 end-2">
      <defs>
        <linearGradient id="huda-mosque-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f0cf7a" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#f0cf7a" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <g fill="url(#huda-mosque-gold)">
        <rect x="64" y="6" width="3" height="34" rx="1" />
        <path d="M65.5 1 L67 6 H64 Z" />
        <rect x="6" y="18" width="2.4" height="22" rx="1" />
        <path d="M7.2 14 L8.4 18 H6 Z" />
        <path d="M24 40 V28 A12 12 0 0 1 48 28 V40 Z" />
        <path d="M36 15 v-4" stroke="#f0cf7a" strokeOpacity="0.7" strokeWidth="1" />
        <path d="M13 40 V32 A6 6 0 0 1 25 32 V40 Z" />
        <path d="M47 40 V32 A6 6 0 0 1 59 32 V40 Z" />
      </g>
    </svg>
  );
}

const CHIP_CSS = `
.huda-invite { --moon: 56px; --card-w: 320px; display: flex; align-items: flex-start; gap: 14px; }
/* The crescent alone, a tap target in a free corner of the sky. */
.huda-invite-mini { display: flex; align-items: center; gap: 6px; height: ${MINI_MOON}px; border-radius: 9999px; padding: 0; background: none; border: 0;
  animation: huda-invite-moon-in 1.2s cubic-bezier(0.22, 1, 0.36, 1) both; transition: left 0.9s cubic-bezier(0.22, 1, 0.36, 1), top 0.9s cubic-bezier(0.22, 1, 0.36, 1); }
.huda-invite-mini .huda-invite-moon { width: ${MINI_MOON}px; height: ${MINI_MOON}px; flex: none; margin: 0; animation: none; }
/* Says it's a button: a small gold-edged tag beside the crescent. */
.huda-invite-mini-label { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; border-radius: 9999px; padding: 5px 11px;
  font-size: 12px; font-weight: 600; color: #fbeec8; background: rgba(20, 16, 10, 0.72); border: 1px solid rgba(240, 207, 122, 0.4);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  animation: huda-invite-in 0.9s cubic-bezier(0.22, 1, 0.36, 1) 1.2s both; }
.huda-invite-mini:focus-visible { outline: 2px solid rgba(240, 207, 122, 0.8); outline-offset: 4px; }
/* Waiting for room: out of sight, its animations held at their start. */
.huda-invite { transition: opacity 0.6s ease, visibility 0.6s; }
.huda-invite-wait { opacity: 0; visibility: hidden; pointer-events: none; }
.huda-invite-wait, .huda-invite-wait * { animation-play-state: paused !important; }
.huda-invite-glide { transition: opacity 0.6s ease, visibility 0.6s, top 0.9s cubic-bezier(0.22, 1, 0.36, 1), left 0.9s cubic-bezier(0.22, 1, 0.36, 1); }
/* First the crescent rises into the sky, then, 1.5 s on, the card. */
.huda-invite-moon { animation: huda-invite-moon-in 1.2s cubic-bezier(0.22, 1, 0.36, 1) both; }
.huda-invite-side { flex-direction: row; }
/* Phone: one compact row — crescent, question, Begin, × (owner, 2026-11-28). */
.huda-invite-stacked { --moon: 30px; display: block; width: min(400px, calc(100vw - 32px)); }
@media (min-width: 768px) and (max-width: 1199px) { .huda-invite { --moon: 44px; --card-w: 280px; gap: 10px; } }
@media (max-width: 767px) { .huda-invite { --card-w: 320px; } }

.huda-invite-moon { position: relative; flex: none; width: var(--moon); height: var(--moon); margin-top: 6px; }
.huda-invite-stacked .huda-invite-moon { position: absolute; top: 50%; inset-inline-start: 14px; margin: calc(var(--moon) / -2) 0 0; z-index: 1; }
.huda-invite-crescent { filter: drop-shadow(0 0 6px rgba(245, 190, 90, 0.55)); animation: huda-invite-float 8s ease-in-out 1.2s infinite; }
.huda-invite-halo { position: absolute; inset: -60%; border-radius: 9999px; pointer-events: none;
  background: radial-gradient(closest-side, rgba(245, 190, 90, 0.3), rgba(245, 190, 90, 0.1) 55%, transparent 100%);
  animation: huda-invite-breathe 6s ease-in-out infinite; }
.huda-invite-ripple { position: absolute; inset: 0; border-radius: 9999px; pointer-events: none;
  border: 1.5px solid rgba(240, 207, 122, 0.7); opacity: 0; animation: huda-invite-ripple 6s ease-out 0.3s infinite; }
.huda-invite-spark { position: absolute; width: 4px; height: 4px; border-radius: 9999px; background: #ffe7a6;
  box-shadow: 0 0 8px 1px rgba(246, 217, 138, 0.95); opacity: 0; animation: huda-invite-spark 5s ease-out 1s infinite; }
.huda-invite-spark-0 { left: 6%; top: 72%; animation-delay: 0s; }
.huda-invite-spark-1 { left: 86%; top: 14%; animation-delay: 0.7s; width: 3px; height: 3px; }
.huda-invite-spark-2 { left: 64%; top: 96%; animation-delay: 1.4s; }
.huda-invite-spark-3 { left: -18%; top: 24%; animation-delay: 2.1s; width: 3px; height: 3px; }
.huda-invite-spark-4 { left: 108%; top: 58%; animation-delay: 0.35s; width: 3px; height: 3px; }
.huda-invite-spark-5 { left: 36%; top: -16%; animation-delay: 1.05s; }
.huda-invite-spark-6 { left: -8%; top: 100%; animation-delay: 1.75s; width: 3px; height: 3px; }
.huda-invite-spark-7 { left: 96%; top: 92%; animation-delay: 2.45s; width: 3px; height: 3px; }

.huda-invite-card { position: relative; overflow: hidden; width: min(var(--card-w), calc(100vw - 32px));
  border-radius: 20px; border: 1px solid rgba(240, 207, 122, 0.28);
  background: linear-gradient(155deg, rgba(36, 30, 20, 0.86), rgba(10, 12, 14, 0.9) 60%);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45), 0 0 18px rgba(245, 184, 74, 0.08);
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  padding: 18px 40px 18px 20px;
  transform-origin: 0 20%;
  animation: huda-invite-in 1.1s cubic-bezier(0.22, 1, 0.36, 1) 1.5s both; }
[dir=rtl] .huda-invite-card { padding: 18px 20px 18px 40px; transform-origin: 100% 20%; }
.huda-invite-stacked .huda-invite-card { width: 100%; display: flex; align-items: center; gap: 8px; padding: 6px 6px 6px 54px; border-radius: 9999px; transform-origin: 10% 50%; }
[dir=rtl].huda-invite-stacked .huda-invite-card { padding: 6px 54px 6px 6px; transform-origin: 90% 50%; }
.huda-invite-stacked .huda-invite-title { order: 1; flex: 1; min-width: 0; font-size: 14px; line-height: 1.25; }
.huda-invite-stacked .huda-invite-text, .huda-invite-stacked .huda-invite-mosque { display: none; }
.huda-invite-stacked .huda-invite-go { order: 2; flex: none; margin: 0; min-height: 40px; padding: 6px 14px; font-size: 13px; }
.huda-invite-stacked .huda-invite-close { order: 3; position: static; flex: none; width: 36px; height: 36px; }
/* The animated accent: a 1.5px gold light running round all four edges
   (a turning conic light, masked to the border ring). */
.huda-invite-accent { position: absolute; inset: 0; border-radius: inherit; padding: 1.5px; pointer-events: none; overflow: hidden;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.huda-invite-accent::before { content: ""; position: absolute; left: 50%; top: 50%; width: 220%; aspect-ratio: 1; translate: -50% -50%;
  background: conic-gradient(from 0deg, transparent 0deg 250deg, rgba(255, 228, 160, 0.15) 290deg, rgba(255, 236, 180, 0.95) 340deg, transparent 360deg);
  animation: huda-invite-orbit 7s linear 2.6s infinite; }
.huda-invite-mosque { width: 64px; height: 36px; opacity: 0.55; }
.huda-invite-title { font-size: 16px; line-height: 1.3; }
.huda-invite-text { margin-top: 6px; font-size: 13px; line-height: 1.45; position: relative; }
.huda-invite-go { margin-top: 14px; padding: 7px 16px; font-size: 14px; min-height: 36px;
  background: linear-gradient(180deg, #f6d98a, #e2ad4b); box-shadow: inset 0 0 0 1px rgba(255, 236, 180, 0.45), 0 2px 8px rgba(245, 184, 74, 0.25); }
.huda-invite-go:hover { filter: brightness(1.07); }
.huda-invite-close { width: 30px; height: 30px; }
@media (min-width: 768px) and (max-width: 1199px) {
  .huda-invite-card { padding: 15px 36px 15px 16px; }
  .huda-invite-title { font-size: 15px; }
  .huda-invite-text { font-size: 12px; }
  .huda-invite-go { margin-top: 12px; font-size: 13px; padding: 6px 14px; min-height: 34px; }
  .huda-invite-mosque { width: 54px; height: 30px; }
}
@media (max-width: 767px) {
  .huda-invite-title { font-size: 15px; }
  .huda-invite-text { font-size: 12.5px; margin-top: 4px; }
  /* Touch: a full 40px tap target. */
  .huda-invite-go { margin-top: 10px; min-height: 40px; padding: 8px 18px; }
  .huda-invite-close { width: 36px; height: 36px; top: 4px; inset-inline-end: 4px; }
  .huda-invite-mosque { width: 50px; height: 28px; }
}
/* Short screens (phone landscape): no description, tighter. */
@media (max-height: 480px) {
  .huda-invite { --card-w: 270px; }
  .huda-invite-text { display: none; }
  .huda-invite-go { margin-top: 8px; min-height: 36px; padding: 6px 14px; }
}
@keyframes huda-invite-in { from { opacity: 0; transform: translateY(8px) scale(0.88); } to { opacity: 1; transform: none; } }
@keyframes huda-invite-moon-in { from { opacity: 0; transform: translateY(14px) scale(0.7); } to { opacity: 1; transform: none; } }
@keyframes huda-invite-float { 0%, 100% { transform: translateY(0) rotate(-3deg); } 50% { transform: translateY(-6px) rotate(3deg); } }
@keyframes huda-invite-breathe { 0%, 100% { opacity: 0.65; transform: scale(0.92); } 50% { opacity: 1; transform: scale(1.08); } }
@keyframes huda-invite-ripple { 0% { opacity: 0.85; transform: scale(0.7); } 45%, 100% { opacity: 0; transform: scale(2.6); } }
@keyframes huda-invite-spark { 0% { opacity: 0; transform: translateY(6px) scale(0.4); } 30% { opacity: 1; transform: translateY(0) scale(1.1); } 100% { opacity: 0; transform: translateY(-18px) scale(0.6); } }
@keyframes huda-invite-orbit { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .huda-invite-moon, .huda-invite-crescent, .huda-invite-card, .huda-invite-accent::before, .huda-invite-halo { animation: none; }
  .huda-invite-glide { transition: opacity 0.6s ease, visibility 0.6s; }
  .huda-invite-ripple, .huda-invite-spark { display: none; }
}
`;
