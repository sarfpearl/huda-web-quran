# REQ-001 — Hindi meaning audio (pilot first, then whole Quran; male voice only)

Source: owner task `office/inbox/TASK-20261211-102051.md` (voice-typed Tamil, 2026-12-11):
"Tamil and English meaning voice is finished. Next let's do Hindi. I've set it up in Gemini. I'll put the amount (credit) into it."

## Owner decisions (2026-12-11, phone reply, `office/activity.jsonl` PhoneReply) — open questions closed
1. **Pilot first, for the first 4 languages together** (`office/meaning-audio-language-order.md`): Indonesian (REQ-002),
   Urdu (REQ-003), Bengali (REQ-004), Hindi (this REQ). Each pilot = Surah 1 + Surah 108 + Isti'adhah.
   The whole Quran for a language starts **only after the owner listens to its pilot and says OK**.
2. **Male voice (Cruz) only** for every new language. If the listener picked the female voice, these languages still play Cruz.
3. **Read the same translation the app shows** for that language — Hindi = Azizul Haque al-Umari (`qurancom:122`).
   Clean footnote/marker junk in the text first (same cleaned text on screen and in the audio).
4. **Batch API only.** Budget for the 4 languages, male only: ≈ ₹3,300 + 10% re-takes = **up to ₹4,000 GST-incl., shared across
   REQ-001..004**. Owner set the AI Studio cap to ₹7,000 (cap counts the pre-discount price; ₹5,768.81 / ₹7,000 shown on 2026-12-12). If the running total looks like
   going over ₹4,000, **stop and ask**. Everything (pilots + approved full runs) must finish **before 2027-01-01**.

## The ask, in plain words
When the translation language is **Hindi**, "Read the meaning aloud" should work exactly as it does today
for Tamil and English: after each ayah the recitation pauses and a voice reads that ayah's Hindi meaning,
with the Hindi words lighting up as they are read. **Male voice (Cruz) only** (owner 2026-12-11: no female voice for Hindi or any new language), all 114 Surahs (after the pilot is approved),
Surah player and Juz player, "Ayah + meaning" and "Meaning only".

## Why
Hindi is already a translation language in the app (text shown, Surah-name announcement in Hindi already
exists), but the meaning voice is English/Tamil only — Hindi listeners see "अभी केवल अंग्रेज़ी और तमिल।"
and the switch is greyed out. Google's TTS price doubles on **2027-01-01**, so generating now costs half.

## What exists today (checked 2026-12-11)
- Generator: `scripts/generation/build-meaning-audio.mjs` (Gemini 3.8 Flash TTS, Batch API, `--split=200`,
  `--max-usd`, resume via `batches.json`). Languages hard-wired: `LANGS = { en, ta }`, text read from
  `public/data/quran-verses/<s>.json` fields `textEnglish` / `textTamil`.
- Output: one MP3 per ayah `<voice>/<lang>/<SSS><AAA>.mp3`, `001000.mp3` = Isti'adhah; R2 path
  `/audio/meaning/v1/...`; `src/lib/data/meaningAudioManifest.json` lists ready Surahs per voice/lang.
- App gating: `src/lib/data/meaningAudio.ts` — `MeaningLang = "en" | "ta"`, `isMeaningLang()` true only for
  en/ta; `meaningTimings.ts` and `ImmersiveHeader` / `ImmersiveHomeClient` / `CenterVerseDisplay` use it.
- Word timings: `scripts/generation/build-meaning-timings.mjs` + `docs/meaning-word-sync-spike/aligner.py`
  (aeneas, `LANG = {"en":"eng","ta":"tam"}`) → `public/data/meaning-timings/<voice>/<lang>/<s>.json`;
  Isti'adhah timings via `align-istiadhah-meaning.py` (Whisper, TEXT has en/ta only).
- Meaning stops (`meaningStops.json`) are per reciter, language-independent — reused as is.
- Hindi text: `public/data/quran-translations/hi/<s>.json` (edition `qurancom:122`, Azizul Haque al-Umari),
  6,236 ayahs, 857,113 characters (Tamil 1,212,058; English 855,347).
- Hindi Surah-name announcement already built (`audio/prelude/names/hi/001–114.mp3`, `SURAH_NAME_MEANING_LANGS` has `hi`) — nothing new there.
- `CANONICAL_ISTIADHAH` / `CANONICAL_BISMILLAH` (`src/lib/data/quranVerses.ts`) have English + Tamil text only — no Hindi.

## In scope
0. **Pilot:** Hindi clips for Surah 1 (7 ayahs) + Surah 108 (3 ayahs) + Isti'adhah, Cruz, Batch API (≈ 524 chars, < ₹3);
   owner listens, then OK / changes. Pilot run together with REQ-002..004.
1. After pilot OK: Hindi meaning clips for all 6,236 ayahs + the Isti'adhah ("ayah 0"), male voice (Cruz) only = 6,237 clips, Batch API. If the listener has chosen the female voice, Hindi meaning plays in Cruz.
2. Clean the Hindi source text before TTS (stray footnote markers seen: 16:57 `वह[2!]`, 26:61 `जाने[12)`), and the same fix in the text shown.
3. A Hindi Isti'adhah line (and Bismillah if the prelude needs its own text) added to the canonical texts.
4. Wire `hi` through generator, manifest, upload, app gating (`MeaningLang`), Hindi word timings + highlight.
5. Player: translation = Hindi → meaning audio available exactly like en/ta (Surah + Juz, both modes, tap-a-word rules from PR #156).
6. UI copy "English and Tamil only, for now." updated (all 10 UI languages) for languages still without audio.
7. Docs: `docs/TODO.md` meaning-audio section + cost ledger updated.

## Out of scope
- Other languages — Indonesian REQ-002, Urdu REQ-003, Bengali REQ-004 (same pilot); Persian onward = later REQs.
- New voices, re-generating English/Tamil, changing the Hindi translation edition.
- Surah-name announcement (Hindi already done).
- Meaning stops (reused unchanged).

## Constraints
- **Spending:** owner approved up to ₹4,000 GST-incl. for REQ-001..004 together (Batch API only). Over ₹4,000 → stop and ask.
  Full-Quran run for a language only after its pilot is approved.
- Generate **before 2027-01-01** (price doubles). Batch results can take up to 24 h; leave buffer — start by ~2026-12-20.
- AI Studio spend cap counts the pre-discount price: set the cap ≈ 2× the real budget.
- **Cap update (owner, 2026-12-12, from the phone):** the AI Studio spend cap is **₹7,000** (not ₹8,000), and the console
  shows **₹5,768.81 / ₹7,000**. Read as used so far, only ≈ ₹1,231 of the cap is left (pre-discount ≈ ₹615 real) — less
  than the Hindi full run needs (≈ ₹870–900 real ≈ ₹1,800 on the cap). **Before any full-Quran batch: confirm with the
  owner what ₹5,768.81 is (used or left) and whether to raise the cap.** Pilots (< ₹3) can still run.
  **Answered (owner, 2026-12-12):** ₹5,768 is **spent**; ≈ ₹1,231 of the ₹7,000 cap remains. The Hindi full run
  (≈ ₹1,800 on the cap) does not fit → **no full-Quran batch until the owner raises the cap** (open question to owner).
  **Cap raised (owner, 2026-12-12 22:45):** AI Studio monthly cap now **₹8,000**; console ₹5,768.81 / ₹8,000 (real spend so
  far ₹2,880 after the Batch discount). ≈ ₹2,231 left on the cap (≈ ₹1,115 real) → the Hindi full run (≈ ₹1,800 on the cap,
  ≈ ₹870–900 real) fits; shared real total ≈ ₹3,780 < ₹4,000. Cap resets on the 1st of each month (PST). Full run still
  only after the owner approves the Hindi pilot.
- Tier-1 quota: 100k active batch tokens (script already waits on 429).
- Ayahs over ~220 characters come back without audio (`OTHER`): 1,012 Hindi ayahs are > 220 chars → `--split=200` re-run expected.
- Media lives in `../huda-media` (use `mediaPath()`); upload to R2 before merging code that needs it.
- Shared working copy: branch from `main` explicitly, no blind `git add -A`. Task → branch + PR → preview link → owner OK → merge.
- Previews need NEXT_PUBLIC_* env vars for Preview before judging silence.

## Cost estimate (Hindi, male voice only, whole Quran, Batch API)
- Method 1 (script formula, 857,113 chars, assumed 12.5 chars/s — Hindi rate not measured yet): ≈ 19 h audio per voice,
  ≈ $7.9 per voice → $15.9 estimate; script runs ≈ 18% high → ≈ **$13.4 real**.
- Method 2 (real ledger: en+ta whole Quran ≈ $33 for 2.07 M chars × 2 voices ≈ $8 per M chars per voice): 0.857 M × 2 × $8 ≈ **$13.7**.
- Both voices would be ≈ ₹1,600 GST-inclusive; **male only (owner 2026-12-11) ≈ ₹790–800** (language-order table: ₹790),
  + ~10% re-takes / splits → ≈ ₹870–900. After 2027-01-01 ≈ double.
- Shared budget REQ-001..004: id ₹1,029 + ur ₹739 + bn ₹734 + hi ₹790 = ₹3,292, + 10% ≈ ₹3,620 → **cap ₹4,000 GST-incl.**
  AI Studio cap (owner) ₹8,000 pre-discount (raised back from ₹7,000 on 2026-12-12; ₹5,768.81 used).
- Pilot (Surah 1 + 108 + Isti'adhah, male voice): < ₹3.

## Risks
- Hindi speaking rate unknown → pilot measures it and fixes `charsPerSecond` before the full run.
- aeneas/espeak Hindi (`hin`) alignment quality unproven → pilot checks highlight on a few Surahs; fallback = Whisper-based alignment (as Isti'adhah).
- Gemini Hindi pronunciation of Arabic names/terms (अल्लाह, फ़रिश्ते) — owner listens to the pilot.
