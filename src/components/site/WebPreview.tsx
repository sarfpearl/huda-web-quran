"use client";

import { SceneVideo } from "@/components/site/SceneVideo";
import { useCallback, useEffect, useRef, useState } from "react";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { SiteIcon } from "@/components/site/icons";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { resolveSurahClip } from "@/components/home/SurahCinematicBackground";
import { useAyahMeaning } from "@/lib/site/meaningLang";
import { useRecitation } from "@/components/site/useRecitation";
import { MeaningLine } from "@/components/site/MeaningLine";
import { ReadEmphasis, READ_DOWN, READ_UP } from "@/components/site/ReadEmphasis";

/*
 * The "HuDa Web Quran" card's preview on /home: Ar-Rahman 55:1–3 recited by
 * Yasser Ad-Dosari (owner 2026-11-23; Sudais moved to reading mode) over the app's own moving background, one short ayah
 * after another, each followed by its meaning read aloud (owner 2026-11-23:
 * three small ayahs, so the ayah → meaning → next ayah flow is felt).
 * Play/sound behaviour: see useRecitation.
 */

type Seq = { ayah: number; text: string; src: string; starts: [number, number][] };
/** Word starts by forced alignment on each cut clip. */
const SEQ: Seq[] = [
  { ayah: 1, text: "ٱلرَّحْمَٰنُ", src: "/home/audio/prev-55-1.mp3", starts: [[0.28, 0]] },
  { ayah: 2, text: "عَلَّمَ ٱلْقُرْءَانَ", src: "/home/audio/prev-55-2.mp3", starts: [[0.04, 0], [0.78, 1]] },
  { ayah: 3, text: "خَلَقَ ٱلْإِنسَٰنَ", src: "/home/audio/prev-55-3.mp3", starts: [[0.1, 0], [0.62, 1]] },
];
/** The app's moving background for Ar-Rahman's opening (same resolver as the player). */
const CLIP = resolveSurahClip(55, 1);
/** The clip's first frame (owner liked it better than the Surah artwork), shown
 *  until the video plays so the switch is seamless. */
const POSTER = "/home/preview-55-13.webp";

export interface WebPreviewCopy {
  open: string;
  now: string;
  surah: string;
  meaning: string;
  soundOn: string;
  soundOff: string;
  play: string;
  pause: string;
}

export function WebPreview({ t, lang = "en", className = "" }: { t: WebPreviewCopy; lang?: "en" | "ta"; className?: string }) {
  const [idx, setIdx] = useState(0);
  const [rest, setRest] = useState(false);
  const [ctl, setCtl] = useState<Ctl | null>(null);
  const live = Boolean(ctl?.playing);
  // Hold "playing" over the short gap between two ayahs (no blink), not after the last.
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (live) return void setPlaying(true);
    if (rest && idx === 0) return void setPlaying(false);
    const tm = window.setTimeout(() => setPlaying(false), 450);
    return () => window.clearTimeout(tm);
  }, [live, rest, idx]);
  const sound = Boolean(ctl?.sound);
  const pos = (idx + (ctl?.pos ?? 0)) / SEQ.length;
  const next = useCallback(() => {
    setIdx((i) => {
      const last = i === SEQ.length - 1;
      setRest(last);
      return last ? 0 : i + 1;
    });
  }, []);
  const toggleSound = () => ctl?.toggleSound();
  const togglePlay = () => ctl?.togglePlay();
  const vid = useRef<HTMLVideoElement>(null);

  // The scene moves only while the ayah or its meaning is being heard; when
  // both are done it rests on its frame (owner 2026-11-23). A short grace
  // covers the hand-over from the recitation to the meaning.
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (playing) {
      v.defaultMuted = true;
      v.muted = true;
      v.setAttribute("muted", "");
      v.play().catch(() => {});
      return;
    }
    const t = window.setTimeout(() => v.pause(), 400);
    return () => window.clearTimeout(t);
  }, [playing]);

  return (
    <div
      className={`webprev relative flex aspect-[4/5] min-h-min flex-col justify-end overflow-hidden rounded-[20px] bg-[#081b16] text-white shadow-[0_24px_50px_rgba(0,0,0,.35)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="wp-img absolute inset-0 h-full w-full object-cover" src={POSTER} alt="" loading="lazy" />
      {CLIP && (
        <SceneVideo
          ref={vid}
          src={CLIP}
          poster={POSTER}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {/* The app's own dim over its cinematic clips: an even 64% black (owner 2026-11-23). */}
      <span aria-hidden="true" className="absolute inset-0 bg-black opacity-[.64]" />
      {/* The whole picture opens HuDa Web; the buttons sit above this link. A full page load into the app, on purpose. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/app" aria-label={t.open} className="absolute inset-0 z-[1]" />

      {/* "Now reciting" only while the ayah or its meaning is actually playing. */}
      <span
        aria-hidden={!playing}
        className={`pointer-events-none absolute left-3.5 top-3.5 z-[2] inline-flex items-center gap-2 rounded-full border border-white/[.14] bg-[rgba(8,27,22,.55)] px-3 py-1.5 text-[12px] font-semibold backdrop-blur-md transition-opacity duration-300 ${playing ? "opacity-100" : "opacity-0"}`}
      >
        <span aria-hidden="true" className={`wp-eq inline-flex h-3.5 items-end ${playing ? "" : "off"}`}>
          <i />
          <i />
          <i />
          <i />
        </span>
        {t.now}
      </span>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={sound}
        aria-label={sound ? t.soundOff : t.soundOn}
        data-tip={sound ? t.soundOff : t.soundOn} data-tip-align="end"
        className="absolute right-3.5 top-3.5 z-[2] inline-grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-white/[.14] bg-[rgba(8,27,22,.55)] p-0 text-white backdrop-blur-md hover:bg-[rgba(8,27,22,.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400"
      >
        {sound ? <VolumeIcon width={20} height={20} /> : <MuteIcon width={20} height={20} />}
      </button>

      {/* In the flow, so a longer ayah makes the card taller instead of running under the badge. */}
      <div className="pointer-events-none relative z-[2] flex flex-col gap-2.5 px-5 pb-[18px] pt-14">
        {/* Every ayah laid out in the same spot, faded in on its turn: nothing reloads between ayahs. */}
        <div className="grid">
          {SEQ.map((q, i) => (
            <PreviewAyah key={q.ayah} q={q} siteMeaning={i === 0 ? t.meaning : ""} active={i === idx} initialDone={i === 0 && rest} onDone={next} onCtl={setCtl} />
          ))}
        </div>
        <div className="mt-1.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? t.pause : t.play}
            className="pointer-events-auto inline-grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-full border-0 bg-[#d9b871] p-0 text-[#0f2e25] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <SiteIcon name={playing ? "pause" : "play"} size={18} />
          </button>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex justify-between text-[11.5px] text-[#d8cdb8]">
              <span>{t.surah.replace(/:\d+$/, ":" + SEQ[idx].ayah)}</span>
              <span>{lang === "ta" ? "அத்-தோஸரி" : "Ad-Dosari"}</span>
            </span>
            <span className="h-1 overflow-hidden rounded bg-white/[.18]">
              <span className="block h-full rounded bg-[#d9b871]" style={{ width: `${Math.max(0, Math.min(1, pos)) * 100}%` }} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}

type Ctl = { playing: boolean; pos: number; sound: boolean; toggleSound: () => void; togglePlay: () => void };

function PreviewAyah({ q, siteMeaning, active, initialDone, onDone, onCtl }: { q: Seq; siteMeaning: string; active: boolean; initialDone: boolean; onDone: () => void; onCtl: (c: Ctl) => void }) {
  const m = useAyahMeaning(55, q.ayah, siteMeaning);
  const r = useRecitation(
    q.starts,
    m.spoken ? { surah: 55, ayah: q.ayah, lang: m.spoken, voice: "lora" } : undefined, // female meaning voice (owner 2026-11-23)
    "both",
    { active, initialDone, onDone: active ? onDone : undefined },
  );
  const fns = useRef({ s: r.toggleSound, p: r.togglePlay });
  fns.current = { s: r.toggleSound, p: r.togglePlay };
  useEffect(() => {
    if (active) onCtl({ playing: r.playing, pos: r.pos, sound: r.sound, toggleSound: () => fns.current.s(), togglePlay: () => fns.current.p() });
  }, [active, r.playing, r.pos, r.sound, onCtl]);
  return (
    <div ref={r.box} aria-hidden={!active} className="flex flex-col gap-2.5" style={{ gridArea: "1 / 1", opacity: active ? 1 : 0, transition: active ? "opacity .45s ease" : "none" /* out at once: the two never overlap */ }}>
      <audio src={q.src} {...r.audioProps} />
      {r.meaningSrc && <audio src={r.meaningSrc} {...r.meaningProps} />}
      {/* The app's Tajweed colour glyphs, the recited word in gold. */}
      <ReadEmphasis k={r.phase === "meaning" && r.playing ? READ_DOWN : 1}><GlyphAyah surah={55} ayah={q.ayah} text={q.text} active={r.word} className="m-0 text-center text-[clamp(34px,5.2cqi,47px)] leading-[1.9]" /></ReadEmphasis>
      <ReadEmphasis k={r.phase === "meaning" && r.playing ? READ_UP : 1}><MeaningLine words={r.mwords} active={r.mword} fallback={m.text} lang={m.lang} dir={m.dir} font={m.font} className="m-0 text-center text-[14px] leading-normal text-white [text-shadow:0_1px_3px_rgba(0,0,0,.8)]" /></ReadEmphasis>
    </div>
  );
}
