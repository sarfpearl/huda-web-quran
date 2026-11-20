"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, ButtonLink, Eyebrow, H2, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { DeviceTabs, useDevice } from "./DeviceTabs";
import { LEARN } from "./content";

const FEATURED = "meaning-audio";
/** Not in the design: shown when the guide search matches nothing. */
const NONE = { en: "No guides match that search.", ta: "இந்தத் தேடலுக்குப் பொருந்தும் வழிகாட்டிகள் இல்லை." };

export default function LearnClient() {
  const { t, quick, guides, videos, appGettingStarted } = useCopy(LEARN);
  const none = useCopy(NONE);
  const ta = useTamilClass();
  const [device, setDevice] = useDevice();
  const [query, setQuery] = useState("");
  const isApp = device === "app";

  const q = query.trim().toLowerCase();
  const list = guides
    .map((g, i) => (i === 0 && isApp ? { ...g, body: appGettingStarted } : g))
    .filter((g) => !q || `${g.title} ${g.body}`.toLowerCase().includes(q));

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="learn" tone="light" />
      </div>

      {/* Intro */}
      <section className="border-b border-[#d6ebe0] bg-[#eef6f1]">
        <Wrap className="pb-[clamp(36px,5vw,52px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow tone="green">{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-3 max-w-[820px] text-[clamp(34px,5.4vw,56px)] font-semibold leading-[1.1] text-primary-900">
            {t.h1} <Accent className="text-primary-600">{t.h1Accent}</Accent>
          </h1>
          <p className="m-0 mt-4 max-w-[640px] text-[clamp(15px,1.6vw,17px)] leading-[1.7] text-[#5a625e]">{t.lead}</p>
          <div className="mt-[26px]">
            <DeviceTabs device={device} onPick={setDevice} label={t.device} webTab={t.webTab} appTab={t.appTab} icons />
          </div>
          {isApp && <p className="m-0 mt-3.5 text-[13px] font-medium text-gold-600">{t.appSoon}</p>}
        </Wrap>
      </section>

      {/* Quick start */}
      <Wrap className="pt-[clamp(44px,6vw,64px)]">
        <Eyebrow>{t.quickEyebrow}</Eyebrow>
        <H2 className="!text-[clamp(24px,3.2vw,34px)]">{t.quickTitle}</H2>
        <ol className="m-0 mt-6 grid list-none grid-cols-1 gap-3.5 p-0 min-[901px]:grid-cols-3">
          {quick.map((s) => (
            <li key={s.n} className="flex items-start gap-4 rounded-[22px] bg-primary-900 p-[22px] text-sand-100">
              <Accent className="flex-none text-[40px] leading-none text-gold-300">{s.n}</Accent>
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-[16px] font-semibold">{s.title}</span>
                <span className="text-[13px] leading-[1.55] text-sand-300">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Wrap>

      {/* All guides */}
      <Wrap className="pt-[clamp(56px,7vw,84px)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow tone="green">
              {t.allGuides} · {isApp ? t.appTab : t.webTab}
            </Eyebrow>
            <H2>{t.tenGuides}</H2>
          </div>
          <label className="box-border flex min-h-12 min-w-0 flex-[0_1_320px] items-center gap-2.5 rounded-full border border-sand-300 bg-white px-4 focus-within:border-primary-700">
            <SiteIcon name="search" size={18} className="flex-none text-[#5a625e]" />
            <span className="sr-only">{t.searchGuides}</span>
            <input type="search" placeholder={t.searchPh} value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-11 min-w-0 flex-1 border-0 bg-transparent text-[14px] outline-none" />
          </label>
        </div>
        {list.length === 0 && <p className="m-0 mt-7 text-[15px] text-[#5a625e]">{none}</p>}
        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((g) => {
            const feat = g.slug === FEATURED;
            return (
              <Link
                key={g.slug}
                href={`/learn/${g.slug}`}
                className={`box-border flex min-h-[210px] flex-col gap-1.5 rounded-[22px] bg-white p-[22px] text-inherit no-underline transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,46,37,.12)] active:scale-[.98] ${feat ? "border-2 border-gold-400" : "border border-sand-200"}`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className={`grid h-12 w-12 flex-none place-items-center rounded-[14px] ${feat ? "bg-gold-400 text-primary-900" : "bg-[#eef6f1] text-primary-700"}`}>
                    <SiteIcon name={g.icon as SiteIconName} size={24} />
                  </span>
                  <span className="whitespace-nowrap text-[12px] text-[#5a625e]">
                    {g.n} · {g.time}
                  </span>
                </span>
                <span className="mt-[18px] text-[17px] font-semibold leading-[1.35] text-primary-900">{g.title}</span>
                <span className="text-[13px] leading-[1.55] text-[#5a625e]">{g.body}</span>
                <span className={`mt-auto pt-2.5 text-[13px] font-semibold ${feat ? "text-primary-700" : "text-gold-600"}`}>{g.tag}</span>
              </Link>
            );
          })}
        </div>
      </Wrap>

      {/* Video tutorials */}
      <Wrap className="pt-[clamp(56px,7vw,84px)]">
        <Eyebrow>{t.videoEyebrow}</Eyebrow>
        <H2 className="!text-[clamp(24px,3.2vw,34px)]">{t.videoTitle}</H2>
        <p className="m-0 mt-3 max-w-[620px] text-[15px] leading-[1.7] text-[#5a625e]">{t.videoLead}</p>
        <div className="mt-[26px] grid grid-cols-1 gap-[18px] min-[901px]:grid-cols-3">
          {videos.map((v) => (
            <figure key={v.title} className="m-0 overflow-hidden rounded-[22px] border border-sand-200 bg-white">
              <div className="relative aspect-video bg-primary-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(v.img)} alt="" loading="lazy" width={400} height={225} className="absolute inset-0 h-full w-full object-cover opacity-55" />
                <span className="absolute inset-0 grid place-items-center">
                  <span className="grid h-[58px] w-[58px] place-items-center rounded-full bg-gold-400 text-primary-900 shadow-[0_10px_24px_rgba(0,0,0,.35)]">
                    <SiteIcon name="play" size={20} />
                  </span>
                </span>
                <span className="absolute left-3 top-3 rounded-full bg-[rgba(8,27,22,.7)] px-2.5 py-1 text-[11px] text-sand-100">{t.videoTag}</span>
              </div>
              <figcaption className="px-[18px] py-4">
                <span className="block text-[15px] font-semibold text-primary-900">{v.title}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Wrap>

      {/* Help strip */}
      <Wrap className="pb-[clamp(64px,8vw,100px)] pt-[clamp(56px,7vw,84px)]">
        <div className="flex flex-col gap-6 rounded-[26px] bg-sand-100 px-5 py-6 sm:px-10 sm:py-[34px] min-[901px]:flex-row min-[901px]:items-center min-[901px]:justify-between">
          <div className="min-w-0">
            <h2 className="m-0 text-[clamp(22px,2.6vw,28px)] font-semibold text-primary-900">{t.helpTitle}</h2>
            <p className="m-0 mt-2 text-[15px] leading-[1.6] text-[#5a625e]">{t.helpBody}</p>
          </div>
          <div className="flex flex-none flex-wrap gap-3">
            <Link href="/faq" className="box-border inline-flex min-h-[46px] items-center rounded-full border border-primary-700 px-5 py-3 text-[14px] font-semibold text-primary-700 no-underline hover:bg-white">
              {t.faq}
            </Link>
            <ButtonLink href="/contact" tone="green" className="!min-h-[46px] !px-5 !text-[14px]">
              {t.contact}
            </ButtonLink>
          </div>
        </div>
      </Wrap>
    </div>
  );
}
