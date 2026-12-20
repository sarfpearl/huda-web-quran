/*
 * The tap-to-try tour's geometry (REQ-007), pure so it can be tested:
 * - blockerRects: the tap-blocking rectangles around the "holes" (the real
 *   controls the user may tap); everything else on screen swallows taps.
 * - placeCard: where the lantern's hook and the card go for a control, with
 *   the flip rule (never over the control or an opened panel) and the dock
 *   mode (a sheet is open: a compact card at the top).
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface View {
  w: number;
  h: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * The viewport cut into horizontal bands around the padded holes (clamped to
 * the view, overlapping holes merged): every rect returned is a blocker; the
 * blockers plus the holes cover the view exactly, without overlapping. No
 * holes: one rect, the whole view.
 */
export function blockerRects(view: View, holes: Box[], pad = 4): Box[] {
  const W = Math.max(0, view.w);
  const H = Math.max(0, view.h);
  const cut = holes
    .map((b) => {
      const x0 = clamp(b.x - pad, 0, W);
      const y0 = clamp(b.y - pad, 0, H);
      const x1 = clamp(b.x + b.w + pad, 0, W);
      const y1 = clamp(b.y + b.h + pad, 0, H);
      return { x0, y0, x1, y1 };
    })
    .filter((b) => b.x1 > b.x0 && b.y1 > b.y0);
  if (!cut.length) return W > 0 && H > 0 ? [{ x: 0, y: 0, w: W, h: H }] : [];
  const ys = [...new Set([0, H, ...cut.flatMap((b) => [b.y0, b.y1])])].sort((a, b) => a - b);
  const out: Box[] = [];
  for (let i = 0; i < ys.length - 1; i++) {
    const top = ys[i];
    const bottom = ys[i + 1];
    if (bottom <= top) continue;
    // The holes crossing this band, as x spans, merged.
    const spans = cut
      .filter((b) => b.y0 < bottom && b.y1 > top)
      .map((b) => [b.x0, b.x1] as [number, number])
      .sort((a, b) => a[0] - b[0]);
    const merged: [number, number][] = [];
    for (const s of spans) {
      const last = merged[merged.length - 1];
      if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
      else merged.push([s[0], s[1]]);
    }
    let x = 0;
    for (const [a, b] of merged) {
      if (a > x) out.push({ x, y: top, w: a - x, h: bottom - top });
      x = Math.max(x, b);
    }
    if (x < W) out.push({ x, y: top, w: W - x, h: bottom - top });
  }
  return out;
}

export function intersects(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
export function union(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

/**
 * Where a sheet opened in the tour may start (px from the top): under the
 * docked card for a control in the top half; else 180 px (room for the card).
 */
export function sheetTopFor(view: View, control: Box | null, cardH: number, haloPad = 5): number {
  if (!control || control.y + control.h / 2 >= view.h / 2) return 180;
  return Math.round(control.y + control.h + haloPad + 8 + cardH + 8);
}

export interface PlaceInput {
  view: View;
  /** The control. */
  control: Box;
  cardW: number;
  cardH: number;
  /** An opened panel beside the control (a popover): the card avoids it too. */
  panel?: Box | null;
  /** A sheet is open: the card docks, compact, at the top. */
  dock?: boolean;
  /** The safe area at the top (px). */
  safeTop?: number;
  edge?: number;
  lanternW?: number;
  lanternH?: number;
  /** The halo ring round the control, and the string between it and the
   *  lantern (px, ≥ 8: the lantern never touches the ring). */
  haloPad?: number;
  string?: number;
  near?: number;
  gap?: number;
}
export interface Placement {
  card: { x: number; y: number };
  hook: { x: number; y: number };
  /** The card sits below the control (else above). */
  below: boolean;
  /** No side has room: the compact card (title and beads hidden). */
  compact: boolean;
  dock: boolean;
}

/**
 * The lantern just under a control in the top half (the card under it), just
 * over one in the bottom half (the card over it). After clamping to the view,
 * a card that would still cover the control (+8 px) or the opened panel flips
 * to the other side; if neither side fits, the side with more room and the
 * compact card — never overlapping.
 */
export function placeCard(i: PlaceInput): Placement {
  const { view, control: r, cardW, cardH } = i;
  const EDGE = i.edge ?? 16;
  const LW = i.lanternW ?? 34;
  const LH = i.lanternH ?? 58;
  const HALO = i.haloPad ?? 5;
  const STRING = Math.max(8, i.string ?? 10);
  // The lantern stays whole inside the screen (≥ 8 px from either side).
  const SIDE = 8;
  const NEAR = i.near ?? 6;
  const GAP = i.gap ?? 10;
  const vw = view.w;
  const vh = view.h;
  const cx = r.x + r.w / 2;
  // On a phone (no room beside the card) the card is centred, the same on
  // every step; on wider screens it stays near its control.
  const narrow = vw - cardW < 2 * EDGE + 48;
  const cardX = narrow ? (vw - cardW) / 2 : clamp(cx - cardW / 2, EDGE, Math.max(EDGE, vw - cardW - EDGE));

  if (i.dock) {
    // Wide screens: the card stays where it was before the tap when the
    // sheet leaves it clear (owner, desktop 2026-12-13: no jump to the centre).
    if (!narrow && i.panel) {
      const stay = placeCard({ ...i, dock: false, panel: null });
      const S = i.panel;
      const g = i.gap ?? 10;
      if (!intersects({ x: stay.card.x, y: stay.card.y, w: cardW, h: cardH }, { x: S.x - g, y: S.y - g, w: S.w + g * 2, h: S.h + g * 2 }) && !stay.compact)
        return { ...stay, dock: true };
    }
    // Docked over an open sheet: the whole card just under the control's row
    // (never over the header buttons), between it and the sheet (which the
    // tour keeps shorter, sheetTopFor). The lantern is hidden meanwhile; its
    // hook stays on the control so it comes back from there.
    const x = narrow ? (vw - cardW) / 2 : clamp((vw - cardW) / 2, EDGE, Math.max(EDGE, vw - cardW - EDGE));
    const y = Math.max((i.safeTop ?? 0) + 8, r.y + r.h + HALO + 8);
    return { card: { x, y }, hook: { x: clamp(cx, SIDE + LW / 2, vw - SIDE - LW / 2), y: r.y + r.h + HALO + STRING }, below: true, compact: false, dock: true };
  }

  // A control at a side edge (the feedback lantern): hung from its ring.
  // Only a control cut by the screen's edge (the feedback lantern half past
  // it): any other control near an edge gets the whole lantern, clamped in.
  const atSide = r.x <= 1 || r.x + r.w >= vw - 1;
  const prefBelow = atSide || r.y + r.h / 2 < vh / 2;
  // (+6: room for its swing.)
  const hx = atSide ? clamp(cx, SIDE + 6 + LW / 2, vw - SIDE - 6 - LW / 2) : clamp(cx, EDGE + LW / 2, vw - EDGE - LW / 2);
  // Top half: the lantern hangs under the ring on its string; bottom half:
  // over it, tied to the ring's top by a short string — never touching it.
  const hookBelow = r.y + r.h + HALO + STRING;
  const hookAbove = r.y - HALO - STRING - LH;
  void NEAR;
  const minY = Math.max(EDGE, (i.safeTop ?? 0) + 8);
  const maxY = vh - cardH - EDGE;
  const ring: Box = { x: r.x - 8, y: r.y - 8, w: r.w + 16, h: r.h + 16 };
  const avoid = i.panel ? union(ring, i.panel) : ring;

  // Clear of the control's ring and of the opened panel (each on its own:
  // a panel off to the side leaves the card where it was — owner, desktop).
  const P0 = i.panel ? { x: i.panel.x - GAP, y: i.panel.y - GAP, w: i.panel.w + GAP * 2, h: i.panel.h + GAP * 2 } : null;
  const clear = (box: Box) => !intersects(box, ring) && !(P0 && intersects(box, P0));
  const at = (below: boolean) => {
    const y = below ? hookBelow + LH + GAP : hookAbove - GAP - cardH;
    let yc = clamp(y, minY, Math.max(minY, maxY));
    // Past an opened panel on that side, only when it is in the way.
    if (P0 && intersects({ x: cardX, y: yc, w: cardW, h: cardH }, P0)) {
      yc = clamp(below ? Math.max(y, avoid.y + avoid.h + GAP) : Math.min(y, avoid.y - GAP - cardH), minY, Math.max(minY, maxY));
    }
    return { y: yc, fits: clear({ x: cardX, y: yc, w: cardW, h: cardH }) };
  };
  const hook = (below: boolean) => ({ x: hx, y: below ? hookBelow : hookAbove });
  // Where it would hang with no panel: kept when the panel leaves it clear.
  {
    const y = prefBelow ? hookBelow + LH + GAP : hookAbove - GAP - cardH;
    const yc = clamp(y, minY, Math.max(minY, maxY));
    if (clear({ x: cardX, y: yc, w: cardW, h: cardH })) return { card: { x: cardX, y: yc }, hook: hook(prefBelow), below: prefBelow, compact: false, dock: false };
  }
  // A panel opening from the control's row (desktop's tajweed / reciter /
  // Surahs / Settings): the card beside it, under that row, before pushing
  // it past the panel (D13: the card is there before the tap, and stays).
  if (i.panel) {
    const P = i.panel;
    const y = clamp(r.y + r.h + HALO + 8, minY, Math.max(minY, maxY));
    const xs = [P.x - GAP - cardW, P.x + P.w + GAP];
    for (const x of xs) {
      if (x < EDGE || x + cardW > vw - EDGE) continue;
      const box = { x, y, w: cardW, h: cardH };
      if (clear(box)) return { card: { x, y }, hook: hook(true), below: true, compact: false, dock: false };
    }
  }
  const first = at(prefBelow);
  if (first.fits) return { card: { x: cardX, y: first.y }, hook: hook(prefBelow), below: prefBelow, compact: false, dock: false };
  const second = at(!prefBelow);
  if (second.fits) return { card: { x: cardX, y: second.y }, hook: hook(!prefBelow), below: !prefBelow, compact: false, dock: false };
  // Neither: the side with more room, the card against the avoided box.
  const roomBelow = vh - EDGE - (avoid.y + avoid.h);
  const roomAbove = avoid.y - minY;
  const below = roomBelow >= roomAbove;
  // (The compact card is shorter than cardH: against the edge it fits.)
  const y = below ? avoid.y + avoid.h + 2 : Math.max(minY, avoid.y - 2 - cardH);
  return { card: { x: cardX, y }, hook: hook(below), below, compact: true, dock: false };
}
