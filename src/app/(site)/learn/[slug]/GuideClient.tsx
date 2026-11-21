"use client";

import Link from "next/link";
import { useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { DeviceTabs, useDevice } from "../DeviceTabs";
import { LEARN, type GuideSlug } from "../content";
import { ARTICLE } from "./content";

export default function GuideClient({ slug }: { slug: string }) {
  const learn = useCopy(LEARN);
  const a = useCopy(ARTICLE);
  const ta = useTamilClass();
  const [device, setDevice] = useDevice();
  const [voted, setVoted] = useState(false);
  const isApp = device === "app";

  const idx = Math.max(0, learn.guides.findIndex((g) => g.slug === slug));
  const guide = learn.guides[idx];
  const prev = learn.guides[idx - 1];
  const next = learn.guides[idx + 1];
  const t = a.t;
  const copy = a.guides[guide.slug as GuideSlug];
  const deviceName = isApp ? t.appTab : t.webTab;

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="learn" tone="light" />
      </div>

      {/* Intro */}
      <section className="border-b border-[#d6ebe0] bg-[#eef6f1]">
        <Wrap className="pb-[clamp(32px,5vw,48px)] pt-[clamp(28px,4vw,40px)]">
          <nav aria-label="Breadcrumb" className="text-[13px] text-[#5a625e]">
            <Link href="/learn" className="inline-flex min-h-11 items-center text-primary-700 hover:text-primary-900">
              {t.crumbLearn}
            </Link>{" "}
            › <span>{guide.n}</span>
          </nav>
          <h1 className="m-0 mt-2 max-w-[820px] text-[clamp(30px,4.6vw,48px)] font-semibold leading-[1.12] text-primary-900">
            {copy.h1} <Accent className="text-primary-600">{copy.h1Accent}</Accent>
          </h1>
          <div className="mt-[22px] flex flex-wrap items-center gap-3.5">
            <DeviceTabs device={device} onPick={setDevice} label={t.device} webTab={t.webTab} appTab={t.appTab} />
            <span className="text-[13px] text-[#5a625e]">{a.meta(idx + 1, deviceName, copy.time)}</span>
          </div>
          {isApp && <p className="m-0 mt-3.5 text-[13px] font-medium text-gold-600">{learn.t.appSoon}</p>}
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(64px,8vw,90px)] pt-[clamp(32px,5vw,44px)]">
        <div className="flex flex-col gap-7 min-[901px]:flex-row min-[901px]:items-start lg:gap-10">
          {/* Topics */}
          <nav
            aria-label={t.guides}
            className="box-border min-w-0 self-stretch min-[901px]:sticky min-[901px]:top-6 min-[901px]:w-[240px] min-[901px]:flex-none min-[901px]:self-start min-[901px]:rounded-[22px] min-[901px]:border min-[901px]:border-sand-200 min-[901px]:bg-white min-[901px]:p-3 lg:w-[290px]"
          >
            <div className="flex flex-row gap-2.5 overflow-x-auto pb-2 pt-0.5 [scrollbar-width:none] min-[901px]:flex-col min-[901px]:gap-0.5 min-[901px]:overflow-visible min-[901px]:p-0 [&::-webkit-scrollbar]:hidden">
              {learn.guides.map((g, i) => {
                const cur = g.slug === slug;
                return (
                  <Link
                    key={g.slug}
                    href={`/learn/${g.slug}`}
                    aria-current={cur ? "page" : undefined}
                    className={`box-border flex h-11 min-h-11 flex-none items-center gap-3 whitespace-nowrap rounded-full border px-[18px] pl-3.5 text-[14px] leading-none no-underline min-[901px]:h-auto min-[901px]:whitespace-normal min-[901px]:rounded-[14px] min-[901px]:border-0 min-[901px]:px-3 min-[901px]:py-2.5 min-[901px]:leading-snug ${
                      cur
                        ? "border-primary-700 bg-primary-700 font-semibold text-white min-[901px]:bg-[#eef6f1] min-[901px]:text-primary-900"
                        : "border-sand-200 bg-white text-[#2c322f] hover:text-primary-700"
                    }`}
                  >
                    <SiteIcon name={learn.guides[i].icon as SiteIconName} size={18} className="flex-none" />
                    <span>{a.topics[i] ?? g.title}</span>
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Article */}
          <article className="min-w-0 flex-1">
            <p className="m-0 max-w-[680px] text-[15px] leading-[1.7] text-[#2c322f]">{copy.intro}</p>
            <ol className="m-0 mt-7 flex list-none flex-col gap-[18px] p-0">
              {copy.steps.map((s) => (
                <li key={s.n} className="flex flex-col items-stretch gap-6 rounded-3xl border border-sand-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <span className="inline-grid h-[38px] w-[38px] flex-none place-items-center rounded-full bg-primary-700 font-semibold text-white">{s.n}</span>
                      <h2 className="m-0 text-[18px] font-semibold text-primary-900">{s.title}</h2>
                    </div>
                    <p className="m-0 mt-3 text-[15px] leading-[1.7] text-[#2c322f]">{isApp ? (s.bodyApp ?? s.body) : s.body}</p>
                  </div>
                  <div className="relative box-border flex h-[220px] w-full flex-none flex-col justify-end overflow-hidden rounded-[22px] border-[6px] border-[#141716] bg-primary-900 p-3 sm:h-[250px] sm:w-[200px]">
                    <span className="absolute left-3 right-3 top-3 text-center text-[11px] text-sand-300">
                      [{t.shot} — {s.shot}]
                    </span>
                    <span className="self-center rounded-xl bg-gold-400 px-3 py-2 text-center text-[12px] font-semibold text-primary-900 shadow-[0_0_0_4px_rgba(217,184,113,.35)]">{s.ui}</span>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-[22px] flex items-start gap-3.5 rounded-[20px] bg-sand-100 px-5 py-[18px]">
              <SiteIcon name="info" size={22} className="mt-0.5 flex-none text-gold-600" />
              <p className="m-0 text-[14px] leading-[1.6] text-[#2c322f]">
                <b>{t.tipLabel}</b> {copy.tip}
              </p>
            </div>

            {/* Prev / next */}
            <div className="mt-8 flex flex-wrap justify-between gap-3">
              {prev ? (
                <Link href={`/learn/${prev.slug}`} className="box-border inline-flex min-h-[46px] items-center rounded-full border border-sand-300 bg-white px-[18px] py-3 text-[14px] text-primary-900 no-underline hover:border-primary-700">
                  ‹ {prev.title}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link href={`/learn/${next.slug}`} className="box-border inline-flex min-h-[46px] items-center rounded-full bg-primary-700 px-[18px] py-3 text-[14px] font-semibold text-white no-underline hover:bg-primary-900">
                  {next.title} ›
                </Link>
              )}
            </div>

            {/* Helpful? */}
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-sand-200 pt-[22px]">
              {voted ? (
                <span className="flex items-center gap-2 text-[14px] font-medium text-primary-700" aria-live="polite">
                  <SiteIcon name="check" size={16} />
                  {t.thanks}
                </span>
              ) : (
                <>
                  <span className="text-[14px] text-[#5a625e]">{t.helpful}</span>
                  {[t.yes, t.no].map((x) => (
                    <button key={x} type="button" onClick={() => setVoted(true)} className="min-h-11 cursor-pointer rounded-full border border-sand-300 bg-white px-[18px] py-[9px] text-[14px] hover:border-primary-700">
                      {x}
                    </button>
                  ))}
                </>
              )}
              <Link href="/contact" className="inline-flex min-h-11 items-center text-[14px] font-semibold text-primary-700 hover:text-primary-900">
                {t.ask}
              </Link>
            </div>
          </article>
        </div>
      </Wrap>
    </div>
  );
}
