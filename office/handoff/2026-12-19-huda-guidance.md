# HuDa Guidance (Grow) — handoff for the next session, 2026-12-19

Written by the office-floor session at the owner's request, because the owner is moving this conversation to a new one.
Read this file first, then `office/decisions.md` (Grow rows, listed below), then `office/OFFICE.md`.

Language rule: **reply to the owner in plain Tamil**. Keep technical words in English letters (build, commit, push, upload...). Owner is not a developer. Money rule: **₹0, nothing paid, nothing published or uploaded, nothing pushed** without the owner's explicit yes.

## 1. What this work is
Step 9 "Grow" for the live site https://www.hudaguidance.com. Working folder: `office/grow/2026-12-14-launch/`. Roles used: marketing-specialist, growth-analyst, visual-designer, video-producer, delivery-manager (agent files in `.claude/agents/`, or the shared ones in `~/.claude/agents/`).

## 2. State of the site
- Vercel **paused the site until 2027-01-15** (free-limit overrun). It shows DEPLOYMENT_DISABLED / HTTP 402 right now.
- So: do not post links before then. The 30-day calendar starts **Sat 2027-01-16** (day 30 = Sun 2027-02-14). Accounts may be opened earlier but without the bio link.
- No Vercel previews: show web work on localhost. See `office/OFFICE.md` ("Vercel free tier" rules) if present, and memory `vercel-hobby-pause`.

## 3. Today's owner decisions (rows in `office/decisions.md`)
Rows are by line number; read them in full there (the file is untracked in git, it is only on disk).
- L38 (2026-12-14) Positioning approved; first 30 days Tamil + English only; "51 reciters, word-by-word with 9"; 47 meaning languages; brand "HuDa team"; no rival names, no "less data" claim, no app dates, no donation promotion.
- L40 (12-15) Tamil lines approved; Poppins is the font; old Figma brand board (file VrJGGiD0SZthKttQUbW9Tc, node 1616:124393) is the style reference.
- L41 (12-15) Blender logo copy approved: `~/Desktop/logo-huda-colors.blend` (original `~/Desktop/logo.blend` untouched).
- L42 (12-16) **No money at all in Grow** (no paid voice, ads or tools); routine questions are decided from recorded rules, not asked.
- L43 (12-19 morning) no recitation audio in the intro — **superseded by L45**.
- L44 (12-19) cruz meaning clips stay in the intro.
- L45 (12-19) **Recitation audio IS in the intro** (Shuraim, from the app's clips: Isti'adhah, Bismillah, Al-Fatiha ayahs). Meaning voice (cruz) plays after "Read the meaning aloud" is turned on.
- L46 (12-19) Language rule: on-screen translation and meaning voice are always in the same language.
- L47 (12-19) ONE bilingual intro (English first, then the translate popup switches to Tamil) instead of two videos.
- L48 (12-19) **Pacing rule:** no step may change fast; each tap, popup, toggle, language switch and appearing text must stay on screen long enough to be understood (about 2–3 s after each settles). If one video cannot keep that calm pace (too long, > about 2 min, or rushed), make **two separate videos** (Tamil, English) and say which was chosen and why, with the timings.

## 4. The intro video (current owner order, 7 main features)
1. Al-Fatiha from the start: Isti'adhah, then Bismillah (1:1), then Alhamdu (1:2). Never start straight at Alhamdu.
2. At 1:3 (Ar-Rahmanir Rahim): tap the translate icon, popup opens with both toggles OFF, turn only "Show translation" on, the translation text appears.
3. Back to home; the next ayah (1:4) is recited, meaning NOT read aloud.
4. Next ayah (1:5): tap translate again, turn "Read the meaning aloud" on, the meaning voice (cruz) plays.
5. Script: switch Uthmani → IndoPak once.
6. Reciters: tap, show how many there are (51).
7. Reading mode / full page: scroll and show the player hiding.
NOT in this intro (for a second video): search, settings, prayer times, bookmark, share, install, calm/nature player, 47-language list, full-screen button. End card: master logo + hudaguidance.com + tagline.
Rules: ₹0, no new voice, no music, only existing app audio (Shuraim recitation + existing cruz meaning clips), Tamil text ATM 032 Bold (credit in caption), English Poppins, `public/Huda_Logo_Master.png` only, no stars, no phone number, no personal data on screen, no rival names.

## 5. Video status — NOT FINISHED
- **The last build step failed.** The video-producer agent (id `a5016167508872125`) stopped on a proxy/API error (ERR_PROXY_TUNNEL) while working on the order above. No final report came; its work is unreviewed. The new video was **not built**.
- `video/storyboard.md` is marked "v3" but only reflects the first new order (per-language 9:16). It does NOT yet reflect the later changes: recitation back in (L45), one bilingual video (L47), calm pacing and the two-video fallback (L48). Update it first.
- What exists, under `office/grow/2026-12-14-launch/video/`:
  - `export/v1/` — first full build (Tamil 59.7 s, English 55.3 s, 1080x1920), old 13-scene plan, **with Shuraim recitation**, loudness about -14 LUFS, mp4 + posters + contact sheets + captions. Reviewed by the delivery manager. Internal only.
  - `export/v2-with-recitation/` — fix pass of scenes 5, 6, 9 on the old plan (also with Shuraim). Produced by the agent just before it failed; **not reviewed**. Internal only.
  - `export/` itself has no new video yet.
  - `src/` — build tooling (`build.py`, `make_page.py`, `page.html`, `render.sh`, `check_audio.py`, `rec/` recording scripts, `audio/`, `data/`, `assets/`, `README.md`). Reusable. Raw screen recordings were not kept; re-recording takes about 15 minutes.
- Known weak points of the old builds: no laughter/sigh check was possible on the 8 meaning clips (ta/en for 1:2, 1:3, 1:4, 1:6): Whisper is not installed, only a timing/energy check ran, nobody has listened; the audio was never listened to by a person; 16:9 not built.
- **Leftover cleanup was blocked and is still to do:** when the agent failed, a dev server was left running from the recording worktree (`next dev` pid 30755 and `next-server` pid 30794, port 3111) and the worktree `/private/tmp/claude-502/s/386726186016/scratchpad/huda-rec` still exists. Stop those two processes and run `git worktree remove --force` on it. Do NOT touch the server on port 3944 (pid 28463): it belongs to another worktree (`word-sync-4langs`).

## 6. Pending with the owner
- **Shuraim recitation rights:** the owner must confirm the quranicaudio Shuraim recitation may be used on Instagram and YouTube. Still open. Keep the video local until then (and until the site is back).
- Yunus du'a reel (`../huda-reels/2026-11-19-yunus-dua-v2`): owner's feedback not received; "Pro" version not started. Reel work now lives in this Grow chat; read `../huda-reels/HANDOFF.md` and `REFERENCES.md` first.
- Sitemap fix (reduce about 5,300 `/surah/N/read/<lang>` URLs to about 684 first) and the other SEO fixes in `marketing.md`: owner has not said yes. They are code changes: separate requirement, localhost check, owner OK, then merge.
- Analytics proposal (`growth.md`: first-touch UTM + small anonymous event log): needs a requirement via the business-analyst after the owner's yes.
- Social accounts: owner opens them himself (never ask for or type a password/code). Plan: `social-plan.md`. Decided: handle `hudaguidance` (fallback `huda.guidance`), the site's public email; images in `social-images/` (cream brand-board version is the main one, `dark/` is spare).
- Owner said earlier he would read the delivery reports and reply; his replies so far are the rows above.

## 7. Other files
- `.agents/product-marketing.md` — positioning; `marketing.md` — week-0 checklist, 30-day calendar (21 posts) and "SEO & AI search"; `growth.md` — analytics audit, UTM scheme, KPIs; `social-plan.md` — platforms, handles, bios, account steps in Tamil; `visual.md` + `social-images/` — profile and cover images.
- Reports in Tamil: `office/reports/latest.md` and dated copies.
- Logo 3D: `~/Desktop/logo-huda-colors.blend` (+ `logo-huda-colors.png`, `logo-colors-compare.png`). Blender 5.3.1 is installed (Homebrew).
- Memory notes: `grow-zero-cost-few-questions`, `reels-moved-to-grow`, `logo-master`, `vercel-hobby-pause`.

## 8. Git rule for this work
- **Local commits only. Never push.** Current branch of the main checkout: `grow/silent-intro-storyboard` (created by another session; local commits `93a8cec1`, `8392dd5f`).
- Do not commit the large mp4 files (about 130 MB); commit only text, small images and sources if the owner asks.
- Many other files in the main checkout are modified or untracked and are not part of Grow (`.agents/rules/pearl-tower.md`, `.claude/agents/*`, `tsconfig.json`, `office/OFFICE.md` and others). Stage files by explicit path only.
- `office/decisions.md`, `office/bin/` and most of `office/grow/` are still untracked.

## 9. Next steps, in order
1. Clean up the leftover dev server and worktree (section 5).
2. Update `video/storyboard.md` to L45–L48 (recitation in, one bilingual video with the English→Tamil switch inside the popup, calm pacing). Estimate the real timings first; if one video would be too long or rushed, plan two separate videos (Tamil, English) and write the reason in the storyboard.
3. Resume or restart the video-producer with that storyboard: record from a fresh localhost worktree (latest `origin/main`, `nice -n 15`, one heavy job at a time), build, run readcheck, pacing, loudness (about -14 LUFS), frame and audio checks, and confirm every recitation clip starts and ends cleanly and is Shuraim only. Move earlier builds into `export/v1/`.
4. Delivery-manager check, then look at the frames yourself, then show the owner in Tamil. Send the videos only as small copies (the file send limit is 30 MB); the originals are visible in the desktop app.
5. Ask the owner for: the Shuraim rights check, the Yunus reel feedback, and a yes/no for the sitemap/SEO and analytics requirements.
6. Hold all posting until the site is back (2027-01-15), then follow the calendar in `marketing.md` from 2027-01-16.
