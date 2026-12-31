# Meaning text shakes while the Arabic is recited (phone, 3:152 Hindi)

Goal: while the Arabic is recited, the meaning text stands still, and moves calmly forward one line at a time only when its next line is due. Never back and forth.

Only file to change: `/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/.claude/worktrees/known-bugs-dec31/src/components/home/CenterVerseDisplay.tsx` (this worktree, not the main checkout). Do not touch AudioPlayerContext.tsx or followScroll.ts. Do not commit.

Cause (measured): in the `fit` function (~line 568-880) `arMargin` / `mnMargin` are compared with `style.marginBottom` read back from the page. The browser rounds what it stores ("-62.6px"), the computed string does not ("-62.59999999999999px"), so "changed" is always true, a glide starts, and the settle timer (~840) runs fit(true) again every 600 ms for ever. Each run does `stopFollow(pn); pn.scrollTop = 0`.

Changes:
1. End the loop: after each `arText.style.marginBottom = arMargin` / `mnText.style.marginBottom = mnMargin` inside the measuring part (three places, ~752, ~764, ~776), read the stored value back into the variable, with a one-line comment saying why.
2. A re-fit of the same ayah keeps the reader's place. Go to the top (as now, with stopFollow) only on the first fit after a new ayah (fitKey changed) or after the voice changed between Arabic and meaning (meaningSpeaking changed). On every other fit (ResizeObserver, settle timer, fonts, other deps) keep each pane's scrollTop: read it before anything is measured, put it back after the final sizes are set (measuring at small fonts can clamp it), and don't stop a running follow. If a pane no longer overflows it is at 0 anyway.
3. In the effect on [propWordIndex, fitKey] (~1036-1048) replace the continuous meaning scroll with whole lines: progress p = word index / (words - 1) as now; line height as shown on screen = computed line-height of the pane's `[data-fit-text]` × (its getBoundingClientRect().height / offsetHeight); lines = round(rect height / that); current line = min(lines - 1, floor(p * lines)); target = max(0, current line - 1) * line height, at most scrollHeight - clientHeight. So the line due stays the second visible one, the first move comes only when the third line is due, and between line changes the target does not change. Still use followScroll, still skip when the user scrolled or the meaning is spoken. Measure outside the per-frame callback where possible; drop the 20%/90% rule and its comment.

Keep: sizes, glide between Arabic and meaning, crossfade, landscape, side by side layout, desktop. Comments short, in the file's style.

Done means: `npx tsc --noEmit -p .` clean in the worktree.
