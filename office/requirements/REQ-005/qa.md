# REQ-005 — QA (Step 7)
PR #314 · `feat/meaning-voice-cruz-only` · 07f48431 · 2026-12-11

## Verdict: **QA PASSED**

## How it was tested
- Throwaway worktree of 07f48431, prod build `NEXT_DIST_DIR=.next-prod next build`, then `next start -p 3115`. The main checkout's `.next` was not touched.
- Headless **Chromium** and **WebKit 26.0** (Playwright 1.57). Each run seeded localStorage and logged every request matching `meaning|lora`, every `<audio>.play()` source, console and page errors, and took screenshots.
- Automated: `tsc --noEmit` 0 errors; `next lint` 0 errors (warnings are all in older code); `node --test tests/**/*.test.mjs` **90/90 pass**.
- Vercel preview: the build check succeeded, but the preview is behind Vercel sign-in, so it was not opened. Everything was tested on the local prod build.
- Evidence (outside the repo): `/tmp/qa-req005-shots/`.

## Acceptance criteria — all PASS
| # | Criterion | Evidence |
|---|---|---|
| S1.1 | Surah 1 Ayah + meaning (en, ta): Isti'adhah, Bismillah, ayah clips and timings all from Cruz | `cruz/en/001000`–`001003`, `cruz/en/1.json`; the same for ta; 0 lora |
| S1.1 | Bismillah on Surahs 2–114 | /surah/112 ta: `cruz/ta/001001` then 112001–003 played |
| S1.2 | Meaning only, Surah and Juz | /surah/1 en: 6 Cruz clips, 001000 first; /juz/30 ta: Cruz played |
| S1.3 | Juz player with meaning on | /juz/30 en: `cruz/en/001001`, 078001–002, timings `cruz/en/78.json` |
| S1.4 | No `/lora/` request anywhere | 0 in 18 app, 4 RecordStudio, 20 header/Settings and 36 site runs |
| S1.5 | Highlight follows Cruz timings | WebKit Juz 30 ta: word at 78:5 lit gold |
| S2.1 | Saved `voice:"lora"` | on/only kept, Cruz plays, no error |
| S2.2 | Unknown or broken voice | `"xyz"` and `42` play Cruz; broken JSON gives the defaults, no error |
| S2.3 | Saving again writes no lora | storage holds `{"on":true,"only":…,"voice":"cruz"}` |
| S3.1 | No Voice/Male/Female in Settings or the header sheet | 10 UI langs × 2 browsers: only the mode and language groups |
| S3.2 | Neutral sub-line in 10 languages | "After each ayah." translated, 20/20 per browser |
| S3.3 | RecordStudio uses Cruz | `meaning-timings/cruz/<lang>/112.json`, `meaning-lengths/v1/cruz-<lang>.json` |
| S4.1 | Site demos use Cruz only | 9 site pages × en/ta × 2 browsers, HTTP 200, 0 lora |
| S4.2 | No voice-choice copy; reciter copy unchanged | none of the phrases found; "51 voices…" unchanged |
| S4.3 | What's new entry (en + ta) | shown; still needs the owner's OK (scope item 6) |
| S5 | Lora files kept | R2 200 for `lora/en/001001.mp3`, `lora/ta/114006.mp3`; repo lora timings still there |

## Defects
None.

## Notes (not caused by this PR)
- WebKit only: an occasional harmless `ResizeObserver loop` page error.
- A one-off React hydration #418 warning on 1 of 40 Chromium loads, most likely from the clock/place widget.
- `/_vercel/insights` 404 on local `next start` is expected outside Vercel.
