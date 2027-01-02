# Design review: play/pause re-wrap + reciter switch (PR #338)

Date: 2026-12-15 · Reviewer: design-reviewer · App: http://localhost:3231 (worktree `huda-reciter-fix`, commit 50827f09)
Setup: `/surah/3/36`, Tamil translation on, bookmark on Al-Baqarah 2:255 (so the Bookmark pill shows when paused).
Method: headless Chrome (puppeteer-core), measured with `getBoundingClientRect` / computed style on every animation frame during each toggle; screenshots in `2026-12-15-reciter-switch/`. Each browser was closed after its run; no emulation is left behind.
Impeccable `detect` on `ImmersiveHomeClient.tsx`: 0 findings.

## Verdict: **DESIGN CHANGES** (one in-scope defect, minor). The two main fixes work.

### 1. Play / Pause no longer re-wraps the ayah: PASS
Three pause/play cycles at each size, sampled every frame during the 300 ms fade:

| Size | Theme | Arabic font / top / height | Arabic words per line | Tamil font / lines | Pill (paused → playing) |
|---|---|---|---|---|---|
| Phone 375×812 | light + dark | 29.91px / 154 / 300.1, the same in every frame | 10,12,8,10,9 (5 lines), never changed | 13px / 10 lines, never changed | top 92 → 84, opacity 1 → 0, `inert`, `aria-hidden` |
| Tablet 768×1024 | light + dark | 42.64px / 175 / 628, the same | 8,8,8,6,6,6,7 (7), never changed | 17.61px / 17 lines, never changed | same |
| Desktop 1440×860 | light + dark | 51.16px / 188.3 / 437.4, the same | 14,14,12,9 (4), never changed | 21.31px / 10 lines, never changed | same |

- The hidden pill cannot be clicked: `elementFromPoint` at the pill centre hits the background while playing and the pill while paused.
- Spacing: header bottom 76/80 → pill top 92 (16px / 12px gap) → Arabic box top 154 (32px gap on phone). The pill is centred (phone 74/74, tablet 255/255, desktop 591/591). It does not overlap the header or the ayah.
- The empty pill band while playing reads as normal breathing room above the ayah; it does not look like a gap (see `phone-light-playing.png` vs `phone-light-paused.png`).
- The scene is the same dark video in both themes, so dark and light look the same here.

### 2. Reciter switch keeps the place: PASS for word-sync, one slip for Audio Only
- **Al-Hosary (Word Sync)**, while playing, phone and desktop: "Ayat 36/200" stays; the Arabic text, font (29.91 / 51.16px) and line breaks stay the same in every frame for 9 s. No flash. The audio moved 801 s → 1115 s in Al-Hosary's file, so it carries on at his ayah 36. (`phone-after-Husar.png`, `desktop-after-Husar.png`)
- **Saad Al-Ghamdi (Audio Only)**: the app switches to reading mode, as it already does for Audio Only (that rule existed before this PR). The page opens on ayah 35's end and 36, so it is the same place, not the Surah start, and no wrong ayah text is shown. Audio at 692–694 s in his file.

## Defects

| # | Screen | What is wrong | Measured | Expected | Screenshot | Who fixes |
|---|---|---|---|---|---|---|
| 1 | Home, switch to an Audio Only reciter (Saad Al-Ghamdi), phone (desktop same logic) | The player's place label shows **"Page 50"** (the Surah's first page) while the page already shows ayah 35–36 on page 54. It then jumps to "Page 54". This is new with the resume: before, the restart really was on page 50. | Label "Page 50" from 415 ms to 1843 ms after the tap while playing; from 1127 ms to 2960 ms when switched while paused (1.4–1.8 s each) | The label shows the resumed place (Page 54) from the first frame, or stays empty until the seek lands | `ghamdi-switch-paused-strip.png` (frames 1–2), `phone-ghamdi-playing-150ms.png` | frontend-developer |
| 2 (minor) | Same switch, while **paused** | For one frame the home Bookmark pill fading out and the reading-mode Bookmark pill fading in sit on top of each other, so the text looks doubled and blurred | Frame at about 400 ms; both pills at top about 92 | One pill hands over to the other: hide the home pill at once when reading mode opens | `ghamdi-switch-paused-strip.png` (frame 1) | frontend-developer |

## Notes (existed before this PR, not blocking it; for the floor or the owner to decide)
- **Phone landscape still re-wraps on play/pause.** Playing in phone landscape turns on the focus view (header, player rail and pills hide, from #267). The text column gets wider, so the Arabic goes from 13 lines (paused) to 10 lines (playing) and the Tamil from 33 to 22, at the same 56px font. This is the same thing the owner complained about, from a different cause. Ask the owner whether landscape should keep the column width fixed. (`phoneland-dark-paused.png`, `phoneland-dark-playing.png`)
- **The reading-mode Bookmark pill sits on top of the text.** While playing, the reading view's own "Bookmark · Al-Baqarah 2:255" pill covers the first visible line: parts of «إِنِّي» show on both sides of the pill on phone, and on desktop the pill touches the top of line 1. This is `ReadingView.tsx`, which this PR does not change. (`phone-ghamdi-playing-6000ms.png`, `desktop-after-Ghamdi.png`)
- In Audio Only reading mode nothing marks ayah 36 as the place it carries on from, so the reader has to find it. This is an idea only.
- The reciter sheet's header says "Quran Reciter" and, under it, "Choose Quran Reciter", which repeats it (existed before). (`phone-picker.png`)

## Not covered
- Listening by ear: the headless browser was muted. Only the audio position in seconds was checked, not which words are heard.
- Real iPhone Safari (the simulator was not used).
