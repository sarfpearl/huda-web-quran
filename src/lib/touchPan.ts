/**
 * Under a finger, lets only inner scrolling lists and text fields move; anything
 * else would pan the page or the visual viewport. `stopAt` ends the search for a
 * scrolling ancestor. Returns the function that removes the lock.
 */
export function blockDocumentPan(stopAt?: () => Element | null | undefined): () => void {
  let startX = 0;
  let startY = 0;
  const onStart = (ev: TouchEvent) => {
    startX = ev.touches[0]?.clientX ?? 0;
    startY = ev.touches[0]?.clientY ?? 0;
  };
  const onMove = (ev: TouchEvent) => {
    if (ev.touches.length > 1) return;
    const target = ev.target as HTMLElement | null;
    if (target?.closest("input, textarea")) return;
    const dx = (ev.touches[0]?.clientX ?? 0) - startX;
    const dy = (ev.touches[0]?.clientY ?? 0) - startY;
    const sideways = Math.abs(dx) > Math.abs(dy);
    for (let el = target; el && el !== stopAt?.(); el = el.parentElement) {
      const { overflowX: ox, overflowY: oy } = getComputedStyle(el);
      if (sideways) {
        if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1) return;
        continue;
      }
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
        const atTop = el.scrollTop <= 0;
        const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
        if ((dy > 0 && atTop) || (dy < 0 && atEnd)) break;
        return; // the list scrolls itself
      }
    }
    if (ev.cancelable) ev.preventDefault();
  };
  document.addEventListener("touchstart", onStart, { passive: true });
  document.addEventListener("touchmove", onMove, { passive: false });
  return () => {
    document.removeEventListener("touchstart", onStart);
    document.removeEventListener("touchmove", onMove);
  };
}

/**
 * The same for an iPad's trackpad, mouse and hardware keyboard: a wheel or a
 * scroll key moves an inner scrolling list, never the page itself.
 */
export function blockDocumentWheel(): () => void {
  const scrolls = (from: EventTarget | null, sideways: boolean) => {
    for (let el = from as HTMLElement | null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const { overflowX: ox, overflowY: oy } = getComputedStyle(el);
      if (sideways ? /auto|scroll/.test(ox) && el.scrollWidth > el.clientWidth + 1 : /auto|scroll/.test(oy) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  };
  const onWheel = (ev: WheelEvent) => {
    if (!scrolls(ev.target, Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) && ev.cancelable) ev.preventDefault();
  };
  // Keys aimed at a control keep their own meaning (Space presses a button).
  const onKey = (ev: KeyboardEvent) => {
    if (ev.target === document.body && /^( |PageUp|PageDown|Home|End|ArrowUp|ArrowDown)$/.test(ev.key)) ev.preventDefault();
  };
  document.addEventListener("wheel", onWheel, { passive: false });
  document.addEventListener("keydown", onKey);
  return () => {
    document.removeEventListener("wheel", onWheel);
    document.removeEventListener("keydown", onKey);
  };
}
