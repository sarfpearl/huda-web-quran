/*
 * Per-device opt-in switch for saving audio in the service worker (REQ-006).
 * Only devices switched on here register /sw.js?audio=1.
 */

export const AUDIO_SAVE_KEY = "huda:audio-save";
export const AUDIO_CACHE_NAME = "huda-audio-1";

export function isAudioSaveOn(): boolean {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(AUDIO_SAVE_KEY) === "1";
  } catch {
    return false;
  }
}

export function swUrl(): string {
  return isAudioSaveOn() ? "/sw.js?audio=1" : "/sw.js";
}

export function setAudioSave(on: boolean): void {
  try {
    if (typeof localStorage !== "undefined") {
      if (on) localStorage.setItem(AUDIO_SAVE_KEY, "1");
      else localStorage.removeItem(AUDIO_SAVE_KEY);
    }
  } catch {
    /* storage blocked */
  }
  try {
    if (process.env.NODE_ENV === "production" && typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(swUrl()).catch(() => {});
    }
  } catch {
    /* serviceWorker unavailable */
  }
  if (!on) {
    try {
      if (typeof caches !== "undefined") {
        caches.delete(AUDIO_CACHE_NAME).catch(() => {});
      }
    } catch {
      /* caches unavailable */
    }
  }
}
