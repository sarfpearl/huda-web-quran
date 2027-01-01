import type { MetadataRoute } from "next";
import { siteConfig, absoluteUrl } from "@/lib/site";
import { FAMOUS_AYAT } from "@/lib/data/famousAyat";
import { READ_LANGUAGES } from "@/lib/readLanguages";
import { GUIDE_SLUGS } from "./(site)/learn/content";
import { POST_SLUGS } from "./(site)/blog/content";

// The website pages (src/app/(site)): [path, priority, change frequency].
const SITE_PAGES: [string, number, "weekly" | "monthly" | "yearly"][] = [
  ["/web", 0.8, "monthly"],
  ["/web-quran", 0.9, "weekly"], // the HuDa Web player
  ["/mobile-app", 0.8, "monthly"],
  ["/features", 0.8, "monthly"],
  ["/features/word-by-word", 0.7, "monthly"],
  ["/features/meaning-audio", 0.7, "monthly"],
  ["/features/reading-mode", 0.7, "monthly"],
  ["/quran", 0.9, "monthly"],
  ...Array.from({ length: 30 }, (_, i) => [`/juz/${i + 1}/read`, 0.7, "monthly"] as [string, number, "monthly"]),
  ["/reciters", 0.7, "monthly"],
  ["/languages", 0.7, "monthly"],
  ["/learn", 0.7, "monthly"],
  ...GUIDE_SLUGS.map((slug) => [`/learn/${slug}`, 0.6, "monthly"] as [string, number, "monthly"]),
  ["/blog", 0.7, "weekly"],
  ...POST_SLUGS.map((slug) => [`/blog/${slug}`, 0.6, "monthly"] as [string, number, "monthly"]),
  ["/faq", 0.6, "monthly"],
  ["/about", 0.6, "monthly"],
  ["/contact", 0.5, "yearly"],
  ["/support", 0.5, "monthly"],
  ["/whats-new", 0.6, "weekly"],
  ["/credits", 0.4, "monthly"],
  ["/legal", 0.3, "yearly"],
  ["/press", 0.4, "yearly"],
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: siteConfig.url, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...SITE_PAGES.map(([path, priority, changeFrequency]) => ({ url: absoluteUrl(path), lastModified: now, changeFrequency, priority })),
    ...Array.from({ length: 114 }, (_, i) => ({
      url: absoluteUrl(`/surah/${i + 1}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    // The Surah reading pages: the full Arabic text with Tamil and English.
    ...Array.from({ length: 114 }, (_, i) => ({
      url: absoluteUrl(`/surah/${i + 1}/read`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    // The same reading pages per meaning language (/surah/<n>/read/<lang>).
    ...Array.from({ length: 114 }, (_, i) =>
      READ_LANGUAGES.map((l) => ({
        url: absoluteUrl(`/surah/${i + 1}/read/${l.id}`),
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    ).flat(),
    ...Array.from({ length: 30 }, (_, i) => ({
      url: absoluteUrl(`/juz/${i + 1}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    // Well-known ayat and passages searched by name (Ayat al-Kursi…).
    ...FAMOUS_AYAT.map((a) => ({
      url: absoluteUrl(`/ayah/${a.slug}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
