"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/Icon";
import { mediaUrl } from "@/lib/media";

const VIDEO_CSS = `
.huda-vid{position:relative;display:flex;flex-direction:column;align-items:center;gap:16px;width:100%}
.huda-vid-phone{position:relative;width:100%;max-width:270px;padding:10px;border-radius:44px;background:#141716;box-sizing:border-box;box-shadow:0 40px 90px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
.huda-vid-screen{position:relative;width:100%;aspect-ratio:393/852;border-radius:34px;overflow:hidden;background:#081b16}
.huda-vid-screen video{display:block;width:100%;height:100%;object-fit:cover;background:#081b16}
.huda-vid-toggle{flex:none;display:inline-grid;place-items:center;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#f5f1e8;padding:0;cursor:pointer;transition:background .2s,border-color .2s,color .2s}
.huda-vid-toggle:hover{background:rgba(217,184,113,.2);border-color:rgba(217,184,113,.6);color:#e8d19a}
.huda-vid-toggle:focus-visible{outline:2px solid #d9b871;outline-offset:2px}
@media (min-width:1024px){
  .huda-vid-phone{max-width:300px}
}
@media (min-width:901px){
  /* side by side with the text: shrink the phone on short screens so the pause button stays in view */
  .huda-vid-phone{max-width:clamp(220px,calc((100svh - 270px) * .4613 + 20px),300px)}
}
@media (max-width:640px){
  .huda-vid-phone{padding:8px;border-radius:38px}
  .huda-vid-screen{border-radius:30px}
}
@media (prefers-reduced-motion:reduce){
  .huda-vid-toggle{transition:none!important}
}
`;

export default function AppVideo({ ta }: { ta: boolean }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const userPausedRef = useRef(false);
  const allowAutoPlayRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const wrap = wrapRef.current;
    if (!video || !wrap) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    allowAutoPlayRef.current = !prefersReduced;

    const tryPlay = () => {
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    };

    if (typeof IntersectionObserver === "undefined") {
      if (allowAutoPlayRef.current && !userPausedRef.current) {
        tryPlay();
      }
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          if (allowAutoPlayRef.current && !userPausedRef.current) {
            tryPlay();
          }
        } else {
          video.pause();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(wrap);
    return () => io.disconnect();
  }, []);

  const handleToggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      allowAutoPlayRef.current = true;
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  };

  const label = playing
    ? ta
      ? "வீடியோவை நிறுத்து"
      : "Pause preview"
    : ta
      ? "வீடியோவை இயக்கு"
      : "Play preview";

  const videoAria = ta
    ? "HuDa செயலியின் ஒலியில்லாத முன்னோட்டம்: தொழுகைகளைப் பார்ப்பது, மஸ்ஜித் நினைவூட்டல் அமைப்பது, தஸ்பீஹ் எண்ணுவது, தினசரி அட்டவணை."
    : "Silent walkthrough of the HuDa app: checking prayers, setting a masjid reminder, counting tasbih, and viewing the daily schedule.";

  return (
    <div ref={wrapRef} className="huda-vid">
      <style>{VIDEO_CSS}</style>
      <div className="huda-vid-phone">
        <div className="huda-vid-screen">
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            src={mediaUrl("/videos/app-demo/v1/huda-app.mp4")}
            poster={mediaUrl("/videos/app-demo/v1/poster.webp")}
            aria-label={videoAria}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        </div>
      </div>
      <button
        type="button"
        className="huda-vid-toggle"
        aria-label={label}
        data-tip={label}
        data-tip-pos="above"
        onClick={handleToggle}
      >
        {playing ? (
          <PauseIcon width={18} height={18} />
        ) : (
          <PlayIcon width={18} height={18} />
        )}
      </button>
    </div>
  );
}
