# Launch prep: does the site measure visitors correctly?

Date: 2026-12-14 · Role: growth-analyst · Read-only audit (no code, no accounts, no spend)

## சுருக்கம் (தமிழ்)
- **இன்று என்ன அளக்கப்படுகிறது:** (1) Vercel Analytics பக்கப் பார்வைகள் மட்டும்; (2) Supabase-ல் பெயரில்லா "கேட்ட நேரம்", "இப்போது கேட்பவர்கள்", ஆதரவு பட்டன் தட்டல்கள். வேறு கருவி (GA4, PostHog) இல்லை. இது தனியுரிமைக்கு நல்லது.
- **குறைகள்:** play, meaning-audio, மொழி மாற்றம், login, tour முடிந்தது/தவிர்த்தது ஆகியவற்றுக்கு நிகழ்வுகள் இல்லை. UTM-ஐ நாமே சேமிப்பதில்லை (இலவச Vercel திட்டத்தில் UTM பார்க்க முடியுமா என்பதை dashboard-ல் சரிபார்க்க வேண்டும்). தளம் ஒரே app என்பதால் /surah, /about போன்ற பக்கங்களின் பார்வைகள் சரியாகப் பதிவாகாமல் போகலாம் (உறுதி செய்ய வேண்டும்).
- **தனியுரிமை:** தற்போதைய அமைப்பு (cookie இல்லை, பெயரில்லா id, IP hash மட்டும்) பயனரின் data கவலைக்கு எதிரானது அல்ல. புதிய கருவி எதுவும் தேவையில்லை; நம் Supabase-லேயே சிறிய "events" அட்டவணை போதும். இது ஒரு பின்னாளைய requirement; இப்போது எதுவும் மாற்றப்படவில்லை.
- **UTM:** `utm_source=<தளம்>&utm_medium=social&utm_campaign=profile|post-<தேதி>`; தேதி `YYYYMMDD` வடிவில்.
- **30 நாள் இலக்குகள்:** கீழே அட்டவணையில். இவை ஊகங்கள், புதிய தளத்தின் அடிப்படை எண்கள் இல்லாததால் முதல் 2 வாரத்தில் திருத்த வேண்டும்.

---

## Question
Does the site measure visitors correctly, respectfully, and well enough to judge a 30-day launch? What should we track, how should social links be tagged, and what targets are realistic?

## Facts (source, date 2026-12-14)

### F1. What analytics exists
| Tool | Where | Evidence |
|---|---|---|
| Vercel Analytics (page views, visitors, referrers) | `<Analytics />` in `src/app/layout.tsx` (root layout, line 94); `@vercel/analytics ^2.0.1` in package.json | Live `/_vercel/insights/script.js` returns 200 (the project has it enabled) |
| Own anonymous stats in Supabase | `quran_listens` (seconds per browser id per Surah/Juz), `quran_presence` (live heartbeat), `support_taps` (UPI/Ko-fi taps), `dashboard_snapshots`, `feedback`, comments/likes | migrations `20260924130000`, `20261031120000`, `20261120120000`; `SurahListenCounter.tsx`; `src/lib/supportTaps.ts` |
| Admin dashboard | `/admin/dashboard` shows unique viewers, 24h viewers, live listeners, top Surahs/Juz by listeners and seconds | `20261031120000_dashboard_snapshots.sql` |
| GA4, PostHog, Plausible, Umami, GTM, Clarity, Sentry | Not found in code or in the live home page HTML | grep of `src`, `package.json`; live fetch of `/`, `/about`, `/whats-new`, `/privacy`, `/surah/1` |

The Vercel script is added by the browser after load, so it does not show in the page source; the live check is the script URL answering 200, not a view of data. I have no access to the Vercel dashboard, so real visit numbers are MISSING.

### F2. Does it fire on every page?
- Fact: one `<Analytics />` in the root layout covers every Next route (`/`, `/surah/..`, `/juz/..`, `/privacy`, `/whats-new`, `/admin/*`).
- Fact: the site is mostly one app. `/about` is an in-app overlay of the home page (no `src/app/about`), and `ImmersiveHomeClient.tsx` (lines ~1898, 1909) changes the address with `history.replaceState` while a Surah plays.
- Inference (not tested): `replaceState` and overlays are not Next navigations, so Vercel may count only the first page of a visit and miss `/surah/N` and `/about` views. Expect "page views" to be closer to "visits" than to "Surah views". Test: open the live site, open 3 Surahs and /about, then see what the Vercel dashboard lists.
- Fact: `/admin/*` pages also load the script, so the owner's own admin visits count as visitors (inference: small effect now, noise at low traffic).

### F3. Privacy
- `office/principles.md`: no rule forbids analytics; stack is free-tier, no new dependencies; privacy section is about secrets and media. A new third-party analytics tool would break "no new dependencies", so none is proposed.
- `office/user-feedback.md` #1 (2026-12-13): one first-time user said the app "uses a lot of mobile data". This is about data use (video, audio), not tracking. Inference: it is still a trust signal; any tracking we add must be tiny (a few hundred bytes per event, batched, nothing on every second) so it never adds to that complaint. Not verified: whether the user also meant privacy.
- Fact: `src/app/privacy/page.tsx` already says what is stored: random browser id, one-way IP hash, "anonymous page statistics: Vercel", listening statistics never linked to an account, no location stored. Vercel Analytics uses no cookies and keeps no personal ids (Vercel's design; to be confirmed in their docs when the requirement starts).
- Gap: the privacy page does not list which events we count. Any new event table needs one added line there (Tamil and English).

### F4. UTM sources
- Fact: no code reads `utm_*` (grep of `src`: none). The app does not store a source.
- Fact: Vercel Analytics records referrer on its own. My recollection (unverified, check the dashboard's Referrers / UTM tabs) is that UTM breakdown and custom events are paid-plan features and the free plan shows only page views and referrers.
- Inference: Instagram, WhatsApp and many in-app browsers hide or strip the referrer, so without UTM most social visits would show as "direct". UTM is the only way to separate platforms.
- Fact: links keep their query string when the app loads (`window.location.search` is preserved on `replaceState`), but a UTM is lost on the first in-app navigation (no stored first-touch).

### F5. Key events today
| Event | Tracked today? | Where / note |
|---|---|---|
| Recitation play | Partly. Listening seconds per browser per Surah/Juz (`add_quran_listen`); no "play started" event | `SurahListenCounter.tsx` |
| Meaning-audio play | No (not separated from recitation) | |
| Language change | No | |
| Login (Google / email) | No event. Supabase Auth keeps its own user list (count of accounts available there) | login live since 2026-12-01 |
| Tour done / skipped | No (`finishStage("tour")` only sets local state) | `src/lib/onboarding.ts` |
| Install prompt, shown / accepted | No | |
| Support tap (UPI / Ko-fi) | Yes, deduped per browser per 30 min | `support_taps` |
| Feedback sent, comment, like | Yes (stored as content) | |
| Source of visit (UTM) | No | |

## What it means
1. We can answer "how many people visit" (Vercel, roughly) and "how much do people listen, which Surah" (Supabase, good). We cannot answer "did new visitors reach first play", "did they finish the tour", "which post brought them", or "does anyone use meaning audio".
2. The three questions that matter for a launch are: did the visitor come from our post (UTM), did they press play (activation), did they come back (retention). Today only part of the second is visible, and only for people who stay listening.
3. A minimal first-party event log in Supabase fits the owner's rules (free tier, no new tool, anonymous, same pattern as `support_taps`).

## Proposed fixes (for a later requirement; nothing changed now)
Ranked by effect over effort.

1. **First-touch source + `app_event` table (small).** On first load, read `utm_source / utm_medium / utm_campaign` (and the referrer host if no UTM) once, keep them in localStorage next to the browser id, send them with the first event only. Add one table `app_events(kind, viewer_id, src, medium, campaign, lang, created_at)` with the same safeguards as `support_taps` (RLS on, one RPC, dedupe, daily cap, no IP, no free text). Show it in the admin dashboard.
2. **Eleven events only, no more (the tracking plan below).** Send them in one batched call, at most one per kind per 30 minutes except where noted; nothing during playback ticks.
3. **Page-view fix and own-visit filter (small).** Confirm in the Vercel dashboard whether `/surah/N` and `/about` views appear; if not, count a `surah_open` event instead of relying on page views. Do not load Analytics on `/admin/*`.
4. **Privacy page: one extra line** listing the events counted (anonymous, no account link, no location). Owner approves the wording.
5. Not proposed: GA4, PostHog, ad pixels, session recording (breaks "free tier, no new dependencies", adds cookies/consent, adds weight to a user who already says data use is high).

## Minimal tracking plan (first-party, free)
Naming: `snake_case`, object_action. Properties allowed: `lang`, `surah` (number), `src` (utm_source), `kind`. Never: name, email, free text, location, IP.

| # | Event | Fires when | Properties | Why it matters |
|---|---|---|---|---|
| 1 | `first_visit` | first load on this browser | src, medium, campaign, lang, device class (phone/desktop) | source split, new vs returning |
| 2 | `tour_done` | tour ends by finishing | steps seen | onboarding completion |
| 3 | `tour_skipped` | Skip / "Just tell me" | step number | where the tour loses people |
| 4 | `play_start` | first recitation play of a session | surah | activation (main metric) |
| 5 | `meaning_audio_start` | meaning audio turned on and starts | lang | is the main feature used |
| 6 | `lang_change` | UI or meaning language changed | from, to | which languages to grow |
| 7 | `login_done` | sign-in completes | method (google/email) | account value |
| 8 | `install_shown` / `install_done` | install guide opened / app installed | platform | install rate |
| 9 | `support_tap` | already exists | kind | keep as is |
| 10 | `share_tap` | share button tapped (if present) | surah | word of mouth |
| 11 | `return_visit` | first open on a new calendar day (derive from event dates; no extra event needed) | none | D1 / D7 / D30 retention |

Primary metric: **activation = a new visitor who presses play within their first visit** (`play_start` / `first_visit`, same 30-day window). Retention = share of first-visit browsers seen again on day 7 (closed 7-day cohorts only: divide matching cohorts, not partial weeks).

## UTM naming scheme
Format: `https://www.hudaguidance.com/?utm_source=<platform>&utm_medium=social&utm_campaign=<campaign>`
- `utm_source`, lowercase, one of: `instagram`, `youtube`, `facebook`, `whatsapp`, `telegram`, `x`, `tiktok`, `threads`.
- `utm_medium`: `social` for posts and bio links; use `story` is not needed. Use `community` for WhatsApp/Telegram groups so a forwarded link is not mixed with our own posts, and `referral` for partner sites.
- `utm_campaign`: `profile` (bio/link-in-bio, permanent); `post-YYYYMMDD` (dated post or reel, e.g. `post-20261216`); add a short topic only when several posts go the same day: `post-20261216-fatiha`.
- Optional `utm_content` for A/B of two reels the same day: `reel-a`, `reel-b`.
- Rules: lowercase, hyphens, no spaces, no Tamil letters in values, no personal names. Keep a log of every link in `office/grow/utm-log.md` (platform, campaign, date, what it points to). Link to a deep path when the post is about a Surah (`/surah/1?utm_...`) so the visitor lands on what they saw.
- Draft is good. Changes: date as `YYYYMMDD`, add `community`/`referral` mediums, add optional `utm_content`.

## 30-day launch KPIs (realistic, to be reset after week 2)
No traffic baseline exists (MISSING: Vercel numbers, Supabase `unique_viewers`), and the product is new with no paid spend, so these are planning guesses, not forecasts. Set them once the owner shares week-1 numbers.

| KPI | How counted | Floor | Target | Stretch |
|---|---|---|---|---|
| New visitors (unique browsers, `first_visit`) | 30 days from first post | 300 | 1,000 | 3,000 |
| Activation: first visit to play | `play_start` / `first_visit` | 25% | 40% | 55% |
| Tour completed or skipped (finished the tour) | (`tour_done`+`tour_skipped`) / `first_visit` | 50% | 70% | 85% |
| Meaning audio tried | `meaning_audio_start` / `play_start` browsers | 15% | 30% | 45% |
| D7 return (closed cohorts) | browsers seen again 7 days after first visit / cohort | 8% | 15% | 25% |
| Accounts created | Supabase Auth count | 10 | 40 | 120 |
| Install (home-screen) | `install_done` / phone visitors | 2% | 5% | 10% |
| Support taps (people) | distinct browsers in `support_taps` | 3 | 15 | 40 |
| Source mix | share of visits with a UTM | 40% | 60% | 80% |
| Reviews/feedback items logged | `office/user-feedback.md` | 5 | 15 | 30 |

Small-sample warning: at 300 to 1,000 visitors, a 5-point swing in any rate is noise. Judge posts only after at least 100 visits from that campaign.

## MISSING
- Real traffic numbers (Vercel dashboard access / export), and whether UTM and referrer tabs exist on the current plan.
- Whether `/surah/N` and `/about` views are counted (needs the 5-minute manual test in F2).
- Supabase counts: unique viewers, accounts, feedback rows (admin dashboard values from the owner).
- Whether the user who mentioned data use also had a privacy worry.

## Actions (top three)
1. **Owner (10 min, free):** open the Vercel dashboard, do the F2 test, send me a screenshot of Visitors, Pages and Referrers for the last 7 days. Decides how much the later requirement must do.
2. **Business analyst:** request "First-touch source and a small anonymous event log" (problem: we cannot tell which post brings people or whether they press play; hurts the owner's launch decisions; evidence F1 to F5; success: the 11 events appear in the admin dashboard with src, no personal data, privacy page updated, payload under 1 KB per session). Must be checked against principles: no new dependency, free tier.
3. **Marketing-specialist:** use the UTM scheme above on every launch link and keep `office/grow/utm-log.md`, starting now, even before the event log exists, since Vercel referrers plus the UTM in the link still let us filter later.

## Lesson for the owner's notes
None.
