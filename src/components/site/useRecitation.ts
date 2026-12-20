"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { istiadhahMeaningUrl, meaningAudioUrl, type MeaningVoice } from "@/lib/data/meaningAudio";
import { loadMeaningTimings, type MeaningWordTuple } from "@/lib/data/meaningTimings";
import { mediaTime, rewindMedia } from "@/lib/site/mediaClock";

/*
 * One short recited ayah on the site (home hero, HuDa Web preview, FAQ card),
 * behaving the way the owner asked (2026-11-22):
 *
 * - When it scrolls into view it plays by itself ONCE (ayah, then its meaning),
 *   every word lighting up as it is said, then stops: repeating distracted
 *   readers (owner 2026-11-23). The play button hears it again. SILENT by default, so nobody is startled in a
 *   quiet place.
 * - Tapping the speaker turns the sound on and starts the ayah again from its
 *   first word. That choice is remembered (and shared by every player on the
 *   site), so the next visit is audible too, until the speaker is turned off.
 * - Each clip is cut to end exactly where the ayah's last word ends (Alafasy,
 *   QDC segments), so nothing of the next ayah is ever heard.
 *
 * - Then the meaning is read in the site language (the app's male meaning
 *   voice, cruz), each meaning word lighting up as it is spoken (owner,
 *   2026-11-23), and the whole thing loops.
 *
 * Browsers refuse sound before the visitor has touched the page; a returning
 * visitor who chose sound then hears it join at the first tap or key.
 */

export const SOUND_KEY = "huda-site-preview-sound";
export const SOUND_EVENT = "huda-site-sound";

/*
 * Sound starts OFF on every visit (owner 2026-11-23: "off by default; works
 * only once turned on"). Within the visit the choice carries to every page
 * (owner 2026-11-23: "turned on on one page → on everywhere; off → off
 * everywhere"), kept in sessionStorage so a full page load keeps it too;
 * a new visit starts off again.
 */
const SESSION_KEY = "huda-site-sound-on";
let soundOn: boolean | null = null;

export function readSound(): boolean {
  if (soundOn === null) {
    try {
      soundOn = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      soundOn = false;
    }
  }
  return soundOn;
}

/** Turn the site-wide sound choice on or off (every player, every page this visit). */
export function saveSound(on: boolean) {
  soundOn = on;
  try {
    localStorage.removeItem(SOUND_KEY); // an older build remembered it across visits
    sessionStorage.setItem(SESSION_KEY, on ? "1" : "0");
  } catch {}
  window.dispatchEvent(new Event(SOUND_EVENT));
}

/*
 * The browser can refuse sound before the visitor has touched the page (a
 * reload, or a new page opened with the sound already chosen). The players then
 * carry on silently, and the speaker must SHOW that it is silent: before this,
 * it showed "sound on" while only the words lit up (owner 2026-11-25). One
 * flag for the whole page: refused once means refused for every player, until
 * the first click or key, or an unmuted play that goes through.
 */
export const UNBLOCK_EVENT = "huda-site-sound-unblock";
let blockedNow = false;

/** Sound chosen and actually heard (what every speaker shows). */
export function soundShown(): boolean {
  return readSound() && !blockedNow;
}

export function soundBlocked(): boolean {
  return blockedNow;
}

const firstGesture = () => {
  if (!blockedNow) return;
  noteAllowed();
  window.dispatchEvent(new Event(UNBLOCK_EVENT));
};

/** An unmuted play was refused: show every speaker as silent until a gesture. */
export function noteRefused() {
  if (blockedNow) return;
  blockedNow = true;
  // Bubble phase on window: a speaker's own click handler runs first and
  // takes it from there (turning the sound on inside that very tap).
  window.addEventListener("click", firstGesture);
  window.addEventListener("keydown", firstGesture);
  window.dispatchEvent(new Event(SOUND_EVENT));
}

/** Sound is allowed now (a tap, or an unmuted play that went through). */
export function noteAllowed() {
  if (!blockedNow) return;
  blockedNow = false;
  window.removeEventListener("click", firstGesture);
  window.removeEventListener("keydown", firstGesture);
  window.dispatchEvent(new Event(SOUND_EVENT));
}

/** A word start: seconds, or [seconds, word index] when the reciter repeats words. */
export type WordStart = number | [number, number];

export interface MeaningSpec {
  surah: number;
  ayah: number;
  lang: "en" | "ta";
  /** Meaning voice; only Cruz plays (REQ-005), whatever is passed. */
  voice?: MeaningVoice;
}

/**
 * What is read aloud, as in the app's "Read the meaning aloud" setting:
 * - "ayah": the Arabic only (the switch off),
 * - "both": the ayah, then its meaning ("Ayah + meaning"),
 * - "meaning": the meaning only ("Meaning only").
 */
export type ReadMode = "ayah" | "both" | "meaning";

export interface RecitationOptions {
  /** Called once the ayah (and its meaning) has been heard through. */
  onDone?: () => void;
  /** Start as already heard: wait for the play button instead of playing on sight. */
  initialDone?: boolean;
  /**
   * False keeps this player silent and still (an ayah waiting its turn in a
   * sequence). Becoming active starts it from its first word, unless it is
   * marked done (initialDone).
   */
  active?: boolean;
}

export function useRecitation(starts: WordStart[], meaning?: MeaningSpec, mode: ReadMode = "both", opts: RecitationOptions = {}) {
  const box = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const maudio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [word, setWord] = useState(-1);
  const [phase, setPhase] = useState<"ayah" | "meaning">("ayah");
  const phaseRef = useRef<"ayah" | "meaning">("ayah");
  const [mword, setMword] = useState(-1);
  const [mwords, setMwords] = useState<MeaningWordTuple[] | null>(null);
  const [sound, setSoundState] = useState(false);
  const soundRef = useRef(false);
  const inView = useRef(false);
  /** Any of it still on screen: enough to carry on (meaning, next ayah) once it is playing. */
  const onScreen = useRef(false);
  const userPaused = useRef(false);
  /** Played through once: scrolling back does not start it again. */
  const done = useRef(Boolean(opts.initialDone));
  const active = opts.active ?? true;
  const activeRef = useRef(active);
  const initialDoneRef = useRef(Boolean(opts.initialDone));
  initialDoneRef.current = Boolean(opts.initialDone);
  const onDoneRef = useRef(opts.onDone);
  onDoneRef.current = opts.onDone;
  /** "Meaning only" asked to play before the meaning's words had loaded. */
  const pending = useRef(false);
  const loopTimer = useRef<number | undefined>(undefined);
  /** play(true), reachable from start() (defined before play). */
  const restart = useRef<() => void>(() => {});
  const voice: MeaningVoice = meaning?.voice ?? "cruz";
  // Surah 1, "ayah 0": the Isti'adhah's meaning (the app's own clip; it has no word times).
  const istiadhah = meaning?.surah === 1 && meaning.ayah === 0;
  const mUrl = !meaning ? null : istiadhah ? istiadhahMeaningUrl(voice, meaning.lang) : meaningAudioUrl(voice, meaning.lang, meaning.surah, meaning.ayah);
  const [timed, setTimed] = useState(false);
  const hasMeaning = Boolean(mUrl && ((mwords && mwords.length) || (istiadhah && timed)));
  const hasMeaningRef = useRef(false);
  hasMeaningRef.current = hasMeaning;
  const modeRef = useRef<ReadMode>(mode);
  const mUrlRef = useRef<string | null>(null);
  mUrlRef.current = mUrl;

  // The meaning's words with their times (stray "-" tokens dropped).
  useEffect(() => {
    if (!meaning) {
      setMwords(null);
      return;
    }
    let live = true;
    setMwords(null);
    setTimed(false);
    loadMeaningTimings(voice, meaning.lang, meaning.surah).then((all) => {
      const list = all?.[String(meaning.ayah)]?.filter((w) => /[\p{L}\p{N}]/u.test(w[0])) ?? null;
      if (live) {
        setMwords(list);
        setTimed(true);
      }
    });
    return () => {
      live = false;
    };
  }, [meaning?.surah, meaning?.ayah, meaning?.lang, voice]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = useCallback((a: HTMLAudioElement) => {
    const loud = soundRef.current;
    a.muted = !loud;
    a.play().then(
      () => {
        if (loud && !a.muted) noteAllowed();
      },
      (e) => {
        // A pause/switch cut this play short: nothing to do.
        if (e?.name !== "NotAllowedError") return;
        // Sound not allowed yet: play silently and show the speaker as off;
        // the first touch (or the speaker) brings the sound in.
        a.muted = true;
        a.play().catch(() => {});
        if (loud) noteRefused();
      },
    );
  }, []);

  const play = useCallback((fromStart: boolean) => {
    const a = audio.current;
    if (!a) return;
    window.clearTimeout(loopTimer.current);
    const m = maudio.current;
    // "Meaning only": straight to the meaning, the Arabic stays silent
    // (waiting for the meaning's words if they are still loading).
    if (modeRef.current === "meaning" && mUrlRef.current && !hasMeaningRef.current) {
      pending.current = true;
      return;
    }
    if (modeRef.current === "meaning" && hasMeaningRef.current && m) {
      a.pause();
      setWord(-1);
      if (fromStart || phaseRef.current !== "meaning" || m.ended) {
        phaseRef.current = "meaning";
        setPhase("meaning");
        setMword(-1);
        rewindMedia(m);
      }
      start(m);
      return;
    }
    if (phaseRef.current === "meaning" && maudio.current) {
      if (fromStart) {
        maudio.current.pause();
        phaseRef.current = "ayah";
        setPhase("ayah");
        setMword(-1);
      } else {
        start(maudio.current);
        return;
      }
    }
    if (fromStart || a.ended || a.currentTime >= (a.duration || Infinity) - 0.05) rewindMedia(a);
    start(a);
  }, [start]);

  restart.current = () => play(true);

  useEffect(() => {
    if (hasMeaning && pending.current) {
      pending.current = false;
      if (inView.current && !userPaused.current) play(true);
    }
  }, [hasMeaning, play]);

  // Its turn in a sequence: start from the first word; its turn over: rest.
  useEffect(() => {
    if (activeRef.current === active) return;
    activeRef.current = active;
    if (active) {
      done.current = initialDoneRef.current;
      if (inView.current && !userPaused.current && !done.current) play(true);
    } else {
      pending.current = false;
      pauseAll();
      if (audio.current) rewindMedia(audio.current);
      phaseRef.current = "ayah";
      setPhase("ayah");
      setWord(-1);
      setMword(-1);
      setPlaying(false);
    }
  }, [active, play]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new read mode (the visitor tapped the switch or a mode): show it at once,
  // from the first word.
  useEffect(() => {
    if (modeRef.current === mode) return;
    modeRef.current = mode;
    if (!activeRef.current) return;
    userPaused.current = false;
    done.current = false;
    play(true);
  }, [mode, play]);

  const pauseAll = () => {
    window.clearTimeout(loopTimer.current);
    audio.current?.pause();
    maudio.current?.pause();
  };

  // Remembered choice, kept in step across every player on the page.
  useEffect(() => {
    const sync = () => {
      const on = readSound();
      soundRef.current = on;
      setSoundState(on && !soundBlocked());
      // While refused, leave them muted (unmuting would only stop them).
      if (soundBlocked()) return;
      if (audio.current) audio.current.muted = !on;
      if (maudio.current) maudio.current.muted = !on;
    };
    // First touch after a refusal: with sound chosen and the ayah on screen,
    // recite it again from its first word, so the Arabic itself is heard and
    // not only the meaning that happened to be playing (owner 2026-11-23).
    const unblock = () => {
      if (!soundRef.current) return;
      if (inView.current && !userPaused.current && activeRef.current) {
        done.current = false;
        restart.current();
      } else {
        if (audio.current) audio.current.muted = false;
        if (maudio.current) maudio.current.muted = false;
      }
    };
    // A Surah card reciting on the home page: go quiet until it stops.
    const hush = () => {
      if (audio.current) audio.current.muted = true;
      if (maudio.current) maudio.current.muted = true;
    };
    sync();
    window.addEventListener(SOUND_EVENT, sync);
    window.addEventListener(UNBLOCK_EVENT, unblock);
    window.addEventListener("huda-site-solo", hush);
    window.addEventListener("huda-site-solo-end", sync);
    return () => {
      window.removeEventListener(SOUND_EVENT, sync);
      window.removeEventListener(UNBLOCK_EVENT, unblock);
      window.removeEventListener("huda-site-solo", hush);
      window.removeEventListener("huda-site-solo-end", sync);
    };
  }, []);

  // Start only once the words can be read whole (owner 2026-11-30): the
  // Arabic and its meaning ([data-recite] inside the box) entirely on screen,
  // below the sticky site header — or, where the screen is too short for both,
  // the Arabic alone. Until then it stays still. Pause once it has left the
  // screen entirely; back in full view, it carries on.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const readable = () => {
      const parts = Array.from(el.querySelectorAll<HTMLElement>("[data-recite]")).filter((p) => p.getClientRects().length > 0);
      const list = parts.length ? parts : [el];
      const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--site-nav-h")) || 0;
      const bottom = window.innerHeight;
      const right = window.innerWidth;
      const whole = (p: HTMLElement) => {
        const r = p.getBoundingClientRect();
        return r.height > 0 && r.top >= top - 1 && r.bottom <= bottom + 1 && r.left >= -1 && r.right <= right + 1;
      };
      if (list.every(whole)) return true;
      const ar = list.find((p) => p.dataset.recite === "ar");
      if (!ar || !whole(ar)) return false;
      // Not room for both: the Arabic is enough.
      const rs = list.map((p) => p.getBoundingClientRect());
      const tall = Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top));
      return tall > bottom - top - 8;
    };
    const check = () => {
      const seen = onScreen.current && readable();
      inView.current = seen;
      if (!seen || !activeRef.current) return;
      const cur = phaseRef.current === "meaning" ? maudio.current : audio.current;
      if (!userPaused.current && !done.current && cur?.paused) play(false);
    };
    let raf = 0;
    const onScroll = () => {
      if (raf || !onScreen.current) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        check();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen.current = e.isIntersecting;
        if (!e.isIntersecting) {
          inView.current = false;
          if (activeRef.current) pauseAll(); // only once it has left the screen entirely
          return;
        }
        check();
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(loopTimer.current);
    };
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  // Once through: stop, back at the first word.
  const again = useCallback(() => {
    window.clearTimeout(loopTimer.current);
    done.current = true;
    if (audio.current) rewindMedia(audio.current);
    setPos(0);
    onDoneRef.current?.();
  }, []);

  // The ayah is done: read its meaning, or go round again.
  const onEnded = useCallback(() => {
    setWord(-1);
    const m = maudio.current;
    if (modeRef.current !== "ayah" && hasMeaningRef.current && m && onScreen.current && !userPaused.current) {
      phaseRef.current = "meaning";
      setPhase("meaning");
      rewindMedia(m);
      start(m);
      return;
    }
    setPlaying(false);
    setPos(1);
    again();
  }, [again, start]);

  const onMeaningEnded = useCallback(() => {
    setPlaying(false);
    setPos(1);
    setMword(-1);
    phaseRef.current = "ayah";
    setPhase("ayah");
    again();
  }, [again]);

  // Follow the recitation (and then the meaning) word by word.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const a = audio.current;
      const m = maudio.current;
      if (a) {
        const ad = a.duration || 0;
        const md = hasMeaningRef.current && m ? m.duration || 0 : 0;
        if (phaseRef.current === "meaning" && m) {
          const mt = mediaTime(m);
          if (ad + md) setPos((ad + mt) / (ad + md));
          let w = -1;
          (mwords ?? []).forEach((x, i) => {
            if (mt >= x[1] - 0.04) w = i;
          });
          setMword(w);
        } else {
          const at = mediaTime(a);
          if (ad) setPos(md ? at / (ad + md) : at / ad);
          let w = -1;
          for (const st of starts) {
            const [t0, idx] = typeof st === "number" ? [st, starts.indexOf(st)] : st;
            if (at >= t0 - 0.04) w = idx;
          }
          setWord(w);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, starts, mwords]);

  const toggleSound = () => {
    // Chosen but refused shows as off, so this tap turns it ON (and, being a
    // tap, the browser now lets it be heard).
    const on = !(soundRef.current && !soundBlocked());
    if (on) noteAllowed();
    saveSound(on);
    soundRef.current = on;
    setSoundState(on);
    if (on) {
      // Sound on: recite this ayah from its first word.
      userPaused.current = false;
      done.current = false;
      play(true);
    } else {
      if (audio.current) audio.current.muted = true;
      if (maudio.current) maudio.current.muted = true;
    }
  };

  const togglePlay = () => {
    const cur = phaseRef.current === "meaning" ? maudio.current : audio.current;
    if (!cur) return;
    if (cur.paused) {
      userPaused.current = false;
      const fresh = done.current;
      done.current = false;
      play(fresh);
    } else {
      userPaused.current = true;
      pauseAll();
    }
  };

  const audioProps = {
    ref: audio,
    preload: "auto" as const,
    playsInline: true,
    onPlay: () => setPlaying(true),
    onPause: () => {
      if (phaseRef.current === "ayah") setPlaying(false);
    },
    onEnded,
  };

  /** Spread on a second <audio> (rendered only when `meaningSrc` is set). */
  const meaningProps = {
    ref: maudio,
    preload: "none" as const,
    playsInline: true,
    onPlay: () => setPlaying(true),
    onPause: () => {
      if (phaseRef.current === "meaning") setPlaying(false);
    },
    onEnded: onMeaningEnded,
  };

  return {
    box, audioProps, meaningProps, meaningSrc: mUrl, playing, pos,
    word: phase === "ayah" ? word : -1,
    /** The meaning's words (or null until loaded), and the one being spoken. */
    mwords, mword: phase === "meaning" ? mword : -1, phase,
    sound, toggleSound, togglePlay,
  };
}
