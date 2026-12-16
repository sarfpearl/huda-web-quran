"use client";

import { mediaUrl } from "@/lib/media";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { DeviceTabs, useDevice } from "../DeviceTabs";
import { LEARN, type GuideSlug } from "../content";
import { ARTICLE } from "./content";

// Steps that show a short looping clip (a finger taps the control, a lens zooms
// in) instead of a still screenshot: public/learn/clips/{en,ta}/<slug>-<n>.mp4 +
// .webp poster. Every other step keeps its screenshot in public/learn/shots.
// Both are made by scripts/learn-media (re-run them after the app changes).
const CLIPS: Partial<Record<string, number[]>> = {
  "getting-started": [2, 3],
  "find-a-surah": [3],
  "change-reciter": [3],
  "meaning-language": [3],
  "meaning-audio": [2],
  "reading-mode": [1, 3],
  "tajweed-colours": [2],
  bookmarks: [1, 2, 3, 4],
};

/** A muted, looping step clip that plays only while on screen (and not with reduced motion). */
function StepClip({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  return (
    <video
      ref={ref}
      key={src}
      src={`${src}.mp4`}
      poster={`${src}.webp`}
      width={390}
      height={844}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      className="block h-auto w-full rounded-[22px]"
    />
  );
}

export default function GuideClient({ slug }: { slug: string }) {
  const learn = useCopy(LEARN);
  const a = useCopy(ARTICLE);
  const { lang } = useSiteLang();
  const ta = useTamilClass();
  const [device, setDevice] = useDevice();
  const [voted, setVoted] = useState(false);
  const isApp = device === "app";
  const stripRef = useRef<HTMLDivElement>(null);

  // On phones the topics are one sideways strip; bring this guide's chip into view.
  useEffect(() => {
    const center = () => {
      const strip = stripRef.current;
      const cur = strip?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!strip || !cur || strip.scrollWidth <= strip.clientWidth) return;
      const s = strip.getBoundingClientRect();
      const c = cur.getBoundingClientRect();
      strip.scrollLeft += c.left - s.left - (s.width - c.width) / 2;
    };
    center();
    // Chip widths change once the web fonts arrive; centre again then.
    let live = true;
    document.fonts?.ready.then(() => live && center());
    return () => {
      live = false;
    };
  }, [slug, a]);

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
      {/* A scene behind the heading, as on the other pages (owner 2026-11-30). */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/096-al-alaq.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-[.4]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(32px,5vw,48px)] pt-[clamp(28px,4vw,40px)]">
          <nav aria-label="Breadcrumb" className="text-[13px] text-sand-300">
            <Link prefetch={false} href="/learn" className="inline-flex min-h-11 items-center text-sand-100 hover:text-white">
              {t.crumbLearn}
            </Link>{" "}
            › <span>{guide.n}</span>
          </nav>
          <h1 className="m-0 mt-2 max-w-[820px] text-[clamp(30px,4.6vw,48px)] font-semibold leading-[1.12] text-sand-50">
            {copy.h1} <Accent className="text-gold-300">{copy.h1Accent}</Accent>
          </h1>
          <div className="mt-[22px] flex flex-wrap items-center gap-3.5">
            <DeviceTabs device={device} onPick={setDevice} label={t.device} webTab={t.webTab} appTab={t.appTab} />
            <span className="text-[13px] text-sand-300">{a.meta(idx + 1, deviceName, copy.time)}</span>
          </div>
          {isApp && <p className="m-0 mt-3.5 text-[13px] font-medium text-gold-300">{learn.t.appSoon}</p>}
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(64px,8vw,90px)] pt-[clamp(32px,5vw,44px)]">
        <div className="flex flex-col gap-7 min-[901px]:flex-row min-[901px]:items-start lg:gap-10">
          {/* Topics */}
          <nav
            aria-label={t.guides}
            className="box-border min-w-0 self-stretch min-[901px]:sticky min-[901px]:top-[calc(var(--site-nav-h,105px)+24px)] min-[901px]:w-[240px] min-[901px]:flex-none min-[901px]:self-start min-[901px]:rounded-[22px] min-[901px]:border min-[901px]:border-sand-200 min-[901px]:bg-white min-[901px]:p-3 lg:w-[290px]"
          >
            <div ref={stripRef} className="flex flex-row gap-2.5 overflow-x-auto pb-2 pt-0.5 [scrollbar-width:none] min-[901px]:flex-col min-[901px]:gap-0.5 min-[901px]:overflow-visible min-[901px]:p-0 [&::-webkit-scrollbar]:hidden">
              {learn.guides.map((g, i) => {
                const cur = g.slug === slug;
                return (
                  <Link prefetch={false}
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
              {copy.steps.map((s, i) => (
                <li key={s.n} className="flex flex-col items-stretch gap-6 rounded-3xl border border-sand-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-3">
                      <span className="inline-grid h-[38px] w-[38px] flex-none place-items-center rounded-full bg-primary-700 font-semibold text-white">{s.n}</span>
                      <h2 className="m-0 text-[18px] font-semibold text-primary-900">{s.title}</h2>
                    </div>
                    <p className="m-0 mt-3 text-[15px] leading-[1.7] text-[#2c322f]">{isApp ? (s.bodyApp ?? s.body) : s.body}</p>
                  </div>
                  {isApp ? (
                    <div className="relative box-border flex h-[220px] w-full flex-none flex-col justify-end overflow-hidden rounded-[22px] border-[6px] border-[#141716] bg-primary-900 p-3 sm:h-[250px] sm:w-[200px]">
                      <span className="absolute left-3 right-3 top-3 text-center text-[11px] text-sand-300">
                        [{t.shot} — {s.shot}]
                      </span>
                      <span className="self-center rounded-xl bg-gold-400 px-3 py-2 text-center text-[12px] font-semibold text-primary-900 shadow-[0_0_0_4px_rgba(217,184,113,.35)]">{s.ui}</span>
                    </div>
                  ) : (
                    // A real HuDa Web screenshot (phone size); the control to tap has a gold ring.
                    <div className="box-border w-[min(100%,250px)] flex-none self-center overflow-hidden rounded-[28px] border-[6px] border-[#141716] bg-[#141716] sm:w-[220px]">
                      {CLIPS[guide.slug]?.includes(i + 1) ? (
                        <StepClip
                          src={`/learn/clips/${lang}/${guide.slug}-${i + 1}`}
                          label={`${t.shot}: ${s.shot}`}
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={`/learn/shots/${lang}/${guide.slug}-${i + 1}.webp`}
                          alt={`${t.shot}: ${s.shot}`}
                          width={390}
                          height={844}
                          loading="lazy"
                          decoding="async"
                          className="block h-auto w-full rounded-[22px]"
                        />
                      )}
                    </div>
                  )}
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
                <Link prefetch={false} href={`/learn/${prev.slug}`} className="box-border inline-flex min-h-[46px] items-center rounded-full border border-sand-300 bg-white px-[18px] py-3 text-[14px] text-primary-900 no-underline hover:border-primary-700">
                  ‹ {prev.title}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link prefetch={false} href={`/learn/${next.slug}`} className="box-border inline-flex min-h-[46px] items-center rounded-full bg-primary-700 px-[18px] py-3 text-[14px] font-semibold text-white no-underline hover:bg-primary-900">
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
              <Link prefetch={false} href="/contact" className="inline-flex min-h-11 items-center text-[14px] font-semibold text-primary-700 hover:text-primary-900">
                {t.ask}
              </Link>
            </div>
          </article>
        </div>
      </Wrap>
    </div>
  );
}
