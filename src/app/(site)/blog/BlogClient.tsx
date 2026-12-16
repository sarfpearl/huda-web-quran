"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { Accent, Eyebrow, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { submitEmailNotify } from "@/lib/site/notify";
import { BLOG, CAT_IDS, FEATURED_IMGS, FEATURED_SLUG } from "./content";
import { POST_DATE_ISO } from "./[slug]/posts";

/** The blog's sign-up: a toast says how it went (owner 2026-11-24: no email app). */
const notify = (e: React.FormEvent<HTMLFormElement>) =>
  submitEmailNotify(e, "Blog — notify me", { en: "Thank you — we’ll write when there’s news.", ta: "நன்றி — செய்தி வரும்போது எழுதுவோம்." });

export default function BlogClient() {
  const { t, cats, posts } = useCopy(BLOG);
  const { lang } = useSiteLang();
  const ta = useTamilClass();
  const [cat, setCat] = useState(0);

  const shown = cat === 0 ? posts : posts.filter((p) => p.cat === CAT_IDS[cat]);

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="blog" tone="light" />
      </div>

      {/* Intro */}
      <Wrap className="pt-[clamp(40px,6vw,64px)]">
        <Eyebrow>{t.eyebrow}</Eyebrow>
        <h1 className="m-0 mt-3 max-w-[760px] text-[clamp(32px,5.4vw,56px)] font-semibold leading-[1.12] text-primary-900">
          {t.h1a} <Accent className="text-gold-600">{t.h1b}</Accent>
        </h1>
        <p className="m-0 mt-3.5 max-w-[620px] text-[clamp(15px,1.6vw,17px)] leading-[1.7] text-[#5a625e]">{t.lead}</p>
      </Wrap>

      {/* Featured */}
      <Wrap className="pt-7">
        <Link prefetch={false} href={`/blog/${FEATURED_SLUG}`} className="group flex flex-col overflow-hidden rounded-[28px] bg-primary-900 no-underline min-[901px]:min-h-[420px] min-[901px]:flex-row">
          <span className="relative block aspect-[16/10] flex-none overflow-hidden min-[901px]:aspect-auto min-[901px]:h-auto min-[901px]:flex-[1_1_55%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(FEATURED_IMGS[lang])} alt="" width={660} height={420} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            <span className="absolute left-[18px] top-[18px] rounded-full bg-gold-400 px-3 py-1.5 text-[12px] font-semibold text-primary-900">{t.featured}</span>
          </span>
          <span className="box-border flex flex-col justify-center gap-3 px-[26px] py-[30px] text-sand-100 min-[901px]:flex-[1_1_45%] min-[901px]:p-11">
            <span className="text-[12px] font-semibold uppercase tracking-[1.5px] text-gold-300">{t.featMeta}</span>
            <span className="text-[clamp(24px,3vw,34px)] font-semibold leading-[1.25] text-white">{t.featTitle}</span>
            <span className="text-[14px] leading-[1.7] text-sand-300">{t.featText}</span>
            <time dateTime={POST_DATE_ISO} className="text-[12px] text-sand-300">{t.date}</time>
            <span className="mt-2 box-border inline-flex min-h-11 items-center self-start rounded-full bg-gold-400 px-5 py-[11px] text-[14px] font-semibold text-primary-900">{t.readPost}</span>
          </span>
        </Link>
      </Wrap>

      {/* Grid */}
      <Wrap className="pt-[clamp(44px,6vw,64px)]">
        {/* The category chips sit with the posts they filter (owner 2026-11-24:
            above the featured card they changed only what was far below). */}
        <div className="flex flex-col gap-4 min-[901px]:flex-row min-[901px]:items-center min-[901px]:justify-between">
          <h2 className="m-0 text-[clamp(24px,3.2vw,34px)] font-semibold leading-[1.15] text-primary-900">{t.latest}</h2>
          <div role="group" aria-label={t.filter} className="flex flex-nowrap gap-2 overflow-x-auto pb-1.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {cats.map((label, i) => {
              const on = i === cat;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCat(i)}
                  className={`min-h-11 flex-none cursor-pointer rounded-full border px-[18px] py-2.5 text-[14px] ${on ? "border-primary-700 bg-primary-700 font-semibold text-white" : "border-sand-300 bg-white font-medium text-primary-900"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((b) => (
            <Link prefetch={false} key={b.slug} href={`/blog/${b.slug}`} className="group flex flex-col overflow-hidden rounded-[22px] border border-sand-200 bg-white text-inherit no-underline">
              <span className="block h-[190px] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(b.img)} alt="" loading="lazy" width={400} height={190} className="block h-[190px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              </span>
              <span className="flex flex-1 flex-col gap-2 px-[22px] pb-[22px] pt-5">
                <span className="flex justify-between gap-2.5 text-[12px]">
                  <span className="font-semibold uppercase tracking-[1px] text-gold-600">{b.tag}</span>
                  <span className="text-[#5a625e]">{b.time}</span>
                </span>
                <span className="text-[18px] font-semibold leading-[1.4] text-primary-900">{b.title}</span>
                <time dateTime={POST_DATE_ISO} className="mt-auto pt-1.5 text-[12px] text-[#5a625e]">{t.date}</time>
              </span>
            </Link>
          ))}
        </div>
        {/* « Load more posts » comes back once there are more posts than fit here; a
            button that does nothing looked broken (testing sheet row 12, 2026-11-24). */}
      </Wrap>

      {/* Notify */}
      <Wrap className="pb-[clamp(64px,8vw,100px)] pt-[clamp(56px,7vw,84px)]">
        <div className="flex flex-col gap-8 rounded-[28px] border border-[#d6ebe0] bg-[#eef6f1] px-5 py-[26px] sm:px-11 sm:py-10 min-[901px]:flex-row min-[901px]:items-center">
          <div className="min-w-0 flex-1">
            <Eyebrow tone="green">{t.touch}</Eyebrow>
            <h2 className="m-0 mt-2.5 text-[clamp(22px,2.8vw,30px)] font-semibold leading-[1.3] text-primary-900">{t.notifyH}</h2>
            <p className="m-0 mt-2 text-[14px] leading-[1.65] text-[#5a625e]">{t.notifyP}</p>
          </div>
          <div className="w-full min-w-0 flex-1">
            <form onSubmit={notify} noValidate className="flex flex-wrap gap-2.5">
              <label htmlFor="blog-email" className="sr-only">
                {t.email}
              </label>
              <input
                id="blog-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="box-border min-h-12 min-w-0 flex-[1_1_220px] rounded-full border border-sand-300 bg-white px-[18px] py-3 text-[14px] focus:border-primary-700 focus:outline-none"
              />
              <button type="submit" className="min-h-12 flex-[1_1_auto] cursor-pointer rounded-full border-0 bg-primary-700 px-[22px] py-3 text-[14px] font-semibold text-white hover:bg-primary-900">
                {t.notify}
              </button>
            </form>
          </div>
        </div>
      </Wrap>
    </div>
  );
}
