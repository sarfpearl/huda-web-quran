"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { phoneClipUrl } from "@/lib/data/video480";
import { cachedClipBlobUrl } from "@/lib/clipCache";

/**
 * The src a <video> slot should actually load for a clip URL. On a phone-width
 * screen a clip that has a 480p copy plays that copy, kept on the phone after
 * the first time (clipCache); everything else plays as before. Nothing loads
 * before mount, so the server render and hydration never start a download, and
 * a 480p clip stays unset (the artwork shows) until its file is in hand.
 *
 * `onError` falls back once from a failed 480p file or blob to the original
 * clip URL; an error on the original invokes `onOriginalError` if provided
 * (otherwise does nothing).
 */
export function useClipSrc(
  src: string | null,
  onOriginalError?: () => void
): { src: string | undefined; onError: () => void } {
  const [env, setEnv] = useState<{ mounted: boolean; phone: boolean }>({ mounted: false, phone: false });
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px)");
    const update = () => setEnv({ mounted: true, phone: mq.matches });
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const [failedTarget, setFailedTarget] = useState<string | null>(null);
  const target = src && env.mounted && env.phone ? phoneClipUrl(src) : src;
  const fallback = !!target && failedTarget === target;
  const is480 = !!src && env.mounted && target !== src && !fallback;

  const [ready, setReady] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    if (!is480 || !target) return;
    let dead = false;
    let made: string | null = null;
    cachedClipBlobUrl(target).then((u) => {
      made = u;
      if (dead) {
        if (u) URL.revokeObjectURL(u);
        return;
      }
      setReady({ key: target, url: u ?? target });
    });
    return () => {
      dead = true;
      if (made) URL.revokeObjectURL(made);
      setReady((prev) => (prev?.key === target ? null : prev));
    };
  }, [is480, target]);

  const onOriginalErrorRef = useRef(onOriginalError);
  onOriginalErrorRef.current = onOriginalError;

  const onError = useCallback(() => {
    if (!src || !env.mounted) return;
    if (is480 && target) {
      setFailedTarget(target);
      return;
    }
    onOriginalErrorRef.current?.();
  }, [src, env.mounted, is480, target]);

  if (!src || !env.mounted) return { src: undefined, onError };
  if (!is480) return { src, onError };
  return { src: ready?.key === target ? ready.url : undefined, onError };
}
