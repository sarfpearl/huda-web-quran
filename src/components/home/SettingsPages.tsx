"use client";

import { createContext, useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CheckIcon, ChevronRightIcon, MessageIcon, VideoCameraIcon } from "@/components/ui/Icon";
import { SELECTED, SELECTED_BADGE, SELECTED_TAB, TAB, TAB_TRACK, UNSELECTED_TAB } from "@/components/ui/selection";
import { cn } from "@/lib/utils";
import { UI_LANGS, isRtl, t, useUiLang } from "@/lib/uiLang";
import { BG_VIDEO_PREFS, connectionClass, useBgVideoPref, type BgVideoPref } from "@/lib/dataSaver";
import { TRANSLATIONS, matchesTranslation, translationInfo, type TranslationLang } from "@/lib/data/translations";
import type { QuranScript } from "@/lib/data/quranGlyphs";
import { isMeaningLang } from "@/lib/data/meaningAudio";
import { MeaningAudioGroup, Switch, type MeaningAudioSettings } from "./MeaningAudioGroup";
import { WaqfLegend } from "./WaqfLegend";
import { OPEN_FEEDBACK_EVENT, OPEN_PRAYER_TIMES_EVENT, OPEN_RECITERS_EVENT } from "@/lib/settingsEvents";
import { READER_SCALES, SCRIPT_CHOICES } from "./ImmersiveHeader";
import { SCENE_DIM_DEFAULTS, type SceneDim } from "./SceneOverlay";
import { SupportSettingsRow } from "@/components/support/SupportSheet";
import { tourT } from "@/lib/i18n/tour";
import { OPEN_TOUR_EVENT } from "@/lib/tour/steps";
import { useReminderSummary } from "./RemindersPage";
import { AccountPage } from "./AccountPage";
import { loginEnabled } from "@/lib/auth/account";
import { PAGES_NOTE } from "@/lib/data/quranScript";

/*
 * Settings (the header profile picture › Settings): every preference in one place. The
 * values and setters are the home's own (ImmersiveHomeClient), so a change
 * here is the same as one from the header's controls. Reciter and prayer
 * times open their own sheets (the full pickers) through window events,
 * once Settings has closed (`onLeave`).
 */

export interface HomeSettings {
  translationLang: TranslationLang;
  onChooseTranslation: (lang: TranslationLang) => void;
  showMeaning: boolean;
  onToggleMeaning: () => void;
  textSize: { value: number; onChange: (v: number) => void; initial: number };
  showTajweed: boolean;
  onToggleTajweed: () => void;
  script: QuranScript;
  /** Unset while IndoPak is turned off for the site. */
  onChooseScript?: (s: QuranScript) => void;
  visualMode: "video" | "image";
  onToggleVisualMode: () => void;
  /** The black overlay over the scene, per mode (0–1). */
  sceneDim: { values: SceneDim; onChange: (mode: keyof SceneDim, v: number) => void };
  reciterName: string;
  /** The meaning read aloud after each ayah; unset until its clips are published. */
  meaningAudio?: MeaningAudioSettings;
}

const HomeSettingsContext = createContext<HomeSettings | null>(null);
export function HomeSettingsProvider({ value, children }: { value: HomeSettings; children: ReactNode }) {
  return <HomeSettingsContext.Provider value={value}>{children}</HomeSettingsContext.Provider>;
}
export const useHomeSettings = () => useContext(HomeSettingsContext);

/** The Settings pages besides the list itself. */
export type SettingsPage = "language" | "translation" | "textSize" | "quran" | "reminders" | "account";
export const SETTINGS_PAGES: SettingsPage[] = ["language", "translation", "textSize", "quran", "reminders", "account"];
export const SETTINGS_PAGE_TITLE: Record<SettingsPage, string> = {
  language: "App language",
  translation: "Translation",
  textSize: "Text size",
  quran: "Quran script",
  reminders: "Reminders",
  account: "Account",
};

const ROW =
  "flex w-full items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5 text-left hover:bg-white/10 transition-colors cursor-pointer active:scale-[0.99]";
const GROUP = "rounded-2xl border border-white/10 bg-white/5 px-4 py-3";
const SCROLL = "no-scrollbar flex-1 overflow-y-auto pt-4 pr-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-2.5 text-sand-100";

function Row({ label, value, onClick, valueLang }: { label: string; value?: string; onClick: () => void; valueLang?: string }) {
  return (
    <button type="button" onClick={onClick} className={ROW}>
      <span className="text-sm font-semibold text-white">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-sm text-sand-200/80">
        {value && (
          <span lang={valueLang} dir={valueLang === "ur" ? "rtl" : undefined} className="truncate">
            {value}
          </span>
        )}
        <ChevronRightIcon className="h-4 w-4 shrink-0" />
      </span>
    </button>
  );
}

const BG_VIDEO_LABEL: Record<BgVideoPref, string> = { always: "Always", wifi: "Wi-Fi only", off: "Off" };
const BG_VIDEO_HELP: Record<BgVideoPref, string> = {
  always: "Video plays on every connection, even on mobile data.",
  wifi: "Saves mobile data: video plays on Wi-Fi, a still picture shows otherwise.",
  off: "A still picture always, no video data used.",
};

/**
 * Background video: Always / Wi-Fi only / Off (REQ-006, use less mobile
 * data). Per device, applies at once. Arrow keys move the choice (radio group).
 */
function BackgroundVideoGroup() {
  const lang = useUiLang();
  const [pref, setPref] = useBgVideoPref();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // Read after mount: the server has no navigator. Unknown = no API
  // (iPhone, Safari, Firefox) or an API without a type (desktop Chrome).
  const [noDetect, setNoDetect] = useState(false);
  useEffect(() => setNoDetect(connectionClass() === "unknown"), []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    // Right-to-left (Urdu): the row is mirrored, so left/right swap.
    const rtl = (e.key === "ArrowLeft" || e.key === "ArrowRight") && isRtl(lang);
    const i = BG_VIDEO_PREFS.indexOf(pref);
    const next = BG_VIDEO_PREFS[(i + (rtl ? -step : step) + BG_VIDEO_PREFS.length) % BG_VIDEO_PREFS.length];
    setPref(next);
    refs.current[BG_VIDEO_PREFS.indexOf(next)]?.focus();
  };

  return (
    <div className={GROUP}>
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
        <VideoCameraIcon className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
        {t(lang, "Background video")}
      </p>
      <div role="radiogroup" aria-label={t(lang, "Background video")} onKeyDown={onKeyDown} className={TAB_TRACK}>
        {BG_VIDEO_PREFS.map((p, i) => (
          <button
            key={p}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={pref === p}
            tabIndex={pref === p ? 0 : -1}
            onClick={() => setPref(p)}
            className={cn(TAB, "min-h-[44px] text-xs leading-tight", pref === p ? SELECTED_TAB : UNSELECTED_TAB)}
          >
            {t(lang, BG_VIDEO_LABEL[p])}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-2 text-xs text-sand-200/80">
        {t(lang, BG_VIDEO_HELP[pref])}
      </p>
      {noDetect && pref === "wifi" && (
        <p className="mt-1.5 text-xs text-amber-300/90">
          {t(lang, "This browser cannot tell Wi-Fi from mobile data, so a still picture shows. Tap Play video on the picture, or choose Always.")}
        </p>
      )}
      <p className="mt-1.5 text-xs text-sand-200/70">
        {t(lang, "Recitation you have heard is kept on this device, so replaying uses no data.")}
      </p>
    </div>
  );
}

// The place shown in the time pill (TimeLocationWidget saves it).
function savedPlace(): string {
  try {
    const p = JSON.parse(localStorage.getItem("huda-place") ?? "null") as { city?: string } | null;
    return p?.city ?? "";
  } catch {
    return "";
  }
}

/** Settings: one row per preference. */
/**
 * The header profile picture's menu (owner, 2026-11-23): the sign-in (or
 * the signed-in account) itself on top, once login is switched on; then
 * Settings, then About HuDa — the only way in to Settings.
 */
export function ProfileList({ onSettings, onAbout }: { onSettings: () => void; onAbout: () => void }) {
  const lang = useUiLang();
  // Settings and About sit between the account and Sign out / Delete account.
  const rows = (
    <>
      <Row label={t(lang, "Settings")} onClick={onSettings} />
      <Row label={t(lang, "About HuDa Web Quran")} onClick={onAbout} />
    </>
  );
  return (
    <div className={SCROLL}>
      {/* Optional login (lib/auth/account): previews now, production once
          switched on — shown right here, not a page behind a row. */}
      {/* Settings and About are icons in the header (owner, 2026-12-02);
          rows only while login is off and the menu would be empty. */}
      {loginEnabled() ? <AccountPage embedded /> : rows}
    </div>
  );
}

export function SettingsList({ onOpen, onLeave }: { onOpen: (page: SettingsPage) => void; onLeave: (event: string) => void }) {
  const lang = useUiLang();
  const s = useHomeSettings();
  const ui = UI_LANGS.find((l) => l.id === lang);
  const [place, setPlace] = useState("");
  useEffect(() => setPlace(savedPlace()), []);
  const reminders = useReminderSummary(lang);
  const tajweedOn = Boolean(s?.showTajweed && s.script !== "indopak");
  const scriptLabel = s ? t(lang, SCRIPT_CHOICES.find((c) => c.id === s.script)?.label ?? "Uthmani") : "";
  return (
    <div className={SCROLL}>
      <Row label={t(lang, "App language")} value={ui?.label} valueLang={ui?.id} onClick={() => onOpen("language")} />
      {s && (
        <>
          <Row
            label={t(lang, "Translation")}
            value={s.showMeaning ? translationInfo(s.translationLang).label : t(lang, "Off")}
            valueLang={s.showMeaning ? s.translationLang : undefined}
            onClick={() => onOpen("translation")}
          />
          <Row label={t(lang, "Text size")} value={`${Math.round(s.textSize.value * 100)}%`} onClick={() => onOpen("textSize")} />
          <Row
            label={t(lang, "Quran script")}
            value={`${scriptLabel}${tajweedOn ? ` · ${t(lang, "Tajweed")}` : ""}`}
            onClick={() => onOpen("quran")}
          />
          <Row label={t(lang, "Reciter")} value={s.reciterName} onClick={() => onLeave(OPEN_RECITERS_EVENT)} />
          <Row
            label={t(lang, "Prayer times & location")}
            value={place}
            onClick={() => onLeave(OPEN_PRAYER_TIMES_EVENT)}
          />
          <Row label={t(lang, "Reminders")} value={reminders} onClick={() => onOpen("reminders")} />
          <div className={GROUP}>
            <p className="mb-2 text-sm font-semibold text-white">{t(lang, "Background")}</p>
            <div role="radiogroup" aria-label={t(lang, "Background")} className={TAB_TRACK}>
              {(["video", "image"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={s.visualMode === m}
                  onClick={() => s.visualMode !== m && s.onToggleVisualMode()}
                  className={cn(TAB, s.visualMode === m ? SELECTED_TAB : UNSELECTED_TAB)}
                >
                  {t(lang, m === "video" ? "Video" : "Image")}
                </button>
              ))}
            </div>
            {/* Dim + Reset: always there, idle while both are at their defaults. */}
            <div className="mt-4 mb-1 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">{t(lang, "Dim")}</p>
              <button
                type="button"
                disabled={s.sceneDim.values.video === SCENE_DIM_DEFAULTS.video && s.sceneDim.values.image === SCENE_DIM_DEFAULTS.image}
                onClick={() => {
                  s.sceneDim.onChange("video", SCENE_DIM_DEFAULTS.video);
                  s.sceneDim.onChange("image", SCENE_DIM_DEFAULTS.image);
                }}
                className="rounded-full border border-amber-300/40 px-3 py-1 text-[11px] font-semibold text-amber-300 transition-colors hover:bg-amber-300/10 cursor-pointer disabled:cursor-default disabled:border-white/10 disabled:text-sand-200/40 disabled:hover:bg-transparent"
              >
                {t(lang, "Reset")}
              </button>
            </div>
            {(["video", "image"] as const).map((m) => {
              const pct = Math.round(s.sceneDim.values[m] * 100);
              return (
                <label key={m} className="mt-2 block">
                  <span className="mb-1 flex justify-between text-xs text-sand-200/80">
                    <span className={s.visualMode === m ? "font-semibold text-amber-300" : undefined}>
                      {t(lang, m === "video" ? "Video" : "Image")}
                    </span>
                    <span className="tabular-nums">{pct}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={1}
                    value={pct}
                    onChange={(e) => s.sceneDim.onChange(m, Number(e.target.value) / 100)}
                    aria-label={`${t(lang, "Dim")} · ${t(lang, m === "video" ? "Video" : "Image")}`}
                    className="w-full cursor-pointer accent-amber-300"
                  />
                </label>
              );
            })}
          </div>
          <BackgroundVideoGroup />
          <Row label={tourT(lang, "App tour")} value={tourT(lang, "Show again")} onClick={() => onLeave(OPEN_TOUR_EVENT)} />
        </>
      )}
      {/* Feedback, as the edge lantern opens it (owner, 2026-11-23). */}
      <button type="button" onClick={() => onLeave(OPEN_FEEDBACK_EVENT)} className={ROW}>
        <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
          <MessageIcon className="h-5 w-5 text-emerald-300" />
          {t(lang, "Send feedback")}
        </span>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-sand-200/80 rtl:-scale-x-100" />
      </button>
      <SupportSettingsRow onLeave={onLeave} />
    </div>
  );
}

/** Settings › Translation: on / off, and the ayah-meaning language. */
export function TranslationPage() {
  const lang = useUiLang();
  const s = useHomeSettings();
  // The language search (the list is long).
  const [langQuery, setLangQuery] = useState("");
  if (!s) return null;
  const q = langQuery.trim().toLowerCase();
  const langChoices = q ? TRANSLATIONS.filter((c) => matchesTranslation(c, q)) : TRANSLATIONS;
  // Picking a language shows the meaning in it (as the header's sheet does).
  const choose = (id: TranslationLang) => {
    if (s.translationLang !== id) s.onChooseTranslation(id);
    if (!s.showMeaning) s.onToggleMeaning();
  };
  return (
    <div className={SCROLL}>
      <div className={GROUP}>
        <Switch on={s.showMeaning} label={t(lang, "Show translation")} onToggle={s.onToggleMeaning} />
      </div>
      {/* Off = Arabic only: the meaning voice shows, greyed out; the languages once it's on. */}
      {s.meaningAudio && <MeaningAudioGroup {...s.meaningAudio} supported={isMeaningLang(s.translationLang)} disabled={!s.showMeaning} />}
      {s.showMeaning && (
      <>
      <input
        type="search"
        value={langQuery}
        onChange={(e) => setLangQuery(e.target.value)}
        placeholder={t(lang, "Search languages...")}
        aria-label={t(lang, "Search languages")}
        className="mb-2 w-full rounded-full border border-white/10 bg-black/40 px-4 py-2 text-xs text-white placeholder:text-sand-300/40 focus:border-emerald-400/50 focus:outline-none focus:ring-1 focus:ring-emerald-400/50"
      />
      <div role="radiogroup" aria-label={t(lang, "Translation language")} className="space-y-1.5">
        {langChoices.length === 0 && (
          <p className="py-6 text-center text-xs text-sand-300/60">{t(lang, "No language found for “{q}”", { q: langQuery.trim() })}</p>
        )}
        {langChoices.map((c) => {
          const selected = c.id === s.translationLang;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => choose(c.id)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors",
                selected
                  ? s.showMeaning
                    ? SELECTED
                    : "bg-white/[0.04] border-dashed border-white/25 text-sand-100/70"
                  : "bg-white/[0.04] border-white/5 text-sand-100 hover:bg-white/[0.08] hover:border-white/15",
              )}
            >
              <span className="flex min-w-0 items-center gap-3">
                {/* A circle with the language's own first letter. */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-base font-bold text-sand-50",
                    c.id === "ta" && "font-tamil",
                  )}
                  style={c.font && c.id !== "ta" ? { fontFamily: c.font } : undefined}
                >
                  {[...c.label][0]}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className={cn("truncate text-sm font-bold", c.id === "ta" && "font-tamil")} style={c.font && c.id !== "ta" ? { fontFamily: c.font } : undefined}>
                    {c.label}
                  </span>
                  <span className="truncate text-xs text-sand-200/60">{c.hint}</span>
                </span>
              </span>
              {selected && (
                <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", s.showMeaning ? SELECTED_BADGE : "border border-white/25 text-sand-300/60")}>
                  <CheckIcon className="text-sm" />
                </span>
              )}
            </button>
          );
        })}
      </div>
      </>
      )}
    </div>
  );
}

/** Settings › Text size: the reading mode's text, A− … A+. */
export function TextSizePage() {
  const lang = useUiLang();
  const s = useHomeSettings();
  if (!s) return null;
  const { value, onChange, initial } = s.textSize;
  const i = Math.max(0, READER_SCALES.indexOf(value));
  const step = (d: number) => {
    const next = READER_SCALES[Math.min(READER_SCALES.length - 1, Math.max(0, i + d))];
    if (next !== value) onChange(next);
  };
  const btn =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 font-semibold text-white transition-all active:scale-90 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none";
  return (
    <div className={SCROLL}>
      <div className={GROUP}>
        <p className="mb-3 text-[11px] text-sand-200/70">{t(lang, "For the whole Surah in reading mode.")}</p>
        <div className="flex items-center gap-3">
          <button type="button" className={`${btn} text-sm`} onClick={() => step(-1)} disabled={i === 0} aria-label={t(lang, "Smaller text")}>
            A−
          </button>
          <div className="flex flex-1 items-center justify-between gap-1" role="radiogroup" aria-label={t(lang, "Text size")}>
            {READER_SCALES.map((v, k) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={k === i}
                aria-label={`${Math.round(v * 100)}%`}
                onClick={() => onChange(v)}
                className="flex h-8 flex-1 items-center justify-center"
              >
                <span className={cn("block rounded-full transition-all", k === i ? "h-3 w-3 bg-amber-300" : k < i ? "h-2 w-2 bg-white/70" : "h-2 w-2 bg-white/25")} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className={`${btn} text-lg`}
            onClick={() => step(1)}
            disabled={i === READER_SCALES.length - 1}
            aria-label={t(lang, "Larger text")}
          >
            A+
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs text-sand-200/70">
          <span className="tabular-nums">{Math.round(value * 100)}%</span>
          {value !== initial && (
            <button type="button" onClick={() => onChange(initial)} className="font-semibold text-amber-300 hover:text-amber-200">
              {t(lang, "Reset")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Settings › Quran script: Uthmani / IndoPak and the Tajweed colours. */
export function QuranTextPage() {
  const lang = useUiLang();
  const s = useHomeSettings();
  if (!s) return null;
  const indoPak = s.script === "indopak";
  return (
    <div className={SCROLL}>
      {s.onChooseScript && (
        <div className={GROUP}>
          <p className="mb-2 text-sm font-semibold text-white">{t(lang, "Script")}</p>
          <div role="radiogroup" aria-label={t(lang, "Quran script")} className={TAB_TRACK}>
            {SCRIPT_CHOICES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={s.script === c.id}
                onClick={() => s.onChooseScript?.(c.id)}
                className={cn(TAB, s.script === c.id ? SELECTED_TAB : UNSELECTED_TAB)}
              >
                {t(lang, c.label)}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs leading-snug text-sand-200/60">{t(lang, PAGES_NOTE)}</p>
          {/* IndoPak: a key to the waqf (stop) signs in the text. */}
          {indoPak && <WaqfLegend lang={lang} />}
        </div>
      )}
      {/* Tajweed colours exist for the Uthmani script only: no switch in IndoPak */}
      {!indoPak && (
        <div className={GROUP}>
          <Switch on={s.showTajweed} label={t(lang, "Tajweed colours")} onToggle={s.onToggleTajweed} />
        </div>
      )}
    </div>
  );
}
