"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { useUiLang, isRtl } from "@/lib/uiLang";
import { tourT } from "@/lib/i18n/tour";
import { afterSplash, afterStage, finishStage } from "@/lib/onboarding";
import { useDialogFocus } from "@/lib/useDialogFocus";
import { OPEN_TOUR_EVENT, TIP_STEPS, TOUR_STATE_EVENT, TOUR_DONE_KEY, TOUR_STEPS, TOUR_TIP_EVENT, type TourStep } from "@/lib/tour/steps";
import { LanternArt } from "@/components/feedback/FeedbackLantern";
import { useOnlyOneSheet } from "@/lib/useOnlyOneSheet";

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
// Lantern ↔ control and lantern ↔ card.
const NEAR = 6;
// The yellow ring round the control sits this far outside it; under a
// control the lantern's hook ring sits on the ring's lowest point (owner,
// 2026-11-28: merged into the yellow ring, no thread of its own).
const HALO_PAD = 5;
const HOOK_ON_RING = 3;
const CARD_GAP = 10;
// The lantern's glide: an ease-in-out move (smootherstep — it speeds up and
// slows down gently, with no jolt at either end), 0.5–0.9 s by distance. A
// spring either ran past and came back (a push) or crept in at the end
// (slow) — owner, 2026-11-28: "ease in, ease out".
const GLIDE_MIN_S = 0.5;
const GLIDE_MAX_S = 0.9;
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

type Rect = { x: number; y: number; w: number; h: number; r: string };
type Point = { x: number; y: number };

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

function findTarget(name: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)) {
    // A `display: contents` wrapper has no box: its first child is the control.
    const node = getComputedStyle(el).display === "contents" ? (el.firstElementChild as HTMLElement | null) : el;
    if (!node) continue;
    const r = node.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    if (r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
    if (node.checkVisibility && !node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (node.closest("[aria-hidden=true], [inert]")) continue;
    return node;
  }
  return null;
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

/** The greeting (As-salamu alaykum + its tagline): the opening and closing
 *  cards hang from a line under it. */
function greetingRect(): DOMRect | null {
  const el = document.querySelector<HTMLElement>('[data-tour-anchor="greeting"]');
  const r = el?.getBoundingClientRect();
  if (!el || !r || r.height < 8 || r.bottom <= 0 || r.top >= innerHeight) return null;
  if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return null;
  return r;
}

export function FirstVisitTour() {
  const lang = useUiLang();
  const reduce = useReducedMotion();
  const [steps, setSteps] = useState<TourStep[] | null>(null);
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
  /** Where the lantern's hook is going (this step) — read by the frame loop. */
  const goal = useRef<Point | null>(null);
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

  // Read when the tour starts (a language change mustn't restart it).
  const langRef = useRef(lang);
  langRef.current = lang;
  const start = useCallback(() => {
    tipRef.current = false;
    const list = inScreenOrder(TOUR_STEPS.filter(present), isRtl(langRef.current));
    setIndex(0);
    setSteps(list);
  }, []);

  // First visit: after the onboarding prompts. Otherwise the stage passes at once.
  useEffect(() => {
    const viaSearch = window.location.hash === "#search" || window.location.hash === "#browse";
    if (isDone() || viaSearch) {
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
  }, [start]);

  // One-off tips: once per browser, never over the tour, and only once the
  // control is on screen (the action that shows it has only just run).
  useEffect(() => {
    const onTip = (e: Event) => {
      const name = (e as CustomEvent<string>).detail;
      const tip = TIP_STEPS[name];
      if (!tip || tipSeen(name)) return;
      window.setTimeout(() => {
        if (tip.target && !findTarget(tip.target)) return;
        setSteps((cur) => {
          if (cur) return cur;
          markTipSeen(name);
          tipRef.current = true;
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
      const list = inScreenOrder(TOUR_STEPS.filter(present), isRtl(langRef.current));
      const at = here ? list.indexOf(here) : -1;
      if (at < 0) return;
      setSteps(list);
      setIndex(at);
    };
    window.dispatchEvent(new CustomEvent(TOUR_STATE_EVENT, { detail: true }));
    const timer = window.setTimeout(reorder, 900);
    return () => {
      window.clearTimeout(timer);
      window.dispatchEvent(new CustomEvent(TOUR_STATE_EVENT, { detail: false }));
    };
  }, [folded]);

  // Settings › App tour.
  useEffect(() => {
    window.addEventListener(OPEN_TOUR_EVENT, start);
    return () => window.removeEventListener(OPEN_TOUR_EVENT, start);
  }, [start]);

  const close = useCallback(() => {
    const wasTip = tipRef.current;
    tipRef.current = false;
    window.clearTimeout(closingTimer.current);
    setClosing(false);
    if (!wasTip) markDone();
    setSteps(null);
    setRect(null);
    goal.current = null;
    motion.current = null;
    if (!wasTip) finishStage("tour");
  }, []);

  const step = steps?.[index];
  const last = steps ? index === steps.length - 1 : false;
  useEffect(() => () => window.clearTimeout(closingTimer.current), []);
  /** OK on the last card: on the hanging card, everything draws back first. */
  const finish = (hungNow: boolean) => {
    if (!hungNow || reduce) return close();
    if (closing) return;
    setClosing(true);
    closingTimer.current = window.setTimeout(close, CLOSE_MS);
  };

  // The window resized (phone ↔ desktop layout): the controls moved, so the
  // order is worked out again; the lantern stays on the control it is on.
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => {
    if (!open) return;
    let timer = 0;
    const reorder = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (tipRef.current) return;
        const here = stepRef.current;
        const list = inScreenOrder(TOUR_STEPS.filter(present), isRtl(langRef.current));
        const at = here ? list.indexOf(here) : -1;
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

  // Follow the control: layout shifts, rotation, the keyboard, resize.
  useLayoutEffect(() => {
    if (!step) return;
    const measure = () => {
      setView((v) => (v.w === innerWidth && v.h === innerHeight ? v : { w: innerWidth, h: innerHeight }));
      const el = step.target ? findTarget(step.target) : null;
      setRect(el ? rectOf(el) : null);
      const g = step.target ? null : greetingRect();
      setGreet((p) =>
        !g ? null : p && p.top === g.top && p.bottom === g.bottom && p.w === g.width ? p : { top: g.top, bottom: g.bottom, w: g.width }
      );
      const c = cardRef.current;
      if (c) setCard((p) => (p.w === c.offsetWidth && p.h === c.offsetHeight ? p : { w: c.offsetWidth, h: c.offsetHeight }));
    };
    measure();
    const id = window.setInterval(measure, 400);
    addEventListener("resize", measure);
    visualViewport?.addEventListener("resize", measure);
    return () => {
      window.clearInterval(id);
      removeEventListener("resize", measure);
      visualViewport?.removeEventListener("resize", measure);
    };
  }, [step, lang]);

  // A control that has gone since the tour began is stepped over.
  const go = useCallback(
    (dir: 1 | -1) => {
      if (!steps) return;
      let i = index + dir;
      while (i > 0 && i < steps.length - 1 && !present(steps[i])) i += dir;
      if (i < 0) return;
      if (i >= steps.length) return close();
      setIndex(i);
    },
    [steps, index, close]
  );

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
    };
    const tick = (now: number) => {
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      const g = goal.current;
      let ax = 0;
      let arrived = true;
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
        if (g.x !== move.tx || g.y !== move.ty) {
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
            dur: Math.min(GLIDE_MAX_S, Math.max(GLIDE_MIN_S, 0.45 + dist * GLIDE_S_PER_PX)),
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
      close();
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const forward = (e.key === "ArrowRight") !== isRtl(lang);
      go(forward ? 1 : -1);
    }
  };

  if (!open || !step || typeof document === "undefined") return null;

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
  if (rect) {
    const cx = rect.x + rect.w / 2;
    // A control at a side edge (the feedback lantern): hung from its ring
    // too, even if half the lantern is off screen (owner, 2026-11-28).
    const atSide = cx < EDGE + LANTERN_W || cx > vw - EDGE - LANTERN_W;
    const below = atSide || rect.y + rect.h / 2 < vh / 2;
    const hx = atSide ? cx : Math.max(EDGE + LANTERN_W / 2, Math.min(vw - EDGE - LANTERN_W / 2, cx));
    const hy = below ? rect.y + rect.h + HALO_PAD - HOOK_ON_RING : rect.y - NEAR - LANTERN_H;
    hook = { x: hx, y: hy };
    cardY = below ? hy + LANTERN_H + CARD_GAP : hy - CARD_GAP - cardH;
    cardY = Math.max(EDGE, Math.min(vh - cardH - EDGE, cardY));
    cardX = Math.max(EDGE, Math.min(vw - cardW - EDGE, cx - cardW / 2));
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
  const hung = !rect && greet !== null && hook.y === greet.bottom + RAIL_GAP + THREAD;
  railY.current = hung ? greet!.bottom + RAIL_GAP : null;
  const quiet = hung && index > 0;
  hangMode.current = { hung, quiet };
  if (hung) hangAt.current = { left: vw / 2, top: greet!.bottom + RAIL_GAP, w: Math.min(cardW * 0.75, 260) };
  goal.current = hook;
  // The pool of light: on the control, else round the lantern and its card.
  const tx = rect ? rect.x + rect.w / 2 : vw / 2;
  // Hung: the light takes in the greeting above as well.
  const lightTop = hung ? greet!.top : cardY;
  const ty = rect ? rect.y + rect.h / 2 : hung ? (lightTop + cardY + cardH) / 2 : cardY + cardH / 2 - 20;
  const rx = rect ? Math.max(rect.w * 0.95, 46) + 26 : hung ? Math.max(cardW, greet!.w) * 0.8 : cardW * 0.9;
  const ry = rect ? Math.max(rect.h * 0.95, 40) + 26 : hung ? (cardY + cardH - lightTop) * 0.75 : cardH * 1.25;
  const railW = Math.min(cardW * 0.75, 260);
  // The drop of light leaves from the lamp's centre (below the knot).
  const dropTop = THREAD + Math.round(LANTERN_H * 0.55);
  const dropFall = Math.max(0, cardY + cardH / 2 - (railY.current ?? 0) - dropTop);
  const total = steps!.length;
  const titleId = "huda-tour-title";
  const textId = "huda-tour-text";

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={textId}
      dir={isRtl(lang) ? "rtl" : "ltr"}
      onKeyDown={onKeyDown}
      className={`huda-tour${quiet ? " huda-tour-quiet" : ""}${closing ? " huda-tour-closing" : ""} fixed inset-0 z-[300] select-none outline-none`}
      style={
        {
          "--tx": `${tx}px`,
          "--ty": `${ty}px`,
          "--rx": `${rx}px`,
          "--ry": `${ry}px`,
        } as React.CSSProperties
      }
    >
      <style>{TOUR_CSS}</style>
      {/* The night around the lantern's light; taps on it do nothing. */}
      <div className="huda-tour-veil absolute inset-0" aria-hidden="true" />
      {rect && (
        <div
          className="huda-tour-halo pointer-events-none absolute"
          aria-hidden="true"
          style={{ left: rect.x - HALO_PAD, top: rect.y - HALO_PAD, width: rect.w + HALO_PAD * 2, height: rect.h + HALO_PAD * 2, borderRadius: `calc(${rect.r} + ${HALO_PAD}px)` }}
        />
      )}

      {/* Opening / closing card: a line draws out from a knot at its centre
          under the greeting, the lantern drops on a thread tied to the knot
          and swings to rest like a pendulum, then the card comes (owner,
          2026-11-28, after a hanging-charm video). Order: a dot under the
          tagline → it parts into the line both ways → the thread comes down
          from the centre → the lantern grows at its end → a drop of light
          falls from it a second after it has grown → the card opens out of
          the drop. */}
      {hung && (
        <div key={`hang-${index}`} className="pointer-events-none absolute" style={{ left: vw / 2, top: railY.current ?? 0 }} aria-hidden="true">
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
      {!hung && leaving && (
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
        <LanternArt glow />
      </div>

      <div
        ref={cardRef}
        className="huda-tour-card absolute"
        style={{ width: cardW, transform: `translate3d(${cardX}px, ${cardY}px, 0)`, pointerEvents: closing ? "none" : undefined }}
      >
        <div className={`${hung ? (closing ? "huda-tour-card-out " : quiet ? "" : "huda-tour-card-in ") : ""}relative overflow-hidden rounded-[22px] border border-amber-200/25 bg-[#0d0b08]/[0.92] px-5 pb-4 pt-4 text-sand-50 shadow-[0_24px_60px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,236,190,0.08)] backdrop-blur-xl`}>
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

          <div aria-live="polite" className="relative">
            {total > 1 && (
              <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-amber-200/60">
                {tourT(lang, "{n} of {total}", { n: index + 1, total })}
              </p>
            )}
            <h2 id={titleId} className="text-[17px] font-semibold leading-snug text-amber-100">
              {tourT(lang, step.title)}
            </h2>
            <p id={textId} className="mt-1.5 text-[13.5px] leading-relaxed text-sand-100/85">
              {tourT(lang, step.text)}
            </p>
          </div>

          {/* Beads (a tasbih), one per step: the lit one is here. A one-card
              tip has none, nor a counter. */}
          <div className={`relative mt-3.5 items-center gap-[5px] ${total > 1 ? "flex" : "hidden"}`} aria-hidden="true">
            {steps!.map((_, i) => (
              <span
                key={i}
                className={`huda-tour-bead h-[5px] rounded-full ${
                  i === index ? "w-4 bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]" : i < index ? "w-[5px] bg-amber-200/50" : "w-[5px] bg-white/15"
                }`}
              />
            ))}
          </div>

          <div className="relative mt-3.5 flex items-center gap-2">
            {!last && (
              <button
                type="button"
                onClick={close}
                aria-label={tourT(lang, "Skip the tour")}
                className="-ms-2 rounded-full px-2.5 py-2 text-[13px] font-medium text-sand-200/70 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
              >
                {tourT(lang, "Skip")}
              </button>
            )}
            <span className="flex-1" />
            {index > 0 && (
              <button
                type="button"
                onClick={() => go(-1)}
                className="rounded-full border border-white/15 px-3.5 py-2 text-[13px] font-medium text-sand-100 transition-colors hover:border-white/30 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300 cursor-pointer"
              >
                {tourT(lang, "Back")}
              </button>
            )}
            <button
              ref={primaryRef}
              type="button"
              onClick={() => (last ? finish(hung) : go(1))}
              className="rounded-full bg-amber-300 px-5 py-2 text-[13px] font-semibold text-[#1a1206] shadow-[0_4px_18px_rgba(252,211,77,0.35)] transition-transform hover:bg-amber-200 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 cursor-pointer"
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
  box-shadow: 0 0 10px 2px rgba(252,211,77,0.8); animation: huda-fall 0.65s cubic-bezier(0.55, 0, 1, 0.45) 3.4s both; }
/* The drop lands where the card's centre will be, and grows into the card. */
.huda-tour-card-in { animation: huda-card-in 1s cubic-bezier(0.3, 0.7, 0, 1) 4.05s both; }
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
  animation: huda-splash 0.9s cubic-bezier(0.2, 0.7, 0.3, 1) 4.05s both; }
@keyframes huda-splash { 0% { transform: scale(0.3); opacity: 0; } 15% { opacity: 1; } 100% { transform: scale(9); opacity: 0; } }
@property --tx { syntax: "<length>"; inherits: true; initial-value: 50vw; }
@property --ty { syntax: "<length>"; inherits: true; initial-value: 40vh; }
@property --rx { syntax: "<length>"; inherits: true; initial-value: 60vmax; }
@property --ry { syntax: "<length>"; inherits: true; initial-value: 60vmax; }
.huda-tour {
  transition: --tx 0.75s cubic-bezier(0.32, 0.72, 0, 1), --ty 0.75s cubic-bezier(0.32, 0.72, 0, 1),
    --rx 0.75s cubic-bezier(0.32, 0.72, 0, 1), --ry 0.75s cubic-bezier(0.32, 0.72, 0, 1);
  animation: huda-tour-in 0.6s ease-out both;
}
.huda-tour-veil {
  background: radial-gradient(var(--rx) var(--ry) at var(--tx) var(--ty),
    rgba(255, 214, 140, 0.10) 0%, rgba(255, 190, 100, 0.05) 42%, rgba(9, 6, 3, 0.62) 72%, rgba(4, 3, 2, 0.86) 100%);
}
.huda-tour-halo {
  box-shadow: 0 0 0 1px rgba(253, 230, 138, 0.55), 0 0 22px 4px rgba(251, 191, 36, 0.32);
  transition: left 0.75s cubic-bezier(0.32, 0.72, 0, 1), top 0.75s cubic-bezier(0.32, 0.72, 0, 1),
    width 0.75s cubic-bezier(0.32, 0.72, 0, 1), height 0.75s cubic-bezier(0.32, 0.72, 0, 1);
  animation: huda-tour-breathe 2.8s ease-in-out infinite;
}
.huda-tour-card { left: 0; top: 0; transition: transform 0.75s cubic-bezier(0.32, 0.72, 0, 1); }
.huda-tour-bead { transition: width 0.4s ease, background-color 0.4s ease; }
@keyframes huda-tour-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes huda-tour-breathe { 0%, 100% { box-shadow: 0 0 0 1px rgba(253, 230, 138, 0.5), 0 0 18px 3px rgba(251, 191, 36, 0.26); }
  50% { box-shadow: 0 0 0 1px rgba(253, 230, 138, 0.75), 0 0 28px 7px rgba(251, 191, 36, 0.4); } }
@media (prefers-reduced-motion: reduce) {
  .huda-tour, .huda-tour-halo, .huda-tour-card, .huda-tour-bead { transition: none; }
  .huda-tour-halo { animation: none; }
  .huda-tour-rail, .huda-tour-knot, .huda-tour-thread, .huda-tour-grow, .huda-tour-card-in { animation: none; }
  .huda-tour-fall, .huda-tour-splash, .huda-tour-rail-out, .huda-tour-thread-out, .huda-tour-knot-out { display: none; }
}
`;
