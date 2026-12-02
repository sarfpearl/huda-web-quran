/**
 * Where a playing <audio> really is, for lighting up words.
 *
 * iPhone/iPad Safari: a clip replayed after it had ended (the hero's first,
 * silent round done, then the speaker turned on) plays its sound while
 * `currentTime` reads 0 the whole way (owner 2026-12-02: the Bismillah stuck on
 * its first word, 1:2 never lit, the meaning stuck on "[All]"). rewindMedia
 * below avoids getting there; as a safety net the time is also
 * kept by the clock from the moment playback really started ("playing"), and
 * the later of the two is used: where currentTime advances it wins, where it
 * is stuck the clock carries on. Pause, stall, seek and end reset the clock.
 */
type Clock = { base: number; t0: number };

const clocks = new WeakMap<HTMLMediaElement, Clock>();
const hooked = new WeakSet<HTMLMediaElement>();

function hook(el: HTMLMediaElement) {
  hooked.add(el);
  const start = () => clocks.set(el, { base: el.currentTime, t0: performance.now() });
  const stop = () => clocks.delete(el);
  el.addEventListener("playing", start);
  el.addEventListener("seeked", () => (el.paused ? stop() : start()));
  el.addEventListener("pause", stop);
  el.addEventListener("waiting", stop);
  el.addEventListener("ended", stop);
  el.addEventListener("emptied", stop);
  // Already playing when first asked (its "playing" came before this hook).
  if (!el.paused && el.readyState >= 3) start();
}

export function mediaTime(el: HTMLMediaElement): number {
  if (!hooked.has(el)) hook(el);
  const t = el.currentTime;
  const c = clocks.get(el);
  if (!c || el.paused) return t;
  let est = c.base + ((performance.now() - c.t0) / 1000) * (el.playbackRate || 1);
  const d = el.duration;
  // (A replayed clip can report a duration of ~0.001 s there: ignore that.)
  if (Number.isFinite(d) && d > 0.5) est = Math.min(est, d);
  return Math.max(t, est);
}

/**
 * Back to the first word. A clip that has played to its end is reloaded
 * rather than seeked: iPhone/iPad Safari, asked to replay an ended clip from 0,
 * plays the sound but keeps reporting it as ended at 0 s with a near-zero
 * duration (the replayed Bismillah / 1:2 on the home hero never lit up).
 */
export function rewindMedia(el: HTMLMediaElement) {
  if (el.ended) el.load();
  else if (el.currentTime !== 0) el.currentTime = 0;
}
