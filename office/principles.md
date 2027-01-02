# HuDa Web — Principles

**Status:** Approved by the owner on 2026-12-13. Only the owner changes these rules.

The few rules every change in this project must keep, whatever the requirement. The business analyst, architect, developers and code reviewer check their work against this file. Changing a rule is the owner's decision: an agent that thinks a rule is in the way says so (log `blocked`) and does not work around it.

Keep it short: 5 to 10 rules, each one line, each one checkable ("money is stored as whole paise in Int64", not "code should be good").

## Product
- The meaning-audio voice is Cruz (male) only, in every language including Tamil and English; no voice choice is shown, and existing Lora files on R2 and in the repo are kept, not deleted. [decisions.md 2026-12-11; REQ-005 requirement.md]
- The meaning-audio check keeps its strict rules; no check is loosened (for example flagged turned into review) without the owner's answer. [decisions.md 2026-12-11]
- First-open order stays splash, location, install, tour, and `finishStage("tour")` still runs synchronously in the tap that ends the tour so autoplay starts inside a user gesture. [REQ-007 requirement.md]
- The video setting is stored per device in localStorage with values `always | wifi | off`, default and invalid value read as `wifi`; where Wi-Fi cannot be detected (for example iPhone Safari) "Wi-Fi only" shows a still with a "Play video" button. [REQ-006 requirement.md; decisions.md 2026-12-13]

## Data and privacy
- Never commit `.env*` files; never copy or show the Gemini key; scripts take it from the main folder's `.env` via `--env-file`. [README; decisions.md 2026-12-11]
- All media (artwork, videos, audio, portraits) is served from Cloudflare R2 through `mediaUrl()` / `mediaPath()`, and is uploaded to R2 before merging code that needs it. [README; REQ-002 requirement.md]

## Quality
- Every screen change works on phone and desktop and in RTL languages. [REQ-007 requirement.md]
- Changes go by branch from `main`, then PR, preview link, owner OK, merge; no blind `git add -A`; `public/sw.js` VERSION is bumped when cached JS/HTML changes. [REQ-002, REQ-005 requirement.md; decisions.md 2026-12-11]

## Technology
- Stack stays Next.js 15.5.29 (App Router), React 19, TypeScript, Tailwind CSS, Supabase, hosted on Vercel, with no new dependencies and free tier only for app features. [package.json; README; REQ-006, REQ-007 requirement.md]
- Audio generation uses the Batch API only, a full-Quran run starts only after its pilot is approved, and total spend stays within the owner's approved cap (₹4,000 for REQ-001..004); over the cap, stop and ask. [REQ-001, REQ-002 requirement.md]

_Last changed: 2026-12-13 by Claude, drafted from README.md, package.json, office/decisions.md, office/requirements/REQ-001..007/requirement.md_
