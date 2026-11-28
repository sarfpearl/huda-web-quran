"use client";

import { useEffect, useRef, useState } from "react";
import { SiteIcon } from "@/components/site/icons";
import { useCopy, useSiteLang } from "@/lib/site/lang";
import { jumpTo, navBottom } from "./stickyTop";

/*
 * "Go to Surah / ayah" for the reading pages: a Juz lists its Surahs, then the
 * chosen Surah's ayah numbers; a Surah page lists its ayah numbers straight
 * away. A number jumps to the ayah at once (no smooth scroll), clear of the
 * nav and the sticky toolbar.
 */

export interface GoSegment {
  surah: number;
  from: number;
  to: number;
  name: string;
  tamil: string;
  ayat: { ayah: number }[];
}

const COPY = {
  en: {
    goTo: "Go to Surah",
    goToAyah: "Go to ayah",
    goToHint: "Surah",
    ayahHint: "Ayah",
    pickSurah: "Pick a Surah",
    pickAyah: "Pick an ayah",
    allSurahs: "All Surahs",
    ayahN: (r: string) => `Go to ayah ${r}`,
  },
  ta: {
    goTo: "சூராவுக்குச் செல்",
    goToAyah: "ஆயத்துக்குச் செல்",
    goToHint: "சூரா",
    ayahHint: "ஆயத்",
    pickSurah: "சூராவைத் தேர்ந்தெடுங்கள்",
    pickAyah: "ஆயத்தைத் தேர்ந்தெடுங்கள்",
    allSurahs: "எல்லா சூராக்களும்",
    ayahN: (r: string) => `ஆயத் ${r}-க்குச் செல்`,
  },
};

/** Jump to the element with this id, clear of the stuck nav and the sticky `bar`; again after
 *  the page fonts and the lazy Arabic around it swap in (they can shift it), unless the visitor scrolls. */
function jumpSettled(id: string, bar: React.RefObject<HTMLElement | null>) {
  const extra = () => bar.current?.offsetHeight ?? 0;
  const go = () => {
    const el = document.getElementById(id);
    if (el) jumpTo(el, extra());
  };
  go();
  let moved = false;
  const stop = () => (moved = true);
  window.addEventListener("wheel", stop, { once: true, passive: true });
  window.addEventListener("touchstart", stop, { once: true, passive: true });
  window.addEventListener("keydown", stop, { once: true });
  // For a few seconds, keep it in place: the reading mode swapping in, the Arabic fonts and the
  // lazy ayat above it arriving (or the browser's own #jump) move it after the first jump.
  // Kept up for 4 s after the ayah is last found (the reading mode's pages can swap it out
  // while they load), 12 s at most.
  const hard = performance.now() + 12000;
  let until = performance.now() + 4000;
  const check = () => {
    const now = performance.now();
    if (moved || now > until || now > hard) return;
    const el = document.getElementById(id);
    if (el) {
      const want = navBottom() + extra() + 12;
      if (Math.abs(el.getBoundingClientRect().top - want) > 24) {
        go();
        until = Math.max(until, now + 1500);
      }
    } else until = Math.max(until, now + 1500);
    window.setTimeout(check, 120);
  };
  window.setTimeout(check, 120);
}

/** Jump to the element `idOf(surah, ayah)`. */
export function useJumpToAyah(idOf: (surah: number, ayah: number) => string, bar: React.RefObject<HTMLElement | null>) {
  return (surah: number, ayah: number) => jumpSettled(idOf(surah, ayah), bar);
}

/** A link straight to an ayah (/surah/9/read#ayah-92, owner 2026-11-26): land on it, under the sticky bars. */
export function useHashLanding(bar: React.RefObject<HTMLElement | null>, ready: unknown = true) {
  useEffect(() => {
    let t = 0;
    const land = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!/^ayah-\d+(-\d+)?$/.test(id)) return;
      // The reading mode's pages load after the page itself: wait for the ayah (up to 10 s).
      const until = performance.now() + 10000;
      const find = () => {
        if (document.getElementById(id)) jumpSettled(id, bar);
        else if (performance.now() < until) t = window.setTimeout(find, 150);
      };
      find();
    };
    // After the browser's own jump (which leaves the ayah under the nav).
    t = window.setTimeout(land, 60);
    window.addEventListener("hashchange", land);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("hashchange", land);
    };
  }, [bar, ready]);
}

/** "Go to Surah": the Juz' Surahs, then that Surah's ayah numbers; a number jumps straight to the ayah. */
/** The pick itself: a Juz' Surahs, then that Surah's ayah numbers (a Surah page: the numbers straight away). */
export function GoToList({ segments, onGo, grid = "grid-cols-6", className = "", inset = false }: { segments: GoSegment[]; onGo: (surah: number, ayah: number) => void; grid?: string; className?: string; inset?: boolean }) {
  // `inset`: in the settings sheet, lined up with its 16px side margins, no inner border.
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const ta = lang === "ta";
  const single = segments.length === 1;
  const [surah, setSurah] = useState<number | null>(single ? segments[0].surah : null);
  const seg = segments.find((x) => x.surah === surah) ?? null;
  const nameOf = (s: GoSegment) => (ta ? s.tamil : s.name);
  return (
    <div className={`flex min-h-0 flex-col ${ta ? "font-site-tamil" : ""} ${className}`}>
      {seg ? (
        <>
          <div className={`flex items-center gap-2 ${inset ? "px-4 pb-1" : "border-b border-sand-100 px-2 py-2"}`}>
            {!single && (
              <button type="button" onClick={() => setSurah(null)} aria-label={t.allSurahs} data-tip={t.allSurahs} className="grid h-10 w-10 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent text-primary-700 hover:bg-[#eef6f1]">
                <SiteIcon name="chevronLeft" size={18} />
              </button>
            )}
            <span className={`min-w-0 flex-1 truncate font-semibold ${single && !inset ? "px-2" : ""}`}>
              {seg.surah}. {nameOf(seg)}
            </span>
            <span className="flex-none pr-2 text-xs text-[#5a625e] max-sm:hidden">{t.pickAyah}</span>
          </div>
          <div className={`grid ${grid} gap-1.5 overflow-y-auto ${inset ? "px-4 py-2" : "p-3"}`}>
            {seg.ayat.map((a) => (
              <button
                key={a.ayah}
                type="button"
                aria-label={t.ayahN(`${seg.surah}:${a.ayah}`)}
                onClick={() => onGo(seg.surah, a.ayah)}
                className="h-10 cursor-pointer rounded-lg border border-sand-200 bg-sand-50 font-[inherit] text-[13px] font-semibold text-primary-700 hover:border-[#aed7c1] hover:bg-[#eef6f1]"
              >
                {a.ayah}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          {!inset && <p className="m-0 border-b border-sand-100 px-4 py-3 text-xs text-[#5a625e]">{t.pickSurah}</p>}
          <ul className={`m-0 list-none overflow-y-auto ${inset ? "px-1 pb-1" : "p-2"}`}>
            {segments.map((x) => (
              <li key={x.surah}>
                <button type="button" onClick={() => setSurah(x.surah)} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-0 bg-transparent px-3 text-left font-[inherit] text-sm text-primary-900 hover:bg-[#eef6f1]">
                  <span className="font-medium">
                    {x.surah}. {nameOf(x)}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-[#5a625e]">
                    {x.from}–{x.to}
                    <SiteIcon name="chevronRight" size={14} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The toolbar's "Go to" button and its dropdown. */
export function GoToAyah({ segments, onGo, className = "" }: { segments: GoSegment[]; onGo: (surah: number, ayah: number) => void; className?: string }) {
  const t = useCopy(COPY);
  const { lang } = useSiteLang();
  const font = lang === "ta" ? "font-site-tamil" : "";
  const single = segments.length === 1;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className={`flex flex-none items-center gap-2.5 ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={single ? t.goToAyah : t.goTo}
        data-tip={single ? t.goToAyah : t.goTo}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-sand-300 bg-sand-50 pl-3 pr-3 font-[inherit] text-sm font-medium text-primary-900 ${font}`}
      >
        {/* An icon in place of the words "Go to ayah" (they stay as its name and tooltip). */}
        <SiteIcon name="grid" size={17} className="flex-none text-primary-700" />
        {/* Tablets: icon only, so the toolbar stays one row. */}
        <span className="max-[899px]:sr-only">{single ? t.ayahHint : t.goToHint}</span>
        <SiteIcon name="chevronDown" size={16} />
      </button>
      {open && (
        <div role="dialog" aria-label={single ? t.goToAyah : t.goTo} className="absolute right-4 top-[calc(100%+8px)] z-50 flex max-h-[min(70vh,520px)] w-[min(380px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white text-primary-900 shadow-[0_18px_40px_rgba(8,27,22,.24)] sm:right-6 lg:right-8">
          <GoToList
            segments={segments}
            onGo={(s, a) => {
              setOpen(false);
              onGo(s, a);
            }}
          />
        </div>
      )}
    </div>
  );
}

/** Its heading, for the phone settings sheet. */
export function useGoToTitle(segments: GoSegment[]) {
  const t = useCopy(COPY);
  return segments.length === 1 ? t.goToAyah : t.goTo;
}
