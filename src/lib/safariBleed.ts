/**
 * Measurements for the iOS 26+ Safari tab layout (.safari-flow in globals.css),
 * used by MainLayout and, before React, by the splash (SplashScreen). Each
 * function is inlined into that script with toString(), so it must not call
 * another function or use anything from this module.
 */

/** Safari 26+ in a normal iPhone / iPad tab (not the home-screen app, not Chrome / Firefox / Edge). */
export function isSafari26Tab(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios || /CriOS|FxiOS|EdgiOS/.test(ua)) return false;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !standalone && Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0) >= 26;
}

/** Width of the column Safari keeps for its buttons beside the page (iPhone Duo);
 *  0 on every other iPhone, where the page spans the whole screen. */
export function safariSideStrip(): number {
  if (!/iPhone/.test(navigator.userAgent)) return 0;
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  // Wider than any other iPhone (440pt): page zoom narrows the page on those too.
  if (short < 450) return 0;
  const full = window.matchMedia("(orientation: landscape)").matches ? long : short;
  const side = full - document.documentElement.clientWidth;
  return side >= 40 && side <= 140 ? side : 0;
}

/** Height of what Safari draws under the page (its address bar), 0 if none. */
export function safariBottomTail(): number {
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const full = window.matchMedia("(orientation: landscape)").matches ? short : long;
  return Math.min(200, Math.max(0, full - window.innerHeight));
}

/** The same for every other iPhone, upright: the toolbar below the page. The
 *  screen's height also counts the status bar (a tab gets no env() for it), so
 *  that is taken off by shape. 0 sideways and on iPad: no bar below there. */
export function safariToolbarTail(): number {
  if (!/iPhone/.test(navigator.userAgent) || !window.matchMedia("(orientation: portrait)").matches) return 0;
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const statusBar = long / short >= 2 ? 50 : 20; // notch / island, or Home button
  return Math.min(200, Math.max(0, long - window.innerHeight - statusBar));
}
