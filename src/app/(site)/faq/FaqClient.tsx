"use client";

import { useMemo, useState } from "react";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon } from "@/components/site/icons";
import { Accent, ButtonLink, Eyebrow, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { FAQ } from "./content";

/** Shown when a search matches nothing — not in the design. */
const NONE = { en: "No questions match that search.", ta: "இந்தத் தேடலுக்குப் பொருந்தும் கேள்விகள் இல்லை." };

export default function FaqClient() {
  const { t, groups } = useCopy(FAQ);
  const none = useCopy(NONE);
  const ta = useTamilClass();
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  // One answer open at a time (owner 2026-11-24); a search opens every match.
  const [open, setOpen] = useState<string | null>(null);

  // A topic takes you to its questions, just below the fixed site header.
  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const bar = document.querySelector<HTMLElement>("[data-site-bar]")?.offsetHeight ?? 0;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - bar - 20, behavior: "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({ ...g, items: g.items.filter((i) => `${i.q} ${i.a}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="none" tone="light" />
      </div>

      {/* Intro + search */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/067-al-mulk.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <Wrap className="relative py-[clamp(44px,6vw,72px)] text-center">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="mx-auto mt-3 max-w-[760px] text-[clamp(30px,5vw,52px)] font-semibold leading-[1.15]">
            {t.h1a} <Accent className="text-gold-300">{t.h1b}</Accent>
          </h1>
          <p className="mx-auto mt-3.5 max-w-[560px] text-[clamp(15px,1.6vw,17px)] leading-[1.65] text-sand-300">{t.lead}</p>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(draft);
            }}
            className="mx-auto mt-[26px] box-border flex min-h-14 max-w-[560px] items-center gap-2.5 rounded-full bg-white pl-5 pr-2 focus-within:ring-2 focus-within:ring-gold-400"
          >
            <SiteIcon name="search" size={20} className="flex-none text-[#5a625e]" />
            <label htmlFor="faq-search" className="sr-only">
              {t.searchLabel}
            </label>
            <input
              id="faq-search"
              type="search"
              placeholder={t.searchPh}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setQuery(e.target.value);
              }}
              className="min-h-12 min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#141716] outline-none"
            />
            <button type="submit" className="min-h-11 flex-none cursor-pointer rounded-full border-0 bg-primary-700 px-[18px] text-[14px] font-semibold text-white hover:bg-primary-900">
              {t.search}
            </button>
          </form>
        </Wrap>
      </section>

      <Wrap className="pb-[clamp(56px,7vw,84px)] pt-[clamp(36px,5vw,56px)]">
        <div className="flex flex-col gap-7 min-[901px]:flex-row min-[901px]:items-start min-[901px]:gap-7 lg:gap-11">
          {/* Topics */}
          <nav aria-label={t.topics} className="min-w-0 self-stretch min-[901px]:sticky min-[901px]:top-[calc(var(--site-nav-h,105px)+20px)] min-[901px]:w-[220px] min-[901px]:flex-none min-[901px]:self-start lg:w-[270px]">
            <Eyebrow className="mb-2.5 !text-[#5a625e]">{t.topics}</Eyebrow>
            <div className="flex flex-row gap-1.5 overflow-x-auto pb-1.5 min-[901px]:flex-col min-[901px]:overflow-visible min-[901px]:pb-0">
              {/* No lasting "selected" look: a topic is a jump, not a tab (owner 2026-11-24). */}
              {groups.map((g) => {
                return (
                  <a
                    key={g.id}
                    href={`#${g.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goTo(g.id);
                      e.currentTarget.blur();
                    }}
                    className="box-border flex min-h-11 flex-none items-center justify-between gap-2.5 whitespace-nowrap rounded-[14px] border border-sand-200 bg-white px-3.5 py-[11px] text-[14px] text-[#2c322f] no-underline hover:bg-[#eef6f1] hover:text-primary-900 active:bg-[#e2efe8] min-[901px]:whitespace-normal min-[901px]:border-transparent"
                  >
                    <span>{g.name}</span>
                    <span className="text-[12px] font-normal text-[#5a625e]">{g.items.length}</span>
                  </a>
                );
              })}
            </div>
          </nav>

          {/* Questions */}
          <div className="flex min-w-0 flex-1 flex-col gap-[clamp(32px,4vw,44px)]">
            {shown.length === 0 && <p className="m-0 text-[15px] text-[#5a625e]">{none}</p>}
            {shown.map((g) => (
              <section key={g.id} id={g.id} className="scroll-mt-[128px]">
                <h2 className="m-0 text-[clamp(22px,2.6vw,28px)] font-semibold text-primary-900">{g.name}</h2>
                <div className="mt-4 flex flex-col gap-2.5">
                  {g.items.map((q) => {
                    const owner = q.a.startsWith("[");
                    return (
                      <details key={q.q} className="group rounded-[18px] border border-sand-200 bg-white px-5" open={query.trim() ? true : open === q.q}>
                        <summary
                          onClick={(e) => {
                            e.preventDefault();
                            if (!query.trim()) setOpen((o) => (o === q.q ? null : q.q));
                          }}
                          className="box-border flex min-h-11 cursor-pointer list-none items-center justify-between gap-3.5 py-4 [&::-webkit-details-marker]:hidden"
                        >
                          <span className="min-w-0 text-[16px] font-semibold leading-[1.45] text-primary-900">{q.q}</span>
                          <SiteIcon name="chevronDown" size={20} className="flex-none text-primary-700 transition-transform duration-200 group-open:rotate-180" />
                        </summary>
                        <p className={`m-0 mb-[18px] text-[14px] leading-[1.75] ${owner ? "font-medium text-gold-600" : "text-[#5a625e]"}`}>{q.a}</p>
                      </details>
                    );
                  })}
                </div>
              </section>
            ))}

            <div className="flex flex-col gap-6 rounded-[26px] bg-sand-100 px-5 py-6 sm:px-[34px] sm:py-[30px] min-[901px]:flex-row min-[901px]:items-center min-[901px]:justify-between">
              <div className="min-w-0">
                <h2 className="m-0 text-[clamp(20px,2.4vw,26px)] font-semibold text-primary-900">{t.stillQ}</h2>
                <p className="m-0 mt-1.5 text-[15px] leading-[1.6] text-[#5a625e]">
                  {t.writeTo}{" "}
                  <a href="mailto:huda.sarf@gmail.com" className="break-all font-semibold text-primary-700 hover:text-primary-900">
                    huda.sarf@gmail.com
                  </a>{" "}
                  {t.weRead}
                </p>
              </div>
              <ButtonLink href="/contact" tone="green" className="!min-h-[46px] flex-none self-start !px-[22px] !text-[14px] min-[901px]:self-auto">
                {t.contact}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Wrap>
    </div>
  );
}
