# Next tasks (owner, 2026-11-15)

Start these **after the dashboard task now running is finished**. Owner's answers to
the open questions go into each task before work starts. When work starts, move these
into `docs/TODO.md` through a PR (this file is not committed yet).

Status: owner answered on 2026-11-15 (see "Owner's answers" at the end). Decided: 4, 6, 7.
All decided. Ready to start after the dashboard task.

---

## 1. Quran-reading reminders (notifications) + tell the user in onboarding

- Settings-like place (e.g. a "Reminders" / bell entry in the settings panel) where
  the user picks the time(s): "remind me to read Quran at 6:30 AM".
- Onboarding: on the existing Add-to-Home-Screen step (`InstallGuide.tsx`, flow in
  `src/lib/onboarding.ts`: splash → location → install guide), add a line such as
  "Install the app to get notifications — set a reminder for your Quran reading time".
- Platform facts:
  - iPhone/iPad: web notifications work **only when installed to the Home Screen**
    (iOS 16.4+). Not in Safari tabs.
  - Android Chrome / desktop: work in the browser too, installed or not.
  - The web has no reliable "fire at 6:30 every day" timer on the phone itself, so a
    daily reminder needs a server to send it: Web Push (VAPID) + Supabase table of
    subscriptions + Supabase cron / edge function. Free tier is enough.
- Proposed: show the reminder setting wherever push works (installed app everywhere,
  plus Android/desktop browser); on iPhone Safari show "install the app to turn on
  reminders" instead.

## 2. Feedback stream with a "peeking" button

- One tap → feedback screen opens. Text like "Found an issue or have an idea? Tell me."
  Types: issue / improvement / other.
- Button style: something peeks in from the screen edge now and then, like someone
  peeking through a window while a Surah plays — **not a human, no eyes**. Creative,
  non-human. Ideas: a crescent moon sliding out from the edge, a small lantern (fanoos)
  swinging in, a paper bird / origami dove, a bookmark ribbon tab.
- Must not disturb reading or the existing layout.
- Store in Supabase `feedback` table (free); owner reads it (admin page or dashboard).

## 3. Sponsor / "Buy me a coffee" (support the free app)

- App is free; ask for support with no reward/profit expected ("help keep HuDa free").
- The most creative piece in the app should be here. Can follow the same peeking idea
  as feedback or be different — but **must not disturb the user or the existing layout**.
- Payment goes through an outside free service (we never handle money): e.g. Ko-fi,
  Buy Me a Coffee, UPI link/QR, Razorpay page. Owner picks.

## 4. First-time tour guide

- First browser visit: a guided tour showing what each button/option does.
- Should be a different, creative style (not plain grey tooltips), e.g. a soft lantern
  light that moves from control to control with a short line about each.
- Skip button; can be replayed later from settings. Runs after the existing onboarding
  steps so prompts never stack.

## 5. "Record" button — record a Surah as a visual video and share

- New button next to the existing Share button.
- On Record: hide everything else (top toolbar icons, bottom player); only the
  recitation visuals stay (cinematic background, word highlight, translation —
  Tamil or any language the user has on).
- A small recording indicator + stop icon somewhere.
- Recording includes Arabic recitation audio, and the Tamil (translation) audio if on.
- After Stop → **preview** → **trim** (start/end handles, like video trim) → Share.
- Technical note: screen-recording the page (`getDisplayMedia`) does not work on most
  phones, so the plan is to draw the visuals onto a canvas and record canvas + audio
  inside the app (`MediaRecorder`), then share the file with the Web Share API.

## 6. Login strategy (decision document)

- Problem: user reads on one phone, removes it / switches phone, and loses where they
  stopped (now `src/lib/lastRead.ts` keeps it only in that browser).
- Owner wants a strategy: forced login vs no login vs optional login, and how it fits
  the planned mobile app (all web features and designs will move into the app; web and
  app stay separate products).
- Draft recommendation: **no forced login. Guest first, optional sign-in** ("Save your
  progress across devices") with Google + email magic link via Supabase Auth (free).
  Same account works in web and the future app. (iOS app with Google sign-in also needs
  Sign in with Apple.) Deliver as a short strategy doc for the owner to decide.

---

## Owner's answers (2026-11-15)

1. **Reminders:** OK as proposed (browser on Android/desktop; iPhone only when installed).
2. **Feedback button:** a small lantern (fanoos) swinging in. It must **clearly read as
   "Feedback"** at a glance (e.g. lantern + a small speech bubble / "Feedback" label), so
   users know tapping it opens feedback.
3. **Peeking behaviour:** peeks in fully **once, on the first visit**. After that it stays
   at the edge, very faint. Tap → it comes out clearer, then opens feedback.
   **Screenshot attach is required** (pick from gallery; also "attach this screen" if
   feasible). Owner must be able to see the feedback (Supabase table + storage, read
   in admin/dashboard).
4. **Sponsor payments:** must work for people **worldwide** (UPI is India-only). Owner
   wants the whole amount to arrive, no fees. Findings given to owner:
   - No option is truly 0% end to end for the general public worldwide; card/PayPal
     processing always takes a cut.
   - GitHub Sponsors: 0% from personal accounts, India supported — but the giver needs
     a GitHub account, so not practical for general app users.
   - Ko-fi: 0% platform fee on one-time donations; only the PayPal/Stripe processing fee
     (roughly 3–5% + small fixed fee; check PayPal India's international rate).
   - UPI: 0%, India only.
   - **Decided (owner OK):** India → UPI (0%), rest of the world → Ko-fi.
5. **Tour guide:** starts **right after onboarding**, before the search menu that opens by
   itself a few seconds later. While the tour runs the search menu must not open. After
   the tour's final OK, the search menu may open a few seconds later.
6. **Record video:**
   - Mobile: phone aspect ratio (9:16, WhatsApp Status / Reels). Desktop/tablet: ask
     the user which size they want before recording.
   - HuDa logo + website link (www.hudaguidance.com) in the video.
   - Length plan (**owner OK**, Claude to confirm 10 min is right — checked below): recording runs in real time, so
     Al-Baqarah (~2 h) can't be one video. Before recording, user picks the ayah range
     (default: whole Surah if short). Each video max **10 minutes**; when it reaches 10
     min it stops at the end of the current ayah and offers "Continue as Part 2"
     (videos named "Part 1, Part 2…"). Trim on preview lets them cut it to 60 s for
     WhatsApp Status or ≤3 min for Reels.
   - Check (2026-11-15): keep **10 min max**, user can shorten with the range picker
     and trim. Show hints: WhatsApp Status ≈ 90 s, Reels up to 3 min (some accounts
     longer).
   - Quality (owner, 2026-11-15): **1080p by default**, user can switch to a smaller
     720p in a quality option. File size is set by bitrate; we set it at record time
     (`videoBitsPerSecond`), no second compress pass (slow, loses quality, and
     WhatsApp/Instagram re-compress anyway). Rough sizes to confirm in testing:
     1080p ≈ 3 Mbps ≈ 23 MB/min (10 min ≈ 230 MB); 720p ≈ 1.5 Mbps ≈ 11 MB/min
     (10 min ≈ 115 MB). Usual 1–3 min clips: 1080p ≈ 23–70 MB. Tune bitrate down if
     text/background still look sharp. Save recording chunks to on-device storage
     (OPFS) while recording, not RAM, so long 1080p recordings don't crash Safari.
7. **Login:** guest by default + optional login. **Google + phone number.** When logged
   in, **everything syncs across devices and platforms** (iPhone → Android → desktop):
   last read, settings, bookmarks, reminders, and every other saved preference.
   - Phone OTP is **not free**: since Sept 2024 Firebase phone auth needs the paid Blaze
     plan with no free SMS (India ≈ $0.07 per SMS, unconfirmed); Supabase needs a paid
     SMS provider. Owner's own Firebase app may be using Firebase "test phone numbers"
     (free, fixed numbers/codes, no real SMS) or be on Blaze — to check in its console.
   - Owner's Firebase app is on the Blaze plan (pay-as-you-go), so its SMS are billed,
     just small at low use.
   - **Decided (owner, 2026-11-15): Google + Apple + email login. No phone OTP for now.**
   - Email magic link: Supabase's built-in mail sender is rate-limited; for real users
     use a free SMTP tier (e.g. Resend / Brevo free plan).
   - For the strategy doc: web uses Supabase, the owner's mobile app uses Firebase.
     For one account to sync web ↔ future app, both must use the same login backend —
     decide which one.
