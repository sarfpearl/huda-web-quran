import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

// Keep crawlers on canonical /read/ URLs (no query-string variants).
const CANONICAL_DISALLOW = [
  "/admin",
  "/api",
  "/surah/*/read?*",
  "/surah/*/read/*?*",
  "/juz/*/read?*",
  "/juz/*/read/*?*",
];

// Known aggressive AI/SEO bots are blocked from /surah/*/read/ and /juz/*/read/
// only (not the whole site). Repeat /admin and /api because RFC 9309 applies
// only the most specific matching user-agent group.
const AGGRESSIVE_CRAWLERS = [
  "GPTBot",
  "CCBot",
  "ClaudeBot",
  "anthropic-ai",
  "Bytespider",
  "Amazonbot",
  "AhrefsBot",
  "SemrushBot",
  "MJ12bot",
  "DotBot",
  "PetalBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: CANONICAL_DISALLOW,
      },
      {
        // Search engines stay allowed on canonical /read/ pages; query strings stay disallowed.
        userAgent: ["Googlebot", "Bingbot"],
        allow: ["/", "/surah/*/read", "/surah/*/read/", "/juz/*/read", "/juz/*/read/"],
        disallow: CANONICAL_DISALLOW,
      },
      {
        userAgent: AGGRESSIVE_CRAWLERS,
        allow: "/",
        disallow: ["/admin", "/api", "/surah/*/read/", "/juz/*/read/"],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
