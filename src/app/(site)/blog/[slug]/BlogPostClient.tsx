"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, Eyebrow, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { BLOG, FEATURED_IMG, FEATURED_SLUG } from "../content";
import { POST } from "./content";

const SHARE_ICON: SiteIconName[] = ["link", "whatsapp", "share"];
/** Not in the design: the body of a post that has no text yet, and the "copied" state. */
const EXTRA = {
  en: { unwritten: "[DRAFT — this post is not written yet. Owner to write & approve.]", copied: "Link copied" },
  ta: { unwritten: "[வரைவு — இந்தப் பதிவு இன்னும் எழுதப்படவில்லை. உரிமையாளர் எழுதி ஒப்புதல் அளிக்க வேண்டும்.]", copied: "இணைப்பு நகலெடுக்கப்பட்டது" },
};

const PROSE_P = "m-0 mb-[18px] text-[16px] leading-[1.8] text-[#2c322f] sm:text-[17px]";
const PROSE_H2 = "m-0 mb-3 mt-10 text-[clamp(22px,2.8vw,28px)] font-semibold leading-[1.25] text-primary-900";

export default function BlogPostClient({ slug, ayahText }: { slug: string; ayahText: string }) {
  const { t, share, related } = useCopy(POST);
  const blog = useCopy(BLOG);
  const extra = useCopy(EXTRA);
  const ta = useTamilClass();
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && !!navigator.share), []);

  const featured = slug === FEATURED_SLUG;
  const post = blog.posts.find((p) => p.slug === slug);
  const tag = featured ? t.guide : (post?.tag ?? t.guide);
  const img = featured ? FEATURED_IMG : (post?.img ?? FEATURED_IMG);
  const meta = featured ? t.meta : `[DATE] · ${post?.time ?? ""}`;
  const relatedPosts = related.filter((r) => r.slug !== slug);

  const url = () => window.location.href;
  const title = () => document.title;
  async function onShare(i: number) {
    if (i === 0) {
      try {
        await navigator.clipboard.writeText(url());
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        /* clipboard blocked */
      }
    } else if (i === 1) {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${title()} ${url()}`)}`, "_blank", "noopener,noreferrer");
    } else if (navigator.share) {
      navigator.share({ title: title(), url: url() }).catch(() => {});
    }
  }

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="blog" tone="light" />
      </div>

      <article>
        {/* Header */}
        <header>
          <Wrap className="pt-[clamp(32px,5vw,52px)]">
            <div className="mx-auto max-w-[720px]">
              <nav aria-label={t.crumbs} className="text-[13px] text-[#5a625e]">
                <Link href="/blog" className="inline-flex min-h-11 items-center text-primary-700 hover:text-primary-900">
                  {t.blog}
                </Link>{" "}
                › <span>{tag}</span>
              </nav>
              <Eyebrow className="mt-3">{tag}</Eyebrow>
              <h1 className="m-0 mt-2.5 text-[clamp(30px,5vw,50px)] font-semibold leading-[1.15] text-primary-900">
                {featured ? (
                  <>
                    {t.h1a} <Accent className="text-gold-600">{t.h1b}</Accent>
                  </>
                ) : (
                  post?.title
                )}
              </h1>
              <div className="mt-[22px] flex flex-wrap items-center gap-3 text-[14px] text-[#5a625e]">
                <Image src="/brand-logo-96.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full bg-primary-900" />
                <span className="flex flex-col leading-[1.45]">
                  <span className="font-semibold text-primary-900">{t.author}</span>
                  <span>{meta}</span>
                </span>
              </div>
              <p className="m-0 mt-4 text-[13px] font-semibold tracking-[.5px] text-gold-600">{t.draft}</p>
            </div>
          </Wrap>
        </header>

        {/* Hero image */}
        <Wrap className="pt-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(img)} alt="" width={1136} height={440} className="block h-[220px] w-full rounded-[18px] object-cover sm:h-[440px] sm:rounded-[28px]" />
        </Wrap>

        {/* Body */}
        <Wrap className="pt-[clamp(32px,5vw,48px)]">
          {featured ? (
            <>
              <div className="mx-auto max-w-[720px]">
                <p className={PROSE_P}>{t.p1}</p>
                <h2 className={PROSE_H2}>{t.h2a}</h2>
                <ol className="m-0 mb-[18px] list-decimal pl-[22px] text-[16px] leading-[1.8] text-[#2c322f] sm:text-[17px]">
                  <li>{t.s1}</li>
                  <li>{t.s2}</li>
                  <li>{t.s3}</li>
                </ol>
                <h3 className="m-0 mb-2.5 mt-7 text-[19px] font-semibold text-primary-900">{t.h3}</h3>
                <p className={PROSE_P}>
                  <b>{t.mA}</b> {t.mAtext} <b>{t.mB}</b> {t.mBtext}
                </p>
                <blockquote className="mx-0 my-8 border-l-[3px] border-gold-400 py-1.5 pl-[22px]">
                  <p className="m-0 text-[clamp(20px,2.6vw,26px)] leading-[1.5] text-primary-900">
                    <Accent>{t.quote}</Accent>
                  </p>
                </blockquote>
                <h2 className={PROSE_H2}>{t.h2b}</h2>
                <p className={PROSE_P}>{t.p2}</p>
              </div>

              {/* Ayah block — dark, as in the player */}
              <figure className="relative mx-auto mb-0 mt-2 max-w-[820px] overflow-hidden rounded-[26px] bg-primary-900 px-[18px] py-6 text-center sm:px-8 sm:py-9">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl("/assets/images/surah/001-al-fatihah.webp?v=1")} alt="" aria-hidden="true" loading="lazy" width={820} height={360} className="absolute inset-0 h-full w-full object-cover" />
                <span aria-hidden="true" className="absolute inset-0 bg-black/[.54]" />
                <div className="relative">
                  <GlyphAyah surah={1} ayah={2} text={ayahText} active={2} className="m-0 text-[30px] leading-[2] sm:text-[clamp(30px,4.4vw,46px)]" />
                  <p className="mx-auto mb-0 mt-4 max-w-[560px] text-[16px] leading-[1.8] text-sand-100 [text-shadow:0_1px_3px_rgba(0,0,0,.8)]">{t.meaning}</p>
                  <figcaption className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <span className="text-[12px] text-sand-300">{t.credit}</span>
                    <Link href="/" className="box-border inline-flex min-h-11 items-center gap-2 rounded-full bg-gold-400 px-[18px] py-2.5 text-[14px] font-semibold text-primary-900 no-underline hover:bg-gold-300">
                      <SiteIcon name="play" size={14} />
                      {t.listen}
                    </Link>
                  </figcaption>
                </div>
              </figure>

              <div className="mx-auto max-w-[720px] pt-9">
                <h2 className={`${PROSE_H2} !mt-0`}>{t.h2c}</h2>
                <p className={PROSE_P}>{t.p3}</p>
                <aside className="my-[30px] rounded-[22px] border border-[#d6ebe0] bg-[#eef6f1] px-6 py-[22px]">
                  <Eyebrow tone="green" className="mb-2.5">{t.keyH}</Eyebrow>
                  <ul className="m-0 list-disc pl-5 text-[16px] leading-[1.85] text-[#2c322f]">
                    <li>{t.k1}</li>
                    <li>{t.k2}</li>
                    <li>{t.k3}</li>
                  </ul>
                </aside>
              </div>
            </>
          ) : (
            <div className="mx-auto max-w-[720px]">
              <p className="m-0 mb-[30px] rounded-[18px] border border-dashed border-gold-400 bg-sand-100 px-5 py-6 text-[15px] font-semibold leading-[1.7] text-gold-600">{extra.unwritten}</p>
            </div>
          )}

          {/* Share */}
          <div className="mx-auto max-w-[720px]">
            <div className="flex flex-wrap items-center gap-2.5 border-y border-sand-200 py-[18px]">
              <span className="mr-1.5 text-[14px] text-[#5a625e]">{t.shareH}</span>
              {share.map((s, i) =>
                i === 2 && !canShare ? null : (
                  <button
                    key={s.label}
                    type="button"
                    aria-label={s.label}
                    onClick={() => onShare(i)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-sand-300 bg-white px-4 py-[9px] text-[14px] text-primary-900 hover:border-primary-700"
                  >
                    <SiteIcon name={SHARE_ICON[i]} size={16} />
                    {i === 0 && copied ? extra.copied : s.text}
                  </button>
                ),
              )}
            </div>
          </div>
        </Wrap>
      </article>

      {/* Related */}
      <Wrap className="pb-[clamp(64px,8vw,100px)] pt-[clamp(48px,6vw,72px)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="m-0 text-[clamp(24px,3.2vw,34px)] font-semibold leading-[1.15] text-primary-900">{t.keep}</h2>
          <Link href="/blog" className="inline-flex min-h-11 items-center font-semibold text-primary-700 hover:text-primary-900">
            {t.allPosts}
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-[18px] min-[901px]:grid-cols-3">
          {relatedPosts.map((b) => (
            <Link key={b.slug} href={`/blog/${b.slug}`} className="flex flex-col overflow-hidden rounded-[22px] border border-sand-200 bg-white text-inherit no-underline">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(b.img)} alt="" loading="lazy" width={380} height={170} className="block h-[170px] w-full object-cover" />
              <span className="flex flex-col gap-1.5 px-5 pb-5 pt-[18px]">
                <span className="text-[12px] font-semibold uppercase tracking-[1px] text-gold-600">{b.tag}</span>
                <span className="text-[17px] font-semibold leading-[1.4] text-primary-900">{b.title}</span>
                <span className="text-[12px] text-[#5a625e]">{t.draftShort}</span>
              </span>
            </Link>
          ))}
        </div>
      </Wrap>
    </div>
  );
}
