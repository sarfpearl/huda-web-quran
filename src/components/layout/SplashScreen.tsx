import { hudaLoaderEngine } from "@/lib/loaders/hudaLoaders";
import { isSafari26Tab, safariBottomTail, safariSideStrip, safariToolbarTail } from "@/lib/safariBleed";

/**
 * Opening splash: logo, name and a loading bar, in the server HTML so it
 * paints before any JS. It fades once the page has loaded (the scene image and
 * fonts are in the HTML, so `load` waits for them), shown for at least 2s so
 * it doesn't flash, and never longer than MAX_MS. Hiding is a class on <html>
 * (which already takes suppressHydrationWarning) rather than removing the
 * node, so React hydration still matches; client navigations keep the class,
 * so the splash only shows on a full open of the app. The script also starts
 * the loading mark: the loader engine is inlined here so it draws with the
 * server HTML, before React. Each open shows ONE look from start to finish
 * (owner: the loader that starts must be the one that ends), the next of a
 * shuffled deck, so the next open shows a different one; ?loader=<name> pins one.
 */
const MIN_MS = 2000;
const MAX_MS = 8000;

const hideScript = `(function(){
var d=document.documentElement,t0=Date.now(),done=false;
function hide(){if(done)return;done=true;setTimeout(function(){d.classList.add("huda-ready");setTimeout(stop,700)},Math.max(0,${MIN_MS}-(Date.now()-t0)))}
var stop=function(){};
try{var H=(${hudaLoaderEngine.toString()})(window),q=/[?&]loader=([a-z]+)/.exec(location.search),cv=document.getElementById("huda-splash-loader");
if(cv&&!d.classList.contains("huda-ready"))stop=H.mount(cv,{name:q&&q[1]});}catch(e){}
if(document.readyState==="complete")hide();else window.addEventListener("load",hide);
setTimeout(hide,${MAX_MS});
})();`;

/** iOS 26+ Safari paints its button column (iPhone Duo) and its bars with a
 *  flat colour until the page itself reaches under them, which MainLayout
 *  only arranges once React runs: do it now, so the splash covers them too.
 *  App pages only (the same test as MainLayout's isHome). */
const bleedScript = `(function(){try{
var p=location.pathname;
if(!(p==="/web-quran"||(/^\\/(surah|juz)\\//.test(p)&&!/\\/read(\\/[a-z]{2,3})?\\/?$/.test(p)))||!(${isSafari26Tab.toString()})())return;
var d=document.documentElement,side=(${safariSideStrip.toString()})(),tail=side>0?(${safariBottomTail.toString()})():(${safariToolbarTail.toString()})(),turned=window.orientation===90;
d.style.setProperty("--safari-side",side+"px");
d.style.setProperty("--safari-tail",tail+"px");
d.style.setProperty("--safari-shift",(turned?-side:side)/2+"px");
d.classList.add("screen-locked","safari-bleed","safari-flow");
if(side>0){d.classList.add("safari-side");if(turned)d.classList.add("safari-turned");}
var go=function(){window.scrollTo(side,64)};
go();document.addEventListener("DOMContentLoaded",go);
}catch(e){}})();`;

/** One gold geometric rosette (8-fold star, 16 petals, rings), stroke only, in a
 *  -100..100 box. Used softly in the corners and faintly behind the logo. */
const PETALS = Array.from({ length: 16 }, (_, i) => i * 22.5);
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);
function Rosette({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="0.7">
        <circle r="97" />
        <circle r="91" strokeDasharray="1.5 3" />
        {PETALS.map((a) => (
          <path key={a} d="M0-30C13-48 13-70 0-88C-13-70-13-48 0-30Z" transform={`rotate(${a})`} />
        ))}
        <polygon points="0,-62 44,-44 62,0 44,44 0,62 -44,44 -62,0 -44,-44" />
        <rect x="-44" y="-44" width="88" height="88" />
        <rect x="-44" y="-44" width="88" height="88" transform="rotate(45)" />
        {RAYS.map((a) => (
          <path key={a} d="M0-14L8-30L0-44L-8-30Z" transform={`rotate(${a + 22.5})`} />
        ))}
        <circle r="30" />
        <circle r="14" />
        <rect x="-9" y="-9" width="18" height="18" />
        <rect x="-9" y="-9" width="18" height="18" transform="rotate(45)" />
      </g>
    </svg>
  );
}

export function SplashScreen() {
  return (
    <>
      <div id="huda-splash" role="status" aria-label="Loading HuDa">
        {/* Soft gold arabesque in the corners (masked to fade), under everything */}
        <span className="huda-splash-pattern" aria-hidden="true">
          <Rosette className="huda-splash-rosette is-tl" />
          <Rosette className="huda-splash-rosette is-tr" />
          <Rosette className="huda-splash-rosette is-bl" />
          <Rosette className="huda-splash-rosette is-br" />
        </span>
        {/* Wrappers are display: contents (a plain stack) except on a tablet
            (portrait or landscape) or a short landscape phone: then the text
            stack and loader sit to the left of the logo. */}
        <div className="huda-splash-row">
          <span className="huda-splash-glow">
            <Rosette className="huda-splash-rosette is-logo" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/huda-logo.webp?v=3" alt="" width={190} height={190} fetchPriority="high" className="huda-splash-logo" />
          </span>
          <div className="huda-splash-text">
            <p className="huda-splash-name">HuDa</p>
            <p className="huda-splash-tagline">Guidance for every moment</p>
            <p className="huda-splash-pillars">Read · Listen · Reflect</p>
            {/* Loading mark: drawn by the inline script below, so it paints
                with the server HTML before React (landscape: under the tagline) */}
            <canvas id="huda-splash-loader" className="huda-loader huda-splash-mark" aria-hidden="true" suppressHydrationWarning />
          </div>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: bleedScript }} />
      <script dangerouslySetInnerHTML={{ __html: hideScript }} />
    </>
  );
}
