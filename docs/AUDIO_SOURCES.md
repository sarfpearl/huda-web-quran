# Audio sources — what each site's own terms say (DRAFT)

Status: **draft, 2026-12-19.** Written by reading each site's own terms pages (links below). Nothing here is legal advice, and nothing is confirmed by the site owners. "Not stated" means the pages we could read do not say it, which is not the same as "allowed".

Pages were read through a fetch tool that sometimes summarised long pages. Everything below is paraphrased; the few short quotes are marked.

## சுருக்கம் (Tamil summary)

| Source | இலவச app-ல் streaming | வணிகம் | Social media video | Attribution |
|---|---|---|---|---|
| mp3quran.net | தெளிவாக இல்லை (privacy பக்கத்தில் ஒரு பொதுவான வரி) | தெளிவாக இல்லை | தெளிவாக இல்லை | தெளிவாக இல்லை |
| quranicaudio.com | தெளிவாக இல்லை | **"about" பக்கம் தடை செய்கிறது** | தெளிவாக இல்லை | தெளிவாக இல்லை |
| everyayah.com | தெளிவாக இல்லை | தெளிவாக இல்லை | தெளிவாக இல்லை | தெளிவாக இல்லை |
| Quran Foundation API terms | அனுமதி (developer terms) | அனுமதி, ஆனால் உள்ளடக்கத்தை விற்கக் கூடாது | அனுமதி, credit உடன் | **தேவை** |
| Gemini TTS | பொருந்தாது (நாம் உருவாக்கியது) | பொது terms படி ஆம் (TTS-க்கான தனி வரி இல்லை) | TTS-க்கு தனி விதி இல்லை | TTS-க்கு தனி விதி இல்லை |

முக்கியமானவை:
1. **quranicaudio.com** தன் "about" பக்கத்தில் வணிகப் பயன்பாட்டைத் தடை செய்கிறது. நம் Word Sync-ன் 9 reciters-ம் இந்த master files-ஐ stream செய்கின்றன. இதுவே மிகப்பெரிய ஆபத்து.
2. **mp3quran.net, everyayah.com** இரண்டிலும் எந்த terms பக்கமும் கிடைக்கவில்லை. எழுத்துப்பூர்வ அனுமதி இல்லை.
3. **Quran Foundation** developer terms கட்டுப்படுத்தும் ஆவணம். அவை வணிகம், social media video இரண்டையும் அனுமதிக்கின்றன, ஆனால் credit வேண்டும்; raw data-வை redistribute செய்யக் கூடாது; cache ஒரு வாரத்துக்கு மேல் கூடாது.
4. **நாம் இன்று இவற்றில் எதையும் நிறைவேற்றவில்லை** என்று தோன்றுகிறது (கீழே "Where HuDa stands").

---

## 1. mp3quran.net

- **We use it for:** most reciters' full-Surah audio (Audio Only), streamed from `server7`–`server16.mp3quran.net` (`src/lib/data/quranReciters.ts`, `audioBaseUrl`).
- **What the site says:**
  - Commercial use: not stated.
  - Social-media video: not stated.
  - Attribution: not stated.
  - Hot-linking/streaming rules: not stated.
  - The only rights text is one sentence in the Privacy Policy: all rights are available to everyone, and any visitor or developer may copy any material or use any link on the sites (quote, 7 words: "any visitor or developer to copy any material"). It does not mention recitations, reciters' own rights, or a licence type. It is not a licence grant.
  - The site has no terms, copyright or licence page linked from its footer.
- **Pages read:**
  - https://mp3quran.net/eng (footer: About, Privacy, API, Timing API, API v4, Contact)
  - https://www.mp3quran.net/eng/about
  - https://www.mp3quran.net/eng/privacy (the Copyrights section)
  - https://www.mp3quran.net/eng/api and https://www.mp3quran.net/ar/api
  - https://www.mp3quran.net/eng/quran-download
- **Not known:**
  - The API v4 docs (https://docs.mp3quran.net) are JavaScript-rendered and returned no readable text, so they may hold terms we did not see.
  - The Contact page (`/eng/contact-us`) and `/eng/timing-api` were not read.
  - Whether the reciters themselves allow commercial use of their recordings.

## 2. quranicaudio.com

- **We use it for:** the master audio of the 9 Word Sync reciters (Sudais, Alafasy, Dosari, Abdul Basit, Minshawi, Hussary, Shuraim, Shatri, Tunaiji) at `download.quranicaudio.com/qdc/...`, plus Dosari's `quran/yasser_ad-dussary/` files. Word timings come from Quran.com (section 4) and must pair with exactly these files.
- **What the site says:**
  - Its "About" page says the mp3s may be downloaded and used for **personal use, free of charge** (quote, 12 words: "Mp3s on this site may be downloaded and used for personal use free of charge").
  - The same page says the files may **not be used commercially**, because many carry rules that stop sale except by publishing companies.
  - It also says the files come from many sources (CD rips, HidayahOnline, DawahAcademy, mp3quran.net, tvquran.com, user uploads, and others), so rights differ file by file.
  - Third-party free web app/streaming: not stated. Social-media video: not stated. Attribution: not stated.
  - The home page only says "Stream or download all the Quran recitations".
- **Pages read:**
  - https://quranicaudio.com/ and https://quranicaudio.com/about
  - https://qul.tarteel.ai/faq, /credits, /docs/downloading-data, /resources/recitation and one sample resource page (`/resources/recitation/abdullah-basfar`, whose licence field reads "Not yet confirmed")
  - The GitHub repo `TarteelAI/quranic-universal-library` (sidebar label "MIT license"; that covers the code, and the page does not say it covers the recordings)
- **Not known:**
  - Whether streaming inside a free app counts as "personal use".
  - The licence of the other QUL recitation pages (only one was checked).
  - `download.quranicaudio.com` itself has no page to read.
  - Contact form (quran.zendesk.com) was not opened.

## 3. everyayah.com

- **We use it for:** per-ayah clips to build a Juz in a chosen reciter's voice (21 reciters, including Shuraim: `EVERYAYAH_FOLDERS` in `quranReciters.ts`).
- **What the site says:** nothing on any page we could load. Commercial use, social-media video, attribution and hot-linking are all **not stated**. The pages are a directory listing, reciter lists with ZIP/MD5 links, and a "Contact Us" link that points to quran.zendesk.com.
- **Pages read:**
  - https://everyayah.com/ and /index.html and /old_index.html
  - https://everyayah.com/data/
  - https://everyayah.com/recitations_ayat.html and /recitations_pages.html
  - https://everyayah.com/data/tools/
  - `/about` and `/faq.html` return 404.
- **Not known:**
  - `/data/.htaccess` is listed but returns 404, so any hot-link rules are unknown.
  - The zendesk contact page was not opened; per-reciter folders may carry their own notices (not checked).
  - Credit by QUL: QUL's credits page thanks EveryAyah.com and QuranicAudio.com for collecting recitations, but states no licence.

## 4. Quran.com / Quran Foundation (word timings, recitation data)

- **We use it for:** word-level timing segments for the 9 Word Sync reciters, fetched once from `api.qurancdn.com/api/qdc/audio/reciters` by `scripts/generation/fetch-reciter-timings.mjs` and stored as `public/data/quran-timings/<reciter>/<surah>.json`. Also Quran.com QPC v4 Tajweed page fonts and word data.
- **Which document applies:** the **Quran Foundation Developer Terms of Service** (last updated 2026-11-20) govern the API. The Quran.com consumer terms are a separate document for the Quran.com service.
- **What the Developer Terms say (paraphrased):**
  - A non-exclusive, revocable licence to build apps and websites with "beneficial Quranic experiences". The APIs are free. The Quran text must not be modified.
  - **Commercial models are allowed** (charging, subscriptions, ads, donations, freemium), as long as the content is shown inside the user experience and **not sold, sublicensed or redistributed**.
  - **Not allowed:** selling or redistributing content or raw API data as a dataset, feed, API, package or download. Putting content or raw data in a public repo, package or downloadable file counts as redistribution.
  - **Caching:** content may not be stored longer than **1 week** unless it is obtained through the Content Sync APIs. A website built from the content must refresh via Content Sync at least every 7 days.
  - **Recitation audio and timing:** the records "contain audio URLs and timing data, not the recording files". Direct audio hosts such as `audio.qurancdn.com` count as Quran Foundation Content. Recording files may be kept no longer than 1 week, except end-user offline downloads (private storage, credit, delete on removal).
  - **Social-media videos:** putting content in a social-media video is an end-user use, not redistribution, **if Quran Foundation is credited** in the video, caption, description or credits. A recitation video stored in or served from an app follows the recording-file rules.
  - **Attribution:** credit Quran Foundation (and the reciter for audio) in a reasonably accessible place. The Connected Apps guide gives the line: "Quran data provided by Quran Foundation." Translations, tafsir and recitations must stay credited to their own sources.
  - **Not allowed:** using the content to train or develop AI/ML models; scraping outside API responses; building ad profiles; exceeding rate limits.
  - Other duties: publish your own privacy policy and terms, TLS 1.2+, report a breach within 24 hours.
- **Quran.com consumer Terms (quran.com/terms-and-conditions):** content is for "personal, non-commercial use only" (section 1.4), no revenue-generating use or public display without written consent (2.3), no scraping or compiling data (2.2). These do not mention the API, and they conflict with the Developer Terms; we read the Developer Terms as the more specific document for API use. The two pages do not reconcile this themselves.
- **QUL (qul.tarteel.ai):** says commercial use of QUL data is allowed but each resource has its own licence, and some need attribution. Word timestamps are credited to Collin Fair, and fonts and images to the King Fahd Complex. It says it has no API. Its recitation segments carry no licence text we could find.
- **Pages read:**
  - https://api-docs.quran.foundation/legal/developer-terms/
  - https://api-docs.quran.foundation/docs/connected-apps/
  - https://api-docs.quran.foundation/
  - https://quran.foundation/
  - https://quran.com/terms-and-conditions (about 75% verbatim, the rest summarised) and https://quran.com/privacy
  - https://qul.tarteel.ai/, /faq, /credits, /resources/recitation, /docs/tutorial-recitation-end-to-end
- **Not known:**
  - Whether a one-time fetch of segment data into our own JSON files counts as "raw data redistribution" or breaks the 1-week cache rule. The terms do not name segment arrays separately; this is our reading of "timing data".
  - Whether we have a Developer Console account or API key. `fetch-reciter-timings.mjs` calls the API without one.
  - The licence of the QPC / King Fahd Complex fonts (no page found).
  - Developer Privacy Packet, Content Sync guide and QUL licence per resource: not read.

## 5. Google Gemini API text-to-speech (meaning audio, Surah-name clips)

- **We use it for:** the meaning audio in 6 languages (Cruz voice) and the Surah-name announcements (`scripts/generation/build-meaning-audio.mjs`, `build-surah-name-audio.mjs`). Generated by us, not copied from a site.
- **What Google's terms say (paraphrased):**
  - Google does not claim ownership of generated content, but may generate the same or similar content for others. The developer is responsible for its use.
  - The services are for developers building for "professional or business purposes", not consumer use. No TTS-specific commercial clause was found.
  - Free vs paid: with **unpaid** services Google may use inputs and outputs to improve its products and humans may review them. With **paid** services (a billing-linked Cloud project) it does not. In the EEA, Switzerland and the UK the paid terms apply even to free use.
  - Attribution/disclosure: only "applicable law" may require it. The use policy forbids misrepresenting where generated content came from.
  - Restrictions that matter later: no building competing models, no extracting model components.
  - SynthID: the DeepMind page names Lyria and NotebookLM audio. Whether Gemini TTS output is watermarked is **not stated**.
- **Pages read:**
  - https://aistudio.google.com/docs/terms (Gemini API Additional Terms, effective 2026-03-23; formerly ai.google.dev/gemini-api/terms)
  - https://aistudio.google.com/docs/speech-generation (about 80% verbatim, the end summarised)
  - https://policies.google.com/terms/generative-ai/use-policy (last modified 2024-12-17; a newer version starts 2027-01-05, not read)
  - https://deepmind.google/technologies/synthid/
- **Not known:**
  - The Google API Terms (developers.google.com/terms), which the Additional Terms include.
  - The voice replication page, pricing page and Data Processing Addendum.
  - Whether our key was on the paid tier when the clips were made (the repo's TODO notes a Batch cost of about $0.52 for one run, which suggests paid, but this is not checked).
  - Whether TTS audio carries a watermark.

## Not covered by any site above

- **Isti'adhah and Bismillah prelude clips** (`audio/prelude/istiadhah-only-prelude.mp3`, `bismillah-prelude.mp3`): the repo does not say whose voice they are or where they came from (git history only shows them added from a scratch folder). **Owner to confirm.**
- **Maher's full-Juz recordings:** source not clear from the code.
- **Translation texts** (not audio): QuranEnc, Quran.com, Tanzil, alquran.cloud. Terms not read here.

## Where HuDa stands (from the repo, not from the sites)

- The Credits page (`src/app/(site)/credits/CreditsPage.tsx`) thanks QuranicAudio, EveryAyah, MP3Quran, SurahQuran.com and Quran.com. It does **not** contain the Quran Foundation line "Quran data provided by Quran Foundation.", and it does not credit the individual reciters.
- `public/data/quran-timings/` (timings for 9 reciters) is served from our own R2. Under the Developer Terms this may count as redistributing raw API data. This needs a decision.
- Nothing in the repo records permission from mp3quran.net, quranicaudio.com or everyayah.com.

## Suggested next steps (for the owner to decide; nothing done)

1. Ask quranicaudio.com (quran.zendesk.com) whether streaming their files in a free app, and any future paid or ad feature, is allowed. This one blocks any commercial plan.
2. Ask mp3quran.net and everyayah.com for written permission or a terms page, using their Contact pages.
3. Check whether we have a Quran Foundation Developer Console account; if not, decide whether to register, and add the credit line to the Credits page.
4. Decide what to do about `public/data/quran-timings/` (Content Sync vs. keeping our own copy).
5. Tell us whose voice the Isti'adhah and Bismillah preludes are.
6. Before any social-media video with recitation: credit Quran Foundation and the reciter in the caption, and do not use a recording from a source that bans commercial use.
