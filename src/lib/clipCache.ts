/**
 * Keeps the small 480p background clips on the phone, so the next time a clip
 * plays it comes from the phone's storage and not the network.
 *
 * Cache Storage ("huda-clips-v1"), whole files only (480p clips are ~0.6–1.4 MB)
 * and played from a blob: URL — the browser then answers the video's Range
 * requests itself, which iPhone Safari needs (it refuses a video it cannot
 * range-request). The service worker does not touch video, on purpose.
 * public/sw.js keeps caches named "huda-clips-*" when its VERSION changes; keep that prefix.
 * Limits: MAX_BYTES (200 MB — Al-Baqarah alone is ~52 MB, so clips already
 * downloaded stay on the phone) in total (oldest clips go first) and nothing
 * is stored when the phone has little free space. Any failure → null: the
 * caller plays the clip straight from the network as before.
 */
const CACHE_NAME = "huda-clips-v1";
const MAX_BYTES = 200 * 1024 * 1024;
const MIN_FREE_BYTES = 200 * 1024 * 1024;
const GUESS_BYTES = 1.5 * 1024 * 1024;

async function roomToStore(): Promise<boolean> {
  try {
    const e = await navigator.storage?.estimate?.();
    if (e?.quota && e.usage != null) return e.quota - e.usage > MIN_FREE_BYTES;
  } catch {
    /* unknown → try */
  }
  return true;
}

async function trim(cache: Cache) {
  const keys = await cache.keys(); // oldest first
  const sizes: number[] = [];
  let total = 0;
  for (const k of keys) {
    const r = await cache.match(k);
    const n = Number(r?.headers.get("content-length")) || GUESS_BYTES;
    sizes.push(n);
    total += n;
  }
  for (let i = 0; i < keys.length - 1 && total > MAX_BYTES; i++) {
    await cache.delete(keys[i]);
    total -= sizes[i];
  }
}

/** A blob: URL playing `url` from the phone's cache (fetched once if new), or null. Revoke it when done. */
export async function cachedClipBlobUrl(url: string): Promise<string | null> {
  if (typeof caches === "undefined" || typeof URL.createObjectURL !== "function") return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    let res = await cache.match(url);
    if (res) {
      // Used again: move it to the newest end so it is the last to go.
      cache.put(url, res.clone()).catch(() => {});
    } else {
      const net = await fetch(url, { mode: "cors", credentials: "omit" });
      if (!net.ok) return null;
      if (await roomToStore()) {
        cache
          .put(url, net.clone())
          .then(() => trim(cache))
          .catch(() => {});
      }
      res = net;
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob.type.startsWith("video/") ? blob : new Blob([blob], { type: "video/mp4" }));
  } catch {
    return null;
  }
}
