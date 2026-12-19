"use client";

import { useCallback, useEffect, useState } from "react";

/*
 * Use less mobile data (REQ-006): whether the Surah / Juz background video may
 * load. Per device (localStorage), never synced to the account.
 *   "always" — video on every connection
 *   "wifi"   — video on Wi-Fi / ethernet only; a still picture otherwise (default)
 *   "off"    — always the still picture
 * Nothing here touches `window` at import time (SSR-safe), and every browser
 * API is feature-detected: a missing API is "unknown", never an error.
 */

export type BgVideoPref = "always" | "wifi" | "off";
export const BG_VIDEO_KEY = "huda:bg-video";
/** Same-tab updates (the `storage` event only reaches other tabs). */
export const BG_VIDEO_EVENT = "huda:bg-video-change";
/** QA / DevTools: force the connection class ("cellular" | "wifi" | "unknown"). */
export const DEBUG_NET_KEY = "huda:debug-net";

/**
 * Desktop (no touch screen) with an unknown connection counts as Wi-Fi.
 * false = the strict rule: unknown everywhere (desktop too) shows the still
 * picture with "Play video". One-line flip once the owner decides.
 */
export const DESKTOP_UNKNOWN_IS_WIFI = false;

export const BG_VIDEO_PREFS: readonly BgVideoPref[] = ["always", "wifi", "off"];

/** Stored text → choice; missing or anything else reads as "wifi". */
export function parseBgVideoPref(v: unknown): BgVideoPref {
  return v === "always" || v === "wifi" || v === "off" ? v : "wifi";
}

// Storage blocked (private mode, policy) or full (Safari quota: reads work,
// writes throw): the last choice still works for the session.
let memoryPref: BgVideoPref | null = null;
let writeFailed = false;

export function readBgVideoPref(): BgVideoPref {
  if (writeFailed && memoryPref) return memoryPref;
  try {
    return parseBgVideoPref(window.localStorage.getItem(BG_VIDEO_KEY));
  } catch {
    return memoryPref ?? "wifi";
  }
}

export function writeBgVideoPref(p: BgVideoPref): void {
  memoryPref = p;
  try {
    window.localStorage.setItem(BG_VIDEO_KEY, p);
    writeFailed = false;
  } catch {
    writeFailed = true; // in-memory only for this session
  }
  try {
    window.dispatchEvent(new Event(BG_VIDEO_EVENT));
  } catch {
    /* no window (SSR) */
  }
}

export type NetClass = "wifi" | "metered" | "unknown";

type NetInfo = { type?: string; effectiveType?: string; saveData?: boolean };
type NavLike = { connection?: NetInfo; maxTouchPoints?: number } | undefined;

function nav(): NavLike {
  return typeof navigator === "undefined" ? undefined : (navigator as unknown as NavLike);
}

/** The Network Information API exists (Chrome / Android); not on Safari / iPhone / Firefox. */
export function hasConnectionApi(n: NavLike = nav()): boolean {
  try {
    return !!n?.connection;
  } catch {
    return false;
  }
}

function readDebugNet(): string | null {
  try {
    return window.localStorage.getItem(DEBUG_NET_KEY);
  } catch {
    return null;
  }
}

/** Wi-Fi, metered (mobile data / Save-Data / 2G) or unknown. Never throws. */
export function connectionClass(n: NavLike = nav(), debug: string | null = readDebugNet()): NetClass {
  if (debug === "cellular") return "metered";
  if (debug === "wifi") return "wifi";
  if (debug === "unknown") return "unknown";
  try {
    const c = n?.connection;
    let cls: NetClass = "unknown";
    if (c) {
      if (c.saveData === true) cls = "metered";
      else if (c.type === "cellular") cls = "metered";
      else if (c.effectiveType === "slow-2g" || c.effectiveType === "2g") cls = "metered";
      else if (c.type === "wifi" || c.type === "ethernet") cls = "wifi";
    }
    if (cls === "unknown" && DESKTOP_UNKNOWN_IS_WIFI && n?.maxTouchPoints === 0) cls = "wifi";
    return cls;
  } catch {
    return "unknown";
  }
}

export type BgVideoReason = "always" | "wifi" | "off" | "metered" | "unknown" | "reduced-motion";
export type BgVideoState = {
  allowed: boolean;
  reason: BgVideoReason;
  /** False on the server and the first client render (decision not made yet). */
  ready: boolean;
};

/** The decision table: reduced motion wins over every choice. */
export function decideBgVideo(pref: BgVideoPref, net: NetClass, reducedMotion: boolean): Omit<BgVideoState, "ready"> {
  if (reducedMotion) return { allowed: false, reason: "reduced-motion" };
  if (pref === "off") return { allowed: false, reason: "off" };
  if (pref === "always") return { allowed: true, reason: "always" };
  if (net === "wifi") return { allowed: true, reason: "wifi" };
  return { allowed: false, reason: net };
}

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const PENDING: BgVideoState = { allowed: false, reason: "unknown", ready: false };

function reducedMotionNow(): boolean {
  try {
    return window.matchMedia(REDUCE_QUERY).matches;
  } catch {
    return false;
  }
}

function sameState(a: BgVideoState, b: BgVideoState) {
  return a.allowed === b.allowed && a.reason === b.reason && a.ready === b.ready;
}

/** May the background video load now? Follows connection, setting and Reduce Motion live. */
export function useBackgroundVideo(): BgVideoState {
  const [state, setState] = useState<BgVideoState>(PENDING);
  useEffect(() => {
    const update = () => {
      const next = { ...decideBgVideo(readBgVideoPref(), connectionClass(), reducedMotionNow()), ready: true };
      setState((prev) => (sameState(prev, next) ? prev : next));
    };
    update();
    const conn = nav()?.connection as (NetInfo & EventTarget) | undefined;
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === BG_VIDEO_KEY || e.key === DEBUG_NET_KEY) update();
    };
    let mq: MediaQueryList | null = null;
    try {
      mq = window.matchMedia(REDUCE_QUERY);
    } catch {
      mq = null;
    }
    try {
      conn?.addEventListener?.("change", update);
    } catch {
      /* no change events */
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener(BG_VIDEO_EVENT, update);
    mq?.addEventListener?.("change", update);
    return () => {
      try {
        conn?.removeEventListener?.("change", update);
      } catch {
        /* ignore */
      }
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(BG_VIDEO_EVENT, update);
      mq?.removeEventListener?.("change", update);
    };
  }, []);
  return state;
}

/** The Settings choice, read and written (stays in step across tabs). */
export function useBgVideoPref(): [BgVideoPref, (p: BgVideoPref) => void] {
  const [pref, setPref] = useState<BgVideoPref>("wifi");
  useEffect(() => {
    const update = () => setPref(readBgVideoPref());
    update();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === BG_VIDEO_KEY) update();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(BG_VIDEO_EVENT, update);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(BG_VIDEO_EVENT, update);
    };
  }, []);
  const set = useCallback((p: BgVideoPref) => {
    setPref(p);
    writeBgVideoPref(p);
  }, []);
  return [pref, set];
}
