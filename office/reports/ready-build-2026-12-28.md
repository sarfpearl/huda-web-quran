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

## Added later on 28 Dec: play mode message, two iPhone faults

- Play mode message (9016b3b0): changing the play mode says its name and how it plays.
- Silence between ayahs, Meaning only. Cause: the next clip was asked for only after the last one ended. Now a second audio element loads it ahead. Measured end of one clip to start of the next, Mac: Chrome with 1.5 s added delay 1.58-1.62 s -> 0.02-0.05 s; Safari engine 0.34-1.54 s -> 0.25 s. About 0.5 s of quiet inside the clips themselves stays.
- Lock screen tap opens another copy. Cause: looks like iOS itself (WebKit bugs 267810, 318944, 321673, open, no Apple reply); not reproduced here. Tried: a different manifest id for Apple devices only (user report, iOS 27.2, 267810 comment 4). Read when the icon is added, so the icon must be added again. Also: when a second copy starts playing, the first one pauses (checked in Chrome posing as the iPhone app). (Later taken out, see the end.)
- NOT tested: a real iPhone (locked, background, lock screen tap), changing language while a meaning plays.

## Added later on 2026-12-28 (local only)
- Tamil times, lengths and revision marks for 14:3 (r=2), 26:1 (r=3), 28:1 (r=3): commit 4610aaf2.
- polish/ui-smoothness joined: commit 078a5942.
- Build, tsc, eslint (0 errors) and all unit tests pass. The three clips on the media server have the same length as the new times.
- Lock screen opening another app: CLOSED, not fixed (owner, 2026-12-28). From a new icon of the test app, the owner tapped the lock screen player and Pearl Tower opened, not HuDa. So most likely an iOS fault (WebKit bugs 267810, 318944, 321673, no Apple reply), not HuDa's code. No reliable fix from the page is known. The manifest id change did not help and was taken out: the manifest and next.config.mjs are the same as on main again. Kept: when a second copy starts playing, the first one pauses.
- Open: the reciter button on a phone still has a 40x40 px tap area, not 44 (its overflow-hidden cuts the added area).
- About page (owner OK 2026-12-28): new first line, "Your language first" card text, and the four "Draft text" lines removed, English and Tamil. Checked on phone and desktop width.

## Playing made whole, 2026-12-28 evening (local only)
Causes found and fixed (Antigravity wrote, Claude reviewed; code-reviewer: approved after five fixes):
- Lock screen time jumped: iOS overwrites the time whenever any sound or video on the page seeks or ends (also the looping background video). Our time is now sent again at once; only the sounding element may own the lock screen.
- Play right after opening was taken for a phone call and stopped.
- Ayah + meaning on iPhone: the meaning could be refused and skipped (it was unlocked muted). Same for the Juz and Bismillah hand-overs.
- Next pressed while loading, or Play pressed after a failed load, lost the place.
- After a call iOS may refuse the first resume: it is tried again for 60 s after the call, never later. A pause by the listener never resumes.
- Full ring at Ayat 3/286: never reproduced; guards added, not a proven fix.

37 checks (31 + 6 from Spotify / JioSaavn faults), on this Mac: Chrome, Safari's engine, iOS 27 Simulator.
- Passed 25: 1-9, 19-25, 27, 29, 31, 32-37. Al-Baqarah whole (sped up): 286/286 in order in all three modes; locked over 10 min in the Simulator.
- Needs a real phone 12: call answered (10), not answered (11), alarm (12), Siri (13), another app's audio (14), headphones out (15), Bluetooth (16), silent switch (17), low power (18), locked from the home screen icon (26), notification sound (28), iPhone Safari / icon / Android Chrome (30).
- Known: the Juz total time is an estimate and changes a little as ayahs load. One tap on Play in the Simulator did nothing once in about eight; not seen again.
