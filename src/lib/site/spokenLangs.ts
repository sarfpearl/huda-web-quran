import meaningManifest from "@/lib/data/meaningAudioManifest.json";

/** Which languages the meaning is spoken in, read from the app's own meaning
 *  audio manifest, so the site follows the app as languages are added (owner
 *  2026-11-23): up to three are named, "more on the way"; beyond that, the
 *  first two are named and the rest counted. */
const SPOKEN_LANG_NAMES: Record<string, [string, string]> = {
  ta: ["Tamil", "தமிழ்"], en: ["English", "ஆங்கிலம்"], hi: ["Hindi", "ஹிந்தி"], ur: ["Urdu", "உருது"],
  bn: ["Bengali", "வங்காளம்"], id: ["Indonesian", "இந்தோனேசியம்"], ml: ["Malayalam", "மலையாளம்"], ar: ["Arabic", "அரபி"],
};
export function spokenLangsLine(ui: "en" | "ta"): string {
  const k = ui === "ta" ? 1 : 0;
  const order = ["ta", "en", "hi", "ur", "bn", "id", "ml", "ar"];
  const live = Object.entries(meaningManifest.surahs.cruz as Record<string, number[]>)
    .filter(([, list]) => list.length > 0)
    .map(([l]) => l)
    .sort((a, b) => (order.indexOf(a) + 99) % 99 - (order.indexOf(b) + 99) % 99);
  const name = (l: string) => SPOKEN_LANG_NAMES[l]?.[k] ?? l;
  if (live.length <= 3) {
    const list = live.map(name).join(ui === "ta" ? ", " : live.length > 2 ? ", " : " and ");
    return ui === "ta" ? `இப்போது ${list}; மேலும் மொழிகள் விரைவில், இன் ஷா அல்லாஹ்.` : `${list} today, more languages on the way, in shā’ Allāh.`;
  }
  const more = live.length - 2;
  return ui === "ta"
    ? `${name(live[0])}, ${name(live[1])} உட்பட ${live.length} மொழிகளில்; மேலும் வருகின்றன, இன் ஷா அல்லாஹ்.`
    : `${name(live[0])}, ${name(live[1])} and ${more} more languages, with more on the way, in shā’ Allāh.`;
}

