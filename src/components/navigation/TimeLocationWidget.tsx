"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { afterSplash, arrivedByDeepLink, finishStage, onOnboardingDone } from "@/lib/onboarding";
import { PLACE_EVENT, type PlaceDetail } from "@/lib/data/translations";
import { clock, currentWaqt, prayerLabel, regionDefaults, type AsrMadhab, type MethodId } from "@/lib/prayerTimes";
import { PrayerTimesSheet, readPrayerPrefs, type PrayerPrefs } from "./PrayerTimesSheet";
import { LocationAskSheet } from "./LocationAskSheet";
import { isRtl, t, useUiLang } from "@/lib/uiLang";
import { OPEN_PRAYER_TIMES_EVENT } from "@/lib/settingsEvents";

// Place names as plain letters: "Gūduvāncheri" → "Guduvancheri" — the macrons
// read as stray lines over the small label.
const plain = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Great-circle distance in km.
function km(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

// The last place found, kept so a reload doesn't ask again: iOS Safari
// forgets a site's location permission between loads and would prompt every
// time. Refreshed silently when the permission is still granted (below);
// asked again only after a week, and never on its own once denied or
// "Not now" (a tap on the time pill asks again).
const PLACE_KEY = "huda-place";
const PLACE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
interface SavedPlace {
  city?: string;
  detail?: PlaceDetail;
  /** For the prayer times (saved since 2026-10-07; older saves lack it). */
  coords?: { lat: number; lon: number };
  denied?: boolean;
  at: number;
  /** How the name was found; an older save is named again on the next fix. */
  v?: number;
  /** Google named it last time: ask Google again on this visit. */
  g?: boolean;
}
// v2 (2026-11-28): a GPS fix (enableHighAccuracy) and the street-level
// lookup, naming the nearest neighbourhood the way Google Maps does — v1 used
// a coarse fix and named a place several km off (owner: Neelamangalam for
// Vettrivel Nagar, Madambakkam).
const NAME_V = 2;
const GEO_OPTS = { enableHighAccuracy: true } as const;
function readPlace(): SavedPlace | null {
  try {
    const p = JSON.parse(localStorage.getItem(PLACE_KEY) ?? "null") as SavedPlace | null;
    return p && typeof p.at === "number" ? p : null;
  } catch {
    return null;
  }
}
function savePlace(p: SavedPlace) {
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

interface TimeLocationWidgetProps {
  className?: string;
  defaultLocation?: string;
}

export function TimeLocationWidget({
  className = "",
  defaultLocation = "",
}: TimeLocationWidgetProps) {
  const [timeStr, setTimeStr] = useState<string>("");
  const [now, setNow] = useState<Date | null>(null);
  const [location, setLocation] = useState<string>(defaultLocation);
  /** Who named the place — Google is credited in the prayer sheet. */
  const [nameBy, setNameBy] = useState<"google" | "osm" | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);
  // Prayer times: where the device is, and the method / Asr madhab (the
  // region's, unless chosen in the sheet).
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [region, setRegion] = useState<PlaceDetail | null>(null);
  const [prefs, setPrefs] = useState<PrayerPrefs>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  // The "what it's for" sheet before the browser's prompt; Allow / Not now go
  // to the waiting first-open flow, or (a tap on the pill) ask right away.
  const [askOpen, setAskOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const askAnswer = useRef<((allow: boolean) => void) | null>(null);
  // The UI language (live from the home screen, so a switch shows at once).
  const lang = useUiLang();

  useEffect(() => {
    setMounted(true);

    setPrefs(readPrayerPrefs());
    let lastMinute = "";
    const updateTime = () => {
      if (document.hidden) return;
      const now = new Date();
      const key = `${now.getHours()}:${now.getMinutes()}`;
      if (key === lastMinute) return;
      lastMinute = key;
      const formatted = now.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      setTimeStr(formatted);
      // The waqt is worked out again once a minute (a new Date each second
      // would redo it every second).
      setNow(now);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    document.addEventListener("visibilitychange", updateTime);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", updateTime);
    };
  }, []);

  // Where the device is → prayer times; its place name → the pill (Google's,
  // as in Google Maps, through /api/place; else OpenStreetMap's), and the
  // region (OpenStreetMap) → the first-visit translation language.
  const applyPosition = useCallback(async (position: GeolocationPosition) => {
    try {
      const { latitude, longitude } = position.coords;
      const here = { lat: latitude, lon: longitude };
      setCoords(here);
      const googleName = fetch(`/api/place?lat=${latitude}&lon=${longitude}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { name?: string | null } | null) => (d?.name ? String(d.name) : null))
        .catch(() => null);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=en&lat=${latitude}&lon=${longitude}`,
      );
      const google = await googleName;
      if (google) {
        setLocation(plain(google));
        setNameBy("google");
      }
      if (res.ok) {
        const data = await res.json();
        // Where they are, for the first-visit translation language
        // (country; in India the state, as an ISO 3166-2 code).
        const detail: PlaceDetail = {
          countryCode: data.address?.country_code,
          stateCode: data.address?.["ISO3166-2-lvl4"],
        };
        window.dispatchEvent(new CustomEvent(PLACE_EVENT, { detail }));
        setRegion(detail);
        // The nearest named area first (Vettrivel Nagar), then wider ones.
        const city =
          data.address?.neighbourhood ||
          data.address?.residential ||
          data.address?.quarter ||
          data.address?.hamlet ||
          data.address?.suburb ||
          data.address?.town ||
          data.address?.city ||
          data.address?.village ||
          data.address?.county;
        if (!google) {
          if (city) setLocation(plain(city));
          setNameBy("osm");
        }
        // Google's name isn't kept (its terms): the next visit asks again and
        // shows OpenStreetMap's meanwhile.
        savePlace({ city: city ? plain(city) : undefined, detail, coords: here, at: Date.now(), v: NAME_V, g: Boolean(google) });
        return true;
      }
      if (google) {
        savePlace({ coords: here, at: Date.now(), v: NAME_V, g: true });
        return true;
      }
    } catch {
      // Keep default location if reverse geocoding fails
    }
    return false;
  }, []);

  // Asked only once the splash is gone, and the next onboarding step (the
  // install guide, then the content browser) waits for the actual answer, so
  // nothing opens while the browser's permission prompt is still on screen.
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#search") {
      finishStage("location");
      return;
    }
    if (!("geolocation" in navigator)) {
      finishStage("location");
      return;
    }
    const saved = readPlace();
    // A save from before prayer times has no coordinates: ask once more.
    if (saved && (saved.denied || (Date.now() - saved.at < PLACE_MAX_AGE && saved.coords))) {
      if (saved.city) setLocation(saved.city);
      if (saved.coords) setCoords(saved.coords);
      if (saved.detail) setRegion(saved.detail);
      finishStage("location");
      if (saved.detail) {
        // After the home screen's listeners are attached.
        const detail = saved.detail;
        const t = setTimeout(() =>
          window.dispatchEvent(new CustomEvent(PLACE_EVENT, { detail })),
        );
        return () => clearTimeout(t);
      }
      return;
    }
    let cancelled = false;
    let status: PermissionStatus | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    const done = () => {
      clearInterval(poll);
      finishStage("location");
    };
    // Allow flips the permission state to "granted" even while the position
    // itself is slow to come. Only "granted" counts: Safari reports a passing
    // "denied" while its own app-level prompt is still up, and a real denial
    // reaches the error callback at once anyway.
    const onChange = () => {
      if (status?.state === "granted") done();
    };
    const ask = (wasAnswered: boolean) => {
      if (cancelled) return;
      if (wasAnswered) done();
      navigator.geolocation.getCurrentPosition(
        (position) => {
          done();
          void applyPosition(position);
        },
        (err) => {
          // Keep default location if permission denied. Without a timeout an
          // error only comes once the prompt has been answered.
          if (err.code === err.PERMISSION_DENIED)
            savePlace({ denied: true, at: Date.now() });
          done();
        },
        // No timeout while the prompt can still be up: Safari counts it
        // against the prompt and would fail before the user answers.
        wasAnswered ? { ...GEO_OPTS, timeout: 10000 } : GEO_OPTS,
      );
    };
    afterSplash()
      .then(() =>
        navigator.permissions
          ?.query({ name: "geolocation" })
          .catch(() => undefined),
      )
      .then((s) => {
        if (cancelled) return;
        status = s;
        status?.addEventListener("change", onChange);
        // Only a confirmed prior grant fetches straight away. "denied",
        // "prompt", or no Permissions API at all (the macOS Home-Screen web app
        // doesn't report geolocation permission reliably — it often reads
        // "denied" or nothing when it is really unset) all go through the sheet,
        // so getCurrentPosition is called from the Allow tap. That user gesture
        // is what Safari and the standalone web app need before they will
        // prompt at all — without it the standalone app never asked and the
        // pill was left showing only the clock.
        if (status?.state === "granted") {
          ask(true);
          return;
        }
        // Came by a deep link: the recitation first — the sheet waits for
        // the next visit (lib/onboarding arrivedByDeepLink).
        if (arrivedByDeepLink()) {
          done();
          return;
        }
        // Not answered yet: first say what it's for (LocationAskSheet).
        askAnswer.current = (allow) => {
          if (!allow) {
            savePlace({ denied: true, at: Date.now() });
            done();
            return;
          }
          // Android Chrome doesn't always fire "change", and once allowed the
          // position can take a long time (no GPS fix indoors), so check the
          // state every second while the prompt may be up.
          if (status)
            poll = setInterval(() => {
              navigator.permissions
                .query({ name: "geolocation" })
                .then((s) => s.state === "granted" && done())
                .catch(() => {});
            }, 1000);
          ask(false);
        };
        setAskOpen(true);
      });
    return () => {
      cancelled = true;
      clearInterval(poll);
      status?.removeEventListener("change", onChange);
    };
  }, [applyPosition]);

  // Moved since the saved place (travel, or a PWA left open): look again on
  // every open and on coming back to the app (at most every 10 min), by
  // itself (owner: the place must follow without a tap). Once allowed only:
  // never where it's denied or was never shared. iOS Safari reports "prompt"
  // again after a reload even though it was allowed, so that counts too (its
  // own prompt may then show). A new name only past ~2 km, to spare
  // Nominatim; the prayer times follow any move.
  const coordsRef = useRef(coords);
  coordsRef.current = coords;
  const placeRef = useRef(location);
  placeRef.current = location;
  const regionRef = useRef(region);
  regionRef.current = region;
  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    let last = 0;
    // Safari forgets the permission between loads, so this can bring up its
    // prompt: never during the first-open steps or the tour (owner,
    // 2026-11-28: the prompt came up over the tour's first card).
    let ready = false;
    const refresh = () => {
      if (!ready || document.querySelector(".huda-tour")) return;
      if (document.visibilityState !== "visible" || Date.now() - last < 10 * 60 * 1000) return;
      const had = coordsRef.current;
      if (!had) return;
      last = Date.now();
      const look = () =>
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            // Moved, or named the old way: name it again.
            const saved = readPlace();
            if (km(had.lat, had.lon, latitude, longitude) > 0.5 || saved?.v !== NAME_V || saved?.g) {
              void applyPosition(position);
              return;
            }
            const here = { lat: latitude, lon: longitude };
            setCoords(here);
            savePlace({ city: placeRef.current || undefined, detail: regionRef.current ?? undefined, coords: here, at: Date.now(), v: NAME_V });
          },
          () => {},
          { ...GEO_OPTS, timeout: 15000, maximumAge: 5 * 60 * 1000 },
        );
      if (!navigator.permissions) {
        look();
        return;
      }
      navigator.permissions
        .query({ name: "geolocation" })
        .then((s) => s.state !== "denied" && look())
        .catch(look);
    };
    // The saved place shows first; this follows, once the first-open steps
    // (location, install guide, tour) are through.
    let t: ReturnType<typeof setTimeout> | undefined;
    const stop = onOnboardingDone(() => {
      ready = true;
      t = setTimeout(refresh, 1500);
    });
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      stop();
      clearTimeout(t);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [applyPosition]);

  // "Update location" in the prayer sheet: a fresh fix (no cached position),
  // renamed whatever the distance. A tap, so it may prompt.
  const [locating, setLocating] = useState<"idle" | "busy" | "done" | "failed" | "unnamed">("idle");
  const locateNow = () => {
    setLocating("busy");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        void applyPosition(position).then((ok) => setLocating(ok ? "done" : "unnamed"));
      },
      () => setLocating("failed"),
      { ...GEO_OPTS, timeout: 15000, maximumAge: 0 },
    );
  };

  // A tap on the time pill while there's no location ("Not now", denied, or
  // the lookup failed): the same sheet, then the browser's prompt. If the
  // browser has it blocked, the sheet comes back saying where to turn it on.
  const allowFromPill = (allow: boolean) => {
    if (!allow) return;
    navigator.geolocation.getCurrentPosition(
      (position) => void applyPosition(position),
      (err) => {
        if (err.code !== err.PERMISSION_DENIED) return;
        setBlocked(true);
        askAnswer.current = allowFromPill;
        setAskOpen(true);
      },
      GEO_OPTS,
    );
  };
  // Sent to Settings by the « turned off » sheet: on coming back, try again
  // without another tap, and close the sheet once the location comes.
  useEffect(() => {
    if (!blocked || !askOpen) return;
    const onShow = () => {
      if (document.visibilityState !== "visible") return;
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setAskOpen(false);
          setBlocked(false);
          askAnswer.current = null;
          void applyPosition(position);
        },
        () => {},
        { ...GEO_OPTS, timeout: 10000 },
      );
    };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("focus", onShow);
    };
  }, [blocked, askOpen, applyPosition]);
  const askFromPill = () => {
    setBlocked(false);
    askAnswer.current = allowFromPill;
    setAskOpen(true);
  };
  const answerAsk = (allow: boolean) => {
    setAskOpen(false);
    const answer = askAnswer.current;
    askAnswer.current = null;
    // Synchronously, inside the tap: Safari only prompts from a user gesture.
    answer?.(allow);
  };
  const askSheet = (
    <LocationAskSheet open={askOpen} blocked={blocked} onAllow={() => answerAsk(true)} onLater={() => answerAsk(false)} />
  );

  // The waqt now (owner's choice: the current prayer, from – to); the clock
  // when there's no location yet, or the sun doesn't rise / set (polar days).
  const method: MethodId = prefs.method ?? regionDefaults(region?.countryCode, region?.stateCode).method;
  const asr: AsrMadhab = prefs.asr ?? regionDefaults(region?.countryCode, region?.stateCode).asr;
  const waqt = useMemo(
    () => (coords && now ? currentWaqt(coords.lat, coords.lon, now, method, asr) : null),
    [coords, now, method, asr],
  );
  // Settings › Prayer times & location: the sheet, or the ask without a place.
  const openTimesRef = useRef<() => void>(() => {});
  openTimesRef.current = () => {
    if (waqt && coords) setSheetOpen(true);
    else if ("geolocation" in navigator) askFromPill();
  };
  useEffect(() => {
    const open = () => openTimesRef.current();
    window.addEventListener(OPEN_PRAYER_TIMES_EVENT, open);
    return () => window.removeEventListener(OPEN_PRAYER_TIMES_EVENT, open);
  }, []);
  if (!mounted) {
    return (
      <div
        className={`pointer-events-auto flex flex-col items-center justify-center shrink-0 rounded-full bg-black/[0.08] px-4 max-[359px]:px-2.5 sm:px-[2rem] py-1.5 sm:py-2 border border-white/15 backdrop-blur-[6px] shadow-md text-center min-w-[70px] sm:min-w-[135px] min-h-11 sm:min-h-12 ${className}`}
      >
        <span className="whitespace-nowrap text-sm sm:text-lg font-extrabold text-white tracking-tight leading-none">
          --:--
        </span>
        {defaultLocation && (
          <span className="text-[11px] sm:text-xs font-medium text-slate-300 tracking-wide mt-0.5 sm:mt-1 leading-none whitespace-nowrap">
            {defaultLocation}
          </span>
        )}
      </div>
    );
  }

  const pill = `pointer-events-auto flex flex-col items-center justify-center shrink-0 rounded-full bg-black/[0.08] px-4 max-[359px]:px-2.5 sm:px-[2rem] py-1.5 sm:py-2 border border-white/15 backdrop-blur-[6px] shadow-lg text-center min-w-[70px] sm:min-w-[135px] min-h-11 sm:min-h-12 ${className}`;

  if (!waqt || !coords) {
    const content = (
      <>
        <span className="whitespace-nowrap text-sm sm:text-lg font-extrabold text-white tracking-tight leading-tight drop-shadow-sm font-sans">
          {timeStr}
        </span>
        {location && (
          <span className="text-[11px] sm:text-xs font-medium text-slate-200/90 tracking-wide leading-tight mt-0.5 whitespace-nowrap">
            {location}
          </span>
        )}
      </>
    );
    // No location: a tap explains and asks (prayer times + the place name).
    if (!coords && "geolocation" in navigator)
      return (
        <>
          <button
            type="button"
            onClick={askFromPill}
            // The app tour doesn't let this be tried: it would ask for the location.
            data-tour-no-try="location"
            aria-label={`${timeStr}${location ? `, ${location}` : ""} — ${t(lang, "use my location for prayer times")}`}
            className={`${pill} cursor-pointer hover:bg-black/20 active:scale-95 transition-all`}
          >
            {content}
          </button>
          {askSheet}
        </>
      );
    return (
      <>
        <div className={pill}>{content}</div>
        {askSheet}
      </>
    );
  }

  const name = t(lang, prayerLabel(waqt.prayer, waqt.start).en);
  // "from" may sit after the time ("5:12 முதல்"): split around {time}.
  const [fromPre, fromPost] = t(lang, "from {time}").split("{time}");
  const range = waqt.upcoming ? (
    <bdi dir={isRtl(lang) ? "rtl" : undefined}>
      {fromPre}
      <bdi dir="ltr"><Clock d={waqt.start} /></bdi>
      {fromPost}
    </bdi>
  ) : (
    <bdi dir="ltr"><TimeRange a={waqt.start} b={waqt.end} /></bdi>
  );
  return (
    <>
      <button
        type="button"
        onClick={() => setSheetOpen(true)}
        aria-label={`${name} ${
          waqt.upcoming
            ? t(lang, "starts at {start}", { start: clock(waqt.start) })
            : t(lang, "{start} to {end}", { start: clock(waqt.start), end: clock(waqt.end) })
        }${location ? `, ${location}` : ""} — ${t(lang, "prayer times")}`}
        className={`${pill.replace("sm:px-[2rem]", "md:px-[2rem]")} cursor-pointer hover:bg-black/20 active:scale-95 transition-all`}
      >
        {/* Below md: the prayer, then its times (the place is in the sheet) —
            on one line "Maghrib 12:59 PM – 12:59 AM" would push the header's
            buttons off the screen (390px, and 640px with their labels).
            md+: prayer + times, then the place. */}
        {/* Other languages' names run wider ("சூரிய உதயம்", "Matahari terbit"):
            a size smaller below sm, and cut short if still too long. */}
        <span dir={isRtl(lang) ? "rtl" : undefined} className="whitespace-nowrap text-sm sm:text-base text-white tracking-tight leading-tight drop-shadow-sm font-sans">
          <bdi
            className={
              lang === "en" ? "font-extrabold" : "font-bold max-sm:inline-block max-sm:max-w-[7.5rem] max-sm:truncate max-sm:align-bottom max-sm:text-xs"
            }
          >
            {name}
          </bdi>
          <span className="max-md:hidden font-semibold text-sand-100/95"> {range}</span>
        </span>
        <span dir={isRtl(lang) ? "rtl" : undefined} className="md:hidden text-[11px] sm:text-xs font-semibold text-sand-100/90 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
          {range}
        </span>
        {location && (
          <span className="max-md:hidden text-xs font-medium text-slate-200/90 tracking-wide leading-tight mt-0.5 whitespace-nowrap">
            {location}
          </span>
        )}
      </button>
      <PrayerTimesSheet
        placeBy={nameBy}
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setLocating("idle");
        }}
        coords={coords}
        place={location}
        now={now ?? new Date()}
        method={method}
        asr={asr}
        prefs={prefs}
        onPrefs={setPrefs}
        current={waqt}
        onLocate={locateNow}
        locating={locating}
      />
    </>
  );
}

// AM / PM only from sm up: on a phone the pill must leave the header's
// buttons room (390px: "Isha 7:07 – 4:49").
const Meridiem = ({ m }: { m: string }) => <span className="max-sm:hidden"> {m}</span>;

function Clock({ d }: { d: Date }) {
  const [t, m] = clock(d).split(" ");
  return (
    <>
      {t}
      <Meridiem m={m} />
    </>
  );
}

/** "3:18 – 5:56 PM" (one AM / PM when both share it), else "7:06 PM – 4:49 AM". */
function TimeRange({ a, b }: { a: Date; b: Date }) {
  const [ta, pa] = clock(a).split(" ");
  const [tb, pb] = clock(b).split(" ");
  return (
    <>
      {ta}
      {pa !== pb && <Meridiem m={pa} />} – {tb}
      <Meridiem m={pb} />
    </>
  );
}
