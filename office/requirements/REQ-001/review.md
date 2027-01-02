# Review — PR #313 (REQ-001..004 meaning audio hi/id/ur/bn)

**Verdict: APPROVED** (code-reviewer, 2026-12-11, head 49414fe8) — 2 follow-ups before the full-Quran run.

Checked: meaning-text tests 5/5, tsc pass, translations QA 0 failures; only the 68 listed ayahs changed (bn 44, hi 11, id 11, ur 2) + 58 hi whitespace-only; Bengali hand fixes plausible; honorific expansions correct in context; en/ta unchanged; new langs male (Cruz) only; no secrets.

## Medium (fix before full run)
1. `build-meaning-audio.mjs:147` — `Number(args["max-usd"] ?? 2)`: a malformed value (`30$`, `₹3000`) gives NaN and disables the budget guard. Validate: finite and > 0, else fail.
2. Bengali 4:11 `দু?জন` → `দু'জন`, 2:138 `পারে?আমরা` → `পারে? আমরা` — add to translation-text-fixes.json and rebuild.

## Low / info
3. Batch budget stop uses the estimate only; `--max-usd` is per run — pass the remaining shared budget each run and track the total in the ledger / AI Studio.
4. Nit: invisible NBSP in the ur regex in meaning-text.mjs — write `/ /g`.
5. `foldTimings` not wired yet (expected): align against `spokenText().text`, then fold back.
6. `textFix` replaces the first match only; fine for now.
