"use client";

import { getSetVideo } from "@/lib/data/surahSetVideos";
import { clipUrl } from "@/lib/data/videoVersions";
import { useCallback, useEffect, useRef, useState } from "react";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { SiteIcon } from "@/components/site/icons";
import { useSiteLang } from "@/lib/site/lang";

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
const CHIP = "inline-flex min-h-11 flex-none cursor-pointer items-center whitespace-nowrap rounded-full px-4 text-[13px]";
const CHIP_ON = "border-0 bg-primary-700 font-semibold text-white";
const CHIP_OFF = "border border-[#d8cdb8] bg-white font-medium text-primary-900 hover:border-primary-700";

export function MeaningChips({
  langs,
  value,
  onPick,
  label,
  moreLabel,
  wrap = false,
}: {
  langs: MeaningLang[];
  value: string;
  onPick: (id: string) => void;
  label: string;
  moreLabel: string;
  /** Wrap on wide screens (famous-ayah page); always scroll on phones. */
  wrap?: boolean;
}) {
  const primary = PRIMARY.map((id) => langs.find((l) => l.id === id)).filter((l): l is MeaningLang => !!l);
  const rest = langs.filter((l) => !PRIMARY.includes(l.id));
  const restOn = rest.some((l) => l.id === value);
  return (
    <div
      role="group"
      aria-label={label}
      className={`flex min-w-0 max-w-full gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${wrap ? "sm:flex-wrap sm:overflow-visible" : ""}`}
    >
      {primary.map((l) => {
        const on = l.id === value;
        return (
          <button key={l.id} type="button" aria-pressed={on} onClick={() => onPick(l.id)} className={`${CHIP} ${on ? CHIP_ON : CHIP_OFF}`}>
            <span lang={l.id} style={l.font ? { fontFamily: l.font } : undefined}>
              {l.id === "id" ? "Indonesia" : l.label}
            </span>
          </button>
        );
      })}
      {rest.length > 0 && (
        <span className="relative inline-flex flex-none items-center">
          <select
            aria-label={moreLabel}
            value={restOn ? value : ""}
            onChange={(e) => e.target.value && onPick(e.target.value)}
            style={restOn ? undefined : { width: "5.25rem" }}
            className={`${CHIP} ${restOn ? CHIP_ON : CHIP_OFF} appearance-none pr-9 font-[inherit]`}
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
          <span className={`pointer-events-none absolute right-3 ${restOn ? "text-white" : "text-primary-700"}`}>
            <SiteIcon name="chevronDown" size={16} />
          </span>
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
      const url = builtIn ? `/data/quran-verses/${surah}.json` : `/data/quran-translations/${lang}/${surah}.json`;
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
 * The meaning language shown: the visitor's pick, else `fixed` (a language
 * page), else the site language. Loads it when missing.
 */
export function useMeaningLang(langs: MeaningLang[], fixed?: string) {
  const { lang: site } = useSiteLang();
  const [picked, setPicked] = useState<string | null>(null);
  const current = picked ?? fixed ?? site;
  const l = langs.find((x) => x.id === current) ?? langs[0];
  return { site, current: l.id, lang: l, pick: setPicked };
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
  const ref = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!video) return;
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
  }, [video]);
  const overlay = dim ?? (video ? 0.64 : 0.54);
  return (
    <div
      ref={ref}
      className={`relative overflow-hidden rounded-[20px] bg-primary-900 px-[clamp(16px,3vw,32px)] py-[clamp(18px,3vw,30px)] shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)] ${className}`}
    >
      {video ? (
        near && (
          <video
            ref={vid}
            src={video}
            muted
            loop
            playsInline
            autoPlay
            preload="metadata"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={scene} alt="" aria-hidden="true" loading="lazy" decoding="async" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover" />
      )}
      <span aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: overlay }} />
      <div className="relative">{children}</div>
    </div>
  );
}

/** The app's background clip for this ayah (its set clip), or null. */
export function sceneVideo(surah: number, ayah: number): string | null {
  const p = getSetVideo(surah, ayah);
  return p ? clipUrl(p) : null;
}

/** GlyphAyah, mounted only when it scrolls near the viewport (page fonts are heavy). */
export function LazyGlyphAyah({ surah, ayah, text, className = "" }: { surah: number; ayah: number; text: string; className?: string }) {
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
  return (
    <div ref={ref}>
      {on ? (
        <GlyphAyah surah={surah} ayah={ayah} text={text} className={className} />
      ) : (
        <p lang="ar" dir="rtl" className={`font-arabic text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9),0_0_6px_rgba(0,0,0,.55)] ${className}`}>
          {text}
        </p>
      )}
    </div>
  );
}

/** The meaning paragraph in its language's face and direction. */
export function MeaningText({ l, text, className = "" }: { l: MeaningLang; text: string | undefined; className?: string }) {
  if (text === undefined) {
    return <p className={`h-6 w-2/3 animate-pulse rounded bg-sand-100 ${className}`} aria-hidden="true" />;
  }
  const ta = l.id === "ta";
  const rtl = l.dir === "rtl";
  return (
    <p
      lang={l.id}
      dir={l.dir}
      className={`break-words text-[#2c322f] ${ta ? "font-site-tamil text-[clamp(15px,1.6vw,17px)] leading-[1.85]" : rtl ? "text-right text-[clamp(17px,1.8vw,20px)] leading-[2.1]" : "text-[clamp(14px,1.5vw,16px)] leading-[1.8]"} ${className}`}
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
      <a href={href} className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-gold-400 px-5 font-semibold text-primary-900 no-underline">
        {cta}
      </a>
    </div>
  );
}
