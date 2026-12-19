# HuDa Web — Office workflow (Pearl Tower kit v2)

This project is run like an office and shows up in **Pearl Tower** as floor **F2**. The main session is the **office floor**: it routes each requirement through the role agents — the seven common roles live once in `~/.claude/agents/` (shared by every office), this project's own roles in `.claude/agents/` — and the **delivery-manager** is the only one who reports to the owner.

## Owner's working order (always)
1. **Confirm first.** When a requirement arrives, write back to the owner in plain Tamil what you understood (scope, screens, what done looks like) and ask "இது சரியா?". Start no work until the owner says yes.
2. **Splitting multiple requirements.** When the owner sends **2 or more separate requirements** (or a numbered list of distinct tasks), do NOT start work on any of them in this conversation:
   - Write back a numbered list in plain Tamil (`R1`, `R2`, …) with a short Tamil title, the full scope, and which tool (`Claude` or `Antigravity`) will run each item, then ask `"இது சரியா?"`.
   - After the owner says yes, hand off the confirmed list by running `office/bin/office-split` (passing `{"items":[{"title":"...","scope":"...","runner":"claude|antigravity"}]}` JSON on stdin; add `--runner` if needed) so each item runs as its own separate conversation in Pearl Tower, one after another.
   - If `office/bin/office-split` exits non-zero (e.g. hub unreachable), tell the owner plainly in Tamil using the error it printed — do not pretend it succeeded and do not silently drop any item.
   - For a **single requirement** (even if it has multiple steps or details), work as today in this conversation and do NOT call `office/bin/office-split`.
3. **UX/UI designs → design-reviewer checks the design** (padding, spacing, alignment, colours, icon colours, type, responsive on phone/tablet/desktop, light and dark, edge content). Only after DESIGN OK does it go to frontend.
4. **Frontend builds → design-reviewer checks the running app again.** DESIGN CHANGES goes back to frontend until DESIGN OK.
5. **Then backend.**
6. **Testing → design-reviewer checks once more with real data** (long text, empty states, many items) next to QA.
7. **Only then show the owner** — clean, verified, with links/screenshots as proof. Never show the owner work that skipped a design check.

## The 8 steps (same in every office, in this order)
| Step | Room | Agent |
|---|---|---|
| 1 | Requirements | business-analyst → `office/requirements/<REQ-ID>/requirement.md` (with success criteria), `stories.md` (P1/P2/P3 stories) |
| 2 | UX/UI | ux-designer → `ux.md` (only when there is UI) |
| 3 | Architecture | solution-architect → `design.md` (starts with a principles check), `tasks.md` (developers tick their tasks) |
| 4 | Frontend | frontend-developer |
| 5 | Backend | backend-developer |
| 6 | Review | code-reviewer → `review.md` (CHANGES REQUESTED → back to the developer) |
| 7 | Testing | qa-engineer → `qa.md` (QA FAILED → back to the owner of the bug) |
| 8 | Go Live | release-engineer → `release-notes.md` |

The delivery-manager writes `office/reports/latest.md` after every step and reports to the owner. Skip a step only when it clearly does not apply (say so in the report).

## Step 9 — Grow (after Go Live)
Everything after the product is live sits in one step, **Grow**, with three roles. Call them when the owner asks for it or a release reaches users; none of them publishes, spends money or messages users: those are the owner's decisions.
| Agent | Does | Writes |
|---|---|---|
| marketing-specialist | positioning (`.agents/product-marketing.md`), launch plan, store listing and ASO, what's-new text, social posts, emails, press, ads, web copy and SEO | `marketing.md` |
| video-producer | demo, launch, what's-new and store videos, live slideshows (HyperFrames + FFmpeg); storyboard first, built only after the owner's yes | `video/` |
| growth-analyst | analytics, conversion, onboarding, churn, pricing, A/B tests; turns reviews and feedback into requests for the business analyst (back to step 1) | `growth.md` |
For a release, the files go in `office/requirements/<REQ-ID>/`; for work not tied to one requirement, in `office/grow/<YYYY-MM-DD>-<topic>/`. On the office floor they sit in room 9, Grow, after Go Live (roster `step: 9`); Grow is not a requirement step, so progress stays x/8. After a release that reaches users, the delivery manager names Grow as the next step; the owner decides whether to start it.

## Who does the work: Antigravity first, Claude for decisions (owner's rule, 2026-12-19)
Claude usage must stay low. In every office and on every floor:
- **Give to Antigravity** (runner `antigravity`) every piece of work it can do: writing and changing code (frontend, backend, scripts), unit and UI tests, refactors, docs and copy drafts, repeat edits across files, and design work in Figma once Antigravity can reach Figma (until then Figma stays with Claude). When in doubt, try Antigravity first.
- **Keep with Claude** only: talking with the owner and confirming requirements, product and architecture decisions, code review, design review, QA sign-off, anything about safety, money, deleting or publishing, and work Antigravity cannot do (Mac apps, hooks, hub or launchd changes, Figma until set up).
- **How a step is handed over:** a Claude session (the office floor) runs `bin/agy-runner` from the Pearl Tower repo (`step --task <REQ> --cwd <this project> --brief ...`); `office/bin/office-split` defaults a coding item to `antigravity` unless the item says `claude`. Risky commands (push, delete, publish) stay blocked and go to the owner's phone.
- **The owner checks in Claude Code, so Antigravity's work must show there:** the Claude session that handed the step over reads Antigravity's result and says in its reply, in Tamil, what was done, which files changed, what was denied, and what was not checked. Every Antigravity step goes through code-reviewer (a Claude role) before QA, and the review and the report are written to the requirement folder and `office/reports/latest.md`, which the delivery-manager relays. Antigravity's own conversation also shows in Pearl Tower (marked "Antigravity") through its hooks. Never report an Antigravity step as done without Claude having read its output.

## Which Claude model (owner's rule, 2026-12-19)
- **Sonnet by default** for every new Claude session: the office floor, each requirement's own conversation (REQ sessions), sessions started from Pearl Tower or by another session. This project's `.claude/settings.json` sets `"model": "sonnet"`; a session that starts another passes the Sonnet model explicitly.
- **Opus only for:** solution-architect, code-reviewer, finance-domain-expert, sync-security-engineer (their agent files already say `model: opus`), and a big plan or architecture the owner asks for. Switch a session to Opus only for that work, and say so to the owner.
- Never raise a role's model above what its agent file says to save effort or to "be safe".

## Floor rules
- **Principles.** `office/principles.md` holds the few rules every change in this project must keep (the owner's decisions). The business analyst, architect, developers and code reviewer check their work against it; a change that would break a rule goes to the owner first. Only the owner changes it.
- Notes for a common role that apply only to this project go in this project's `CLAUDE.md` under `## Role notes` (one `### <agent-id>` per role); the agents read them first.
- Requirement IDs are `REQ-001`, `REQ-002`, … ; each gets a folder `office/requirements/<REQ-ID>/`.
- Call **delivery-manager** after every step handoff and whenever the owner asks for status; relay its report. Don't report a step done that the manager hasn't verified.
- If any agent is blocked on a product decision, stop and ask the owner — don't guess.
- **Logging:** Pearl Tower hooks log session, subagent start/stop and file edits automatically. Agents still log their *meaning* with
  `office/bin/office-log <agent-id> <idle|working|blocked|review|done|handoff> "<msg>" "<REQ-ID>"` —
  at start, when blocked (write the exact question for the owner), and when done.
- **Write log messages for the owner, in plain Tamil.** The owner reads them on the phone: one or two short sentences on what was done and what a user of the product will notice. No requirement ids (the id is the last argument), PR numbers, file or function names, tool names; that detail goes in the role's output file.
- **Optional specialists.** Call them only when the requirement needs them: `visual-designer` (step 2: new visual style, icons, store images → `visual.md`), `automation-tester` (step 7: automated tests for new behaviour → `automation.md`), `design-reviewer` (for any change that touches screens it is NOT optional: after design, after frontend and in testing — see the working order above; measures the running app against `ux.md` and the owner's lessons → `design-review.md`; DESIGN CHANGES → back to the developer), `marketing-specialist`, `video-producer`, `growth-analyst` (step 9 Grow, see above). Most requirements need none of them.
- **Paused tasks.** If `office/requirements/<REQ>/PAUSED` exists, the owner paused that requirement to save tokens: do no work on it and start no agent for it until the file is gone. Other requirements continue.
- **Spend tokens with care.** Each role agent has its own model in its file (a small model for light roles, a strong one only for architecture, code review and the finance and security experts; design-reviewer runs on Sonnet since 2026-12-19): do not override it when you delegate. Brief agents in a few lines that point to files instead of pasting them. Skip steps the requirement does not need (no screens: no UX step; a small change: no architect). One agent per step; do not re-run a step that already passed. Never trade away correctness, tests or acceptance criteria to save tokens.
- **Owner's lessons.** When the owner corrects a role's work and confirms the result is right, make sure that rule lands as one line in `~/.pearl-tower/lessons/<agent-id>.md` (or `_all.md` for every role). Every agent reads these before it starts, in every office.
