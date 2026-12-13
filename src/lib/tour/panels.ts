/**
 * Where a step's panel will open, before the tap (design D13): the card is
 * placed clear of it from the start, so the tap doesn't move the card.
 * What was seen open at this screen size wins; else the desktop layout of
 * the header's popovers (measured at 1024–1800: they hang from the header,
 * at the control's outer edge). Bottom sheets need none: the tour caps them
 * below the card (sheetCapCss).
 */
import { intersects, type Box, type View } from "./holes";

const seen = new Map<string, Box>();
const key = (target: string, view: View) => `${target}@${Math.round(view.w)}x${Math.round(view.h)}`;

/** A panel seen open and settled: the next time, the card is placed clear of it. */
export function rememberPanel(target: string, view: View, box: Box): void {
  seen.set(key(target, view), { x: box.x, y: box.y, w: box.w, h: box.h });
}

export function forgetPanels(): void {
  seen.clear();
}

export function expectedPanel(target: string | undefined, control: Box | null, view: View): Box | null {
  if (!target || !control) return null;
  const known = seen.get(key(target, view));
  if (known) return known;
  const wide = view.w >= 1024;
  // The header's end side (right in LTR, left in RTL): the popovers line up
  // with it.
  const atEnd = control.x + control.w / 2 >= view.w / 2;
  const bottom = control.y + control.h;
  const room = (y: number) => Math.max(0, view.h - y - 16);
  switch (target) {
    case "tajweed": {
      // Tablet too: the popover keeps 32 px from the screen's end edge.
      if (view.w < 700) return null;
      const w = 288;
      const x = atEnd ? view.w - 32 - w : 32;
      const y = bottom + 13;
      return { x, y, w, h: Math.min(411, room(y)) };
    }
    case "reciter": {
      if (!wide) return null;
      const w = 384;
      const y = bottom + 8;
      return { x: atEnd ? control.x + control.w - w : control.x, y, w, h: room(y) };
    }
    case "browse":
    case "account": {
      if (!wide) return null;
      const w = 448;
      const y = control.y;
      return { x: atEnd ? control.x + control.w - w : control.x, y, w, h: target === "browse" ? room(y) : Math.min(486, room(y)) };
    }
    default:
      return null;
  }
}

/**
 * The card stays exactly where it was before the tap when the opened panel
 * leaves it clear (D13). Phones (no room beside the card) move it, gliding.
 */
export function cardStays(before: Box, panel: Box, narrow: boolean, pad = 4): boolean {
  if (narrow) return false;
  return !intersects(before, { x: panel.x - pad, y: panel.y - pad, w: panel.w + pad * 2, h: panel.h + pad * 2 });
}
