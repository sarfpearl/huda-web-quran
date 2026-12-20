# REQ-005 — Stories

## S1 — Listener hears Cruz only (app)
As a listener, I want the meaning always read by the same male voice, so the app is simple and consistent.
1. Given meaning audio is on (en or ta), When I play any Surah (Ayah + meaning), Then every meaning clip, the Isti'adhah and
   the Bismillah meaning load from `/audio/meaning/v<N>/cruz/<lang>/…`, and timings from `/data/meaning-timings/cruz/<lang>/…`.
2. Given Meaning only mode, When I play a Surah or a Juz, Then only Cruz clips and Cruz timings are requested.
3. Given the Juz player with meaning on, When it plays across Surahs, Then only Cruz clips/timings are requested.
4. Given any screen, any language, any mode, When I check the network log for a full session, Then **no request contains
   `/lora/`** (no Lora clip, no Lora timing).
5. Given en and ta, When a meaning plays, Then the gold word highlight follows the Cruz timings (in sync with the Cruz clip).

## S2 — Old saved female voice becomes Cruz
As a listener who had chosen Female, I want the app to keep working, now in Cruz.
1. Given localStorage `huda:meaning-audio` = `{"on":true,"voice":"lora","only":true}`, When I open the app, Then meaning
   audio is on, Meaning only is kept, and Cruz plays — no console error, no silence, no blank highlight.
2. Given a stored unknown or broken voice value, When I open the app, Then Cruz is used without error.
3. Given the app saves prefs again, When I read localStorage, Then the voice is not `"lora"`.

## S3 — No voice choice anywhere
As a listener, I don't want a choice that no longer exists.
1. Given Settings › Translation or the header translation sheet, When meaning audio is shown (on or off), Then there is no
   Voice / Male / Female control; the On switch and Ayah + meaning / Meaning only remain and work.
2. Given each of the 10 UI languages, When I read the meaning-audio text, Then nothing mentions choosing a voice
   ("in the voice you choose" is replaced by a neutral line, translated in all 10).
3. Given RecordStudio / share of an ayah with meaning, When I record, Then the meaning part uses Cruz audio and timings.

## S4 — Website matches
As a visitor, I want the website to describe and demo what the app does.
1. Given the site pages (home, about, features, features/meaning-audio, blog posts, web preview), When any demo plays the
   meaning, Then it uses Cruz only (no `/lora/` request).
2. Given en and ta site copy, When I read the meaning-audio pages, features and learn guide, Then no text offers a choice
   of meaning voice (male/female, "Pick the voice you like", "with a voice you choose", "Choose the voice you like").
   Reciter-choice copy is unchanged.
3. Given "What's new" (en + ta), When I open it, Then one short entry says the meaning is now read in one voice.

## S5 — Lora files kept
1. Given the release, When R2 is listed, Then the Lora meaning files are still there (nothing deleted); repo Lora timings stay but are not referenced by shipped code.
