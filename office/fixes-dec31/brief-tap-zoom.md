# Fast taps on Next Ayah must not zoom the page (iPhone Safari)

**Goal.** Tapping « » (or any button) many times quickly never zooms the page, and every tap counts once.

**Cause (measured in the iOS 27 Simulator).** Safari sometimes ignores `touch-action: pan-x pan-y` during fast taps, and its double-tap zoom goes to 1.6x. Rewriting the viewport tag does not bring it back. Cancelling only `touchend` is too late: it still zoomed. Cancelling the `touchstart` of the 2nd, 3rd ... tap works: 100 fast taps, 0 zooms, 100 clicks (today: zoomed, 28 clicks).

**Files**
1. New `src/lib/tapZoomGuard.ts`, exporting
   - `isRepeatTap(prev, next)`, pure: true when `next.t - prev.t < 500` ms and the distance is under 80 px. `t` of `prev` is when that tap ended.
   - `installTapZoomGuard(doc: Document): () => void`, returns the clean-up.
2. `src/components/layout/MainLayout.tsx`: call it in the existing pinch `useEffect` (about line 61) and clean it up there. Add one or two sentences to that effect's comment.
3. New `tests/player/tap-zoom-guard.test.mjs`, loading TypeScript the way `tests/player/voice-bars.test.mjs` does. Use a small fake document/element; no new package.

**Behaviour**
- Listeners on the document, `{ passive: false, capture: true }`: `touchstart`, `touchend`, `touchcancel`.
- `touchstart` with one finger: it is a repeat when `isRepeatTap` holds AND both taps are in the same area. Area = `target.closest("[data-player-shell]") ?? target.closest("button, a, [role=button]")`; no area means never a repeat. Then `preventDefault()` if cancelable, and remember the tap as held.
- Never hold a tap on `input, textarea, select, label, [contenteditable]` or inside one.
- More than one finger, or `touchcancel`: forget the current and the last tap.
- `touchend`: moved more than 10 px = not a tap, forget the last one, no click. Otherwise remember it as the last tap (start position, end time). If it was held, `preventDefault()` and dispatch exactly one bubbling, cancelable, composed `MouseEvent("click")` with clientX/clientY and `detail: 1` on the touched element (Safari sends none after a cancelled touchstart). A first tap is left wholly to Safari.

**Do not touch** `AudioPlayerContext.tsx`, `CompactBayanPlayer.tsx`, `globals.css`, the viewport tag, or the pinch / refit code. No new dependency. Do not commit, push or start servers.

**Done means** tests cover: first tap untouched; repeat gives one click; too late (500 ms) or too far (80 px) untouched; different buttons outside the player untouched; two spots inside the player shell held; input untouched; drag gives no click; two fingers reset; clean-up removes all listeners. Run `node --test tests/player/tap-zoom-guard.test.mjs` and `npx tsc --noEmit`.
