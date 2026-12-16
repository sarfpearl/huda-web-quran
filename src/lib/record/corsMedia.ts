/**
 * Record: media the canvas draws or Web Audio taps must be CORS-clean, or the
 * canvas is "tainted" (captureStream refuses it) and the audio comes out
 * silent. The reciters' hosts (mp3quran, everyayah, quranicaudio) send
 * `Access-Control-Allow-Origin: *`. Our R2 bucket allows only the live
 * site's origins (www.hudaguidance.com and hudaguidance.com, with Range and
 * Vary: Origin), so there its files load directly. Anywhere else (localhost,
 * previews) they go through the same-origin `/media-cors/…` rewrite
 * (next.config.mjs), which costs Vercel Fast Origin Transfer for every byte.
 */

// Origins R2's CORS policy allows (Cloudflare dashboard → R2 → CORS).
const R2_CORS_ORIGINS = new Set(["https://www.hudaguidance.com", "https://hudaguidance.com"]);
const direct = () => typeof location !== "undefined" && R2_CORS_ORIGINS.has(location.origin);

const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").trim().replace(/\/+$/, "");
const R2_HOST = /^https:\/\/pub-[0-9a-f]+\.r2\.dev(?=\/)/i;

/** The URL to load with crossOrigin="anonymous" (R2 direct on the live site, else the same-origin proxy). */
export function corsUrl(url: string): string {
  if (!url || url.startsWith("data:") || url.startsWith("blob:")) return url;
  if (direct() && MEDIA_BASE && url.startsWith(`${MEDIA_BASE}/`)) return url;
  if (MEDIA_BASE && url.startsWith(`${MEDIA_BASE}/`)) return `/media-cors${url.slice(MEDIA_BASE.length)}`;
  if (R2_HOST.test(url)) return url.replace(R2_HOST, "/media-cors");
  return url;
}
