/**
 * The tour's step list when it is worked out again (the player folding to its
 * pill, the window resizing). While the big player folds, neither its Play /
 * Download nor the pill's are visible for a moment, so a list made then from
 * "what is on screen now" lost those steps (15 of 17 on desktop). So a re-made
 * list never drops a step: the steps on screen now come in their new screen
 * order, and a step whose control is out of sight for the moment keeps its
 * place after the step it followed before. A control that is truly gone is
 * stepped over when the tour reaches it (`go`).
 */
export function keepSteps<T>(before: readonly T[], shownNow: readonly T[]): T[] {
  const out = [...shownNow];
  for (let i = 0; i < before.length; i++) {
    const step = before[i];
    if (out.includes(step)) continue;
    // After the nearest step before it that is in the list, else first.
    let at = 0;
    for (let j = i - 1; j >= 0; j--) {
      const k = out.indexOf(before[j]);
      if (k >= 0) {
        at = k + 1;
        break;
      }
    }
    out.splice(at, 0, step);
  }
  return out;
}

/** A step whose tried panel the app closes by itself (the idle close, ~4s):
 *  a sheet (prayer times, Surahs…) or an opened list (reciter, tajweed). The
 *  step then starts over, so its card doesn't stay on "That's it". */
export function restartsOnClose(tryKind: string | undefined): boolean {
  return tryKind === "sheet" || tryKind === "expanded";
}
