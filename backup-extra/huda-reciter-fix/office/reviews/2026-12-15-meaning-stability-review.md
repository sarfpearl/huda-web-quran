# Design re-check — meaning text stability (2026-12-15)

**Verdict: DESIGN OK**

Scope: owner complaint "the Tamil/English meaning shakes as an ayah appears and while it is read". Fix in `src/lib/data/meaningTimings.ts` and `src/components/home/CenterVerseDisplay.tsx` (worktree `huda-reciter-fix`, dev server :3231).

## How it was checked
Running app, headless Chromium, `/surah/112/1?play=1`, autoplay through Surah 112, 113 and into 114. A per-frame sampler (requestAnimationFrame) logged the meaning element every time its text, line count, font size, visibility or highlighted word changed. Line count = distinct line tops of the text's client rects.

| Run | Viewport | Theme | Lang | Meaning audio | Ayahs seen |
|---|---|---|---|---|---|
| phoneON | 375x812 | dark | ta | ON (cruz) | 112:0–114:4 |
| tabletON | 768x1024 | light | ta | ON | 112:0–114:4 |
| deskON | 1440x900 | dark | en | ON | 112:0–114:6 |
| phoneOFF | 375x812 | light | ta | OFF | 112:0–114:4 |
| deskOFF | 1440x900 | light | ta | OFF | 112:0–114:4 |

(The player scene is the same dark video scene in both themes, so light/dark do not change this screen.)

## Results (measured)
| Check | Result |
|---|---|
| Text swap when an ayah appears (a text shown < 400 ms then replaced) | **0** in all 5 runs (cold start included: first meaning frame already final) |
| Line re-wrap at constant size while the highlighted word moves | **0** in all 5 runs (hundreds of word steps) |
| Highlighted word weight | 400 in every frame (no bold); colour amber-300 `rgb(252,211,77)` + glow |
| Highlighted word contrast vs scene behind | ~5.1:1 phone, ~6.5:1 tablet (large text, AA needs 3:1) — clearly readable |
| Meaning hidden-while-loading frames | none observed (timings already warm by the time each ayah shows) |
| ON vs OFF text | same wording per ayah; same line counts at the base size |
| Next-ayah Arabic | no fallback-font frame visible in screenshots; not measured per frame (unverified at frame level) |

No defects found.

## Note (existing design, not a defect of this fix)
When the meaning starts being read it grows ~1.25x over ~0.5 s and re-wraps once. Visible:
- phone 24px→30px: e.g. Bismillah 4→5 lines, 112:1 2→3, 112:3 3→4 lines;
- tablet 26px→33px: Bismillah **5→8 lines**, 112:3 4→6, 113:4 4→6 — the biggest jump;
- desktop (en) 30px→38px: 1→2 or 2→3 lines.
It is one smooth step per ayah, not a shake, but on tablet the block grows noticeably. If the owner still feels "movement", this grow is the remaining cause; a possible idea (owner's decision): grow with `transform: scale` or reserve the final height so lines do not re-flow.

## Evidence
`office/reviews/2026-12-15-meaning-stability-review/` — screenshots (phone dark ON, tablet ON, desktop en ON, phone OFF) and the raw per-frame logs (`*ON.json`, `*OFF.json`).
