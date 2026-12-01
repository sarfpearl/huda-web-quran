"use client";

import { useEffect, useRef } from "react";
import { hudaLoaderEngine } from "@/lib/loaders/hudaLoaders";
import { cn } from "@/lib/utils";

/**
 * HuDa's loading mark: one of 51 line-and-dot looks on a canvas (engine in
 * lib/loaders/hudaLoaders.ts). Without `name` each one that mounts takes the
 * next look from a shuffled deck, so the same look never shows twice running.
 * `cycleMs` moves on to another look while it stays up. `bold` keeps to the
 * thick looks, drawn heavier, for spots over a photo (the player's cover). Size follows
 * `font-size` (the box is 1em); colour is `color` (brand gold by default).
 */
export function HudaLoader({
  className,
  label = "Loading",
  name,
  cycleMs,
  bold,
}: {
  className?: string;
  label?: string;
  name?: string;
  cycleMs?: number;
  bold?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    return hudaLoaderEngine(window).mount(cv, { name, cycleMs, pool: bold ? "bold" : undefined, bold });
  }, [name, cycleMs, bold]);
  return <canvas ref={ref} className={cn("huda-loader", className)} role="img" aria-label={label} />;
}
