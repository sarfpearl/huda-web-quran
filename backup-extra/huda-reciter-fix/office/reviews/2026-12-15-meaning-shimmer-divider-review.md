# Design review — meaning shimmer + gradient divider (2026-12-15)

Commit `6991d133` on `fix/meaning-tap-continue`. Running app on http://localhost:3231 (headless Chromium, DPR 2), `/surah/2` and `/surah/2/5`. Slow network: every `meaning-timings` request delayed 6 s, then the translation switched English → Urdu (RTL) or Hindi. Measured with `getBoundingClientRect` at 0.7 s (shimmer) and 3.3 s (after the 2.5 s give-up). Viewports: desktop 1440×900, tablet 820×1180, phone 390×844 (touch). The player only has a dark (image) theme; no light mode to check.

## Verdict: DESIGN CHANGES

The phone is good, and so is the tablet on a long ayah. On desktop and tablet the shimmer goes wrong for short ayahs and for RTL meanings.

| # | Screen | What is wrong (measured) | Expected | Screenshot | Fix by |
|---|---|---|---|---|---|
| 1 | Desktop + tablet, short ayah (2:1 "Alif, Lam, Meem") | The shimmer box takes the height of the hidden old text (63 px desktop, 55 px tablet). The 4 bars need 104 px (4×14 + 3×16 gap), so flex shrinks them to **4 px** (desktop) and **2 px** (tablet). They show as hairlines, not a shimmer. | Bars keep 14 px (`shrink-0`) and the overlay has a minimum height of about 104 px, or it shows fewer bars when the space is short. | `desk-ur-shimmer.png`, `tab-hi-shimmer.png` | frontend-developer |
| 2 | Desktop/tablet, Urdu (RTL) | Bars sit on the left (x=59, `md:mx-0`, overlay `direction: ltr`), but the Urdu text is right-aligned (`dir=rtl`, `text-align: right`). The short last bar (60%) ends on the wrong side. | For `meaning.dir === "rtl"`, set `dir="rtl"` on the overlay (or `md:ms-auto`/`items-end`) so the bars start at the right edge, like the text. | `desk-ur-shimmer.png` | frontend-developer |
| 3 | Desktop + tablet | The overlay is `inset-x-0`, so it ignores the pane's `md:pr-6 lg:pr-10`. The 100% bar ends at 615 px against a text edge of 575 px (desktop, **40 px wider**), and at 346 vs 322 px (tablet, **24 px**). It comes within 8 px of the divider. | Bars stay inside the text box: right inset `md:right-6 lg:right-10` (left keeps `px-2`, which matches the text: 59 px = 59 px). | `desk-ur-shimmer.png`, `tab5-hi-shimmer.png` | frontend-developer |
| 4 (note) | Tablet, long ayah | The bars are centred vertically (486–590 px) inside a text block that runs 402–675 px, so the first bar starts 84 px below the first text line. This is acceptable. Optional: `justify-start` on md+ would line it up with the text. | — | `tab5-hi-shimmer.png` | — |

## Passed
- **Phone (stacked):** 4 bars at 14 px, centred, gap 16 px, colour `rgba(255,255,255,0.16)` in a pane dimmed to 0.6. They look calm and are clearly visible. No divider (`background-image: none`). The pane stays the same size when the text replaces the shimmer (12,492,366,150 in both states), so nothing jumps. See `ph-ur-shimmer.png` and `ph-ur-text.png`.
- **Tablet, long ayah (Hindi):** bars 14 px, aligned to the left like the LTR text. The pane stays the same size when the text arrives (33,382,321,313), so nothing jumps. See `tab5-hi-text.png`.
- **2.5 s give-up:** the text shows at about 2.5 s while the timings request is still pending.
- **Divider:** `linear-gradient(transparent, white/0.22 50%, transparent)`, 1 px at the right of the pane. At its strongest it reaches about 0.13 effective (because the pane is dimmed to 0.6), up from a flat 0.09 before. On screenshots it reads as a soft line that fades at both ends, faint but visible. It covers only the meaning pane's height, which is fine. No change needed.

Screenshots: `office/reviews/2026-12-15-meaning-shimmer-divider-review/`.
