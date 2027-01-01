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
