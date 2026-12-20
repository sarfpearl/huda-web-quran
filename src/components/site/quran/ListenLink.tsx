"use client";

import Link from "next/link";
import { useAudioPlayer } from "@/contexts/AudioPlayerContext";

/*
 * A « Listen » link into the app (?play=1, owner 2026-11-26): a page change
 * inside the site (no reload), with the player's elements started from this
 * tap — iPhone Safari only lets the app then start the recitation by itself.
 */
export function ListenLink({ onClick, ...p }: React.ComponentProps<typeof Link>) {
  const plays = String(p.href).includes("play=1");
  const { primeFromTap } = useAudioPlayer();
  return (
    <Link prefetch={false}
      {...p}
      onClick={(e) => {
        if (plays) primeFromTap();
        onClick?.(e);
      }}
    />
  );
}
