# Ready build, 28 Dec 2026 (branch `test/ready-build-dec28`, local only)

Base: GitHub main `62b29ec7`. Port 3402, live database disconnected.

## Joined
- `6ad3b14b` from `test/local-build-dec26` reused by fast-forward: arabic-word-sync, known-bugs-dec25, safari-location-play, mac-safari-plain-mushaf-font, big-screen-verse-size, reduce-motion-text-size, r2-upload-skip-lora. It does not hold ui-smoothness.
- video-480p-phone, en-meaning-word-times (4:34 times as in the branch; cut audio not in).
- New commit `f193afae` (Antigravity, reviewed): sw.js keeps `huda-clips-*`; `--revert` reads the commit before the repairs; tests.

## Clashes
- `quran-timings/shuraim/57.json`: arabic-word-sync's file kept; it already contains the known-bugs change to 57:7.
- `JuzCinematicBackground.tsx`: both sides kept, same as e8672112.

## R2 (listed read-only, 28 Dec)
- Now 8.336 GB. The 14 clean Abdul Basit files are already there (MD5 same).
- To upload: 902 480p clips 0.607 GB (`upload-to-r2.mjs` has no category for `videos-480/` yet) and changed data files (+0.009 GB). New total about 8.95 GB.
- Do NOT upload the local `quran-cbr/abdulbaset/2.mp3`: R2 has the smaller mono copy.
- Data upload trap: R2 already has the new Tamil audio and times for 14:3, 26:1, 28:1 (26 Dec). This branch has the old times in `cruz/ta/14|26|28.json`; `--category=data` would put them back. Take fix/ta-meaning-14-3 in, or leave those three files out.

## Checks
See the chat summary. Existing strict timing notes in cruz/ta and lora are the same on main; cruz/en 114/114 clean.
