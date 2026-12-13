/*
 * The first-visit tour (FirstVisitTour): one step per control, in the order
 * the lantern visits them. A step points at the control's `data-tour` name;
 * a step whose control isn't on screen (phone vs desktop, reading mode, no
 * share link yet…) is left out. To add a control to the tour: give it
 * `data-tour="<name>"` and add a step here, with its strings in i18n/tour.ts.
 */

/**
 * Tap-to-try (REQ-007): how the tour sees that the tap worked.
 * sheet: a `[data-tour-sheet~="<target>"]` sheet / panel opened;
 * expanded: the control's `aria-expanded` is true; text-only: the
 * show-controls button appeared; play: the recitation is playing.
 */
export type TryKind = "sheet" | "expanded" | "text-only" | "play";

export interface TourStep {
  /** `data-tour` of the control; none: a card in the middle of the screen. */
  target?: string;
  /** English text — the i18n key (i18n/tour.ts). */
  title: string;
  text: string;
  /** Tap-to-try: the real control can be tapped. Absent = read-only step. */
  try?: TryKind;
  /** The confirmation once it worked (English, the i18n key). Required with `try`. */
  done?: string;
}

/**
 * The translation step: the tap opens the translation sheet (look-only in
 * the tour), so its line says where to turn the meaning on. Owner's choice
 * pending (2026-12-13): this line is the one place to change it.
 */
export const TRANSLATION_DONE = "That's it - turn on the meaning and pick its language here.";
/** Text only, tried: everything is hidden but ⤡ (the lantern points at it);
 *  then, once the user brought them back. */
export const TEXT_ONLY_HIDDEN = "Everything is hidden now - tap here to bring them back. Or tap Next.";
export const TEXT_ONLY_BACK = "That's it - the buttons are back. Tap Next to go on.";
/** A control that can't be tried in the tour (`data-tour-no-try="<why>"`):
 *  the line said instead of the "Tap it" chip. */
export const NO_TRY_LINES: Record<string, string> = {
  location: "After the tour, tap here to share your location and see today's prayer times.",
};
/** Under the opening card. */
export const TOUR_INTRO_NOTE = "You'll tap the real buttons. Nothing you try is kept.";
/** The "Tap it" chip, and what a screen reader hears for it. */
export const TRY_PROMPT = "Tap it";
export const TRY_PROMPT_LABEL = "Tap the highlighted button to try it";

export const TOUR_STEPS: TourStep[] = [
  { title: "A quick look around", text: "A little lantern will show you what each button does. It takes half a minute." },
  { target: "prayer", title: "Prayer times", text: "The prayer of the hour where you are. Tap it for the whole day's times.", try: "sheet", done: "That's it - here are today's prayer times." },
  { target: "translation", title: "Translation", text: "Show the meaning under each ayah, in the language you choose.", try: "sheet", done: TRANSLATION_DONE },
  { target: "tajweed", title: "Tajweed & script", text: "Colour the letters by their tajweed rules, or change the Quran script.", try: "expanded", done: "That's it - pick tajweed or the script here." },
  { target: "reciter", title: "Reciter", text: "Choose whose voice recites the Quran for you.", try: "expanded", done: "That's it - choose any voice here. Nothing is changed for now." },
  { target: "text-only", title: "Text only", text: "Hide every button and keep only the ayah on the screen. Tap it again to bring them back.", try: "text-only", done: TEXT_ONLY_HIDDEN },
  { target: "reading", title: "Reading mode", text: "Read the whole Surah page by page, with the recited ayah lit." },
  { target: "browse", title: "Surahs, Juz & search", text: "Find any Surah, Juz or ayah — search by words, topic or voice. Settings are here too.", try: "sheet", done: "That's it - find any Surah, Juz or ayah here." },
  { target: "account", title: "Settings & About", text: "Your settings and About HuDa are here. Sign-in for every device will come here too.", try: "sheet", done: "That's it - your settings live here." },
  { target: "feedback", title: "Feedback", text: "Found a problem or have an idea? Tap the little lantern at the edge and tell us." },
  { target: "install", title: "Add to Home Screen", text: "Keep HuDa on your Home Screen and open it like an app." },
  { target: "favourites", title: "Favourites", text: "The Surahs and Juz you've liked, kept on this device." },
  { target: "bookmark", title: "Bookmark", text: "Mark the ayah you're on and come back to it later." },
  { target: "share", title: "Share", text: "Send a link to this Surah or ayah, or record it as a video to share." },
  { target: "community", title: "Listening together", text: "How many are listening now, how many have listened, and their comments." },
  { target: "play", title: "Play", text: "Start the recitation. Arrows step ayah by ayah; tap the Surah's name to pick another.", try: "play", done: "That's it - this is how playback starts. Tap Next to go on." },
  { title: "You're ready", text: "You can take this tour again any time from Settings." },
];

/** Set once the tour has been finished or skipped in this browser. */
export const TOUR_DONE_KEY = "huda-tour-done";
/** Settings › App tour: shows it again. */
export const OPEN_TOUR_EVENT = "huda:open-tour";
/** The tour opened (detail true) or closed (false) — the full player folds
 *  to its pill meanwhile on tablet / desktop (owner, 2026-11-28). */
export const TOUR_STATE_EVENT = "huda:tour-state";
/** OK on the tour's last card: the compact player opens into the full one,
 *  as when the listener opens it (owner, 2026-12-13). */
export const TOUR_EXPAND_PLAYER_EVENT = "huda:tour-expand-player";

/**
 * One-off tips: a single lantern card for a control that only appears after
 * an action (⤢ → the ⤡ that brings the controls back). Shown once per
 * browser, the first time — `showTourTip(name)` from the action.
 */
export const TIP_STEPS: Record<string, TourStep> = {
  "show-controls": { target: "show-controls", title: "Show the controls", text: "Everything is hidden now. Tap here to bring the buttons and the player back." },
};
export const TOUR_TIP_EVENT = "huda:tour-tip";
export function showTourTip(name: string) {
  window.dispatchEvent(new CustomEvent(TOUR_TIP_EVENT, { detail: name }));
}
