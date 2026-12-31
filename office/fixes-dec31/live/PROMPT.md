# Go live: 31 Dec build

Written 31 Dec 2026 for a new conversation. Full list of what is in the build: `office/reports/live-ready-2026-12-31.md`.

## State
- Branch `test/ready-build-dec31`, local only, never pushed. Worktree `HuDa-Web/huda-web-quran/.claude/worktrees/ready-build-dec31`; if it is gone, add a new one from the branch (the branch holds everything needed). `origin/main` was 4155f651 (PR 347) and is merged in.
- Checked: type check, lint, 288 tests, production build, 76 links, code review approved. Not checked: Safari, iPad, a real phone, design-reviewer on the joined build.
- R2: 902 clips in `videos-480/` are up. Still to replace: 4 clips and 1,328 data files (69.5 MB). Old copies: `HuDa-Web/huda-media/3-working/r2-backup-2026-12-31/`. New clips: `HuDa-Web/huda-media/3-working/r2-ready-2026-12-31/`.
- R2 holds 8.943 GB of the free 10 GB.

## Steps
1. `git fetch`; if `origin/main` moved, merge it in. Set the date of the "31 Dec" entry in `src/app/(site)/whats-new/WhatsNewPage.tsx:15` to the live day. Commit.
2. Type check, lint, tests (`node --test $(git ls-files | grep '\.test\.mjs$')`), reciter count check, `NEXT_DIST_DIR=.next-qa-prod npm run build`. The build adds `.next-qa-prod` to `tsconfig.json`: revert that. Move `public/test-audio/` away first if it is there (git-ignored test copies).
3. Push the branch and open the PR into main. Do not merge yet. Wait until its checks pass.
4. `node office/fixes-dec31/live/replace-on-r2.mjs` (compares only): expect 1,332 files, 1,331 to upload, 0 unexpected. Then the same with `--execute`; it must report 0 wrong.
5. Merge the PR at once and follow the Vercel deploy to success. Steps 4 and 5 belong together: between them live has new sound and times with old code.
6. If the deploy fails and can't be fixed quickly: `replace-on-r2.mjs --restore`.
7. Check live: the links in `office/fixes-dec31/live/links.txt` on www.hudaguidance.com, "47" and no "51", a 480p video on a phone-size screen, and that the lit word follows the voice in en 4:34, hi 18:19, ta 26:1, ta 28:1 and one Arabic ayah. Data files are cached for an hour, so an old copy may show at first.
8. Update the live-ready report and tell the owner, in Tamil, what is live and what was not checked.

## Not part of this
- iPhone call: sound does not come back after a call; the owner tried it. No other web fix is known. Needs his "Copy" log.
- Hindi 18:6, 18:17, 18:50, 18:60: wait for Google's spending cap (reminder at 20:40 on 31 Dec).
- Tamil word times: still running in "Site known bugs fix". Do not add half of it.
- Small Android phone sideways (740x412): the owner dropped it for now.
- Never upload `quran-cbr/abdulbaset/2.mp3`. Never edit other sessions' worktrees.
- Testers look again at links 2, 23, 24 and 28 after live. The intro videos may still show 51.
