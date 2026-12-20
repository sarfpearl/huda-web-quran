"use client";

import { SceneVideo } from "@/components/site/SceneVideo";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { resolveSurahClip } from "@/components/home/SurahCinematicBackground";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { SiteIcon } from "@/components/site/icons";
import { SOUND_COPY } from "@/components/site/AyahDemo";
import { MushafReader, type MushafActive, type MushafRange } from "@/components/site/quran/MushafReader";
import { useRecitation, type WordStart } from "@/components/site/useRecitation";

/*
 * The reading-mode demo on /features/reading-mode, drawn the way HuDa's own
 * reading mode looks (owner 2026-11-23): the Surah's own moving scene behind
 * it under the app's even 64% black, the app's Surah banner, and the Mushaf
 * page in the chosen script with Tajweed colours.
 *
 * Reading mode has two kinds (owner 2026-11-23), both shown here behind one
 * switch:
 * - "Read by yourself": no highlight, scroll at your own pace.
 * - "With recitation": the page is recited, the word being recited turns
 *   gold and the page keeps it in view, as in the app.
 */

/** One recited word on the page: [seconds into the clip, surah, ayah, word index]. */
export type PageWordTime = [number, number, number, number];

export type ReadingMode = "self" | "follow";

const COPY = {
  en: { self: "Read by yourself", follow: "With recitation", label: "Reading mode" },
  ta: { self: "நீங்களே வாசிக்க", follow: "ஓதலுடன்", label: "வாசிப்பு முறை" },
};

export function ReadingDemo({
  ranges,
  lang,
  recitation,
  children,
}: {
  ranges: MushafRange[];
  lang: "en" | "ta";
  /** The page recited as one clip, every word's start measured on it. */
  recitation: { src: string; times: PageWordTime[] };
  /** Under the page (the caption); a function gets the current mode. */
  children?: ReactNode | ((mode: ReadingMode) => ReactNode);
}) {
  const surah = ranges[0].surah;
  const clip = useMemo(() => resolveSurahClip(surah, 1), [surah]);
  const box = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  const [mode, setMode] = useState<ReadingMode>("self");
  const t = COPY[lang];
  const copy = SOUND_COPY[lang];

  // The recitation as a flat list of words for the player; each back to its place on the page.
  const starts = useMemo<WordStart[]>(() => recitation.times.map(([sec], i) => [sec, i]), [recitation.times]);
  const r = useRecitation(starts, undefined, "ayah", { active: mode === "follow", initialDone: false });
  const at = mode === "follow" && r.word >= 0 ? recitation.times[r.word] : null;
  const active: MushafActive = at ? { surah: at[1], ayah: at[2], word: at[3] } : null;

  // The scene moves while the card is on screen, and rests when it is not.
  useEffect(() => {
    const el = box.current;
    const v = vid.current;
    if (!el || !v || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        v.muted = true;
        v.play().catch(() => {});
      } else v.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Following the recitation: keep the gold word in view inside the card
  // (the card scrolls, never the page around it).
  const activeKey = active ? `${active.surah}:${active.ayah}:${active.word}` : "";
  useEffect(() => {
    const sc = scroller.current;
    const w = sc?.querySelector<HTMLElement>('[data-on="1"]');
    if (!sc || !w) return;
    const top = w.getBoundingClientRect().top - sc.getBoundingClientRect().top;
    if (top < sc.clientHeight * 0.25 || top > sc.clientHeight * 0.62) {
      sc.scrollTo({ top: sc.scrollTop + top - sc.clientHeight * 0.38, behavior: "smooth" });
    }
  }, [activeKey]);

  // Back to reading by yourself: from the top again.
  useEffect(() => {
    if (mode === "self") scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [mode]);

  const pill = (on: boolean) =>
    `rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${on ? "bg-[#d9b871] text-[#0f2e25]" : "text-[#f5f1e8] hover:bg-white/10"}`;

  return (
    <div ref={box} style={{ position: "relative" }}>
      <div ref={r.box} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />
      <audio src={recitation.src} {...r.audioProps} />
      {clip && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: shown ? 1 : 0, transition: "opacity .6s ease", pointerEvents: "none" }}>
          <SceneVideo ref={vid} src={clip} muted loop playsInline preload="metadata" onPlaying={() => setShown(true)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          <span style={{ position: "absolute", inset: 0, background: "#000", opacity: 0.64 }} />
        </div>
      )}

      {/* The two kinds of reading mode. */}
      <div style={{ position: "relative", display: "flex", justifyContent: "center", padding: "14px 12px 4px", zIndex: 2 }}>
        <div role="radiogroup" aria-label={t.label} className="inline-flex gap-1 rounded-full border border-white/15 bg-[rgba(8,27,22,.6)] p-1 backdrop-blur-md">
          {(["self", "follow"] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={pill(mode === m)}>
              {t[m]}
            </button>
          ))}
        </div>
      </div>

      {/* The page scrolls inside the card, as in the app's reading view (fading at the edges). */}
      <div
        ref={scroller}
        className="no-scrollbar"
        style={{
          position: "relative",
          height: "clamp(400px, 58vh, 560px)",
          overflowY: "auto",
          overscrollBehavior: "contain",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 2rem, #000 calc(100% - 2.5rem), transparent)",
          maskImage: "linear-gradient(to bottom, transparent, #000 2rem, #000 calc(100% - 2.5rem), transparent)",
          paddingTop: 4,
        }}
      >
        <MushafReader bare ranges={ranges} scene="" idOf={(s, a) => `rm-${s}-${a}`} names={{}} active={active} />
      </div>
      <div style={{ position: "relative", minHeight: 58 }}>{typeof children === "function" ? children(mode) : children}</div>

      {/* With recitation: play / pause and the speaker, bottom right, as on every player. */}
      {mode === "follow" && (
        <>
          <button
            type="button"
            onClick={() => (!r.playing && !r.sound ? r.toggleSound() : r.togglePlay())}
            aria-label={r.playing ? copy.pause : copy.play}
            data-tip={r.playing ? copy.pause : copy.play}
            data-tip-pos="above"
            data-tip-align="end"
            style={{ position: "absolute", bottom: 12, right: 64, zIndex: 3, display: "inline-grid", placeItems: "center", width: 42, height: 42, borderRadius: "50%", border: 0, background: "#d9b871", color: "#0f2e25", padding: 0, cursor: "pointer" }}
          >
            <SiteIcon name={r.playing ? "pause" : "play"} size={17} />
          </button>
          <button
            type="button"
            onClick={r.toggleSound}
            aria-pressed={r.sound}
            aria-label={r.sound ? copy.off : copy.on}
            data-tip={r.sound ? copy.off : copy.on}
            data-tip-pos="above"
            data-tip-align="end"
            style={{ position: "absolute", bottom: 12, right: 14, zIndex: 3, display: "inline-grid", placeItems: "center", width: 42, height: 42, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", background: "rgba(8,27,22,.55)", color: "#fff", padding: 0, cursor: "pointer", backdropFilter: "blur(8px)" }}
          >
            {r.sound ? <VolumeIcon width={19} height={19} /> : <MuteIcon width={19} height={19} />}
          </button>
        </>
      )}
    </div>
  );
}
