"use client";

import { useEffect, useReducer, useState } from "react";
import { audioDebugByBuild, audioDebugLines, audioDebugOn, clearAudioDebug, onAudioDebug } from "@/lib/audioDebug";

// The `?debug=audio` log (see src/lib/audioDebug.ts). Renders nothing
// unless it is on.
export default function AudioDebugPanel() {
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(true);
  const [copyState, setCopyState] = useState<"" | "copied" | "select">("");
  const [, redraw] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!audioDebugOn()) return;
    if (audioDebugByBuild()) setOpen(false);
    setEnabled(true);
    return onAudioDebug(redraw);
  }, []);

  if (!enabled) return null;
  const lines = audioDebugLines();
  const text = () => lines.map((l) => `${l.t} ${l.msg}`).join("\n");
  const copy = () => {
    const full = `${navigator.userAgent}\n${text()}`;
    const flash = (state: "copied" | "select") => {
      setCopyState(state);
      setTimeout(() => setCopyState(""), 1500);
    };
    const selectForHandCopy = () => {
      // Open first so #audio-debug-log is mounted even when collapsed.
      setOpen(true);
      flash("select");
      setTimeout(() => {
        const pre = document.getElementById("audio-debug-log");
        if (pre) window.getSelection()?.selectAllChildren(pre);
      }, 0);
    };
    const fallbackCopy = () => {
      // Runs synchronously when navigator.clipboard is missing (plain http).
      const ta = document.createElement("textarea");
      ta.value = full;
      ta.readOnly = true;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      ta.style.fontSize = "16px";
      document.body.appendChild(ta);
      ta.focus();
      ta.setSelectionRange(0, full.length);
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
      if (ok) flash("copied");
      else selectForHandCopy();
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(full).then(() => flash("copied"), fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  const btn = "rounded bg-white/15 px-2 py-1 active:bg-white/30";
  return (
    <div
      className="fixed left-2 right-2 z-[9999] rounded-lg bg-black/85 p-2 font-mono text-[10px] leading-snug text-green-300 shadow-lg"
      style={{ top: "max(0.5rem, env(safe-area-inset-top))" }}
    >
      <div className="flex items-center gap-2 text-white">
        <b className="mr-auto">audio log ({lines.length})</b>
        <button type="button" className={btn} onClick={copy}>
          {copyState === "copied" ? "Copied" : copyState === "select" ? "Select" : "Copy"}
        </button>
        <button type="button" className={btn} onClick={clearAudioDebug}>Clear</button>
        <button type="button" className={btn} onClick={() => setOpen((o) => !o)}>{open ? "Hide" : "Show"}</button>
      </div>
      {open && (
        <pre id="audio-debug-log" className="mt-1 max-h-[40vh] select-text overflow-auto whitespace-pre-wrap">
          {lines.length ? text() : "Play a Surah, then take a call…"}
        </pre>
      )}
    </div>
  );
}
