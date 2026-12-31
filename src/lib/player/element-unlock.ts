/**
 * Only WebKit (Safari on Mac, every browser on iPhone/iPad) requires each
 * <audio> element to be started individually inside a user gesture. Chrome,
 * Edge and Firefox allow every element after one tap on the page, and pausing
 * silent unlock clips beside a real clip can make Chrome suspend media session.
 */
export function needsElementUnlock(
  nav: { vendor?: string } | undefined = typeof navigator !== "undefined" ? navigator : undefined,
): boolean {
  return Boolean(nav?.vendor?.startsWith("Apple"));
}
