"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isIOSDevice } from "@/lib/haptics";
import { installTapZoomGuard } from "@/lib/tapZoomGuard";
import { installTapHaptics } from "@/lib/tapHaptics";
import { blockDocumentPan, blockDocumentWheel } from "@/lib/touchPan";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // The immersive home is also served at its deep links (/surah/36, /juz/30),
  // and the address follows playback there (lib/deepLink) — so after the
  // first play "/web-quran" becomes /surah/1 and must stay locked.
  // /surah/36/read (and /surah/36/read/<lang>) is the plain, scrollable reading page, not the app
  // (nor is /ayah/<slug>, which this test never matches).
  const isHome = pathname === "/web-quran" || (/^\/(surah|juz)\//.test(pathname) && !/\/read(\/[a-z]{2,3})?\/?$/.test(pathname));

  // The immersive home is a fixed full-screen view — lock the document so
  // mobile browsers can't scroll or rubber-band it.
  useEffect(() => {
    if (!isHome) return;
    const root = document.documentElement;
    root.classList.add("screen-locked");
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isIOS() && standalone) {
      root.classList.add("ios-standalone");
    }
    // iPhone home-screen app: the player sits 1rem off the screen's rounded
    // bottom corners — give its bottom corners the concentric radius.
    const corner = iPhoneAppCorner();
    if (corner) {
      root.classList.add("iphone-app");
      root.style.setProperty("--screen-corner", `${corner}px`);
    }
    if (!isSafari26Tab()) return () => root.classList.remove("screen-locked", "iphone-app", "ios-standalone");

    // iOS 26+ Safari draws behind its bars only what is in the page's own flow
    // and scrolled under them: anything position: fixed leaves them a flat
    // colour. So the scene goes in-flow (.safari-flow in globals.css) and the
    // page is held scrolled on a 64px runway. Where Safari keeps its buttons in
    // a column beside the page (iPhone Duo), it is held sideways by it too.
    root.classList.add("safari-bleed", "safari-flow");
    // The runway must not be dragged off that spot by a finger.
    const unlockPan = blockDocumentPan();
    const unlockWheel = blockDocumentWheel(); // iPad trackpad, mouse, keys
    let side = -1; // not measured yet
    let timers: number[] = [];
    const hold = () => {
      const x = Math.abs(window.scrollX - side) > 1;
      if (isTyping()) {
        // iOS scrolls the page to show the field — leave the height to it.
        if (x) window.scrollTo(side, window.scrollY);
        return;
      }
      if (x || Math.abs(window.scrollY - 64) > 1) window.scrollTo(side, 64);
    };
    const measure = () => {
      const next = safariSideStrip();
      // How far the screen goes on below the page, behind Safari's address bar:
      // open sheets reach down there (globals.css, [data-tail-sheet]).
      const tail = next > 0 ? safariBottomTail() : safariToolbarTail();
      root.style.setProperty("--safari-tail", `${tail}px`);
      // The buttons sit right of the page, except sideways with the top of the
      // phone to the left (orientation 90): then they are on the left, and the
      // way to the middle of the whole screen is the other way.
      const turned = (window as { orientation?: number }).orientation === 90;
      root.style.setProperty("--safari-shift", `${(turned ? -next : next) / 2}px`);
      root.classList.toggle("safari-turned", turned && next > 0);
      root.classList.toggle("safari-side", next > 0);
      if (next === side) return hold();
      side = next;
      root.style.setProperty("--safari-side", `${side}px`);
      window.scrollTo(side, 64);
    };
    // Screen size, orientation and page width don't change together on a
    // rotation or fold, so measure again once they have settled.
    const remeasure = () => {
      measure();
      timers.forEach(window.clearTimeout);
      timers = [300, 1000].map((ms) => window.setTimeout(measure, ms));
    };
    // Closing the keyboard, or a sheet after a rotation, doesn't scroll the
    // page back by itself.
    let settleTimer = 0;
    const settle = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(hold, 300);
    };
    remeasure();
    window.addEventListener("resize", remeasure);
    window.addEventListener("orientationchange", remeasure);
    window.addEventListener("scroll", hold, { passive: true });
    window.addEventListener("pageshow", hold);
    window.addEventListener("pageshow", remeasure);
    document.addEventListener("focusout", settle);
    document.addEventListener("touchend", settle, { passive: true });
    return () => {
      timers.forEach(window.clearTimeout);
      window.clearTimeout(settleTimer);
      unlockPan();
      unlockWheel();
      window.removeEventListener("scroll", hold);
      window.removeEventListener("pageshow", hold);
      window.removeEventListener("pageshow", remeasure);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("orientationchange", remeasure);
      document.removeEventListener("focusout", settle);
      document.removeEventListener("touchend", settle);
      root.classList.remove("safari-flow", "safari-side", "safari-turned", "screen-locked", "safari-bleed", "iphone-app", "ios-standalone");
      root.style.removeProperty("--safari-side");
      root.style.removeProperty("--safari-tail");
      root.style.removeProperty("--safari-shift");
      window.scrollTo(0, 0);
    };
  }, [isHome]);

  // iOS Safari ignores user-scalable=no, so block its pinch gestures directly
  // — in the capture phase, so a control that stops a touch's propagation
  // (seek ring, sheet handle, reading view) can't let a pinch through.
  // Should the page still end up zoomed in (a pinch that began during a
  // rotation, the keyboard closing) — or zoomed out / in after an iPad window
  // was resized (Stage Manager, Split View) — it is put back at 1× by
  // re-applying the viewport tag, which makes Safari re-fit the page.
  // Rapid taps on buttons can also trigger Safari's double-tap zoom despite
  // touch-action, so tapZoomGuard cancels repeat touchstart events in the
  // same control area and replays one click per tap.
  useEffect(() => {
    const opts = { passive: false, capture: true } as const;
    const block = (ev: Event) => ev.preventDefault();
    const blockPinch = (ev: TouchEvent) => {
      if (ev.touches.length > 1) ev.preventDefault();
    };
    const uninstallTapZoomGuard = isIOSDevice() ? installTapZoomGuard(document) : null;
    document.addEventListener("gesturestart", block, opts);
    document.addEventListener("gesturechange", block, opts);
    document.addEventListener("touchstart", blockPinch, opts);
    document.addEventListener("touchmove", blockPinch, opts);

    const vv = window.visualViewport;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    let t: ReturnType<typeof setTimeout> | undefined;
    const refit = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (!vv || !meta || Math.abs(vv.scale - 1) <= 0.01) return;
        // Not while typing: the keyboard's own scroll would jump.
        const el = document.activeElement;
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
        const content = meta.content;
        meta.content = `${content.replace(/,?\s*(maximum|minimum)-scale=[^,]*/gi, "")}, minimum-scale=1, maximum-scale=1.0001`;
        requestAnimationFrame(() => (meta.content = content));
      }, 250);
    };
    const onShow = () => document.visibilityState === "visible" && refit();
    vv?.addEventListener("resize", refit);
    window.addEventListener("orientationchange", refit);
    window.addEventListener("focusout", refit);
    window.addEventListener("resize", refit);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      uninstallTapZoomGuard?.();
      document.removeEventListener("gesturestart", block, opts);
      document.removeEventListener("gesturechange", block, opts);
      document.removeEventListener("touchstart", blockPinch, opts);
      document.removeEventListener("touchmove", blockPinch, opts);
      vv?.removeEventListener("resize", refit);
      window.removeEventListener("orientationchange", refit);
      window.removeEventListener("focusout", refit);
      window.removeEventListener("resize", refit);
      document.removeEventListener("visibilitychange", onShow);
      clearTimeout(t);
    };
  }, []);

  // A light tick on every button, in the app and on the website pages.
  useEffect(() => installTapHaptics(document), []);

  // The website pages (/home, /features, /quran, /surah/<n>/read …) bring their
  // own full-width layout (SiteShell): render them as they are.
  if (isSitePage(pathname)) return <>{children}</>;

  if (isHome) {
    return (
      // 99% alpha, not opaque: iOS 26 Safari clips opaque fixed layers to the
      // inner viewport, leaving bars above/below; translucent ones go edge to edge.
      // Black, not slate: Safari tints its bars with this colour.
      <main className="bleed-clear fixed inset-0 overflow-hidden font-sans select-none bg-black/[0.99]">
        <SkipLink href="#player">Skip to player</SkipLink>
        {/* Full-screen homepage content */}
        {children}
      </main>
    );
  }

  // Outside the immersive home: the 404 / error pages (website design, full
  // width) and the admin / loader tools (kept in their centred column).
  const tool = /^\/(admin|loaders)(\/|$)/.test(pathname ?? "");
  return (
    <>
      <SkipLink href="#main">Skip to content</SkipLink>
      <main
        id="main"
        tabIndex={-1}
        className={tool ? "app-shell mx-auto min-h-screen max-w-6xl px-4 sm:px-6 outline-none" : "min-h-screen w-full outline-none"}
      >
        {children}
      </main>
    </>
  );
}

/** First Tab stop: hidden until focused, then jumps past the header. */
function SkipLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      onClick={(ev) => {
        // Move focus too (not only scroll): the home screen never scrolls.
        const target = document.querySelector<HTMLElement>(href);
        if (!target) return;
        ev.preventDefault();
        target.focus();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:bg-primary-700 focus:px-4 focus:py-2 focus:text-sand-50"
    >
      {children}
    </a>
  );
}

/** Whether the client is running on an iOS device (iPhone, iPad, iPod, or iPadOS desktop UA). */
function isIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

/** Safari 26+ in a normal iPhone / iPad tab (not the home-screen app, not Chrome / Firefox / Edge). */
function isSafari26Tab(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios || /CriOS|FxiOS|EdgiOS/.test(ua)) return false;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return !standalone && Number(ua.match(/Version\/(\d+)/)?.[1] ?? 0) >= 26;
}

/** A text field has the focus, so the keyboard may be up. */
function isTyping(): boolean {
  return !!document.activeElement?.matches(
    'textarea, [contenteditable="true"], input:not([type="range"], [type="checkbox"], [type="radio"], [type="button"])',
  );
}

/** Width of the column Safari keeps for its buttons beside the page (iPhone Duo);
 *  0 on every other iPhone, where the page spans the whole screen. */
function safariSideStrip(): number {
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
function safariBottomTail(): number {
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const full = window.matchMedia("(orientation: landscape)").matches ? short : long;
  return Math.min(200, Math.max(0, full - window.innerHeight));
}

/** The same for every other iPhone, upright: the toolbar below the page. The
 *  screen's height also counts the status bar (a tab gets no env() for it), so
 *  that is taken off by shape. 0 sideways and on iPad: no bar below there. */
function safariToolbarTail(): number {
  if (!/iPhone/.test(navigator.userAgent) || !window.matchMedia("(orientation: portrait)").matches) return 0;
  const long = Math.max(screen.width, screen.height);
  const short = Math.min(screen.width, screen.height);
  const statusBar = long / short >= 2 ? 50 : 20; // notch / island, or Home button
  return Math.min(200, Math.max(0, long - window.innerHeight - statusBar));
}

/** Display corner radius (pt) of the iPhone running the home-screen app, by
 *  screen size; 0 elsewhere (Safari tab, iPad, Android, Home-button iPhones). */
function iPhoneAppCorner(): number {
  if (!/iPhone/.test(navigator.userAgent)) return 0;
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (!standalone) return 0;
  const w = Math.min(screen.width, screen.height);
  const h = Math.max(screen.width, screen.height);
  if (h / w < 2) return 0; // SE / 8: square corners, Home button
  const radii: Record<string, number> = {
    "375x812": 39, // X, XS, 11 Pro, 12 / 13 mini
    "414x896": 41.5, // XR, XS Max, 11, 11 Pro Max
    "390x844": 47.33, // 12, 13, 14, 12 / 13 Pro
    "428x926": 53.33, // 12 / 13 Pro Max, 14 Plus
    "393x852": 55, // 14 Pro, 15, 15 Pro, 16
    "430x932": 55, // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  };
  return radii[`${w}x${h}`] ?? 62; // 16 Pro and later, Air
}

/** Website routes: full-width info pages with their own nav and footer.
 *  Never "web-quran": it must get the same frame as /surah/N and /juz/N, which the
 *  address moves to on Play. In another frame React rebuilt the whole home
 *  screen there, which opened the location sheet again, whose Back entry led to
 *  /web-quran and back until Safari stopped the page (100 address changes in 10 s). */
const SITE_ROOTS = ["home", "web", "features", "quran", "reciters", "languages", "learn", "faq", "blog", "about", "contact", "support", "whats-new", "credits", "legal", "press", "ayah"];
export function isSitePage(pathname: string | null): boolean {
  if (!pathname) return false;
  if (/^\/surah\/\d+\/read(\/[a-z]{2,3})?\/?$/.test(pathname)) return true;
  if (/^\/juz\/\d+\/read\/?$/.test(pathname)) return true;
  const first = pathname.split("/")[1] ?? "";
  return SITE_ROOTS.includes(first);
}
