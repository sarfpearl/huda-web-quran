export interface TapPoint {
  x: number;
  y: number;
  t: number;
}

const REPEAT_TAP_MS = 500;
const REPEAT_TAP_DISTANCE_PX = 80;
const MOVE_SLOP_PX = 10;
const NEAR_MISS_PX = 20;

const EDITABLE_SELECTOR = "input, textarea, select, label, [contenteditable]";
const PLAYER_SHELL_SELECTOR = "[data-player-shell]";
const CONTROL_SELECTOR = "button, a, [role=button]";
/** Things with a tap of their own: never taken for a near miss of the button beside them. */
const OWN_TAP_SELECTOR = "[role=slider], [role=dialog], [aria-modal], .huda-tour-block";
/** How late Safari's own click for a tap can still arrive when the page is busy. */
const LATE_CLICK_MS = 700;

interface ActiveTap {
  x: number;
  y: number;
  area: Element | null;
  target: Element;
  touchedControl: Element | null;
  path: Element[];
  prevControl: Element | null;
  held: boolean;
}

interface LastTap extends TapPoint {
  area: Element | null;
  control: Element | null;
}

/**
 * Pure check for whether a new touchstart is a rapid repeat of the previous tap.
 * `prev.t` is the timestamp when the previous tap ended.
 */
export function isRepeatTap(prev: TapPoint, next: TapPoint): boolean {
  const dt = next.t - prev.t;
  if (dt < 0 || dt >= REPEAT_TAP_MS) return false;
  return Math.hypot(next.x - prev.x, next.y - prev.y) < REPEAT_TAP_DISTANCE_PX;
}

function asElement(target: EventTarget | null): Element | null {
  if (!target || typeof target !== "object") return null;
  const candidate = target as { closest?: unknown; parentElement?: unknown };
  if (typeof candidate.closest === "function") return target as Element;
  const parent = candidate.parentElement;
  if (parent && typeof (parent as { closest?: unknown }).closest === "function") {
    return parent as Element;
  }
  return null;
}

function eventTime(ev: Event): number {
  return typeof ev.timeStamp === "number" && Number.isFinite(ev.timeStamp)
    ? ev.timeStamp
    : Date.now();
}

function findControl(el: Element): Element | null {
  return el.closest(CONTROL_SELECTOR);
}

function findTapArea(el: Element): Element | null {
  return el.closest(PLAYER_SHELL_SELECTOR) ?? findControl(el);
}

function isConnectedNode(el: Element): boolean {
  return (el as { isConnected?: unknown }).isConnected !== false;
}

function collectPath(el: Element): Element[] {
  const path: Element[] = [];
  let cur: Element | null = el;
  while (cur) {
    path.push(cur);
    cur = cur.parentElement ?? null;
  }
  return path;
}

function firstConnected(path: Element[]): Element | null {
  for (const node of path) {
    if (isConnectedNode(node)) return node;
  }
  return null;
}

function getStyle(doc: Document, node: Element): CSSStyleDeclaration | null {
  try {
    if (doc.defaultView && typeof doc.defaultView.getComputedStyle === "function") {
      return doc.defaultView.getComputedStyle(node);
    }
    if (typeof globalThis.getComputedStyle === "function") {
      return globalThis.getComputedStyle(node);
    }
    return null;
  } catch {
    return null;
  }
}

/** Nothing (a sheet, its backdrop) lies over the control. */
function isUncovered(doc: Document, el: Element): boolean {
  if (typeof doc.elementFromPoint !== "function") return true;
  const r = el.getBoundingClientRect();
  const top = doc.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
  return top !== null && el.contains(top);
}

function isHiddenOverflow(style: CSSStyleDeclaration | null): boolean {
  if (!style) return false;
  return style.overflowY === "hidden" || style.overflow === "hidden";
}

function scrolls(overflow: string | undefined, size: number, visible: number): boolean {
  return (overflow === "auto" || overflow === "scroll") && size > visible;
}

function canScrollPage(doc: Document, el: Element): boolean {
  const docEl = doc.documentElement ?? null;
  const scrollingEl = doc.scrollingElement ?? docEl;

  let cur: Element | null = el;
  while (cur) {
    if (cur !== scrollingEl && cur !== docEl) {
      const style = getStyle(doc, cur);
      if (
        style &&
        (scrolls(style.overflowY || style.overflow, cur.scrollHeight, cur.clientHeight) ||
          scrolls(style.overflowX || style.overflow, cur.scrollWidth, cur.clientWidth))
      ) {
        return true;
      }
    }
    cur = cur.parentElement ?? null;
  }

  if (scrollingEl) {
    const rootStyle = getStyle(doc, scrollingEl);
    const docElStyle = docEl && docEl !== scrollingEl ? getStyle(doc, docEl) : rootStyle;
    if (isHiddenOverflow(rootStyle) || isHiddenOverflow(docElStyle)) {
      return false;
    }
    const sh = scrollingEl.scrollHeight;
    const ch = scrollingEl.clientHeight;
    if (typeof sh === "number" && typeof ch === "number" && sh > ch + 1) {
      return true;
    }
  }

  return false;
}

function isWithinRect(el: Element, x: number, y: number, marginPx: number): boolean {
  if (typeof el.getBoundingClientRect !== "function") return false;
  let rect: DOMRect;
  try {
    rect = el.getBoundingClientRect();
  } catch {
    return false;
  }
  if (
    !rect ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.right) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.bottom)
  ) {
    return false;
  }
  const dx = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
  const dy = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
  return Math.hypot(dx, dy) <= marginPx;
}

function isDisabledControl(el: Element): boolean {
  const btn = el.closest("button");
  if (!btn) return false;
  if ((btn as { disabled?: unknown }).disabled === true) return true;
  if (typeof btn.getAttribute === "function" && btn.getAttribute("aria-disabled") === "true") {
    return true;
  }
  return false;
}

/**
 * Prevents iOS Safari double-tap zoom during rapid single-finger taps on controls
 * and non-scrolling areas by cancelling the `touchstart` of repeat taps and
 * replaying one synthetic click on `touchend`. Returns a clean-up function.
 */
export function installTapZoomGuard(doc: Document): () => void {
  const opts = { passive: false, capture: true } as const;
  let current: ActiveTap | null = null;
  let last: LastTap | null = null;
  let detachNodeListeners: (() => void) | null = null;
  // Safari's own click: awaited since an ordinary tap / not wanted since a held one.
  let nativeDue = -Infinity;
  let heldAt = -Infinity;
  let heldPoint = { x: 0, y: 0 };

  const clearNodeListeners = () => {
    if (!detachNodeListeners) return;
    const detach = detachNodeListeners;
    detachNodeListeners = null;
    detach();
  };

  const reset = () => {
    clearNodeListeners();
    current = null;
    last = null;
  };

  const onTouchEnd = (ev: TouchEvent) => {
    if (!current) return;
    const active = current;
    current = null;
    clearNodeListeners();

    if (ev.touches.length > 0) {
      last = null;
      return;
    }

    const touch = ev.changedTouches[0];
    if (!touch) {
      last = null;
      return;
    }

    if (Math.hypot(touch.clientX - active.x, touch.clientY - active.y) > MOVE_SLOP_PX) {
      last = null;
      return;
    }

    const now = eventTime(ev);

    if (!active.held) {
      nativeDue = now;
      const control = active.touchedControl;
      last = {
        x: active.x,
        y: active.y,
        t: now,
        area: active.area,
        control: control && !isDisabledControl(control) ? control : null,
      };
      return;
    }

    heldAt = now;
    if (ev.cancelable) {
      ev.preventDefault();
    }

    let dispatchTarget: Element | null;
    if (
      !active.touchedControl &&
      active.prevControl &&
      isConnectedNode(active.prevControl) &&
      !active.target.closest(OWN_TAP_SELECTOR) &&
      isWithinRect(active.prevControl, touch.clientX, touch.clientY, NEAR_MISS_PX) &&
      isUncovered(doc, active.prevControl)
    ) {
      dispatchTarget = active.prevControl;
    } else {
      dispatchTarget = firstConnected(active.path);
    }

    if (!dispatchTarget || isDisabledControl(dispatchTarget)) {
      last = {
        x: active.x,
        y: active.y,
        t: now,
        area: active.area,
        control: null,
      };
      return;
    }

    last = {
      x: active.x,
      y: active.y,
      t: now,
      area: active.area,
      control: findControl(dispatchTarget),
    };

    const MouseEventCtor = doc.defaultView?.MouseEvent ?? globalThis.MouseEvent;
    const click = new MouseEventCtor("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: touch.clientX,
      clientY: touch.clientY,
      detail: 1,
    });
    dispatchTarget.dispatchEvent(click);
  };

  const onTouchCancel = () => {
    reset();
  };

  // Safari's own clicks. The one an ordinary tap is owed goes through, and tells
  // which button a near miss was given to. When the page is busy Safari can also
  // click for a tap we held: that would be a second click, so it is dropped.
  // A click elsewhere (another button, the keyboard) is never touched.
  const onClick = (ev: MouseEvent) => {
    if (!ev.isTrusted) return;
    const el = asElement(ev.target);
    if (!el || el.closest(EDITABLE_SELECTOR)) return;
    const now = eventTime(ev);
    if (now - nativeDue < LATE_CLICK_MS) {
      nativeDue = -Infinity;
      const control = findControl(el);
      if (last && control && !last.control && !isDisabledControl(control)) last.control = control;
    } else if (
      now - heldAt < LATE_CLICK_MS &&
      Math.hypot(ev.clientX - heldPoint.x, ev.clientY - heldPoint.y) < REPEAT_TAP_DISTANCE_PX
    ) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    }
  };

  const onTouchStart = (ev: TouchEvent) => {
    clearNodeListeners();

    if (ev.touches.length !== 1) {
      reset();
      return;
    }

    const el = asElement(ev.target);
    if (!el || el.closest(EDITABLE_SELECTOR)) {
      reset();
      return;
    }

    const touch = ev.touches[0];
    if (!touch) {
      reset();
      return;
    }

    const area = findTapArea(el);
    const now = eventTime(ev);
    const sameArea = area !== null && last !== null && last.area === area;
    const timeAndDistOk =
      last !== null && isRepeatTap(last, { x: touch.clientX, y: touch.clientY, t: now });
    const shouldHold =
      ev.cancelable &&
      timeAndDistOk &&
      (sameArea || !canScrollPage(doc, el));

    if (shouldHold) {
      heldAt = now;
      heldPoint = { x: touch.clientX, y: touch.clientY };
      ev.preventDefault();
    } else {
      nativeDue = now;
    }

    current = {
      x: touch.clientX,
      y: touch.clientY,
      area,
      target: el,
      touchedControl: findControl(el),
      path: collectPath(el),
      prevControl: timeAndDistOk ? (last?.control ?? null) : null,
      held: shouldHold,
    };

    if (shouldHold) {
      const node = ev.target as {
        addEventListener?: EventTarget["addEventListener"];
        removeEventListener?: EventTarget["removeEventListener"];
      };
      if (
        node &&
        typeof node.addEventListener === "function" &&
        typeof node.removeEventListener === "function"
      ) {
        const nodeEnd = (nodeEv: Event) => onTouchEnd(nodeEv as TouchEvent);
        const nodeCancel = () => onTouchCancel();
        node.addEventListener("touchend", nodeEnd, { once: true });
        node.addEventListener("touchcancel", nodeCancel, { once: true });
        detachNodeListeners = () => {
          node.removeEventListener?.("touchend", nodeEnd);
          node.removeEventListener?.("touchcancel", nodeCancel);
        };
      }
    }
  };

  doc.addEventListener("touchstart", onTouchStart, opts);
  doc.addEventListener("touchend", onTouchEnd, opts);
  doc.addEventListener("touchcancel", onTouchCancel, opts);
  doc.addEventListener("click", onClick, true);

  return () => {
    reset();
    doc.removeEventListener("touchstart", onTouchStart, opts);
    doc.removeEventListener("touchend", onTouchEnd, opts);
    doc.removeEventListener("touchcancel", onTouchCancel, opts);
    doc.removeEventListener("click", onClick, true);
  };
}
