# Antigravity brief: HuDa intro video v4, record + build (no render)

Current folder = `.../video/src` (scripts). The plan is `../storyboard.md` (v4, read it fully first: scenes table, clip lengths, pacing, split rule). Owner rules: Rs 0, no new voice, no music, only the app's existing audio (Shuraim recitation + cruz meaning clips in `audio/`), no push, no delete, nothing published. Video stays local.

## State
- App (origin/main) is already running at http://localhost:3111 (do not start or stop it). Its source, for reading selectors only: /Users/pearl-9744/Claude/Projects/HuDa-Web/huda-rec
- Playwright: `/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/playwright`; headless chrome path (use as default for REEL_CHROME): `/Users/pearl-9744/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell`.
- `rec/rec.mjs`, `rec/takes.mjs`, `rec/ui.mjs`, `build.py`, `make_page.py`, `page.html`, `check_audio.py` exist from an earlier unreviewed attempt. They do NOT match storyboard v4 (different ayah order, different scene list) and hard-code an old scratch path `/private/tmp/claude-502/s/386726186016/scratchpad/vid`. Reuse what works; change what does not match.
- Put all heavy output (takes, frames, wav) in `/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/office/grow/2026-12-14-launch/video/work/` (set as the default for WORK / OUT in every script; do not commit it).

## Do (in this order)
1. **Recording script** (`rec/takes.mjs`) for exactly the v4 flow, real taps in the real app, English UI first (localStorage `huda-translation-lang=en`, both toggles OFF at start, `huda:meaning-audio` voice `cruz`):
   - Scenes 1-5 as one continuous take if possible, from `/surah/1/1?reciter=shuraim`: Isti'adhah, Bismillah 1:1, 1:2 (nothing tapped); at 1:3 tap the translate icon, popup shows both toggles OFF, turn only "Show translation" ON; close; 1:4 recited without meaning audio; at 1:5 open translate, turn "Read the meaning aloud" ON, close, recitation 1:5 then cruz English 1:5; then open the translate popup, switch the language English -> Tamil inside the popup (real tap in the language row/list), Tamil text appears, close, 1:5 recited again and cruz Tamil 1:5 plays. If the app cannot replay only the meaning, replaying 1:5 is fine.
   - Separate takes for scene 6 (Tajweed panel, Uthmani -> IndoPak once, Tamil UI), scene 7 (reciter list, "47" visible), scene 8 (reading mode / full page, slow scroll, player hides).
   - **Pacing is a hard rule:** after every tap, popup open, toggle, language switch and text that appears, wait so it stays on screen about 2.5 s after it settles (never under 2 s). Use waits from the storyboard timings.
   - Only localhost, sample data, no sign-in, no personal location, no phone number on screen.
2. Run the takes (`node rec/takes.mjs <name>`). After each, check the take's `meta.json` audio log: expected clips actually played (istiadhah, murattal 1:1-1:5, cruz en 1:5, cruz ta 1:5) in the right order and the UI states are what the storyboard says (use the saved frames to confirm; if you can open images, do). Re-record a take if it is wrong. Max 2 re-records per take, then stop and report.
3. **build.py**: set the plan (`runs()`, `CAP`, scene ids) to the storyboard v4 scenes 1-9 and its captions (English line on top, Tamil line below, 5 words per line max; scene 5 onward the screen is Tamil). Keep: soft taps, -14 LUFS, recitation as a removable layer (`HUDA_RECITATION`). Run `python3 build.py` and `python3 make_page.py`; fix errors.
4. `python3 check_audio.py`: ayah/edge checks on every clip used. Add one more check: every scene stays still (no change) for >= 2 s after its last tap; print a table scene, start, end, seconds held.
5. Do NOT render video (the Claude session renders). Do NOT edit `../storyboard.md`. Do not touch anything outside this folder and `../work/`.

## Report (end your answer with this, plain facts)
- Files changed/created. Per take: recorded or not, re-records, what the audio log showed.
- Final scene timeline from `plan.json` (start, end, seconds) and total length; any scene under 2 s hold; deviations from the storyboard (e.g. 1:5 replay needed).
- check_audio result. What you could NOT check (e.g. you cannot listen to audio).
- If you need a decision, end with lines starting `QUESTION:`.
