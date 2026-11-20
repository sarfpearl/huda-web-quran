import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { readSurahText } from "@/lib/surahText";
import { BLOG, FEATURED_SLUG, POST_SLUGS } from "../content";
import { POST } from "./content";
import BlogPostClient from "./BlogPostClient";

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
  const title = `[DRAFT] ${name} — HuDa Blog`;
  const description = slug === FEATURED_SLUG ? BLOG.en.t.featText : `${name}. A HuDa blog post — draft, not yet written.`;
  const url = absoluteUrl(`/blog/${slug}`);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/blog/${slug}` },
    // Draft post: keep it out of search until the owner writes and approves it.
    robots: { index: false, follow: true },
    ...shareMetadata({ title, description, url }),
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!POST_SLUGS.includes(slug)) notFound();
  const fatihah = await readSurahText(1);
  const ayah = fatihah.find((a) => a.ayah === 2);
  return <BlogPostClient slug={slug} ayahText={ayah?.arabic ?? ""} />;
}
