"use client";

import { SceneVideo } from "@/components/site/SceneVideo";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MuteIcon, VolumeIcon } from "@/components/ui/Icon";
import { SiteIcon } from "@/components/site/icons";
import { useAyahMeaning } from "@/lib/site/meaningLang";
import { GlyphAyah } from "@/components/site/GlyphAyah";
import { MeaningLine } from "@/components/site/MeaningLine";
import { ReadEmphasis, READ_DOWN, READ_UP } from "@/components/site/ReadEmphasis";
import { resolveSurahClip } from "@/components/home/SurahCinematicBackground";
import { useRecitation, type ReadMode, type WordStart } from "@/components/site/useRecitation";
import type { MeaningVoice } from "@/lib/data/meaningAudio";

/*
 * One recited ayah inside a dark card on any site page (owner 2026-11-23:
 * "wherever Arabic sits above its translation, read both, with the mic icon").
 *
 * - The Arabic is the app's Uthmani Tajweed glyphs; each word turns gold as the
 *   reciter says it (word starts measured on the clip by forced alignment).
 * - Then the meaning is read in the site language, its words lit as spoken.
 * - Plays ONCE when scrolled into view, silent unless the visitor turned the
 *   sound on (the speaker, bottom right; off on every visit).
 * - The app's moving scene for that ayah plays behind it while it is heard and
 *   rests on its frame afterwards.
 *
 * Render it as a direct child of a `position:relative; overflow:hidden` card:
 * the scene and the speaker are absolutely placed in that card.
 */

export const SOUND_COPY = {
  en: { on: "Turn sound on", off: "Turn sound off", play: "Play the ayah", pause: "Pause" },
  ta: { on: "ஒலியை இயக்கு", off: "ஒலியை நிறுத்து", play: "ஆயத்தை ஓது", pause: "இடைநிறுத்து" },
};

/** One more ayah to recite after the first, in order (same Surah). */
export interface DemoAyah {
  ayah: number;
  text: string;
  src: string;
  starts: WordStart[];
  /** Site copy of its meaning (may be empty: the spoken words fill it). */
  meaning?: string;
  /** Another Surah's words (the Bismillah before a Surah: Surah 1, ayah 1). */
  surah?: number;
  /** Drawn without its ayah number (the Bismillah opening a Surah is not one of its ayahs). */
  bare?: boolean;
}

type Now = {
  phase: "ayah" | "meaning";
  playing: boolean;
  spoken: boolean;
  ayah: number;
  index: number;
  count: number;
  /** For players that draw their own controls (controls="none"). */
  sound: boolean;
  togglePlay: () => void;
  toggleSound: () => void;
};

interface DemoProps {
  surah: number;
  ayah: number;
  /** Plain Uthmani text (accessible label / fallback; QPC text is used for drawing). */
  text: string;
  /** The cut recitation clip. */
  src: string;
  starts: WordStart[];
  lang: "en" | "ta";
  voice?: MeaningVoice;
  /** Site copy of the meaning, shown until the spoken meaning's words load. */
  meaning: string;
  glyphClassName?: string;
  meaningClassName?: string;
  meaningStyle?: CSSProperties;
  /** The content column (Arabic, meaning, children). */
  style?: CSSProperties;
  className?: string;
  /** Legends, the reference line … under the meaning; a function gets what is being heard now. */
  children?: ReactNode | ((now: Now) => ReactNode);
  /** What is read aloud (the meaning-audio page's live switch). */
  mode?: ReadMode;
  /** Anything above the Arabic (an eyebrow line). */
  head?: ReactNode;
  /**
   * Further ayahs heard one after another, each with its meaning, the way the
   * player moves through a Surah (owner 2026-11-23: "show 2 or 3 ayahs so it
   * is clear how it flows"). After the last one it rests on the first.
   */
  more?: DemoAyah[];
  /** "none": no play / sound buttons in the corner; the children draw them (from `now`). */
  controls?: "corner" | "none";
  /** Whose moving scene plays behind (default: the first ayah's): the Surah after a Bismillah. */
  scene?: [number, number];
  /** The first ayah drawn without its number (a Bismillah). */
  bare?: boolean;
  /**
   * A still picture under the moving scene, for a card with no picture of its
   * own: the stage is never left black while the clip loads, or where it cannot
   * play (owner 2026-11-25, the HuDa Web hero).
   */
  poster?: string;
  /** Extra style for the poster (crop a picture whose bottom edge reads as a band). */
  posterStyle?: CSSProperties;
}

/** The scene behind: the poster at once (when given), the moving clip over it once it plays. */
function Scene({ clip, poster, posterStyle, vid, shown, onShown }: { clip: string | null; poster?: string; posterStyle?: CSSProperties; vid: React.RefObject<HTMLVideoElement | null>; shown: boolean; onShown: () => void }) {
  if (!clip && !poster) return null;
  return (
    <div aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: shown || poster ? 1 : 0, transition: "opacity .6s ease", pointerEvents: "none" }}>
      {poster && <img src={poster} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...posterStyle }} />}
      {clip && (
        <SceneVideo
          ref={vid}
          src={clip}
          muted
          loop
          playsInline
          preload="metadata"
          // No poster attribute: Safari letterboxes it (ignores object-fit), leaving
          // bands top and bottom; the <img> under the clip covers the wait instead.
          onPlaying={onShown}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: shown ? 1 : 0, transition: "opacity .6s ease" }}
        />
      )}
      {/* The app's own dim over its cinematic clips: an even 64% black (owner 2026-11-23). */}
      <span style={{ position: "absolute", inset: 0, background: "#000", opacity: 0.64 }} />
    </div>
  );
}

export function AyahDemo(props: DemoProps) {
  if (props.more?.length) return <SequenceDemo {...props} />;
  return <SingleDemo {...props} />;
}

function SingleDemo(props: DemoProps) {
  const { surah, ayah, more } = props;
  const list = useMemo(
    () => [{ ayah, text: props.text, src: props.src, starts: props.starts, meaning: props.meaning }, ...(more ?? [])],
    [ayah, props.text, props.src, props.starts, props.meaning, more],
  );
  const [idx, setIdx] = useState(0);
  /** Wrapped round after the last ayah: wait for play. */
  const [rest, setRest] = useState(false);
  const [playing, setPlaying] = useState(false);
  const clip = useMemo(() => resolveSurahClip(surah, ayah), [surah, ayah]);
  const vid = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);

  // The scene moves only while an ayah or its meaning is heard.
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

  const next = () => {
    if (list.length < 2) return;
    const last = idx === list.length - 1;
    setRest(last);
    setIdx(last ? 0 : idx + 1);
  };
  const cur = list[idx];

  return (
    <>
      <Scene clip={clip} poster={props.poster} posterStyle={props.posterStyle} vid={vid} shown={shown} onShown={() => setShown(true)} />
      <OneAyah
        key={idx}
        {...props}
        ayah={cur.ayah}
        text={cur.text}
        src={cur.src}
        starts={cur.starts}
        meaning={cur.meaning ?? ""}
        index={idx}
        count={list.length}
        initialDone={idx === 0 && rest}
        onDone={next}
        onPlaying={setPlaying}
      />
    </>
  );
}

function OneAyah({
  surah,
  ayah,
  text,
  src,
  starts,
  lang,
  voice = "cruz",
  meaning,
  glyphClassName,
  meaningClassName,
  meaningStyle,
  style,
  className,
  children,
  head,
  mode = "both",
  index,
  count,
  initialDone,
  onDone,
  onPlaying,
}: DemoProps & { index: number; count: number; initialDone: boolean; onDone: () => void; onPlaying: (p: boolean) => void }) {
  // The meaning follows the visitor's meaning language (header); read aloud
  // only where the app has a spoken meaning for it.
  const m = useAyahMeaning(surah, ayah, meaning);
  const spec = useMemo(() => (m.spoken ? { surah, ayah, lang: m.spoken, voice } : undefined), [surah, ayah, m.spoken, voice]);
  const { box, audioProps, meaningProps, meaningSrc, mwords, mword, word, sound, toggleSound, togglePlay, playing, phase } = useRecitation(starts, spec, mode, { onDone, initialDone });
  const copy = SOUND_COPY[lang];

  useEffect(() => onPlaying(playing), [playing, onPlaying]);

  return (
    <>
      {/* Play / pause and the speaker, bottom right (owner 2026-11-23).
          Playing with the sound off turns it on: pressing play means "let me hear it". */}
      <button
        type="button"
        onClick={() => (!playing && !sound ? toggleSound() : togglePlay())}
        aria-label={playing ? copy.pause : copy.play}
        data-tip={playing ? copy.pause : copy.play} data-tip-align="end" data-tip-pos="above"
        style={{ position: "absolute", bottom: 14, right: 66, zIndex: 3, display: "inline-grid", placeItems: "center", width: 44, height: 44, borderRadius: "50%", border: 0, background: "#d9b871", color: "#0f2e25", padding: 0, cursor: "pointer" }}
      >
        <SiteIcon name={playing ? "pause" : "play"} size={18} />
      </button>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={sound}
        aria-label={sound ? copy.off : copy.on}
        data-tip={sound ? copy.off : copy.on} data-tip-align="end" data-tip-pos="above"
        style={{ position: "absolute", bottom: 14, right: 14, zIndex: 3, display: "inline-grid", placeItems: "center", width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", background: "rgba(8,27,22,.55)", color: "#fff", padding: 0, cursor: "pointer", backdropFilter: "blur(8px)" }}
      >
        {sound ? <VolumeIcon width={20} height={20} /> : <MuteIcon width={20} height={20} />}
      </button>
      <div ref={box} className={className} style={{ position: "relative", ...style }}>
        <audio src={src} {...audioProps} />
        {meaningSrc && <audio src={meaningSrc} {...meaningProps} />}
        {head}
        {count > 1 ? (
          <div className="ayah-in" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%" }}>
            <ReadEmphasis k={phase === "meaning" && playing ? READ_DOWN : 1}><GlyphAyah surah={surah} ayah={ayah} text={text} active={word} className={glyphClassName} /></ReadEmphasis>
            <ReadEmphasis k={phase === "meaning" && playing ? READ_UP : 1}><MeaningLine words={mwords} active={mword} fallback={m.text} lang={m.lang} dir={m.dir} font={m.font} className={meaningClassName} style={meaningStyle} /></ReadEmphasis>
          </div>
        ) : (
          <>
            <ReadEmphasis k={phase === "meaning" && playing ? READ_DOWN : 1}><GlyphAyah surah={surah} ayah={ayah} text={text} active={word} className={glyphClassName} /></ReadEmphasis>
            <ReadEmphasis k={phase === "meaning" && playing ? READ_UP : 1}><MeaningLine words={mwords} active={mword} fallback={m.text} lang={m.lang} dir={m.dir} font={m.font} className={meaningClassName} style={meaningStyle} /></ReadEmphasis>
          </>
        )}
        {count > 1 && (
          <style>{"@keyframes ayahIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}.ayah-in{animation:ayahIn .5s ease both}@media (prefers-reduced-motion:reduce){.ayah-in{animation:none}}"}</style>
        )}
        {typeof children === "function" ? children({ phase, playing, spoken: Boolean(m.spoken), ayah, index, count, sound, togglePlay, toggleSound: toggleSound }) : children}
        {/* Room for the play and speaker buttons at the bottom right. */}
        <div aria-hidden="true" style={{ height: 48, flex: "none" }} />
      </div>
    </>
  );
}

type Ctl = { playing: boolean; sound: boolean; phase: "ayah" | "meaning"; spoken: boolean; ayah: number; toggleSound: () => void; togglePlay: () => void };

/*
 * Several ayahs one after another. Every ayah is laid out from the start in
 * the same spot and only faded in when its turn comes, so nothing reloads or
 * jumps between ayahs (owner 2026-11-23: "no flicker from one ayah to the next").
 */
function SequenceDemo(props: DemoProps) {
  const { surah, ayah, more, lang, style, className, children, head, controls = "corner", scene } = props;
  const list = useMemo(
    () => [{ ayah, text: props.text, src: props.src, starts: props.starts, meaning: props.meaning, bare: props.bare } as DemoAyah, ...(more ?? [])],
    [ayah, props.text, props.src, props.starts, props.meaning, more],
  );
  const [idx, setIdx] = useState(0);
  const [rest, setRest] = useState(false);
  const [ctl, setCtl] = useState<Ctl | null>(null);
  const clip = useMemo(() => resolveSurahClip(scene?.[0] ?? surah, scene?.[1] ?? ayah), [scene, surah, ayah]);
  const vid = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  // Between two ayahs the player stops for a moment; hold "playing" over that
  // gap so the status line and buttons do not blink.
  const live = Boolean(ctl?.playing);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (live) {
      setPlaying(true);
      return;
    }
    // After the last ayah it rests at once; only the gap between two ayahs is held.
    if (rest && idx === 0) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setPlaying(false), 450);
    return () => window.clearTimeout(t);
  }, [live, rest, idx]);
  const sound = Boolean(ctl?.sound);
  const copy = SOUND_COPY[lang];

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

  const next = useCallback(() => {
    setIdx((i) => {
      const last = i === list.length - 1;
      setRest(last);
      return last ? 0 : i + 1;
    });
  }, [list.length]);

  return (
    <>
      <Scene clip={clip} poster={props.poster} posterStyle={props.posterStyle} vid={vid} shown={shown} onShown={() => setShown(true)} />
      {controls === "corner" && (
      <>
      <button
        type="button"
        onClick={() => ctl && (!playing && !sound ? ctl.toggleSound() : ctl.togglePlay())}
        aria-label={playing ? copy.pause : copy.play}
        data-tip={playing ? copy.pause : copy.play} data-tip-align="end" data-tip-pos="above"
        style={{ position: "absolute", bottom: 14, right: 66, zIndex: 3, display: "inline-grid", placeItems: "center", width: 44, height: 44, borderRadius: "50%", border: 0, background: "#d9b871", color: "#0f2e25", padding: 0, cursor: "pointer" }}
      >
        <SiteIcon name={playing ? "pause" : "play"} size={18} />
      </button>
      <button
        type="button"
        onClick={() => ctl?.toggleSound()}
        aria-pressed={sound}
        aria-label={sound ? copy.off : copy.on}
        data-tip={sound ? copy.off : copy.on} data-tip-align="end" data-tip-pos="above"
        style={{ position: "absolute", bottom: 14, right: 14, zIndex: 3, display: "inline-grid", placeItems: "center", width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", background: "rgba(8,27,22,.55)", color: "#fff", padding: 0, cursor: "pointer", backdropFilter: "blur(8px)" }}
      >
        {sound ? <VolumeIcon width={20} height={20} /> : <MuteIcon width={20} height={20} />}
      </button>
      </>
      )}
      <div className={className} style={{ position: "relative", ...style }}>
        {head}
        <div style={{ display: "grid", width: "100%" }}>
          {list.map((a, i) => (
            <SeqLayer
              key={`${a.surah ?? surah}:${a.ayah}`}
              {...props}
              surah={a.surah ?? surah}
              bare={a.bare}
              ayah={a.ayah}
              text={a.text}
              src={a.src}
              starts={a.starts}
              meaning={a.meaning ?? ""}
              active={i === idx}
              initialDone={i === 0 && rest}
              onDone={next}
              onCtl={setCtl}
            />
          ))}
        </div>
        {typeof children === "function"
          ? children({
              phase: ctl?.phase ?? "ayah",
              playing,
              spoken: Boolean(ctl?.spoken),
              ayah: ctl?.ayah ?? ayah,
              index: idx,
              count: list.length,
              sound,
              togglePlay: () => ctl && (!playing && !sound ? ctl.toggleSound() : ctl.togglePlay()),
              toggleSound: () => ctl?.toggleSound(),
            })
          : children}
        <div aria-hidden="true" style={{ height: 48, flex: "none" }} />
      </div>
    </>
  );
}

function SeqLayer({
  surah, ayah, text, src, starts, voice = "cruz", meaning, glyphClassName, meaningClassName, meaningStyle, mode = "both", active, initialDone, onDone, onCtl, bare,
}: DemoProps & { active: boolean; initialDone: boolean; onDone: () => void; onCtl: (c: Ctl) => void; bare?: boolean }) {
  const m = useAyahMeaning(surah, ayah, meaning);
  const spec = useMemo(() => (m.spoken ? { surah, ayah, lang: m.spoken, voice } : undefined), [surah, ayah, m.spoken, voice]);
  const r = useRecitation(starts, spec, mode, { onDone: active ? onDone : undefined, initialDone, active });
  const fns = useRef({ toggleSound: r.toggleSound, togglePlay: r.togglePlay });
  fns.current = { toggleSound: r.toggleSound, togglePlay: r.togglePlay };

  useEffect(() => {
    if (!active) return;
    onCtl({
      playing: r.playing, sound: r.sound, phase: r.phase, spoken: Boolean(m.spoken), ayah,
      toggleSound: () => fns.current.toggleSound(), togglePlay: () => fns.current.togglePlay(),
    });
  }, [active, r.playing, r.sound, r.phase, m.spoken, ayah, onCtl]);

  return (
    <div
      ref={r.box}
      aria-hidden={!active}
      style={{ gridArea: "1 / 1", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, opacity: active ? 1 : 0, transition: active ? "opacity .45s ease" : "none" /* out at once: the two never overlap */, pointerEvents: active ? "auto" : "none" }}
    >
      <audio src={src} {...r.audioProps} />
      {r.meaningSrc && <audio src={r.meaningSrc} {...r.meaningProps} />}
      <ReadEmphasis k={r.phase === "meaning" && r.playing ? READ_DOWN : 1}><GlyphAyah surah={surah} ayah={ayah} text={text} active={r.word} className={glyphClassName} to={bare ? 999 : undefined} /></ReadEmphasis>
      <ReadEmphasis k={r.phase === "meaning" && r.playing ? READ_UP : 1}><MeaningLine words={r.mwords} active={r.mword} fallback={m.text} lang={m.lang} dir={m.dir} font={m.font} className={meaningClassName} style={meaningStyle} /></ReadEmphasis>
    </div>
  );
}
