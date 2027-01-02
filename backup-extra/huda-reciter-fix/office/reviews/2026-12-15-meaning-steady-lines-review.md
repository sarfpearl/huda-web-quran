# Design re-check: meaning keeps the same lines (owner "way 1"), 2026-12-15

**Final verdict: DESIGN OK.** A–E are all fixed (see "Final re-check" at the end).

Second check: DESIGN CHANGES. A, B and C are fixed. D's fix makes the meaning shrink to the minimum size everywhere (new defect E). See "Re-check" at the end.

First check: DESIGN CHANGES

Scope: uncommitted change in `src/components/home/CenterVerseDisplay.tsx` (steady branch of `fit()`) and `ImmersiveHomeClient.tsx` (`meaningOn`). Worktree `huda-reciter-fix`, dev server :3231. Follows the 1.25x re-wrap note in `2026-12-15-meaning-stability-review.md`.

## How it was checked
Headless Chromium, `?play=1` autoplay, meaning audio ON (cruz) unless stated. A per-frame sampler (requestAnimationFrame) logged the meaning `<p>` each time its text, state (rest or read aloud), font size, transform or width changed. Line breaks = the word index that starts each line. Clipping = text rects compared with the pane edges, the pane's 16px fade and the stage's 20px fade. A second sampler logged pane height, margin and scale every frame for the first 700 ms of each change (113).

| Run | Viewport | Lang | Audio | Ayahs |
|---|---|---|---|---|
| phoneTa | 375x812 dark | ta | ON | 112:0 to 114:5 |
| tabletTa | 768x1024 light | ta | ON | 112:0 to 114:5 |
| deskEn | 1440x900 dark | en | ON | 112:0 to 113:5 |
| landTa | 812x375 | ta | ON | 112:0 to 113:2 |
| phoneLongEn | 375x812 | en | ON | 3:183 to 3:185 |
| tabletLongTa | 768x1024 | ta | ON | 3:183, 3:184 |
| deskLongEn | 1440x900 | en | ON | 2:282 (recitation only, 120 s) |
| phoneOFF, deskOFF | 375x812, 1440x900 | ta | OFF | 112:0 to 114:0 |

The player scene looks the same in light and dark, so the theme does not change this screen.

## Results
| # | Check | Result |
|---|---|---|
| 1 | Same line breaks at rest and while read aloud | **Pass.** No difference on any ayah in any run (phone, tablet, desktop, landscape, long ayahs). Within each state the lines never changed. One landscape sample (112:4, 119 ms, width 202) came from the fading outgoing stage during the crossfade. It is not a re-wrap. |
| 2 | Nothing clipped or overlapping | **Fail.** Both things you saw are real (rows A, B). Landscape also has a fit problem (row C). |
| 3 | Rest-state look | Phone: centred, left and right margins 35.1 / 35.1 px, gap to the Arabic about 10 px. Rest size equals the old rest size (phone 24, tablet 26, desktop 30 px seen). Tablet has a mid-word break (row D). Long ayahs at rest drop to 13 px on tablet (note). |
| 4 | Meaning audio OFF unchanged | **Pass.** 14 ayah states each on phone and desktop have the same font size and line count as this morning's run (`2026-12-15-meaning-stability-review/*OFF.json`). |

## Defects
| # | Screen | What is wrong (measured) | Expected | Evidence | Fixes |
|---|---|---|---|---|---|
| A | Phone 375x812, every ayah, **start of read-aloud** | The Arabic's bottom margin jumps to its end value (-40.26 px) in the first frame (8 ms), but the scale eases from 1.0 to 0.78 over about 520 ms. The Arabic pane is already at its end height (163 px) while the text is still full size, so up to **46 px of Arabic is clipped**: more than 20 px for about 180 ms. On 113:1 the second line (ٱلْفَلَقِ and the ayah number) is visibly cut through the middle. | The margin and the scale move together, so the visual bottom never passes the pane edge. | `phone-113-1-read-start-frames.png` (frame 2), `phone-113-1-arabic-cut-zoom.png` (row 2), `phone-113-glide-frames.json` | frontend-developer |
| B | Phone, every ayah, **end of read-aloud** (meaning steps back to 0.8) | Same cause on the meaning: margin -56 px in frame 0 while the scale is still 1.0. The meaning pane overflows by **36 px**, so the pane's fade switches on and the **last line fades almost away** (113:1 "காவல் தேடுகிறேன்." shows only dots), for about 100 to 130 ms until the next ayah fades in. At 114:4 the text also goes 26 px into the stage's bottom fade. | The last line stays fully visible while the meaning steps back. | `phone-113-1-read-end-frames.png` (frame 1) | frontend-developer |
| C | Phone landscape 812x375, read-aloud | The meaning is sized for reading aloud (28 px) but does not fit its column. The pane overflows by **64 px on 112:3** (4th line "பெறப்படவுமில்லை." out of view), **124 px on the Bismillah** and **184 px on 113:1**. All 4 lines show at rest. When read aloud only 3 show. The rule "both states must fit" is not met in landscape. | The meaning fits its column in both states, as it does on phone portrait, tablet and desktop. | `landscape-112-3-rest-vs-read.png` | frontend-developer |
| D | Tablet 768x1024, Tamil, 112:3 | The read-aloud size 32.5 px (26 / 0.8) is too wide for the 276 px column, so `overflow-wrap:anywhere` breaks a word: "பெறப்படவுமில் / லை.". Because the lines are now fixed, the broken word also shows **at rest**. | The read-aloud size is capped so the longest word fits the column. No word is split. | `tablet-112-3-rest-vs-read.png` | frontend-developer |

Likely cause of A and B (for the developer): the `<h2>` and `<p>` have the `m-auto` class. The previous margin is `""`, which is `auto`, and CSS cannot animate a margin from `auto`. So `margin-bottom` jumps to the new value while `transform` eases. Starting from an explicit `0px` should let both move together.

## Notes (not defects)
- Long ayahs at rest: on tablet 3:183 the meaning is 13 px (the minimum) in an 80% column, so a narrow, small block sits beside the large Arabic (`long-3-183-phone-en-tablet-ta.png`, 3rd panel). This follows from "both states must fit". The owner may want to look at it.
- Long ayahs (3:183 phone, 2:282 desktop) still scroll inside the meaning pane, the same as before this change.
- On tablet and desktop at rest, the meaning keeps to the left of its column with about 20% empty space toward the divider (scale origin left centre). It looks fine.
- The Arabic pane has 5 to 7 px of scroll overflow while the meaning is read aloud. No ink is cut once settled (zoom row 4).

## Evidence
`office/reviews/2026-12-15-meaning-steady-lines-review/`: the screenshots above and the raw per-frame logs (`*.json`). The checks ran in headless browsers only, so no viewport emulation was left behind.

## Re-check after fixes (same day, A–D plus a line regression check)
Same samplers. Runs: phone 375x812 (Tamil, 112 to 113), the 113 glide and frame bursts, landscape 812x375, tablet 768x1024 (Tamil, 112:3), desktop 1440x900 (English).

| # | Result |
|---|---|
| A | **Fixed.** Read-aloud start on 113:1: the Arabic margin now moves with the scale. At 44 ms the margin is -1.4 px and the scale 0.992; at 244 ms the margin is -31.0 px and the scale 0.831. Pane overflow stays 5–7 px the whole time (before: 46 px). No cut line in the frames. |
| B | **Fixed.** End of read-aloud: the meaning margin goes from 0 to -2.1 px while the scale goes from 1 to 0.965. Meaning pane overflow is **0** in every frame (before: 36 px). The last line stays visible. |
| C | **Fixed.** Landscape meaning stays at 22 px in both states. 112:3 fits (0 overflow, 3 lines). Bismillah and 113:1 overflow by only 14 px (4 lines all visible, the last one 4.6 px into the soft edge fade). The Arabic still steps back to 0.78. |
| D | The word split is gone: 112:3 is 2 lines, both states the same. **But see E.** |
| Lines | Still the same in both states. Phone, tablet and desktop: 0 differences. Landscape: 1 sample on 112:4 (176 ms, width 202) from the fading outgoing stage, not a re-wrap. |

| # | Screen | What is wrong (measured) | Expected | Evidence | Fixes |
|---|---|---|---|---|---|
| **E** | Phone, tablet, desktop, **every ayah** (meaning audio ON) | After the D fix, the meaning drops to the **minimum size**: read-aloud 16.25 px, rest 13 px, on phone, tablet and desktop alike. Before the fix it was phone 30/24 px, tablet 32.5/26 px, desktop 37.5/30 px. Short ayahs like 112:3 and 113:1 now show as one or two tiny lines under a large Arabic block. Most likely the "every word stays whole" test never passes, so the fit falls back to the minimum. | The same sizes as before D (phone 24 px at rest). Only drop the size for an ayah whose longest word really does not fit the column (tablet 112:3). | `recheck/phone-tablet-landscape-after-fix.png` (panels 1–4), `recheck/*.json` | frontend-developer |

## Final re-check (after the E fix): DESIGN OK
| # | Result (measured) |
|---|---|
| E | **Fixed.** Read / rest sizes: phone **30 / 24 px** on every ayah. Desktop **37.5 / 30 px** on every ayah. Tablet **32.5 / 26 px**, except Bismillah (29.6 px) and 112:3 (30.4 px), where the size is lowered so a word does not split. |
| D | **Fixed.** Tablet 112:3: "பெறப்படவுமில்லை." stays whole on its own line in both states (`final/tablet-112-3-rest-vs-read-no-split.png`). |
| A | Still fixed. Arabic pane overflow is at most 7 px during the read-aloud glide on 113. |
| B | Still fixed. Meaning pane overflow is 0 px as it steps back. |
| C | Still fixed. Landscape stays at 22 px in both states. 112:3 overflow 0. Bismillah 14 px (all 4 lines visible). |
| Lines | Phone, tablet, desktop: 0 differences between rest and read aloud. Landscape: only the outgoing-stage sample during the crossfade (112:4, 101 ms, width 202), not a re-wrap. |

Notes (not defects): in landscape the Bismillah's last line sits 4.6 px into the soft bottom fade. On tablet, long ayahs at rest can still go down to 13 px (owner's call). Evidence: `2026-12-15-meaning-steady-lines-review/final/`.
