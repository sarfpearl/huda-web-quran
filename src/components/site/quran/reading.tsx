"use client";

import { ListenLink } from "./ListenLink";
import { SceneVideo } from "@/components/site/SceneVideo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveSurahClip } from "@/components/home/SurahCinematicBackground";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon, type SiteIconName } from "@/components/site/icons";
import { useSiteLang } from "@/lib/site/lang";
import { useMeaningLang as useSharedMeaningLang } from "@/lib/site/meaningLang";
import { isTranslationLang } from "@/lib/data/translations";
import { dataUrl } from "@/lib/media";

/*
 * Shared pieces of the website's reading pages (/surah/<n>/read[/<lang>],
 * /ayah/<slug>): the meaning-language chips, the dark Arabic scene panel with
 * lazily-drawn Tajweed glyphs, meaning text loading, the listen band.
 */

/** A meaning language, as the server passes it (from src/lib/readLanguages.ts). */
export interface MeaningLang {
  id: string;
  /** In its own script. */
  label: string;
  /** English name of the language ("Malayalam"). */
  name: string;
  translator: string;
  dir: "ltr" | "rtl";
  font?: string;
}

/** ayah number → meaning text, per language id. */
export type MeaningMap = Record<string, Record<number, string>>;

/** Language names in Tamil (Languages.dc.html). */
export const TAMIL_LANG_NAMES: Record<string, string> = {
  en: "ஆங்கிலம்", ta: "தமிழ்", ur: "உருது", ml: "மலையாளம்", hi: "இந்தி", id: "இந்தோனேசிய மொழி", bn: "வங்காளம்", tr: "துருக்கியம்",
  fr: "பிரெஞ்சு", ms: "மலாய்", kn: "கன்னடம்", te: "தெலுங்கு", gu: "குஜராத்தி", mr: "மராத்தி", as: "அசாமிய மொழி", ne: "நேபாளி",
  sd: "சிந்தி", es: "ஸ்பானிஷ்", zh: "சீனம் (எளிமைப்படுத்தப்பட்டது)", ru: "ரஷ்யன்", pt: "போர்த்துகீசியம்", de: "ஜெர்மன்", fa: "பாரசீகம்",
  ja: "ஜப்பானியம்", ko: "கொரியன்", it: "இத்தாலியன்", nl: "டச்சு", sw: "சுவாஹிலி", ha: "ஹவுசா", so: "சோமாலி", yo: "யொருபா",
  am: "அம்ஹாரிக்", ps: "பஷ்தூ", ku: "குர்திஷ் (சொரானி)", uz: "உஸ்பெக்", kk: "கசாக்", tg: "தஜிக்", az: "அஜர்பைஜானி", bs: "போஸ்னியன்",
  sq: "அல்பேனியன்", tt: "டாடர்", ug: "உய்குர்", dv: "திவேஹி", si: "சிங்களம்", th: "தாய்", vi: "வியட்நாமிய மொழி", tl: "தகலாக் (பிலிப்பைன்ஸ்)",
};

/** "Tamil: Jan Trust Foundation" — the credit for one meaning language, in the site language. */
export function creditLine(l: MeaningLang, site: "en" | "ta"): string {
  if (l.id === "ta") return site === "ta" ? "தமிழ்: ஜான் டிரஸ்ட் அறக்கட்டளை (Jan Trust Foundation)" : "Tamil: Jan Trust Foundation";
  const name = site === "ta" ? TAMIL_LANG_NAMES[l.id] ?? l.name : l.name;
  return `${name}: ${l.translator}`;
}

/** The meaning-language chips: the main languages, then a "+N" picker for the rest. */
const PRIMARY = ["ta", "en", "ml", "hi", "ur", "bn", "id"];
const GAP = 8;
// The focus ring sits inside the chip (an outside ring was clipped by the row).
const CHIP = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400 inline-flex min-h-11 flex-none cursor-pointer items-center whitespace-nowrap rounded-full px-4 text-[13px]";
const CHIP_ON = "border-0 bg-primary-700 font-semibold text-white";
const CHIP_OFF = "border border-[#d8cdb8] bg-white font-medium text-primary-900 hover:border-primary-700";

export function MeaningChips({
  langs,
  value,
  onPick,
  label,
  moreLabel,
}: {
  langs: MeaningLang[];
  value: string;
  onPick: (id: string) => void;
  label: string;
  moreLabel: string;
  /** Kept for callers; every row now fits its width the same way. */
  wrap?: boolean;
}) {
  // Main languages first, then the rest; as many chips as the row's width
  // holds, and the others in the "+N" picker (owner, 2026-11-22).
  const ordered = useMemo(
    () => [
      ...PRIMARY.map((id) => langs.find((l) => l.id === id)).filter((l): l is MeaningLang => !!l),
      ...langs.filter((l) => !PRIMARY.includes(l.id)),
    ],
    [langs],
  );
  const box = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(Math.min(PRIMARY.length, ordered.length));
  useEffect(() => {
    const el = box.current;
    const m = ruler.current;
    if (!el || !m) return;
    const calc = () => {
      const kids = Array.from(m.children) as HTMLElement[];
      const more = kids[kids.length - 1]?.offsetWidth ?? 0;
      const room = el.clientWidth;
      let used = 0;
      let k = 0;
      for (let i = 0; i < ordered.length; i++) {
        const w = (kids[i]?.offsetWidth ?? 0) + (i ? GAP : 0);
        const tail = i === ordered.length - 1 ? 0 : GAP + more;
        if (used + w + tail > room) break;
        used += w;
        k++;
      }
      setFit(Math.max(1, k));
    };
    calc();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(calc) : null;
    ro?.observe(el);
    document.fonts?.ready.then(calc).catch(() => {});
    return () => ro?.disconnect();
  }, [ordered]);

  // A language picked from "+N" takes the last chip's place, so it stays in sight.
  const picked = ordered.findIndex((l) => l.id === value);
  const shown = picked >= fit && fit > 0 ? [...ordered.slice(0, fit - 1), ordered[picked]] : ordered.slice(0, fit);
  const rest = ordered.filter((l) => !shown.includes(l));
  const chipText = (l: MeaningLang) => (
    <span lang={l.id} style={l.font ? { fontFamily: l.font } : undefined}>
      {l.id === "id" ? "Indonesia" : l.label}
    </span>
  );
  return (
    <div ref={box} role="group" aria-label={label} className="relative flex min-w-0 max-w-full gap-2 overflow-hidden">
      {/* Off-screen ruler: each chip's natural width, then the "+N" picker's. */}
      <div ref={ruler} aria-hidden="true" className="pointer-events-none invisible absolute left-0 top-0 flex w-max gap-2">
        {ordered.map((l) => (
          <span key={l.id} className={`${CHIP} ${CHIP_OFF}`}>
            {chipText(l)}
          </span>
        ))}
        <span className={`${CHIP} ${CHIP_OFF} pr-9`}>+{ordered.length}</span>
      </div>
      {shown.map((l) => {
        const on = l.id === value;
        return (
          <button key={l.id} type="button" aria-pressed={on} onClick={() => onPick(l.id)} className={`${CHIP} ${on ? CHIP_ON : CHIP_OFF}`}>
            {chipText(l)}
          </button>
        );
      })}
      {rest.length > 0 && (
        // The chip shows "+N" at its own width; the real <select> lies over it, invisible.
        <span className={`${CHIP} ${CHIP_OFF} relative pr-9 focus-within:ring-2 focus-within:ring-inset focus-within:ring-gold-400`}>
          +{rest.length}
          <span className="pointer-events-none absolute right-3 inline-flex text-primary-700">
            <SiteIcon name="chevronDown" size={16} />
          </span>
          <select
            aria-label={moreLabel}
            value=""
            onChange={(e) => e.target.value && onPick(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer appearance-none rounded-full border-0 bg-transparent font-[inherit] opacity-0"
          >
            <option value="" disabled>
              +{rest.length}
            </option>
            {rest.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </span>
      )}
    </div>
  );
}

/**
 * Meaning texts by language. `initial` is what the server rendered; other
 * languages load from /public/data when picked (en/ta from quran-verses, the
 * rest from quran-translations/<lang>/<surah>.json, one string per ayah).
 */
export function useMeanings(surah: number, initial: MeaningMap) {
  const [map, setMap] = useState<MeaningMap>(initial);
  const busy = useRef(new Set<string>());

  const load = useCallback(
    (lang: string) => {
      if (map[lang] || busy.current.has(lang)) return;
      busy.current.add(lang);
      const builtIn = lang === "en" || lang === "ta";
      const url = dataUrl(builtIn ? `/data/quran-verses/${surah}.json` : `/data/quran-translations/${lang}/${surah}.json`);
      fetch(url)
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data: unknown) => {
          if (builtIn) {
            const rows = data as { ayahNumber: number; textEnglish: string; textTamil: string }[];
            const en: Record<number, string> = {};
            const ta: Record<number, string> = {};
            for (const r of rows) {
              en[r.ayahNumber] = r.textEnglish;
              ta[r.ayahNumber] = r.textTamil;
            }
            setMap((m) => ({ ...m, en: m.en ?? en, ta: m.ta ?? ta }));
          } else {
            const out: Record<number, string> = {};
            (data as string[]).forEach((t, i) => (out[i + 1] = t));
            setMap((m) => ({ ...m, [lang]: out }));
          }
        })
        .catch(() => {})
        .finally(() => busy.current.delete(lang));
    },
    [map, surah],
  );

  return { meanings: map, load };
}

/**
 * The meaning language shown — the one setting shared with the header's
 * "Arabic translation" and the app (`huda-translation-lang`; owner
 * 2026-11-28: picked anywhere, shown everywhere). A language page (`fixed`)
 * makes its language that setting when it opens, so the header agrees.
 */
export function useMeaningLang(langs: MeaningLang[], fixed?: string) {
  const { lang: site } = useSiteLang();
  const [shared, setShared] = useSharedMeaningLang();
  // Until the page has claimed its language, show it (also the server render).
  const [claimed, setClaimed] = useState(!fixed);
  useEffect(() => {
    if (fixed && isTranslationLang(fixed)) setShared(fixed);
    setClaimed(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixed]);
  const current = claimed ? shared : fixed ?? shared;
  const l = langs.find((x) => x.id === current) ?? langs[0];
  const pick = useCallback((id: string) => {
    if (isTranslationLang(id)) setShared(id);
  }, [setShared]);
  return { site, current: l.id, lang: l, pick };
}

/**
 * An Arabic ayah on the app's dark scene, with the app's flat black overlay.
 * With `video` (the same clip the app plays behind that ayah): a muted loop
 * that only loads and plays while the panel is on screen — no artwork poster
 * (some artworks carry star patterns the owner doesn't want). Without a
 * clip: the Surah artwork.
 */
export function ScenePanel({
  scene,
  video,
  children,
  className = "",
  dim,
}: {
  scene: string;
  video?: string | null;
  children: React.ReactNode;
  className?: string;
  dim?: number;
}) {
  const [visual] = useVisualMode();
  const clip = visual === "image" ? null : video;
  const ref = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  // The clip is painted on a canvas (SceneVideo: no Safari ▶/⏸ glyph), shown
  // only while it really plays — the artwork stays in sight otherwise.
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(false), [clip]);
  useEffect(() => {
    if (!clip) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (es) => {
        const on = es.some((e) => e.isIntersecting);
        if (on) setNear(true);
        const v = vid.current;
        if (v) {
          if (on) v.play().catch(() => {});
          else v.pause();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [clip]);
  // Safari only autoplays a video that is muted *as an attribute*; React sets
  // `muted` as a property only, so the clip sat paused there. Mark it muted
  // explicitly and start it once it is mounted.
  useEffect(() => {
    const v = vid.current;
    if (!clip || !near || !v) return;
    v.defaultMuted = true;
    v.muted = true;
    v.setAttribute("muted", "");
    v.play().catch(() => {});
  }, [clip, near]);
  const overlay = dim ?? (clip ? 0.64 : 0.54);
  return (
    <div
      ref={ref}
      className={`relative overflow-hidden rounded-[20px] bg-primary-900 px-[clamp(16px,3vw,32px)] py-[clamp(18px,3vw,30px)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)] ${className}`}
    >
      {/* The image first, so the panel is never black while its clip loads. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={scene} alt="" aria-hidden="true" loading="lazy" decoding="async" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover" />
      {clip && near && (
        <SceneVideo
          ref={vid}
          src={clip}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onWaiting={() => setPlaying(false)}
          onEmptied={() => setPlaying(false)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${playing ? "opacity-100 transition-opacity duration-500" : "opacity-0"}`}
        />
      )}
      <span aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: overlay }} />
      <div className="relative">{children}</div>
    </div>
  );
}

/** The app's background clip for this ayah — the same choice as the app's
 *  video mode (the ayah's own clip, its thematic set, its chapter, or the
 *  Surah's clip) — or null when it has none. */
export function sceneVideo(surah: number, ayah: number): string | null {
  return resolveSurahClip(surah, ayah);
}

/** Video or image scenes behind the Arabic, like the app's Settings › Visuals; one choice for every panel. */
export type VisualMode = "video" | "image";
const VISUAL_KEY = "huda-site-visual";
const VISUAL_EVENT = "huda-site-visual";
export function useVisualMode(): [VisualMode, (m: VisualMode) => void] {
  const [mode, setMode] = useState<VisualMode>("video");
  useEffect(() => {
    const read = () => {
      try {
        setMode(localStorage.getItem(VISUAL_KEY) === "image" ? "image" : "video");
      } catch {}
    };
    read();
    window.addEventListener(VISUAL_EVENT, read);
    return () => window.removeEventListener(VISUAL_EVENT, read);
  }, []);
  const pick = useCallback((m: VisualMode) => {
    setMode(m);
    try {
      localStorage.setItem(VISUAL_KEY, m);
    } catch {}
    window.dispatchEvent(new Event(VISUAL_EVENT));
  }, []);
  return [mode, pick];
}

/** A two-or-more way pill switch for the reader toolbars. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onPick,
  textFrom = "always",
  stretch = false,
  className = "",
}: {
  label: string;
  value: T;
  /** `tip`: a fuller name for the tooltip (the button keeps the short word). */
  options: { id: T; text: string; icon?: SiteIconName; tip?: string }[];
  onPick: (v: T) => void;
  /** "never": icons only (the words stay for screen readers and as a tooltip); "lg": words from 1024px. */
  textFrom?: "always" | "lg" | "never";
  /** Fill the row, the options sharing it equally (the phone settings sheet). */
  stretch?: boolean;
  className?: string;
}) {
  const iconOnly = textFrom === "never" ? "w-10 justify-center px-0" : textFrom === "lg" ? "w-10 justify-center px-0 lg:w-auto lg:px-4" : "px-3 sm:px-4";
  const words = textFrom === "never" ? "sr-only" : textFrom === "lg" ? "sr-only lg:not-sr-only" : "";
  const { lang } = useSiteLang();
  return (
    <div role="radiogroup" aria-label={label} className={`flex gap-1 rounded-full border border-sand-200 bg-sand-50 p-1 ${stretch ? "w-full" : "flex-none"} ${className}`}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onPick(o.id)}
          title={o.tip ?? (textFrom === "always" ? undefined : o.text)}
          className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full ${stretch ? "flex-1 justify-center" : ""} border-0 font-[inherit] text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400 sm:text-[14px] ${iconOnly} ${lang === "ta" ? "font-site-tamil" : ""} ${value === o.id ? "bg-primary-700 font-semibold text-white" : "bg-transparent font-medium text-primary-700 hover:bg-[#eef6f1]"}`}
        >
          {o.icon && <SiteIcon name={o.icon} size={17} />}
          <span className={words}>{o.text}</span>
        </button>
      ))}
    </div>
  );
}

/** GlyphAyah, mounted only when it scrolls near the viewport (page fonts are heavy). */
export function LazyGlyphAyah({ surah, ayah, text, className = "", active = -1 }: { surah: number; ayah: number; text: string; className?: string; active?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setOn(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (active >= 0) setOn(true);
  }, [active]);
  return (
    <div ref={ref}>
      {on ? (
        <GlyphAyah surah={surah} ayah={ayah} text={text} className={className} active={active} />
      ) : (
        <p lang="ar" dir="rtl" className={`font-arabic text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)] ${className}`}>
          {text}
        </p>
      )}
    </div>
  );
}

/** The meaning paragraph in its language's face and direction. */
export function MeaningText({ l, text, className = "", onDark = false }: { l: MeaningLang; text: string | undefined; className?: string; onDark?: boolean }) {
  if (text === undefined) {
    return <p className={`h-6 w-2/3 animate-pulse rounded ${onDark ? "bg-white/20" : "bg-sand-100"} ${className}`} aria-hidden="true" />;
  }
  const ta = l.id === "ta";
  const rtl = l.dir === "rtl";
  return (
    <p
      lang={l.id}
      dir={l.dir}
      className={`break-words ${onDark ? "text-sand-50 [text-shadow:0_1px_3px_rgba(0,0,0,.85)]" : "text-[#2c322f]"} ${ta ? "font-site-tamil text-[length:calc(clamp(15px,1.6vw,17px)*var(--rs,1))] leading-[1.85]" : rtl ? "text-right text-[length:calc(clamp(17px,1.8vw,20px)*var(--rs,1))] leading-[2.1]" : "text-[length:calc(clamp(14px,1.5vw,16px)*var(--rs,1))] leading-[1.8]"} ${className}`}
      style={l.font && !ta ? { fontFamily: l.font } : undefined}
    >
      {text}
    </p>
  );
}

/** Share the page (native share sheet, else copy the link). */
export function ShareButton({ label, title }: { label: string; title: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = window.location.href.split("#")[0];
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 2000);
    } catch {
      /* dismissed */
    }
  };
  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border border-white/30 bg-white/[.08] px-5 font-[inherit] text-[15px] font-medium text-white"
    >
      <SiteIcon name={done ? "check" : "share"} size={18} />
      {label}
    </button>
  );
}

/** Dark "listen in HuDa" band with a reciter photo. */
export function ListenBand({
  photo,
  title,
  body,
  cta,
  href,
  className = "",
  compact = false,
}: {
  photo: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-[18px] bg-primary-900 text-sand-100 ${compact ? "rounded-[22px] px-[22px] py-5" : "rounded-[24px] p-[clamp(20px,3vw,28px)]"} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" width={54} height={54} loading="lazy" className="h-[54px] w-[54px] flex-none rounded-full object-cover" />
      <div className="min-w-0 flex-[1_1_240px]">
        <div className="font-semibold">{title}</div>
        <div className="text-[13px] text-sand-300">{body}</div>
      </div>
      <ListenLink href={href} className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gold-400 px-5 font-semibold text-primary-900 no-underline">
        {cta}
      </ListenLink>
    </div>
  );
}
