# Review: owner's list, 31 Dec (uncommitted diff + 27cb5aed)

**Verdict: CHANGES REQUESTED** (3 Major, 4 Minor, no Blocker)

By reading. Player tests 140/140 and `tsc --noEmit` clean, but no test covers the new gap, the tap tick or the text-only insets. Not run: build, browser, iPhone.

## Major

**1. The gap can end in lasting silence** — `src/contexts/AudioPlayerContext.tsx:5310` (`!el.ended`)
- How: a clip reports a false end twice. The first is retried; on the second `retryMeaning()` returns false and the code goes on into the gap. That branch is entered because the clock is near 0 or over 1 s before the end, and in that state `el.ended` is normally false. The timer clears the held end, sees `!el.ended` and returns. Nothing plays and the button still shows pause. Before this change `finishMeaning` ran at once. The same happens if iOS puts an ended clip's clock back to 0 during the gap.
- Fix: replace `!el.ended` with `!el.paused` (a word tap has started it again), and clear `pendingEndRef` in `playMeaningFrom`.

**2. Language or voice changed inside the gap: playback stops** — `AudioPlayerContext.tsx:4452-4465` with `:5310`
- How: `replaceMeaning` takes `sounding = !mel.paused`, which is false for an ended clip. It loads the new clip without playing it. The timer then sees another `src` and returns. Needs the word timings to arrive before the timer (cached ones do).
- Fix: in `replaceMeaning`, when `pendingEndRef.current?.el === mel`, return (that meaning is over; the next one uses the new language).

**3. Text only in a Safari tab: the last lines sit under Safari's bottom bar** — `src/components/home/CenterVerseDisplay.tsx:487`
- How: the scene runs under Safari's bars (`--vv-bottom`, up to 80 px; the player and reading view both allow for it). The bottom padding is now a fixed 12 px, so the end of a long meaning stays covered even when scrolled to the end. It used to be the header's height. In the home-screen app the home indicator has the same, smaller, effect.
- Fix: `paddingBottom: "calc(max(env(safe-area-inset-bottom,0px),var(--vv-bottom,0px)) + 12px)"`.

## Minor

**4. A held end survives a move elsewhere** — `AudioPlayerContext.tsx:2306` (`seek`), `:3603` (`seekMeaning`), `:4488` (`playMeaningFrom`)
- How: pause inside the gap, tap a word of the same ayah, then pause during its meaning. Play finds the old held end (same element, same clip) and skips the rest of the meaning. The fault existed before; the gap makes it much easier to hit.
- Fix: `pendingEndRef.current = null` in all three.

**5. Phone locked during the gap** — `AudioPlayerContext.tsx:5297-5301`
- How: "hidden and hold paused" is checked only when the gap starts. If the lock comes inside the gap and iOS pauses the hold too, nothing sounds and iOS may suspend the page before the timer. If the hold's pause arrives before the page is hidden, `hold-pause.ts` stops everything ("nothing sounding while visible"). Needs an iPhone to confirm.
- Fix: on `visibilitychange` to hidden, run the held end at once if not halted; let the hold watch treat a held end as sounding.

**6. Call arriving in the gap, on browsers that report the audio session state** — `AudioPlayerContext.tsx:3130` (`on = el && !el.paused`)
- How: the ended clip counts as "not on", so the call is not marked. The timer then starts the next clip during the call; if iOS refuses it, nothing resumes afterwards. iOS versions without that state use the other path, which is fine.
- Fix: count `pendingEndRef.current` as on.

**7. Phone landscape is not fully unchanged** — `CenterVerseDisplay.tsx:732`
- How: a landscape phone under 768 px wide but over 400 px high (for example 740 x 412) is stacked and not `phoneLand`, so it gets 0.9 instead of 0.8 when the controls hide, and back when they show.
- Fix: also require `!window.matchMedia(landscapeQuery()).matches`.

## Checked, no defect found
- Gap: pause then play (at once or later), next / previous Surah, next ayah, new Surah, Juz, Bismillah meaning, page closed. No double advance: the timer needs the same held object and the same meaning.
- Watchdogs: the one-minute hold stop, stuck check and return-to-page check do not read an ended clip as a fault. A lock after which the clip ends goes straight on, because the hold is paused.
- Cover flight: not started while the player is hidden, and removed if it is hidden mid-flight. Normal collapse / expand unchanged.
- Tick: the hidden switch is skipped and also stopped by the 40 ms limit, so no loop. Button + own `haptic()` is one tick. Replayed taps tick once; the guard's dropped late click does not tick.
- Notice pill: no defect; reduced motion respected.

## 27cb5aed: Surah reported finished at ayah 5 of 88?
**Not by the paths traced.** Previous ayah seeks and clears the read mark, so the "last cue" path finds the next meaning, also when the clock reads 0 or low.
Ran `judgeSurahEnd` for a false `ended` at 60 s of a 1200 s Surah: refuse, refuse, then stop (paused in place), never "end"; the same with no known length as long as the cues are loaded.
What is left: if the recitation's clock itself jumps to the Surah's end, both paths accept it. I found no code that causes this; only a real call on an iPhone can rule it out.
