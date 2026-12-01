import { hudaLoaderEngine } from "@/lib/loaders/hudaLoaders";

/**
 * Opening splash: logo, name and a loading bar, in the server HTML so it
 * paints before any JS. It fades once the page has loaded (the scene image and
 * fonts are in the HTML, so `load` waits for them), shown for at least 1.7s so
 * it doesn't flash, and never longer than MAX_MS. Hiding is a class on <html>
 * (which already takes suppressHydrationWarning) rather than removing the
 * node, so React hydration still matches; client navigations keep the class,
 * so the splash only shows on a full open of the app. The script also starts
 * the loading mark: the loader engine is inlined here so it draws with the
 * server HTML, before React. Each open shows ONE look from start to finish
 * (owner: the loader that starts must be the one that ends), the next of a
 * shuffled deck, so the next open shows a different one; ?loader=<name> pins one.
 */
const MIN_MS = 1700;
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

export function SplashScreen() {
  return (
    <>
      <div id="huda-splash" role="status" aria-label="Loading HuDa">
        {/* Wrappers are display: contents (a plain stack) except on a phone in
            landscape: then the name and tagline sit beside the logo. */}
        <div className="huda-splash-row">
          <span className="huda-splash-glow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/huda-logo.webp?v=3" alt="" width={190} height={190} fetchPriority="high" className="huda-splash-logo" />
          </span>
          <div className="huda-splash-text">
            <p className="huda-splash-name">HuDa</p>
            <p className="huda-splash-tagline">Guidance for every moment</p>
            {/* Loading mark: drawn by the inline script below, so it paints
                with the server HTML before React (landscape: under the tagline) */}
            <canvas id="huda-splash-loader" className="huda-loader huda-splash-mark" aria-hidden="true" suppressHydrationWarning />
          </div>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: hideScript }} />
    </>
  );
}
