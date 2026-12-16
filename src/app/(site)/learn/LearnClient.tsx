"use client";

import { mediaUrl } from "@/lib/media";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowExpandIcon, ArrowShrinkIcon } from "@/components/ui/Icon";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { Accent, ButtonLink, Eyebrow, H2, Wrap, useTamilClass } from "@/components/site/ui";
import { useCopy } from "@/lib/site/lang";
import { DeviceTabs, useDevice } from "./DeviceTabs";
import { LEARN } from "./content";

/** Not in the design: shown when the guide search matches nothing. */
/** Words people search with that a guide's own text may not use (Tamil too). */
const SEARCH_ALSO: Record<string, string> = {
  "getting-started": "install home screen add app pwa download start begin நிறுவ முகப்புத் திரை தொடங்க",
  "find-a-surah": "search juz surah find தேடு சூரா ஜுஸ்உ",
  "change-reciter": "reciter voice imam qari sheikh காரி குரல் இமாம்",
  "meaning-language": "translation language tamil english urdu மொழிபெயர்ப்பு மொழி பொருள்",
  "meaning-audio": "voice spoken read aloud listen meaning audio குரல் பொருள் ஒலி",
  "reading-mode": "mushaf page read text only வாசிப்பு முஸ்ஹஃப் பக்கம்",
  "tajweed-colours": "tajweed colors colour rules தஜ்வீத் நிறம்",
  "bookmarks": "bookmark save mark continue reading புக்மார்க் சேமி",
  "prayer-times": "prayer salah namaz adhan athan reminder iqamah தொழுகை நேரம் அதான் நினைவூட்டல்",
  "record-share": "record video share reel status பதிவு வீடியோ பகிர்",
};

const PLAYER = {
  en: { expand: "Full screen", shrink: "Exit full screen", close: "Close", replay: "Play again", play: "Play", pause: "Pause", seek: "Video position" },
  ta: { expand: "முழுத் திரை", shrink: "முழுத் திரையிலிருந்து வெளியேறு", close: "மூடு", replay: "மீண்டும் இயக்கு", play: "இயக்கு", pause: "நிறுத்து", seek: "வீடியோ நிலை" },
};

const GOLD_PLAY = (
  <span className="grid h-[58px] w-[58px] place-items-center rounded-full bg-gold-400 text-primary-900 shadow-[0_10px_24px_rgba(0,0,0,.35)] transition-transform group-hover:scale-105">
    <SiteIcon name="play" size={20} />
  </span>
);

/**
 * One tutorial card (owner 2026-11-24): the poster with the gold play button.
 * A tap opens the video in the middle of the screen at its normal size, with
 * sound; the expand button there takes it full screen. Closing brings the card
 * back to its poster and play button; so does the end of the video.
 */
function TutorialVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(true)}
        className="group absolute inset-0 grid cursor-pointer place-items-center border-0 bg-[rgba(8,27,22,.25)] p-0"
      >
        {GOLD_PLAY}
      </button>
      {open && <VideoLightbox src={src} poster={poster} label={label} onClose={close} />}
    </>
  );
}

function VideoLightbox({ src, poster, label, onClose }: { src: string; poster: string; label: string; onClose: () => void }) {
  const t = useCopy(PLAYER);
  const frame = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [apiFull, setApiFull] = useState(false);
  // When the browser refuses real full screen, the picture fills the window instead.
  const [winFull, setWinFull] = useState(false);
  const full = apiFull || winFull;
  const winFullRef = useRef(false);
  winFullRef.current = winFull;
  const [ended, setEnded] = useState(false);
  const [paused, setPaused] = useState(false);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);

  // The progress line follows the video smoothly while it plays.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const v = vid.current;
      if (v && v.duration) setPos(v.currentTime / v.duration);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus({ preventScroll: true });
    vid.current?.play().catch(() => {});
    const onKey = (e: KeyboardEvent) => {
      const v = vid.current;
      if (v && e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (v.paused) v.play().catch(() => {});
        else v.pause();
        return;
      }
      if (e.key !== "Escape" || document.fullscreenElement) return;
      if (winFullRef.current) setWinFull(false);
      else onClose();
    };
    const onFs = () => setApiFull(document.fullscreenElement === frame.current);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [onClose]);

  const toggleFull = () => {
    const f = frame.current;
    const v = vid.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) return void document.exitFullscreen().catch(() => {});
    if (winFull) return setWinFull(false);
    if (f?.requestFullscreen) f.requestFullscreen().catch(() => setWinFull(true));
    else if (v?.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone Safari: only the video itself can go full screen
    else setWinFull(true);
  };
  const replay = () => {
    const v = vid.current;
    if (!v) return;
    v.currentTime = 0;
    setEnded(false);
    v.play().catch(() => {});
  };

  const togglePlay = () => {
    const v = vid.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };
  // Seeking on the line: a tap jumps there, a drag scrubs.
  const seekTo = (clientX: number, el: HTMLElement) => {
    const v = vid.current;
    if (!v || !v.duration) return;
    const r = el.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    v.currentTime = f * v.duration;
    setPos(f);
    if (ended) setEnded(false);
  };
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  const iconBtn =
    "inline-grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/15 bg-[rgba(8,27,22,.6)] p-0 text-white backdrop-blur-md hover:bg-[rgba(8,27,22,.85)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400";

  const buttons = (
    <>
      <button type="button" onClick={toggleFull} aria-label={full ? t.shrink : t.expand} data-tip={full ? t.shrink : t.expand} data-tip-align="end" className={iconBtn}>
        {full ? <ArrowShrinkIcon width={18} height={18} /> : <ArrowExpandIcon width={18} height={18} />}
      </button>
      <button ref={closeBtn} type="button" onClick={onClose} aria-label={t.close} data-tip={t.close} data-tip-align="end" className={iconBtn}>
        <SiteIcon name="close" size={18} />
      </button>
    </>
  );

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-[300] flex items-center justify-center bg-[rgba(6,20,16,.82)] p-4 backdrop-blur-sm"
    >
      <div className="w-full min-w-0 max-w-[min(1600px,calc((100dvh-7rem)*1.6))]">
        {/* Title and buttons above the picture, clear of the app's own buttons in the recording. */}
        <div className={`mb-3 flex items-center justify-between gap-3 ${full ? "invisible" : ""}`}>
          <p className="m-0 min-w-0 truncate text-[15px] font-semibold text-white">{label}</p>
          <div className="flex flex-none gap-2">{buttons}</div>
        </div>
        <div ref={frame} className={`relative overflow-hidden bg-black ${winFull ? "!fixed inset-0 z-[1] grid place-items-center" : full ? "grid h-full w-full place-items-center" : "aspect-[16/10] rounded-[18px] shadow-[0_30px_80px_rgba(0,0,0,.5)]"}`}>
          <video
            ref={vid}
            src={src}
            poster={poster}
            disablePictureInPicture
            playsInline
            preload="auto"
            onClick={togglePlay}
            onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
            onEnded={() => setEnded(true)}
            onPlay={() => {
              setEnded(false);
              setPaused(false);
            }}
            onPause={() => setPaused(true)}
            className="h-full w-full cursor-pointer object-contain"
          />
          {(ended || paused) && (
            <button
              type="button"
              aria-label={ended ? t.replay : t.play}
              onClick={ended ? replay : togglePlay}
              className="group absolute inset-0 grid cursor-pointer place-items-center border-0 bg-[rgba(8,27,22,.35)] p-0"
            >
              {GOLD_PLAY}
            </button>
          )}
          {/* The progress: a 4px gold line along the bottom edge (owner 2026-11-24);
              tap it to jump, drag along it to scrub. The touch area is taller than the line. */}
          <div
            role="slider"
            tabIndex={0}
            aria-label={t.seek}
            aria-valuemin={0}
            aria-valuemax={Math.round(dur)}
            aria-valuenow={Math.round(pos * dur)}
            aria-valuetext={`${mmss(pos * dur)} / ${mmss(dur)}`}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              seekTo(e.clientX, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) seekTo(e.clientX, e.currentTarget);
            }}
            onKeyDown={(e) => {
              const v = vid.current;
              if (!v) return;
              if (e.key === "ArrowRight") v.currentTime = Math.min(v.duration, v.currentTime + 5);
              else if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
              else return;
              e.preventDefault();
            }}
            className="group/seek absolute inset-x-0 bottom-0 z-[2] flex h-5 cursor-pointer touch-none items-end focus-visible:outline-none"
          >
            <span className="relative block h-[4px] w-full bg-white/25 transition-[height] group-hover/seek:h-[6px] group-focus-visible/seek:h-[6px]">
              <span className="absolute inset-y-0 left-0 bg-gold-400" style={{ width: `${pos * 100}%` }} />
            </span>
          </div>
          {/* Full screen hides the bar above, so the buttons come along onto the picture. */}
          {full && <div className="absolute right-4 top-4 z-[1] flex gap-2">{buttons}</div>}
        </div>
      </div>
    </div>,
    document.body,
  );
}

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
    .filter((g: any) => !q || `${g.title} ${g.body} ${SEARCH_ALSO[g.slug] ?? ""}`.toLowerCase().includes(q));

  return (
    <div className={ta}>
      <div className="border-b border-sand-200 bg-white">
        <SiteNav active="learn" tone="light" />
      </div>

      {/* Intro */}
      {/* A scene behind the heading, as on the other pages (owner 2026-11-30): Al-'Alaq, « Read ». */}
      <section className="relative overflow-hidden bg-primary-900 text-sand-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl("/assets/images/surah/096-al-alaq.webp?v=1")} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-[.4]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,46,37,.35),rgba(15,46,37,.95))]" />
        <Wrap className="relative pb-[clamp(36px,5vw,52px)] pt-[clamp(40px,6vw,64px)]">
          <Eyebrow tone="light">{t.eyebrow}</Eyebrow>
          <h1 className="m-0 mt-3 max-w-[820px] text-[clamp(34px,5.4vw,56px)] font-semibold leading-[1.1] text-sand-50">
            {t.h1} <Accent className="text-gold-300">{t.h1Accent}</Accent>
          </h1>
          <p className="m-0 mt-4 max-w-[640px] text-[clamp(15px,1.6vw,17px)] leading-[1.7] text-sand-300">{t.lead}</p>
          <div className="mt-[26px]">
            <DeviceTabs device={device} onPick={setDevice} label={t.device} webTab={t.webTab} appTab={t.appTab} icons />
          </div>
          {isApp && <p className="m-0 mt-3.5 text-[13px] font-medium text-gold-300">{t.appSoon}</p>}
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
            // No card is picked out by default; the gold shows only while one is pressed.
            return (
              <Link prefetch={false}
                key={g.slug}
                href={`/learn/${g.slug}`}
                className={`box-border flex min-h-[210px] flex-col gap-1.5 rounded-[22px] bg-white p-[22px] text-inherit no-underline transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(15,46,37,.12)] active:scale-[.98] border border-sand-200 active:border-gold-400 active:shadow-[0_0_0_1px_#d9b871] group`}
              >
                <span className="flex items-start justify-between gap-3">
                  <span className={`grid h-12 w-12 flex-none place-items-center rounded-[14px] bg-[#eef6f1] text-primary-700 group-active:bg-gold-400 group-active:text-primary-900`}>
                    <SiteIcon name={g.icon as SiteIconName} size={24} />
                  </span>
                  <span className="whitespace-nowrap text-[12px] text-[#5a625e]">
                    {g.n} · {g.time}
                  </span>
                </span>
                <span className="mt-[18px] text-[17px] font-semibold leading-[1.35] text-primary-900">{g.title}</span>
                <span className="text-[13px] leading-[1.55] text-[#5a625e]">{g.body}</span>
                <span className={`mt-auto pt-2.5 text-[13px] font-semibold text-gold-600`}>{g.tag}</span>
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
              <div className="relative aspect-[16/10] bg-primary-900">
                {/* Screen recordings of HuDa Web (captured from the app, 2026-11-24), with the app's own sound and a soft tick on every tap. */}
                <TutorialVideo src={(v as any).video} poster={(v as any).img} label={v.title} />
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
            <Link prefetch={false} href="/faq" className="box-border inline-flex min-h-[46px] items-center rounded-full border border-primary-700 px-5 py-3 text-[14px] font-semibold text-primary-700 no-underline hover:bg-white">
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
