"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { SiteIcon } from "./icons";
import { SITE_LANG_OPTIONS, isSiteReady, useSiteLang, type SiteLang } from "@/lib/site/lang";
import { METHODS, currentWaqt, dayTimes, regionDefaults, type AsrMadhab, type MethodId } from "@/lib/prayerTimes";

/**
 * Website header: a thin top bar (Hijri date + the current prayer window on
 * the left, the language list on the right) above the main nav. The prayer
 * times use the same saved place (`huda-place`) and preferences
 * (`huda:prayer-prefs`) as the app, so both agree.
 */

export type SiteNavKey = "home" | "quran" | "features" | "app" | "learn" | "blog" | "about" | "contact" | "none";

const COPY = {
  en: {
    quran: "Quran", features: "Features", app: "Mobile app", learn: "Learn", blog: "Blog", about: "About", contact: "Contact",
    cta: "Start listening", open: "Open menu", close: "Close menu", lang: "Language", soon: "soon",
    today: "Today's prayer times", useLocation: "Use my location", locating: "Finding you…", denied: "Location is off for this site. Turn it on in your browser to see prayer times.",
    asr: "Asr", shafi: "Shafi'i · Maliki · Hanbali", hanafi: "Hanafi", method: "Method", followsRegion: "Method and Asr follow your region; change them here.",
    prayerTimes: "Prayer times",
    names: { fajr: "Fajr", sunrise: "Sunrise", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha" } as Record<string, string>,
  },
  ta: {
    quran: "குர்ஆன்", features: "வசதிகள்", app: "மொபைல் ஆப்", learn: "கற்க", blog: "வலைப்பதிவு", about: "எங்களைப் பற்றி", contact: "தொடர்பு",
    cta: "கேட்கத் தொடங்குங்கள்", open: "மெனுவைத் திற", close: "மெனுவை மூடு", lang: "மொழி", soon: "விரைவில்",
    today: "இன்றைய தொழுகை நேரங்கள்", useLocation: "என் இருப்பிடத்தைப் பயன்படுத்து", locating: "இருப்பிடம் தேடப்படுகிறது…", denied: "இந்தத் தளத்துக்கு இருப்பிடம் அணைக்கப்பட்டுள்ளது. தொழுகை நேரங்களைப் பார்க்க browser-ல் அதை இயக்குங்கள்.",
    asr: "அஸர்", shafi: "ஷாஃபிஈ · மாலிகீ · ஹன்பலீ", hanafi: "ஹனஃபீ", method: "கணக்கு முறை", followsRegion: "முறையும் அஸரும் உங்கள் பகுதியைப் பின்பற்றும்; இங்கே மாற்றலாம்.",
    prayerTimes: "தொழுகை நேரங்கள்",
    names: { fajr: "ஃபஜ்ர்", sunrise: "சூரிய உதயம்", dhuhr: "லுஹர்", asr: "அஸர்", maghrib: "மஃரிப்", isha: "இஷா" } as Record<string, string>,
  },
};

const LINKS: [Exclude<SiteNavKey, "home" | "none">, string][] = [
  ["quran", "/quran"],
  ["features", "/features"],
  ["app", "/app"],
  ["learn", "/learn"],
  ["blog", "/blog"],
  ["about", "/about"],
  ["contact", "/contact"],
];

const PLACE_KEY = "huda-place";
const PREFS_KEY = "huda:prayer-prefs";
interface Place {
  coords?: { lat: number; lon: number };
  detail?: { countryCode?: string; stateCode?: string };
  at?: number;
  [k: string]: unknown;
}
interface Prefs {
  method?: MethodId;
  asr?: AsrMadhab;
}
const read = <T,>(k: string, fallback: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
};
const hm = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?[AP]M$/, "");

function useOutside(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

export function SiteNav({ active = "none", tone = "light" }: { active?: SiteNavKey; tone?: "dark" | "light" }) {
  const { lang, setLang } = useSiteLang();
  const t = COPY[lang];
  const dark = tone === "dark";
  const [menu, setMenu] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [waqtOpen, setWaqtOpen] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [prefs, setPrefs] = useState<Prefs>({});
  const [locating, setLocating] = useState<"idle" | "busy" | "denied">("idle");
  const langRef = useRef<HTMLDivElement>(null);
  const waqtRef = useRef<HTMLDivElement>(null);
  // The header (logo, links, menu) sticks to the top once the page scrolls
  // past it: fixed, on a solid blurred bar; a spacer keeps the page from jumping.
  const barRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [barH, setBarH] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const sp = spacerRef.current;
      if (!sp) return;
      const top = sp.getBoundingClientRect().top;
      setStuck(top < 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!stuck && barRef.current) setBarH(barRef.current.offsetHeight);
  }, [stuck, menu, lang]);
  useOutside(langRef, langOpen, () => setLangOpen(false));
  useOutside(waqtRef, waqtOpen, () => setWaqtOpen(false));

  useEffect(() => {
    setNow(new Date());
    setPlace(read<Place | null>(PLACE_KEY, null));
    setPrefs(read<Prefs>(PREFS_KEY, {}));
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const hijri = useMemo(() => {
    if (!now) return "";
    try {
      return new Intl.DateTimeFormat(lang === "ta" ? "ta-IN-u-ca-islamic-umalqura" : "en-GB-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
        .format(now)
        .replace(/\s*AH$/, "");
    } catch {
      return "";
    }
  }, [now, lang]);

  const region = regionDefaults(place?.detail?.countryCode, place?.detail?.stateCode);
  const method: MethodId = prefs.method ?? region.method;
  const asr: AsrMadhab = prefs.asr ?? region.asr;
  const coords = place?.coords;
  const waqt = useMemo(() => (coords && now ? currentWaqt(coords.lat, coords.lon, now, method, asr) : null), [coords, now, method, asr]);
  const today = useMemo(() => (coords && now ? dayTimes(coords.lat, coords.lon, now, method, asr).times : null), [coords, now, method, asr]);

  const setPref = (p: Prefs) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    save(PREFS_KEY, next);
  };
  const locate = () => {
    if (!navigator.geolocation) return setLocating("denied");
    setLocating("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: Place = { ...(place ?? {}), coords: { lat: pos.coords.latitude, lon: pos.coords.longitude }, at: Date.now() };
        setPlace(p);
        save(PLACE_KEY, p);
        setLocating("idle");
      },
      () => setLocating("denied"),
      { timeout: 15000, maximumAge: 600000 },
    );
  };

  const fg = dark ? "text-sand-100" : "text-[#5a625e]";
  const strong = dark ? "text-white" : "text-primary-900";
  const pill = dark ? "bg-white/10 border border-white/25 text-white" : "bg-white border border-sand-200 text-primary-900";
  const curLang = SITE_LANG_OPTIONS.find((l) => l.id === lang)?.label ?? "English";

  return (
    <div className="relative z-20 w-full font-sans">
      {/* Top bar: Hijri date + prayer window · language */}
      <div className={`relative z-30 text-[12px] ${dark ? "bg-black/25 border-b border-white/10 text-sand-100" : "bg-sand-100 border-b border-sand-200 text-[#5a625e]"}`}>
        <div className="mx-auto flex min-h-10 max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div ref={waqtRef} className="relative min-w-0 flex-1">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={waqtOpen}
              onClick={() => setWaqtOpen((o) => !o)}
              className="inline-flex min-h-9 max-w-full items-center gap-1.5 overflow-hidden"
            >
              <SiteIcon name="moon" size={15} />
              <span className="whitespace-nowrap">{hijri}</span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className={`min-w-0 truncate font-semibold ${dark ? "text-gold-300" : "text-primary-700"}`}>
                {waqt ? `${t.names[waqt.prayer] ?? waqt.prayer} ${hm(waqt.start)}–${hm(waqt.end)}` : t.prayerTimes}
              </span>
              <SiteIcon name="chevronDown" size={13} />
            </button>
            {waqtOpen && (
              <div role="dialog" aria-label={t.today} className="absolute left-0 top-[calc(100%+6px)] z-40 flex w-[min(320px,calc(100vw-32px))] flex-col gap-3 rounded-2xl border border-sand-200 bg-white p-4 text-primary-900 shadow-[0_18px_40px_rgba(8,27,22,.24)]">
                <span className="text-sm font-semibold">{t.today}</span>
                {today ? (
                  <ul className="flex flex-col gap-0.5">
                    {(["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const).map((k) => {
                      const cur = waqt?.prayer === k;
                      return (
                        <li key={k} className={`flex min-h-[34px] items-center justify-between rounded-lg px-2.5 text-[13px] ${cur ? "bg-primary-50 font-semibold text-primary-700" : "text-[#2c322f]"}`}>
                          <span>{t.names[k]}</span>
                          <span className="tabular-nums">{today[k].toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="flex flex-col gap-2 text-[13px]">
                    <button type="button" onClick={locate} disabled={locating === "busy"} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 font-semibold text-white">
                      <SiteIcon name="location" size={16} />
                      {locating === "busy" ? t.locating : t.useLocation}
                    </button>
                    {locating === "denied" && <p className="m-0 text-[12px] text-[#5a625e]">{t.denied}</p>}
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5a625e]">{t.asr}</span>
                  <div role="group" aria-label={t.asr} className="flex gap-1 rounded-xl bg-sand-100 p-1">
                    {(["shafi", "hanafi"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={asr === m}
                        onClick={() => setPref({ asr: m })}
                        className={`min-h-9 flex-1 rounded-lg px-2 text-[12px] font-semibold ${asr === m ? "bg-white text-primary-700 shadow-sm" : "text-[#5a625e]"}`}
                      >
                        {m === "shafi" ? t.shafi : t.hanafi}
                      </button>
                    ))}
                  </div>
                  <label className="flex flex-col gap-1 text-[12px] text-[#5a625e]">
                    {t.method}
                    <select
                      value={method}
                      onChange={(e) => setPref({ method: e.target.value as MethodId })}
                      className="min-h-10 rounded-lg border border-sand-200 bg-sand-50 px-2 text-[13px] text-primary-900"
                    >
                      {METHODS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="m-0 text-[11px] leading-snug text-[#5a625e]">{t.followsRegion}</p>
                </div>
              </div>
            )}
          </div>

          <div ref={langRef} className="relative flex-none">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={langOpen}
              aria-label={t.lang}
              onClick={() => setLangOpen((o) => !o)}
              className="inline-flex min-h-9 items-center gap-1.5 px-1"
            >
              <SiteIcon name="translate" size={18} className={dark ? "text-gold-300" : "text-primary-700"} />
              <span className={`font-semibold ${lang === "ta" ? "font-site-tamil" : ""} ${dark ? "text-gold-300" : "text-primary-700"}`}>{curLang}</span>
              <SiteIcon name="chevronDown" size={13} />
            </button>
            {langOpen && (
              <div role="menu" aria-label={t.lang} className="absolute right-0 top-[calc(100%+6px)] z-40 flex max-h-[70vh] w-[min(240px,calc(100vw-32px))] flex-col gap-0.5 overflow-auto rounded-2xl border border-sand-200 bg-white p-2 text-primary-900 shadow-[0_18px_40px_rgba(8,27,22,.24)]">
                <span className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5a625e]">{t.lang}</span>
                {SITE_LANG_OPTIONS.map((l) => {
                  const ready = isSiteReady(l.id);
                  const on = l.id === lang;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={on}
                      aria-disabled={!ready}
                      disabled={!ready}
                      onClick={() => {
                        setLang(l.id);
                        setLangOpen(false);
                      }}
                      dir={l.id === "ur" ? "rtl" : undefined}
                      className={`flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-left text-[15px] ${on ? "bg-primary-50 font-semibold text-primary-700" : ready ? "hover:bg-sand-100" : "cursor-not-allowed text-[#8a918d]"}`}
                    >
                      <span className={l.id === "ta" ? "font-site-tamil" : ""}>{l.label}</span>
                      {on ? <SiteIcon name="check" size={18} /> : !ready && <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold text-[#a97c33]">{t.soon}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main nav (sticks to the top on scroll) */}
      <div ref={spacerRef} style={{ height: stuck ? barH : undefined }}>
      <div
        ref={barRef}
        className={
          stuck
            ? `fixed inset-x-0 top-0 z-50 max-h-screen overflow-y-auto backdrop-blur-md ${dark ? "bg-[rgba(8,27,22,.92)]" : "bg-sand-50/95 shadow-[0_6px_24px_rgba(15,46,37,.10)]"}`
            : ""
        }
      >
      <header className={`mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${stuck ? "py-2.5" : "py-4"}`}>
        <Link href="/home" className={`flex min-h-11 items-center gap-2.5 no-underline ${strong}`}>
          <Image src="/brand-logo-96.png" alt="" width={38} height={38} priority />
          <span className="text-[19px] font-semibold tracking-[.2px]">HuDa</span>
        </Link>
        <nav aria-label="Main" className={`hidden items-center ${lang === "ta" ? "gap-[18px] text-[13px] min-[1260px]:flex" : "gap-[26px] text-sm min-[1060px]:flex"} font-medium`}>
          {LINKS.map(([k, href]) => (
            <Link
              key={k}
              href={href}
              aria-current={active === k ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 pb-0.5 no-underline ${active === k ? `border-gold-400 ${strong}` : `border-transparent ${fg} ${dark ? "hover:text-white" : "hover:text-primary-900"}`}`}
            >
              {t[k]}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className={`hidden min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-[18px] text-sm font-semibold no-underline ${lang === "ta" ? "min-[1260px]:inline-flex" : "min-[1060px]:inline-flex"} ${dark ? "bg-gold-400 text-primary-900" : "bg-primary-700 text-white"}`}
          >
            <SiteIcon name="play" size={16} />
            {t.cta}
          </Link>
          <button
            type="button"
            aria-label={menu ? t.close : t.open}
            aria-expanded={menu}
            onClick={() => setMenu((m) => !m)}
            className={`grid h-[46px] w-[46px] place-items-center rounded-[14px] ${pill} ${lang === "ta" ? "min-[1260px]:hidden" : "min-[1060px]:hidden"}`}
          >
            <SiteIcon name={menu ? "close" : "menu"} size={22} />
          </button>
        </div>
      </header>
      {menu && (
        <div className="mx-auto max-w-[1200px] px-4 pb-4 sm:px-6">
          <nav aria-label="Main menu" className={`flex flex-col rounded-[20px] px-4 pb-4 pt-2 ${dark ? "border border-white/10 bg-[rgba(8,27,22,.96)]" : "border border-sand-200 bg-white shadow-[0_18px_40px_rgba(15,46,37,.12)]"}`}>
            {LINKS.map(([k, href]) => (
              <Link
                key={k}
                href={href}
                className={`flex min-h-12 items-center justify-between border-b px-1.5 text-base no-underline ${dark ? "border-white/10" : "border-sand-100"} ${active === k ? `font-semibold ${dark ? "text-gold-300" : "text-primary-700"}` : `font-medium ${strong}`}`}
              >
                {t[k]}
                <SiteIcon name="chevronRight" size={16} className="opacity-50" />
              </Link>
            ))}
            <Link href="/" className="mt-2 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-[14px] bg-gold-400 font-semibold text-primary-900 no-underline">
              <SiteIcon name="play" size={18} />
              {t.cta}
            </Link>
          </nav>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}

export type { SiteLang };
