"use client";

import Link from "next/link";
import { useSiteLang } from "@/lib/site/lang";

/**
 * Small shared pieces of the website design. Colours are the brand scale in
 * tailwind.config.ts: primary-900 #0f2e25 (Deep Forest), primary-700 #1a5140
 * (HuDa Green), gold-400 #d9b871, gold-600 #a97c33, sand-50 #fbf9f4.
 */

/** Page-width container: 1200px max, 16 / 24 / 32px side padding. */
export function Wrap({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

/** Small spaced-out label above a heading. */
export function Eyebrow({ children, tone = "gold", className = "" }: { children: React.ReactNode; tone?: "gold" | "green" | "light"; className?: string }) {
  const c = tone === "green" ? "text-primary-600" : tone === "light" ? "text-gold-300" : "text-gold-600";
  return <p className={`m-0 text-[12px] font-semibold uppercase tracking-[3px] ${c} ${className}`}>{children}</p>;
}

/**
 * The accent words of a headline: Fraunces italic in English; in Tamil the
 * bold ATM 032 face, upright (the owner's choice).
 */
export function Accent({ children, className = "", block = false }: { children: React.ReactNode; className?: string; block?: boolean }) {
  const { lang } = useSiteLang();
  const face = lang === "ta" ? "font-site-tamil-accent not-italic" : "font-site-accent italic";
  return <span className={`${face} ${block ? "block" : ""} ${className}`}>{children}</span>;
}

/** Section heading (h2) — fluid size, Deep Forest. */
export function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`m-0 mt-2.5 text-[clamp(28px,4.2vw,44px)] font-semibold leading-[1.15] text-primary-900 ${className}`}>{children}</h2>;
}

type BtnTone = "gold" | "green" | "ghostDark" | "ghostLight";
const BTN: Record<BtnTone, string> = {
  gold: "bg-gold-400 text-primary-900",
  green: "bg-primary-700 text-white",
  ghostDark: "border border-white/30 bg-white/10 text-sand-50",
  ghostLight: "border border-sand-300 bg-white text-primary-900",
};
/** Pill button link (≥44px tall). */
export function ButtonLink({ href, children, tone = "gold", className = "" }: { href: string; children: React.ReactNode; tone?: BtnTone; className?: string }) {
  const external = /^(https?:|mailto:)/.test(href);
  const cls = `inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-6 text-[15px] font-semibold no-underline ${BTN[tone]} ${className}`;
  return external ? (
    <a href={href} className={cls}>
      {children}
    </a>
  ) : (
    <Link prefetch={false} href={href} className={cls}>
      {children}
    </Link>
  );
}

/** Text in the site language's face (Tamil gets Noto Sans Tamil). */
export function useTamilClass() {
  const { lang } = useSiteLang();
  return lang === "ta" ? "font-site-tamil" : "";
}
