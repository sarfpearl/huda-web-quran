# HuDa Web — Office workflow (Office HQ kit v2)

This project is run like an office and shows up in **Office HQ** as floor **F2**. The main session is the **office floor**: it routes each requirement through the role agents in `.claude/agents/`, and the **delivery-manager** is the only one who reports to the owner.

## Owner's working order (always)
1. **Confirm first.** When a requirement arrives, write back to the owner in plain Tamil what you understood (scope, screens, what done looks like) and ask "இது சரியா?". Start no work until the owner says yes.
2. **UX/UI designs → design-reviewer checks the design** (padding, spacing, alignment, colours, icon colours, type, responsive on phone/tablet/desktop, light and dark, edge content). Only after DESIGN OK does it go to frontend.
3. **Frontend builds → design-reviewer checks the running app again.** DESIGN CHANGES goes back to frontend until DESIGN OK.
4. **Then backend.**
5. **Testing → design-reviewer checks once more with real data** (long text, empty states, many items) next to QA.
6. **Only then show the owner** — clean, verified, with links/screenshots as proof. Never show the owner work that skipped a design check.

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

## Floor rules
- **Principles.** `office/principles.md` holds the few rules every change in this project must keep (the owner's decisions). The business analyst, architect, developers and code reviewer check their work against it; a change that would break a rule goes to the owner first. Only the owner changes it.
- Requirement IDs are `REQ-001`, `REQ-002`, … ; each gets a folder `office/requirements/<REQ-ID>/`.
- Call **delivery-manager** after every step handoff and whenever the owner asks for status; relay its report. Don't report a step done that the manager hasn't verified.
- **Questions go to the `owner-proxy` first** (control room decision desk). It answers routine and technical questions from the owner's recorded decisions and logs them in `office/decisions.md`. Only money, new product choices, human listening or looking checks, approvals and conflicts reach the owner (owner, 2026-12-11).
- If a question truly needs the owner (owner-proxy says so), stop and ask the owner. Don't guess.
- **Logging:** Office HQ hooks log session, subagent start/stop and file edits automatically. Agents still log their *meaning* with
  `office/bin/office-log <agent-id> <idle|working|blocked|review|done|handoff> "<msg>" "<REQ-ID>"` —
  at start, when blocked (write the exact question for the owner), and when done.

## Asking the owner (every agent, every time)
The owner reads in Tamil and is not a developer. A card or message that only says "blocked", or a question without context, is useless to them (owner, 2026-12-11). Every question to the owner — chat reply, report, or the `blocked` log message that becomes a hub card — must be written in plain Tamil and contain all four parts:
1. **என்ன நடந்தது** — what happened, 2–3 plain sentences.
2. **கேள்வி** — one clear question.
3. **வழிகள்** — the options, and what each one will do (cost, time, what changes for users).
4. **பரிந்துரை** — which option you recommend and why.

Don't use technical words (branch, worktree, REQ, PR, batch, manifest…) without saying in a few words what they mean. Never send an empty or one-word blocked card: if you stop, say why and what you need from the owner.
- **Write log messages for the owner, in plain Tamil.** The owner reads them on the phone: one or two short sentences on what was done and what a user of the product will notice. No requirement ids (the id is the last argument), PR numbers, file or function names, tool names; that detail goes in the role's output file.
- **Optional specialists.** Call them only when the requirement needs them: `visual-designer` (step 2: new visual style, icons, store images → `visual.md`), `automation-tester` (step 7: automated tests for new behaviour → `automation.md`), `design-reviewer` (for any change that touches screens it is NOT optional: after design, after frontend and in testing — see the working order above; measures the running app against `ux.md` and the owner's lessons → `design-review.md`; DESIGN CHANGES → back to the developer), `marketing-specialist` (step 8: store text and announcement for a release that reaches users → `marketing.md`). Most requirements need none of them.
- **Paused tasks.** If `office/requirements/<REQ>/PAUSED` exists, the owner paused that requirement to save tokens: do no work on it and start no agent for it until the file is gone. Other requirements continue.
- **Spend tokens with care.** Each role agent has its own model in its file (a small model for light roles, a strong one for design and review): do not override it when you delegate. Brief agents in a few lines that point to files instead of pasting them. Skip steps the requirement does not need (no screens: no UX step; a small change: no architect). One agent per step; do not re-run a step that already passed. Never trade away correctness, tests or acceptance criteria to save tokens.
