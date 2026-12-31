# Lock screen state "paused" தவறு — local branch fix (2026-12-31)

- **காரணம்:** WebKit, ஒரு audio/video element `play()` / `pause()` / `ended` ஆகும்போது `mediaSession.playbackState`-ஐ தானாவே மாத்துது (ஏற்கனவே paused element-ல `pause()` உட்பட).
- **Fix:** `src/lib/player/playback-state.ts` — media events + 500 ms-க்கு ஒருமுறை சரியான value-ஐ திரும்ப வைக்குது. Code: Antigravity.
- **Review:** code-reviewer APPROVED.
- **Test (webkit-2227, `/surah/2/3`, Tamil):** fix-க்கு முன் meaning only-ல 2.6 s வரை "paused"; fix-க்கு அப்புறம் meaning only, Arabic+meaning, pause/play-ல பிழை இல்ல. Player tests 150/150, `tsc`, build pass.
- **சோதிக்காதது:** உண்மையான iPhone lock screen, நிஜ phone call.
- **PR-க்கு முன்:** `public/sw.js` VERSION bump (`office/principles.md`). `src/lib/auth/sync.ts:281` reload வாய்ப்பு ரொம்ப குறைஞ்சிருக்கு, ஆனா 500 ms இடைவெளி உண்டு.
