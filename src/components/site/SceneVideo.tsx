"use client";

import { forwardRef, useCallback, useEffect, useRef } from "react";

/*
 * A muted background clip that can never show the browser's own ▶ / ⏸ glyph.
 *
 * Safari (macOS, iOS, its responsive mode) draws a play or pause button in the
 * middle of an inline <video> — paused, playing, or after a scroll — and the
 * WebKit media-control CSS in globals.css doesn't always hide it (owner,
 * 2026-11-25). So the <video> itself is kept almost transparent (it still has
 * to be "visible" for WebKit to keep playing it) and its frames are painted
 * onto a <canvas> in its place, cropped like `object-fit: cover`. A glyph has
 * nowhere to appear on a canvas.
 *
 * Drop-in for the scene <video>s: same props; `className` / `style` place the
 * canvas (its opacity, transitions …); the forwarded ref is the <video>, so
 * play() / pause() keep working.
 */

type Props = React.VideoHTMLAttributes<HTMLVideoElement>;

export const SceneVideo = forwardRef<HTMLVideoElement, Props>(function SceneVideo({ className, style, ...rest }, outer) {
  const vid = useRef<HTMLVideoElement | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const setRef = useCallback(
    (el: HTMLVideoElement | null) => {
      vid.current = el;
      if (typeof outer === "function") outer(el);
      else if (outer) outer.current = el;
    },
    [outer],
  );

  useEffect(() => {
    const v = vid.current;
    const c = canvas.current;
    if (!v || !c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let frameCb = 0;
    let live = true;

    const size = () => {
      const r = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(c.clientWidth * r));
      const h = Math.max(1, Math.round(c.clientHeight * r));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
    };
    const paint = () => {
      const vw = v.videoWidth;
      const vh = v.videoHeight;
      if (!vw || !vh || v.readyState < 2) return;
      size();
      const k = Math.max(c.width / vw, c.height / vh);
      const sw = c.width / k;
      const sh = c.height / k;
      try {
        ctx.drawImage(v, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, c.width, c.height);
      } catch {}
    };
    const rvfc = "requestVideoFrameCallback" in v;
    const stopLoop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (rvfc && frameCb) {
        (v as HTMLVideoElement & { cancelVideoFrameCallback: (id: number) => void }).cancelVideoFrameCallback(frameCb);
        frameCb = 0;
      }
    };
    const loop = () => {
      if (!live || document.hidden) return;
      paint();
      if (v.paused || v.ended) return;
      if (rvfc) frameCb = (v as HTMLVideoElement & { requestVideoFrameCallback: (cb: () => void) => number }).requestVideoFrameCallback(loop);
      else raf = requestAnimationFrame(loop);
    };
    const start = () => {
      stopLoop();
      if (!document.hidden) loop();
    };
    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else {
        paint();
        if (!v.paused && !v.ended) start();
      }
    };
    v.addEventListener("playing", start);
    v.addEventListener("seeked", paint);
    v.addEventListener("loadeddata", paint);
    document.addEventListener("visibilitychange", onVisibility);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(paint) : null;
    ro?.observe(c);
    if (!v.paused && !document.hidden) start();
    return () => {
      live = false;
      stopLoop();
      v.removeEventListener("playing", start);
      v.removeEventListener("seeked", paint);
      v.removeEventListener("loadeddata", paint);
      document.removeEventListener("visibilitychange", onVisibility);
      ro?.disconnect();
    };
  }, [rest.src]);

  return (
    <>
      <video
        ref={setRef}
        {...rest}
        aria-hidden="true"
        tabIndex={-1}
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        className={className}
        style={{ ...style, opacity: 0.01, pointerEvents: "none" }}
      />
      <canvas ref={canvas} aria-hidden="true" className={className} style={{ ...style, pointerEvents: "none" }} />
    </>
  );
});
