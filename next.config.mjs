import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // No Next.js "N" badge in dev either (it sat over screens being reviewed).
  devIndicators: false,
  // A local production build for QA (NEXT_DIST_DIR=.next-prod) must not
  // overwrite the running dev server's .next ("Cannot find module './161.js'").
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Vercel builds fetch /data/… JSON from R2 (src/lib/media.ts dataUrl), so a
  // deployment needn't carry public/data (177 MB); local dev keeps public/data.
  // Set NEXT_PUBLIC_DATA_BASE_URL to override (empty string = local /data).
  // Pages read public/data at build time only (every such route is fully
  // prerendered, dynamicParams = false), so server bundles needn't carry it.
  outputFileTracingExcludes: { "*": ["public/data/**"] },
  env: {
    NEXT_PUBLIC_DATA_BASE_URL:
      process.env.NEXT_PUBLIC_DATA_BASE_URL ?? (process.env.VERCEL ? "https://media.hudaguidance.com" : ""),
  },
  images: {
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2560, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 512],
    formats: ["image/avif", "image/webp"],
    // Only our R2 bucket's images (NEXT_PUBLIC_MEDIA_BASE_URL); every next/image
    // source goes through mediaUrl() → /assets/images/… on it.
    remotePatterns: [
      { protocol: "https", hostname: "media.hudaguidance.com", pathname: "/assets/images/**" },
    ],
  },
  // Record (src/lib/record): the canvas and Web Audio need CORS media, and R2
  // sends no CORS headers — the recorder loads R2 files through this
  // same-origin path instead (src/lib/record/corsMedia.ts).
  async rewrites() {
    const base = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "").trim().replace(/\/+$/, "");
    // Apple devices get a bare manifest id ("huda-web-quran") so tapping the
    // lock screen does not open another Home Screen copy (WebKit bug 267810).
    const beforeFiles = [
      {
        source: "/manifest.webmanifest",
        has: [
          {
            type: "header",
            key: "user-agent",
            value: ".*(iPhone|iPad|iPod|Macintosh.*Version/).*",
          },
        ],
        destination: "/manifest-apple.webmanifest",
      },
    ];
    const afterFiles = base ? [{ source: "/media-cors/:path*", destination: `${base}/:path*` }] : [];
    return { beforeFiles, afterFiles };
  },
  // Never cached by Vercel: its cache ignores Range, so Safari's first 2-byte
  // probe (bytes=0-1) was stored and then served for every range after it —
  // Safari's recitation stalled, and the poisoned file broke Chrome too.
  // (R2 / Cloudflare in front of it still cache the files.)
  async headers() {
    return [
      { source: "/media-cors/:path*", headers: [{ key: "x-vercel-enable-rewrite-caching", value: "0" }] },
      { source: "/manifest.webmanifest", headers: [{ key: "Vary", value: "User-Agent" }] },
    ];
  },
  // The old Vercel address sends visitors to www.hudaguidance.com, keeping the
  // path. /api stays put so the keepalive cron isn't redirected. Preview
  // deployments have their own hosts and are untouched.
  async redirects() {
    return [
      {
        source: "/:path((?!api/).*)",
        has: [{ type: "host", value: "huda-web-quran.vercel.app" }],
        destination: "https://www.hudaguidance.com/:path",
        permanent: true,
      },
      // The website moved from /home to / (2026-11-30); the app is at /app.
      { source: "/home", destination: "/", permanent: true },
    ];
  },
};

// Production builds fetch /data/… JSON from R2 (src/lib/media.ts dataUrl), so
// a deployment needn't carry public/data (~170 MB); `next dev` keeps serving
// public/data (R2's CORS allows only the live site's origins, not localhost).
// NEXT_PUBLIC_DATA_BASE_URL overrides either way ("" = local /data).
export default function config(phase) {
  const dev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    ...nextConfig,
    env: {
      NEXT_PUBLIC_DATA_BASE_URL: process.env.NEXT_PUBLIC_DATA_BASE_URL ?? (dev ? "" : "https://media.hudaguidance.com"),
    },
  };
}
