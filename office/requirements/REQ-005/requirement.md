# REQ-005 — One meaning voice: Cruz (male) only, everywhere

Source: owner decision 2026-12-11 (`office/decisions.md`, last row). Related: REQ-001 design (`effectiveMeaningVoice()`,
picker hidden for single-voice languages) — REQ-005 makes **every** language single-voice, Tamil and English included.

## The ask, in plain words
The female meaning voice (Lora) is removed from the app and the website. The meaning is always read by Cruz (male).
Nobody can choose a voice any more: the Male / Female choice disappears, and no text talks about choosing a voice.
Listeners who had saved the female voice simply hear Cruz. The Lora files on R2 stay where they are (not deleted).

## Why
Owner decision (2026-12-11). One voice for all languages; REQ-001..004 already generate Cruz only.

## What exists today (checked on `origin/main` 6bcbeeb0, 2026-12-11)
- `src/lib/data/meaningAudio.ts`: `MeaningVoice = "cruz" | "lora"`, `MEANING_VOICES` (Male / Female), prefs in
  localStorage **`huda:meaning-audio`** `{ on, voice, only }`; a saved `"lora"` is accepted today.
  Manifest v1 lists **cruz and lora, en + ta, 114 Surahs each**, Isti'adhah for both.
- `src/lib/data/meaningTimings.ts`: fetches `/data/meaning-timings/<voice>/<lang>/<surah>.json` (repo `public/`, both folders exist).
- App: `MeaningAudioGroup.tsx` renders the Voice radio group (used by `SettingsPages.tsx` and `ImmersiveHeader.tsx`);
  sub-line "After each ayah, in the voice you choose."; `ImmersiveHomeClient.tsx` passes `meaningPrefs.voice` to every URL /
  has / timing helper (Surah, Juz, Bismillah, Isti'adhah, meaning-only, `CenterVerseDisplay`, RecordStudio `meaning.voice`).
- i18n `src/lib/i18n/pickers.ts`: `Voice`, `Male`, `Female`, "After each ayah, in the voice you choose." (10 UI languages).
- Website (`src/app/(site)`, `src/components/site`) — places that **use Lora**:
  `features/meaning-audio/MeaningAudioClient.tsx` (`voice="lora"`), `about/AboutClient.tsx` (`voice="lora"`),
  `home/HomeClient.tsx` (cards alternate cruz / lora, `voiceOf`), `blog/[slug]/BlogPostClient.tsx` (clip "2:255" voice lora),
  `components/site/WebPreview.tsx` (voice "lora"); `useRecitation.ts` / `AyahDemo.tsx` type comments mention lora.
- Website copy about **choosing the meaning voice**: MeaningAudioClient `m34` "Voice" / `m35` "Pick the voice you like" (+ ta),
  `FeaturesClient.tsx` "…with a voice you choose.", `learn/[slug]/content.ts` meaning-audio body "Choose the voice you like." (+ ta twin).
  (Copy about choosing a **reciter** — "51 voices", "Pick the voice you love" for reciters — is unrelated and stays.)
- "What's new" (`whats-new/WhatsNewPage.tsx`): no entry about voices today.
- `public/sw.js` does not cache audio; scripts (`build-meaning-audio.mjs`, `build-meaning-timings.mjs`) still know lora.

## In scope
1. App: one meaning voice. Every meaning clip, Isti'adhah, Bismillah and timing request uses Cruz, in every language,
   Surah player, Juz player, both modes (Ayah + meaning, Meaning only), reading view highlight, RecordStudio/share.
2. Hide the Voice choice in Settings › Translation and in the header's translation sheet; drop the "voice you choose" wording
   (new neutral sub-line, translated in all 10 UI languages; unused `Male` / `Female` strings removed).
3. Saved prefs: a stored `voice: "lora"` (or any unknown value) is read as Cruz, no error, other prefs (`on`, `only`) kept.
4. Website: every demo/preview uses Cruz; remove the "Voice / Pick the voice you like" item and "with a voice you choose" /
   "Choose the voice you like" (meaning context) in en and ta.
5. Manifest / code: Lora no longer listed as playable, so no helper can build a Lora URL.
6. "What's new": one short entry (en + ta) — "Meaning read aloud in one voice". (Assumption; drop if the owner says no.)

## Out of scope
- Deleting or moving any Lora file on R2 (keep them) or the repo Lora timings (`public/data/meaning-timings/lora`, keep, unused).
- New audio generation, reciter voice choice, other languages' content (REQ-001..004).
- Generation scripts may keep their lora option (not shipped to listeners).

## Constraints
- Shared working copy: branch from `main` explicitly; PR → preview link → owner OK → merge (task workflow).
- Bump `public/sw.js` VERSION if cached JS/HTML changes need it.
- Must not break REQ-001 `effectiveMeaningVoice()` plan: implement it as "always cruz".

## Open questions
None blocking. Assumption to confirm in the report: the "What's new" entry (scope item 6).
