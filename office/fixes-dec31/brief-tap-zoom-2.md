# Tap zoom guard, round 2 (same files as round 1)

Simulator result: 100 fast taps exactly on Next Ayah: no zoom, 100 clicks. But when some taps land beside the icon (background under the player, the "Ayat n/286" text) it still zooms: Safari pairs a tap on the button with one next to it, and our "same area" rule lets that through.

Change `src/lib/tapZoomGuard.ts`:
1. **When to hold.** A repeat (`isRepeatTap`, cancelable, not editable) is held when both taps have the same area (as now) OR the touched element cannot scroll the page: no ancestor with `overflow-y` auto/scroll and `scrollHeight > clientHeight`, and the document itself does not scroll (`doc.scrollingElement` / `documentElement`, scrollHeight > clientHeight + 1; `overflow: hidden` on it counts as not scrolling). Work this out only when it is a repeat. So `last` must be remembered also for taps with no area.
2. **Beside the icon.** Safari gives a near miss to the closest button; a held tap loses that. Keep the control (`button, a, [role=button]`) that the previous tap clicked. If a held tap is not itself inside any control, and that control is still connected and the point is within 20 px of its `getBoundingClientRect()`, click that control and keep remembering it. Otherwise click the touched element as now.
3. **Icon replaced under the finger** (review.md, Major 1). When held, also listen for `touchend` and `touchcancel` on the touched node (once each, removed again at the end, on reset and on clean-up), and save its ancestors at `touchstart`. Dispatch on the first one still connected. Still exactly one click per tap.
4. **Disabled.** No dispatch when the closest button is disabled.
5. **iPhone / iPad only.** In `MainLayout.tsx` install it only on iOS, with the same test as `src/lib/haptics.ts` (export one shared `isIOSDevice()` from there and use it in both).

`disabled`, `isConnected`, `getBoundingClientRect` and `getComputedStyle` must be guarded so nothing throws on SVG or detached nodes.

Tests to add: near miss after a button tap clicks that button once; a miss over 20 px away clicks the touched element; repeat on a scrolling area without a control is untouched; repeat on a non-scrolling background is held; icon removed during the tap still gives exactly one click on the button; disabled gives none; not cancelable is never held and gives no click of ours.

Do not touch other files. Run `node --test tests/player/tap-zoom-guard.test.mjs`. Do not run tsc (I will). No commit, push or server.
