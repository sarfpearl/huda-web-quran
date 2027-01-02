/**
 * On-phone audio log, for checks only a real iPhone can do (the phone
 * locked, another app open, a call). Open any page with `?debug=audio` — it
 * stays on (also after the page reloads or iOS closes it) until
 * `?debug=off` (the home-screen app has no address bar: hold "HuDa" at the
 * foot of Settings for 2 s, on or off) — and a panel lists what the player saw: the audio
 * session's state, the page hiding and showing, pauses, resumes and the
 * play() calls iOS refused. The last lines are kept on the phone across
 * reloads, so a stop that happened while it was locked is still there
 * afterwards. "Copy" puts the whole log on the clipboard to send back.
 * Off by default; nothing is sent anywhere.
 */
const KEY = "huda:debug-audio";
const LOG_KEY = "huda:debug-audio-log";
const MAX = 1500;
const BUILD_FLAG = process.env.NEXT_PUBLIC_AUDIO_DEBUG === "1";

type Line = { t: string; msg: string };
const lines: Line[] = [];
const listeners = new Set<() => void>();
let on: boolean | null = null;
let byBuild = false;
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function save() {
  saveTimer = undefined;
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(lines));
  } catch {
    /* full or blocked: the panel still has it */
  }
}

export function audioDebugOn(): boolean {
  if (on !== null) return on;
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search).get("debug");
    if (q === "audio") localStorage.setItem(KEY, "1");
    else if (q === "off") {
      localStorage.setItem(KEY, "0");
      localStorage.removeItem(LOG_KEY);
    }
    const stored = localStorage.getItem(KEY);
    if (stored === "1") {
      on = true;
      byBuild = false;
    } else if (stored === "0") {
      on = false;
      byBuild = false;
    } else {
      on = BUILD_FLAG;
      byBuild = BUILD_FLAG;
    }
  } catch {
    on = BUILD_FLAG;
    byBuild = BUILD_FLAG;
  }
  if (on) {
    try {
      const kept = JSON.parse(localStorage.getItem(LOG_KEY) ?? "[]") as Line[];
      if (Array.isArray(kept)) lines.push(...kept.slice(-MAX));
    } catch {
      /* ignore */
    }
    // What the page itself goes through, whatever the player does.
    const page = (what: string) => () => alog(`page: ${what} (visibility=${document.visibilityState})`);
    document.addEventListener("visibilitychange", () => alog(`page: ${document.visibilityState}`));
    window.addEventListener("pagehide", page("pagehide"));
    window.addEventListener("pageshow", page("pageshow"));
    window.addEventListener("blur", () => alog("page: blur"));
    window.addEventListener("focus", () => alog("page: focus"));
    document.addEventListener("freeze", page("frozen"));
    document.addEventListener("resume", page("resumed"));
    alog(`page: loaded ${location.pathname} · ${navigator.userAgent.replace(/^Mozilla\/5\.0 /, "")}`);
  }
  return on;
}

// The Settings footer's long press; the page reloads so the log starts (or
// stops) from the beginning.
export function toggleAudioDebug() {
  try {
    const next = !audioDebugOn();
    localStorage.setItem(KEY, next ? "1" : "0");
    if (!next) {
      // Off at once, so leaving the page does not save the old lines back.
      on = false;
      clearTimeout(saveTimer);
      lines.length = 0;
      localStorage.removeItem(LOG_KEY);
    }
  } catch {
    return;
  }
  // A ?debug= left in the address would undo the change on reload.
  const url = new URL(window.location.href);
  url.searchParams.delete("debug");
  window.location.replace(url);
}

export function audioDebugByBuild(): boolean {
  if (on === null) audioDebugOn();
  return byBuild;
}

export function alog(msg: string) {
  if (!audioDebugOn()) return;
  const d = new Date();
  const t = `${d.toTimeString().slice(0, 8)}.${String(d.getMilliseconds()).padStart(3, "0")}`;
  lines.push({ t, msg });
  if (lines.length > MAX) lines.shift();
  listeners.forEach((fn) => fn());
  // Written soon, and at once when the page hides (it may not come back).
  if (document.visibilityState === "hidden") save();
  else if (!saveTimer) saveTimer = setTimeout(save, 1000);
}

export function audioDebugLines(): readonly Line[] {
  return lines;
}

export function clearAudioDebug() {
  lines.length = 0;
  save();
  listeners.forEach((fn) => fn());
}

export function onAudioDebug(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// The element's state in a few words: which one, paused, time, src's file.
export function elInfo(name: string, el: HTMLAudioElement | null | undefined) {
  if (!el) return `${name}=none`;
  const src = (el.getAttribute("src") || "").split("/").pop()?.split("?")[0] || "-";
  return `${name}{${el.paused ? "paused" : "playing"} t=${el.currentTime.toFixed(1)} rs=${el.readyState} ${src.length > 40 ? `${src.slice(0, 12)}…` : src}}`;
}
