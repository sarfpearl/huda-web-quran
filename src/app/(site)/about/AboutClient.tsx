"use client";

import Link from "next/link";
import { SiteNav } from "@/components/site/SiteNav";
import { AyahDemo, SOUND_COPY } from "@/components/site/AyahDemo";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, ButtonLink, Eyebrow, H2, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { mediaUrl } from "@/lib/media";
import { ABOUT } from "./content";

const SECTION_GAP = "pt-[clamp(56px,8vw,100px)]";

export default function AboutClient({ ayahTexts }: { ayahTexts: string[] }) {
  const { t, values, nots } = useCopy(ABOUT);
  const ta = useTamilClass();
  const { lang } = useSiteLang();

  return (
    <div className={ta}>
      {/* Hero (owner 2026-11-24: no boxed player). The ayah is part of the scene:
          Luqman's own moving picture fills the whole hero, and 31:3–5 are
          recited by Mishary Al-Afasy right on it, each followed by its meaning —
          « هُدًى », guidance, in 31:3 and 31:5, as in « Guidance for every
          moment ». A slim pill under them carries who is reciting and the two buttons. */}
      <section className="relative overflow-hidden bg-[#081b16] text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/about/hero-31.webp?v=2" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-black/[.64]" />
        <AyahDemo
          surah={31}
          ayah={3}
          text={ayahTexts[0]}
          src="/home/audio/about-31-3.mp3"
          starts={[[0.02, 0], [1.22, 1], [2.34, 2]]}
          more={[
            { ayah: 4, text: ayahTexts[1], src: "/home/audio/about-31-4.mp3", starts: [[0.1, 0], [1.06, 1], [2.18, 2], [3.14, 3], [4.26, 4], [5.2, 5], [6.54, 6], [7.86, 7], [8.2, 8]] },
            { ayah: 5, text: ayahTexts[2], src: "/home/audio/about-31-5.mp3", starts: [[0.06, 0], [2.6, 1], [3.12, 2], [4.4, 3], [4.74, 4], [6.08, 5], [8.7, 6], [9.14, 7]] },
          ]}
          lang={lang === "ta" ? "ta" : "en"}
          voice="cruz"
          meaning=""
          controls="none"
          head={
            <div className="pb-[clamp(20px,3vw,32px)]">
              <div className="relative z-[2]">
                <SiteNav active="about" tone="dark" />
              </div>
              <Wrap className="pt-[clamp(36px,6vw,72px)] text-center">
                <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
                {/* Tamil drawn at the English height (owner 2026-11-24): its letters stand taller. */}
                <h1 className={`mx-auto mt-4 max-w-[900px] font-semibold tracking-[-1px] ${lang === "ta" ? "text-[clamp(26px,4.2vw,46px)] leading-[1.3]" : "text-[clamp(34px,6vw,64px)] leading-[1.12]"}`}>
                  {t.heroA}
                  <Accent className="text-gold-300">{t.heroB}</Accent>
                </h1>
              </Wrap>
            </div>
          }
          className="flex flex-col pb-[clamp(8px,2vw,24px)] text-center"
          glyphClassName="m-0 px-5 text-center text-[clamp(28px,4.4vw,50px)] leading-[1.9] [text-shadow:0_2px_14px_rgba(0,0,0,.55)]"
          meaningClassName="mx-auto mt-1 max-w-[680px] px-5 text-center text-[clamp(14px,1.5vw,17px)] leading-[1.7] text-sand-100 [text-shadow:0_1px_3px_rgba(0,0,0,.8)]"
          style={{ alignItems: "stretch" }}
        >
          {(now) => (
            <div className="mt-6 flex justify-center px-4">
              <div className="flex max-w-full items-center gap-2.5 rounded-full border border-white/15 bg-[rgba(8,27,22,.72)] py-[7px] pl-[7px] pr-2 text-[13px] text-sand-100 backdrop-blur-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl("/assets/images/reciters/alafasy.jpg")} alt="" className="h-[30px] w-[30px] flex-none rounded-full object-cover" />
                <span className="min-w-0 truncate">
                  {lang === "ta" ? `லுக்மான் 31:${now.ayah}` : `Luqman 31:${now.ayah}`}
                  {/* The reciter's name where there is room; on a phone his photo says it. */}
                  <span className="hidden min-[440px]:inline">{lang === "ta" ? " · மிஷாரி அல்-அஃபாஸி" : " · Mishary Al-Afasy"}</span>
                </span>
                <button
                  type="button"
                  onClick={now.togglePlay}
                  aria-label={now.playing ? SOUND_COPY[lang === "ta" ? "ta" : "en"].pause : SOUND_COPY[lang === "ta" ? "ta" : "en"].play}
                  data-tip={now.playing ? SOUND_COPY[lang === "ta" ? "ta" : "en"].pause : SOUND_COPY[lang === "ta" ? "ta" : "en"].play}
                  data-tip-pos="above"
                  className="inline-grid h-8 w-8 flex-none cursor-pointer place-items-center rounded-full border-0 bg-gold-400 p-0 text-primary-900"
                >
                  <SiteIcon name={now.playing ? "pause" : "play"} size={14} />
                </button>
                <button
                  type="button"
                  onClick={now.toggleSound}
                  aria-pressed={now.sound}
                  aria-label={now.sound ? SOUND_COPY[lang === "ta" ? "ta" : "en"].off : SOUND_COPY[lang === "ta" ? "ta" : "en"].on}
                  data-tip={now.sound ? SOUND_COPY[lang === "ta" ? "ta" : "en"].off : SOUND_COPY[lang === "ta" ? "ta" : "en"].on}
                  data-tip-pos="above"
                  className="inline-grid h-8 w-8 flex-none cursor-pointer place-items-center rounded-full border-0 bg-white/[.12] p-0 text-white"
                >
                  {now.sound ? <VolumeIcon width={16} height={16} /> : <MuteIcon width={16} height={16} />}
                </button>
              </div>
            </div>
          )}
        </AyahDemo>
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
                <Link prefetch={false} href="/mobile-app" className="font-semibold text-primary-700 hover:text-primary-900">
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
            <Link prefetch={false} href="/credits" className="mt-4 inline-flex min-h-11 items-center font-semibold text-primary-700 hover:text-primary-900">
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
