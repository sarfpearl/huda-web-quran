"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SiteIcon } from "@/components/site/icons";
import { TranslateIcon } from "@/components/ui/Icon";
import { useSiteLang } from "@/lib/site/lang";
import { useBackToClose } from "@/lib/useBackToClose";
import { Segmented, type MeaningLang } from "./reading";
import { SCRIPT_COPY, useQuranScript } from "./MushafReader";
import { LangList, Switch, useMeaningOn } from "./LangPicker";
import { GoToList, useGoToTitle, type GoSegment } from "./GoToAyah";
import { TextSizeControl, textSizeLabel } from "./textScale";

/*
 * Phones (portrait and sideways): the reading page's options live behind one
 * settings button in the nav, left of the menu, and open as an action sheet
 * (owner, 2026-11-25) — the sticky toolbar is for wider screens only.
 */

/** Where the phone layout applies: the toolbar hides, the settings button shows. */
export const PHONE_ONLY = "hidden max-sm:inline-grid phoneland:inline-grid";
export const NOT_PHONE = "max-sm:hidden phoneland:hidden";

const COPY = {
  en: { open: "Reading settings", close: "Close", back: "Back", title: "Reading settings", script: "Arabic script", mode: "How to read", modes: ["Ayah", "Reading"], scene: "Scene behind the Arabic", scenes: ["Video", "Image"], meaning: "Meaning", show: "Show the meaning", showOn: "Under every ayah", showOff: "Off — only the Arabic", language: "Language", langTitle: "Meaning language" },
  ta: { open: "வாசிப்பு அமைப்புகள்", close: "மூடு", back: "பின் செல்", title: "வாசிப்பு அமைப்புகள்", script: "அரபி எழுத்து", mode: "படிக்கும் முறை", modes: ["ஆயத்", "வாசிப்பு"], scene: "அரபிக்குப் பின்னால் காட்சி", scenes: ["வீடியோ", "படம்"], meaning: "பொருள்", show: "பொருளைக் காட்டு", showOn: "ஒவ்வொரு ஆயத்தின் கீழும்", showOff: "இல்லை — அரபி மட்டும்", language: "மொழி", langTitle: "பொருள் மொழி" },
};

export interface ReaderSettingsProps {
  /** Absent on a page without a reading mode (a famous ayah). */
  mode?: "ayah" | "read";
  onMode?: (m: "ayah" | "read") => void;
  visual: "video" | "image";
  onVisual: (v: "video" | "image") => void;
  langs: MeaningLang[];
  lang: string;
  onLang: (id: string) => void;
  /** "Go to": left out where there are only a few ayat. */
  segments?: GoSegment[];
  onGo?: (surah: number, ayah: number) => void;
}

export function ReaderSettings(p: ReaderSettingsProps) {
  const { lang: site } = useSiteLang();
  const c = COPY[site === "ta" ? "ta" : "en"];
  const font = site === "ta" ? "font-site-tamil" : "";
  const [open, setOpen] = useState(false);
  /** The sheet's two views: the settings, or the meaning-language list (drilled into). */
  const [view, setView] = useState<"main" | "lang">("main");
  const [meaningOn, setMeaningOn] = useMeaningOn();
  const cur = p.langs.find((l) => l.id === p.lang) ?? p.langs[0];
  const [script, pickScript] = useQuranScript();
  const sc = SCRIPT_COPY[site === "ta" ? "ta" : "en"];
  const goTitle = useGoToTitle(p.segments ?? []);
  const mode = p.mode ?? "ayah";
  useBackToClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const section = (title: string, body: React.ReactNode) => (
    <section className="border-t border-sand-100 px-4 py-3.5 first:border-t-0">
      <h3 className={`m-0 mb-2.5 text-[13px] font-semibold text-[#5a625e] ${font}`}>{title}</h3>
      {body}
    </section>
  );

  return (
    <>
      <button
        type="button"
        aria-label={c.open}
        data-tip={c.open}
        data-tip-align="end"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setView("main");
          setOpen(true);
        }}
        className={`${PHONE_ONLY} h-[46px] w-[46px] place-items-center rounded-[14px] border border-sand-200 bg-white text-primary-700 shadow-[0_2px_8px_rgba(15,46,37,.06)]`}
      >
        <SiteIcon name="sliders" size={22} />
      </button>
      {/* On <body>: the stuck nav's backdrop blur would make the sheet fixed to the nav bar instead of the screen. */}
      {open &&
        createPortal(
        <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={c.title}>
          <button type="button" aria-label={c.close} tabIndex={-1} onClick={() => setOpen(false)} className="absolute inset-0 cursor-default border-0 bg-black/45" />
          <div className="absolute inset-x-0 bottom-0 mx-auto flex h-[88dvh] max-w-[560px] flex-col overflow-hidden rounded-t-[26px] bg-white text-primary-900 shadow-[0_-18px_40px_rgba(8,27,22,.25)]">
            <div className="relative flex items-center gap-2 border-b border-sand-100 px-4 pb-3 pt-4">
              <span aria-hidden="true" className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-sand-300" />
              {view === "lang" && (
                <button type="button" onClick={() => setView("main")} aria-label={c.back} data-tip={c.back} className="-ml-2 grid h-10 w-10 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-primary-700 hover:bg-[#eef6f1]">
                  <SiteIcon name="chevronLeft" size={20} />
                </button>
              )}
              <h2 className={`m-0 min-w-0 flex-1 truncate text-base font-semibold ${font}`}>{view === "lang" ? c.langTitle : c.title}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label={c.close} data-tip={c.close} data-tip-align="end" className="grid h-10 w-10 flex-none cursor-pointer place-items-center rounded-full border border-sand-200 bg-white text-primary-700">
                <SiteIcon name="close" size={18} />
              </button>
            </div>
            {view === "lang" ? (
              <div className="flex min-h-0 flex-1 flex-col pt-3">
                <LangList
                  langs={p.langs}
                  value={p.lang}
                  withSwitch={false}
                  label={c.langTitle}
                  listClass="pb-[max(12px,env(safe-area-inset-bottom))]"
                  onPick={(id) => {
                    p.onLang(id);
                    setView("main");
                  }}
                />
              </div>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(12px,env(safe-area-inset-bottom))]">
                {section(c.script, <Segmented stretch label={sc.label} value={script} onPick={pickScript} options={[{ id: "uthmani", text: sc.uthmani }, { id: "indopak", text: sc.indopak }]} />)}
                {section(textSizeLabel(site === "ta"), <TextSizeControl stretch />)}
                {p.onMode && section(c.mode, <Segmented stretch label={c.mode} value={mode} onPick={p.onMode} options={[{ id: "ayah", text: c.modes[0], icon: "list" }, { id: "read", text: c.modes[1], icon: "book" }]} />)}
                {mode === "ayah" && section(c.scene, <Segmented stretch label={c.scene} value={p.visual} onPick={p.onVisual} options={[{ id: "video", text: c.scenes[0], icon: "video" }, { id: "image", text: c.scenes[1], icon: "image" }]} />)}
                {mode === "ayah" &&
                  section(
                    c.meaning,
                    <div className="overflow-hidden rounded-2xl border border-sand-200">
                      <button type="button" role="switch" aria-checked={meaningOn} onClick={() => setMeaningOn(!meaningOn)} className={`flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 border-0 bg-white px-3.5 text-left font-[inherit] ${font}`}>
                        <span className="flex min-w-0 flex-col">
                          <span className="text-sm font-semibold text-primary-900">{c.show}</span>
                          <span className="text-xs text-[#5a625e]">{meaningOn ? c.showOn : c.showOff}</span>
                        </span>
                        <Switch on={meaningOn} />
                      </button>
                      <button
                        type="button"
                        disabled={!meaningOn}
                        onClick={() => setView("lang")}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-3 border-0 border-t border-sand-100 bg-white px-3.5 text-left font-[inherit] text-sm ${font} ${meaningOn ? "cursor-pointer hover:bg-sand-50" : "cursor-default opacity-45"}`}
                      >
                        <span className="flex items-center gap-2.5 text-primary-900">
                          <TranslateIcon width={19} height={19} className="flex-none text-primary-700" />
                          {c.language}
                        </span>
                        <span className="flex min-w-0 items-center gap-1.5 text-[#5a625e]">
                          <span lang={cur?.id} className="truncate font-medium text-primary-700" style={cur?.font ? { fontFamily: cur.font } : undefined}>
                            {cur?.label}
                          </span>
                          <SiteIcon name="chevronRight" size={16} />
                        </span>
                      </button>
                    </div>,
                  )}
                {p.segments && p.onGo && (
                <section className="border-t border-sand-100 pt-3.5">
                  <h3 className={`m-0 mb-1.5 px-4 text-[13px] font-semibold text-[#5a625e] ${font}`}>{goTitle}</h3>
                  <GoToList
                    inset
                    segments={p.segments}
                    grid="grid-cols-6 phoneland:grid-cols-10"
                    onGo={(s, a) => {
                      setOpen(false);
                      // After the sheet (and its scroll lock) is gone.
                      requestAnimationFrame(() => requestAnimationFrame(() => p.onGo?.(s, a)));
                    }}
                  />
                </section>
                )}
              </div>
            )}
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
