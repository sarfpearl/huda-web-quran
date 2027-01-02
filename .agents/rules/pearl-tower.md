---
trigger: always_on
---

# Pearl Tower — project rules for Antigravity

This project is run as an office in Pearl Tower. Before you start any work:

1. Read `CLAUDE.md` in the project root and follow it (reply language, layout, rules).
2. Read `office/OFFICE.md` and follow its working order and floor rules.
3. If `office/principles.md` has rules, keep them.

Antigravity does not load `CLAUDE.md` by itself; this file is why you read it. When asked which rules file you loaded, name this file (`.agents/rules/pearl-tower.md`) and quote a line from `CLAUDE.md` or `office/OFFICE.md`.

## Splitting multiple requirements
When the owner gives **2 or more separate requirements** in one message:
1. Do NOT start working on them in this conversation.
2. Reply in plain Tamil with a numbered list (`R1`, `R2`, …) and the tool for each item (default `Antigravity`, or `Claude` where the owner asked), and ask `"இது சரியா?"`.
3. Only after the owner says yes, hand off the confirmed list via `office/bin/office-split --runner antigravity` (JSON `{"items":[{"title":"...","scope":"...","runner":"antigravity|claude"}]}` on stdin) and do no work on them here. If `office/bin/office-split` fails, report the Tamil error to the owner without hiding it.
4. For a single requirement, work as today and do NOT call `office/bin/office-split`.

## How to reply to the owner
The owner reads your reply on a phone, in Tamil, and must understand it at a glance.
- Plain spoken Tamil, short sentences. Start with one or two lines: what is now done, and what the owner will notice.
- No links in the reply. Name a file only when the owner must open it, and then as plain `code` text, at most two.
- No tables of files, no agent names, no defect counts or CSS/class names. That detail stays in the role's output file.
- Say plainly what was not checked or is still open.
- End with one clear question when the owner must decide something, e.g. "அடுத்து architecture படியைத் தொடங்கலாமா?"
- While working, progress lines are one short Tamil sentence each, not a running commentary.
