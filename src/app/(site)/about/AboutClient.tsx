"use client";

import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, ButtonLink, Eyebrow, H2, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { ABOUT } from "./content";

const SECTION_GAP = "pt-[clamp(56px,8vw,100px)]";

export default function AboutClient({ ayahText }: { ayahText: string }) {
  const { t, values, nots } = useCopy(ABOUT);
  const ta = useTamilClass();

  return (
    <div className={ta}>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#081b16] text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/001-al-fatihah.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,27,22,.5),rgba(8,27,22,.92))]" />
        <div className="relative">
          <SiteNav active="about" tone="dark" />
        </div>
        <Wrap className="relative pb-[clamp(64px,9vw,110px)] pt-[clamp(40px,7vw,80px)] text-center">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="mx-auto mt-4 max-w-[860px] text-[clamp(34px,6vw,64px)] font-semibold leading-[1.12] tracking-[-1px]">
            {t.heroA}
            <Accent className="text-gold-300">{t.heroB}</Accent>
          </h1>
          <GlyphAyah surah={2} ayah={2} text={ayahText} active={5} className="mt-[26px] text-[clamp(26px,3.6vw,38px)] leading-[1.9]" />
          <p className="mx-auto mt-1.5 max-w-[620px] text-[13px] leading-[1.6] text-sand-300">{t.ayahMeaning}</p>
        </Wrap>
      </section>

      {/* Story */}
      <Wrap className={SECTION_GAP}>
        <div className="flex flex-col gap-12 min-[901px]:flex-row min-[901px]:items-start">
          <div className="min-w-0 min-[901px]:w-[340px] min-[901px]:flex-none">
            <Eyebrow>{t.storyEyebrow}</Eyebrow>
            <H2>
              {t.storyA}
              <Accent className="text-gold-600">{t.storyB}</Accent>
            </H2>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-4 text-[16px] leading-[1.8] text-[#2c322f]">
            <p className="m-0">{t.story1}</p>
            <p className="m-0">{t.story2}</p>
            <div className="mt-1 flex items-start gap-3.5 rounded-[18px] bg-sand-100 px-[18px] py-4">
              <span className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-white text-primary-700">
                <SiteIcon name="phone" size={22} />
              </span>
              <p className="m-0 text-[14px] leading-[1.65] text-[#2c322f]">
                {t.appNote}{" "}
                <Link href="/app" className="font-semibold text-primary-700 hover:text-primary-900">
                  {t.appLink}
                </Link>
              </p>
            </div>
            <p className="m-0 text-[12px] text-[#8a918d]">{t.draft}</p>
          </div>
        </div>
      </Wrap>

      {/* What we care about */}
      <section className="mt-[clamp(56px,8vw,100px)] bg-[#eef6f1] py-[clamp(56px,7vw,90px)]">
        <Wrap>
          <Eyebrow tone="green" className="text-center">{t.careEyebrow}</Eyebrow>
          <H2 className="text-center">{t.careTitle}</H2>
          <div className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <article key={v.title} className="flex flex-col gap-2 rounded-[22px] border border-[#d6ebe0] bg-white p-6">
                <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#eef6f1] text-primary-700">
                  <SiteIcon name={v.icon as SiteIconName} size={24} />
                </span>
                <h3 className="m-0 mt-2 text-[18px] font-semibold text-primary-900">{v.title}</h3>
                <p className="m-0 text-[14px] leading-[1.65] text-[#5a625e]">{v.body}</p>
              </article>
            ))}
          </div>
          <p className="m-0 mt-[18px] text-center text-[12px] text-[#8a918d]">{t.draft}</p>
        </Wrap>
      </section>

      {/* What HuDa is not */}
      <Wrap className={SECTION_GAP}>
        <div className="flex flex-col gap-10 rounded-[28px] border border-sand-200 bg-white px-[22px] py-[26px] sm:p-11 min-[901px]:flex-row">
          <div className="min-w-0 min-[901px]:w-[300px] min-[901px]:flex-none">
            <Eyebrow>{t.notEyebrow}</Eyebrow>
            <h2 className="m-0 mt-2.5 text-[clamp(24px,3vw,32px)] font-semibold leading-[1.2] text-primary-900">{t.notTitle}</h2>
          </div>
          <ul className="m-0 flex min-w-0 flex-1 list-none flex-col gap-3.5 p-0">
            {nots.map((n) => (
              <li key={n.t} className="flex items-start gap-3.5 text-[15px] leading-[1.65] text-[#2c322f]">
                <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-sand-100 text-gold-600">
                  <SiteIcon name="close" size={14} />
                </span>
                <span>
                  <b className="font-semibold text-primary-900">{n.t}</b> {n.d}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="m-0 mt-3 text-[12px] text-[#8a918d]">{t.draft}</p>
      </Wrap>

      {/* Who + credits */}
      <Wrap className={SECTION_GAP}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col rounded-[26px] bg-sand-100 px-[22px] py-[26px] sm:p-9">
            <Eyebrow>{t.whoEyebrow}</Eyebrow>
            <h2 className="m-0 mt-2.5 text-[clamp(22px,2.6vw,28px)] font-semibold text-primary-900">{t.maker}</h2>
            <p className="m-0 mt-1 text-[14px] font-medium text-gold-600">{t.whoRole}</p>
            <p className="m-0 mt-3 text-[15px] leading-[1.7] text-[#5a625e]">{t.who1}</p>
            <p className="m-0 mt-2.5 text-[15px] leading-[1.7] text-[#5a625e]">{t.who2}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-[#5a625e]">
              <span>{t.builtWith}</span>
              {["Claude", "Antigravity"].map((x) => (
                <span key={x} className="rounded-full border border-sand-200 bg-white px-3 py-[5px] font-semibold text-primary-900">
                  {x}
                </span>
              ))}
            </div>
            <p className="m-0 mt-3.5 text-[12px] text-[#8a918d]">{t.draft}</p>
          </div>
          <div className="rounded-[26px] border border-sand-200 bg-white px-[22px] py-[26px] sm:p-9">
            <Eyebrow tone="green">{t.creditEyebrow}</Eyebrow>
            <h2 className="m-0 mt-2.5 text-[clamp(22px,2.6vw,28px)] font-semibold text-primary-900">{t.creditTitle}</h2>
            <p className="m-0 mt-2.5 text-[15px] leading-[1.7] text-[#5a625e]">{t.creditBody}</p>
            <Link href="/credits" className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary-700 hover:text-primary-900">
              {t.creditLink}
            </Link>
            <p className="m-0 mt-1.5 text-[14px] leading-[1.6] text-[#5a625e]">
              {t.contactLine}{" "}
              <a href="mailto:huda.sarf@gmail.com" className="break-all font-semibold text-primary-700 hover:text-primary-900">
                huda.sarf@gmail.com
              </a>
            </p>
          </div>
        </div>
      </Wrap>

      {/* CTA */}
      <Wrap className={`${SECTION_GAP} pb-[clamp(64px,8vw,100px)]`}>
        <div className="relative overflow-hidden rounded-[30px] bg-primary-900 px-5 py-[26px] text-center text-sand-100 sm:p-[clamp(32px,5vw,52px)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl("/assets/images/surah/067-al-mulk.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="relative">
            <h2 className="m-0 text-[clamp(24px,3.4vw,36px)] font-semibold leading-[1.25]">
              {t.ctaA}
              <Accent className="text-gold-300">{t.ctaB}</Accent>
            </h2>
            <div className="mt-[22px] flex flex-wrap justify-center gap-3">
              <ButtonLink href="/support" tone="gold">{t.ctaSupport}</ButtonLink>
              <ButtonLink href="/contact" tone="ghostDark">{t.ctaWrite}</ButtonLink>
            </div>
          </div>
        </div>
      </Wrap>
    </div>
  );
}
