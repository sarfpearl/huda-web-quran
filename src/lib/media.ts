/**
 * HuDa Web Quran — Centralized Media URL Resolver
 *
 * Resolves media asset paths against Cloudflare R2 when NEXT_PUBLIC_MEDIA_BASE_URL
 * is configured. Falls back to local relative paths (served from /public)
 * when the variable is absent or empty, keeping local development working seamlessly.
 */

const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").trim().replace(/\/+$/, "");

/**
 * Resolves a media asset path (e.g. "/assets/images/surah/001-al-fatihah.jpg", "/videos/...")
 * against the configured R2 public base URL.
 *
 * Rules:
 * 1. If path is null/undefined/empty, returns empty string.
 * 2. If path is already an absolute HTTP/HTTPS, blob, or data URL, returns it unchanged.
 * 3. If NEXT_PUBLIC_MEDIA_BASE_URL is not set, returns the original path unchanged.
 * 4. Otherwise, prepends MEDIA_BASE to the clean leading-slash path.
 */
export function mediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (/^(?:https?:)?\/\//i.test(path) || path.startsWith("data:") || path.startsWith("blob:")) {
    return path;
  }
  if (!MEDIA_BASE) {
    return path;
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${MEDIA_BASE}${cleanPath}`;
}

/**
 * Where the app's JSON data (verses, translations, word timings, glyphs,
 * search index) is fetched from. In production builds it is R2
 * (https://media.hudaguidance.com/data/…, see next.config.mjs); the deploy
 * itself no longer carries public/data (scripts/tools/strip-deploy-data.mjs),
 * which keeps every deployment small. Local dev serves public/data as before.
 */
const DATA_BASE = (process.env.NEXT_PUBLIC_DATA_BASE_URL || "").trim().replace(/\/+$/, "");

/** "/data/quran-verses/1.json" → R2 URL in production builds, unchanged in `next dev`. */
export function dataUrl(path: string): string {
  if (!DATA_BASE) return path;
  return `${DATA_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}
