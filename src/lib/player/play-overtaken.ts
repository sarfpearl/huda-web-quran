/**
 * True when a play() promise was rejected because another play()/pause()/load()
 * overtook it ("AbortError"), rather than a real autoplay or media refusal.
 * Whoever replaced or paused the element already owns the UI state.
 */
export function playOvertaken(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  );
}
