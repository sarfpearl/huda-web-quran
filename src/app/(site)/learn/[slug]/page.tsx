import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { absoluteUrl, shareMetadata } from "@/lib/site";
import { GUIDE_SLUGS, LEARN } from "../content";
import GuideClient from "./GuideClient";

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDE_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = LEARN.en.guides.find((x) => x.slug === slug);
  if (!g) return {};
  const ready = slug === "meaning-audio";
  const title = `${g.title} — Learn HuDa`;
  const description = ready ? `${g.n} of 10: ${g.body}` : `${g.n} of 10: ${g.body} Full guide with screenshots coming soon.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/learn/${slug}` },
    // Guides without content yet stay out of search until they are written.
    ...(ready ? {} : { robots: { index: false, follow: true } }),
    ...shareMetadata({ title, description, url: absoluteUrl(`/learn/${slug}`) }),
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(GUIDE_SLUGS as readonly string[]).includes(slug)) notFound();
  return <GuideClient slug={slug} />;
}
