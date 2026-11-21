import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { readSurahText } from "@/lib/surahText";
import { BLOG, FEATURED_SLUG, POST_SLUGS } from "../content";
import { POST } from "./content";
import { AUTHOR, BODY, POST_DATE_ISO, postAyat } from "./posts";
import BlogPostClient, { type AyahTexts } from "./BlogPostClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return POST_SLUGS.map((slug) => ({ slug }));
}

function postTitle(slug: string) {
  if (slug === FEATURED_SLUG) return `${POST.en.t.h1a} ${POST.en.t.h1b}`;
  return BLOG.en.posts.find((p) => p.slug === slug)?.title ?? "";
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const name = postTitle(slug);
  if (!name) return {};
  const title = `${name} — HuDa Blog`;
  const description = slug === FEATURED_SLUG ? BLOG.en.t.featText : (BODY[slug]?.en.excerpt ?? name);
  const url = absoluteUrl(`/blog/${slug}`);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/blog/${slug}` },
    ...shareMetadata({ title, description, url }),
  };
}

/**
 * The Arabic (QPC Uthmani — the words' 3rd field in quran-glyphs, the text the
 * QPC page fonts are drawn from) and the English/Tamil meaning of every ayah
 * the post shows, read from the repo at build time.
 */
async function loadAyat(slug: string): Promise<AyahTexts> {
  const out: AyahTexts = {};
  const refs = postAyat(slug);
  for (const surah of Array.from(new Set(refs.map(([s]) => s)))) {
    const glyphs = JSON.parse(await readFile(path.join(process.cwd(), "public", "data", "quran-glyphs", `${surah}.json`), "utf8")) as {
      a: number;
      w: [string, number, string][];
    }[];
    const text = await readSurahText(surah);
    for (const [s, a] of refs.filter(([s]) => s === surah)) {
      const words = glyphs.find((v) => v.a === a)?.w ?? [];
      const meaning = text.find((t) => t.ayah === a);
      out[`${s}:${a}`] = { ar: words.map((w) => w[2]).join(" "), en: meaning?.english ?? "", ta: meaning?.tamil ?? "" };
    }
  }
  return out;
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!POST_SLUGS.includes(slug) || !BODY[slug]) notFound();
  const ayat = await loadAyat(slug);
  const name = postTitle(slug);
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: name,
          description: slug === FEATURED_SLUG ? BLOG.en.t.featText : BODY[slug].en.excerpt,
          datePublished: POST_DATE_ISO,
          author: { "@type": "Person", name: AUTHOR.en },
          publisher: { "@type": "Organization", name: "HuDa" },
          mainEntityOfPage: absoluteUrl(`/blog/${slug}`),
          inLanguage: ["en", "ta"],
        }}
      />
      <BlogPostClient slug={slug} ayat={ayat} />
    </>
  );
}
