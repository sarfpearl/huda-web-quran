"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { mediaUrl } from "@/lib/media";
import { CategoryIcon, ViewCountIcon } from "@/components/ui/Icon";
import { SELECTED, SELECTED_BADGE } from "@/components/ui/selection";
import { t, useUiLang } from "@/lib/uiLang";

export interface ContentListCardProps {
  /** Padded index number string e.g. "01", "02", ... "114" */
  number: string;
  /** Image source url */
  imageSrc: string;
  /** Main primary title (e.g. "Al-Fatihah", "Alif Lam Meem", "Iman & Taqwa") */
  title: string;
  /** Secondary highlight label (e.g. "الفاتحة", "Para 1", "ஈமான் & தக்வா") */
  secondaryLabel?: string;
  /** If true, formats secondary label as Arabic text with dir="rtl" and font-arabic */
  isArabicLabel?: boolean;
  /** Subtitle / metadata description underneath title */
  subtitle: string;
  /** Trailing icon name (e.g. "book", "heart", "moon", etc.) */
  iconName?: string;
  /** Whether this card represents the currently active/selected item */
  isActive?: boolean;
  /** Whether audio is actively playing for this item (displays 3-bar equalizer) */
  isPlaying?: boolean;
  /** Listener count (Surah / Juz). A number shows the view-count pill; null or
   *  undefined keeps the trailing icon. */
  viewCount?: number | null;
  /** Formatted count, e.g. "2.0K" (defaults to the raw number). */
  viewCountText?: string;
  /** Click handler */
  onClick: () => void;
  /** Custom extra classes */
  className?: string;
  /** A footer inside the card's frame (its own buttons, so outside the
   *  card's button) — the Juz ¼ ½ ¾ starts. */
  below?: React.ReactNode;
}

/**
 * Unified ContentListCard component for HuDa Web Quran.
 * Renders an identical, visually consistent card structure for:
 * - Surah (114 chapters)
 * - Quran (30 Juz)
 * - Bayan (Categories)
 */
export function ContentListCard({
  number,
  imageSrc,
  title,
  secondaryLabel,
  isArabicLabel = false,
  subtitle,
  iconName = "book",
  isActive = false,
  isPlaying = false,
  viewCount,
  viewCountText,
  onClick,
  className,
  below,
}: ContentListCardProps) {
  const lang = useUiLang();
  const showCount = typeof viewCount === "number";
  const [imgSrc, setImgSrc] = React.useState(imageSrc);

  React.useEffect(() => {
    setImgSrc(imageSrc);
  }, [imageSrc]);

  const card = (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? "true" : undefined}
      className={cn(
        "group flex w-full items-center gap-3 p-2.5 text-left transition-all select-none",
        below
          ? "text-sand-100 hover:bg-white/5"
          : cn(
              "rounded-2xl border",
              // Selected: soft glass with a thin gold border (the player's Quran gold) —
              // no glow, which the list's scroll box would clip into a dark square.
              isActive
                ? SELECTED
                : "bg-white/5 border-white/5 text-sand-100 hover:bg-white/10 hover:border-white/20 active:scale-[0.99]",
              className
            )
      )}
    >
      {/* 1. Leading Number (Mono font, green when active) */}
      <span
        className={cn(
          "w-5 text-center text-xs font-mono font-bold shrink-0 transition-colors",
          isActive ? "text-amber-300" : "text-sand-200/60 group-hover:text-sand-200/85"
        )}
      >
        {number}
      </span>

      {/* 2. Rounded Landscape Thumbnail */}
      <div className="relative h-14 w-16 min-[360px]:w-[72px] md:w-20 shrink-0 overflow-hidden rounded-xl bg-slate-900 border border-white/10 shadow-sm">
        <Image
          src={imgSrc}
          alt={title}
          fill
          unoptimized
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setImgSrc(mediaUrl("/assets/images/bayan/quran.jpg"))}
        />
      </div>

      {/* 3. Main Title & Subtitle Metadata */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="truncate text-xs md:text-sm font-bold text-white tracking-tight">
            {title}
          </span>
          {secondaryLabel && (
            <>
              <span className="shrink-0 text-sand-200/40 text-xs select-none">·</span>
              <span
                lang={isArabicLabel ? "ar" : undefined}
                dir={isArabicLabel ? "rtl" : undefined}
                className={cn(
                  "shrink-0 font-semibold text-emerald-300/90",
                  isArabicLabel
                    ? "font-arabic text-xs md:text-sm"
                    : "text-[11px] md:text-[11px]"
                )}
              >
                {secondaryLabel}
              </span>
            </>
          )}
        </div>
        <p className="line-clamp-1 mt-1 text-[11px] text-sand-200/60 font-normal">
          {subtitle}
        </p>
      </div>

      {/* 4. Trailing Action Button / Icon / Equalizer */}
      <div
        title={showCount ? t(lang, "{n} listeners", { n: viewCount ?? 0 }) : undefined}
        className={cn(
          "flex h-8 shrink-0 items-center justify-center gap-1 rounded-full text-sm transition-all",
          showCount ? "min-w-8 px-2.5" : "w-8",
          isActive
            ? SELECTED_BADGE
            : "bg-white/5 text-sand-200/65 group-hover:bg-white/10 group-hover:text-sand-200/85"
        )}
      >
        {isActive && isPlaying ? (
          <span className="flex items-end gap-0.5" aria-label={t(lang, "Playing")}>
            <span className="h-3 w-0.5 animate-[equalizer_0.6s_ease-in-out_infinite] bg-amber-300" />
            <span className="h-4 w-0.5 animate-[equalizer_0.8s_ease-in-out_infinite] bg-amber-300" />
            <span className="h-2.5 w-0.5 animate-[equalizer_0.5s_ease-in-out_infinite] bg-amber-300" />
          </span>
        ) : showCount ? (
          <>
            <ViewCountIcon className="text-xs" />
            <span className="text-[11px] font-bold tabular-nums">{viewCountText ?? viewCount}</span>
          </>
        ) : (
          <CategoryIcon name={iconName} />
        )}
      </div>
    </button>
  );
  if (!below) return card;
  // With a row of its own: one card frame round both, the row its footer.
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border transition-colors",
        isActive ? SELECTED : "bg-white/5 border-white/5 hover:border-white/20",
        className
      )}
    >
      {card}
      {below}
    </div>
  );
}
