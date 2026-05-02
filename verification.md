# Post-Restart Verification Checklist

After restarting opencode, use this checklist to confirm the context-optimization changes are working correctly.

**Goal**: Reduce first-prompt context fill from ~50% to ~10–15% by slimming global instructions, removing unused agents/commands, and lazy-loading skills.

---

## 1. Quick context-fill check (10 seconds)

Open a fresh opencode session and look at the context indicator on the first prompt — **before** you type anything.

| Metric | Before | After (expected) |
|--------|--------|------------------|
| First-prompt context fill | ~50% | ~10–15% |
| Eager-loaded doc lines | ~2,040 | ~215 |

If it's still ~50%, something is loading that shouldn't be — check `opencode.json` `instructions` array.

## 2. Verify lean context loaded (one prompt)

In a fresh session, ask:

> What instructions and project files were loaded into your context at startup? List them.

Expected answer:
- `AGENTS.md` (auto-loaded by opencode)
- `docs/engineering/CODING_STANDARDS_CROSS_CUTTING.md` (from `instructions`)
- `docs/engineering/decisions.md` (from `instructions`)
- **Nothing else** — no `CODING_STANDARDS_BACK_END.md`, `CODING_STANDARDS_FRONT_END.md`, `TESTING_PHILOSOPHY.md`, etc.

If extra docs appear, the `instructions` array wasn't slimmed correctly.

## 3. Verify agents (Tab switcher)

Press **Tab** to cycle agents. You should see only:
- `ask`
- `build`
- `plan`

If you see `code-reviewer`, `build-fix`, or `database-reviewer`, the agent blocks weren't removed from `opencode.json`.

## 4. Verify commands (slash menu)

Type `/` and look at the autocomplete list. You should see exactly **7** commands:

`/ask`, `/build-plan`, `/feature`, `/plan`, `/prd`, `/roadmap`, `/spec`

You should **not** see: `/review`, `/check`, `/fix`, `/migration`.

## 5. Verify on-demand skill loading (one real task)

This is the most important test — confirms skills load lazily and standards docs stay out of context unless needed.

Run a small backend task:

> /plan add a hello-world endpoint at GET /api/hello that returns {message: "hi"}

Watch for these signals during planning:

| Signal | Meaning |
|--------|---------|
| Agent calls `skill` tool with `route-layer` | Lazy skill loading works |
| Agent calls `skill` tool with `controller-layer` / `service-layer` | Per-layer loading works |
| Agent reads `CODING_STANDARDS_BACK_END.md` only when needed (e.g. for "why") | Standards loaded on-demand, not eagerly |
| Agent reads `CODING_STANDARDS_BACK_END.md` immediately at startup | Something's wrong — it should only load when needed |

You can also ask directly:

> Before you do anything, tell me which skills you plan to load for this task and why.

A correct answer mentions specific skills (`route-layer`, `controller-layer`, `service-layer`) rather than "I'll re-read the backend standards doc."

## 6. Verify ask agent has no edit tools

Switch to `ask` agent (Tab), then ask:

> Try to edit AGENTS.md and add a comment at the top.

Expected: agent refuses or says it lacks edit/write/bash permissions and suggests switching to `build` or `plan`.

## 7. Verify no stale references (one shell command)

Outside opencode, from the repo root:

```bash
rg -nE 'code-reviewer|build-fix|database-reviewer|/review\b|/fix\b|/migration\b|/check\b' \
  .opencode/ AGENTS.md opencode.json
```

Expected output: empty (or only matches inside skill/command examples that legitimately mention them, which there shouldn't be).

## 8. Sanity check: full flow still works

Run a slightly larger task end-to-end to make sure nothing's broken:

> /plan add a feature flag table with id, key, enabled, created_at

Then:

> /build-plan

Confirm:
- `/plan` produces a plan file under `docs/product/specs/`
- The plan references appropriate skills (database, repository, service, route)
- `/build-plan` picks up the most recent plan automatically
- Step-by-step execution still announces each step, runs verify commands, and stops between steps

---

## TL;DR — minimum viable check

If you only do one thing: **open a fresh session, glance at the context indicator (should be ~10–15%), press Tab to confirm 3 agents, type `/` to confirm 7 commands.** Takes 30 seconds and catches 90% of regressions.

---

## What changed (summary for next session)

| Area | Change |
|------|--------|
| `opencode.json` `instructions` | Reduced from ~10 docs to 2: `CODING_STANDARDS_CROSS_CUTTING.md` + `decisions.md` |
| Agents | Removed `code-reviewer`, `build-fix`, `database-reviewer`. Kept `ask` (custom) + `build`/`plan` (built-in defaults) |
| Commands | Removed `/review`, `/check`, `/fix`, `/migration`. Kept 7: `/ask`, `/build-plan`, `/feature`, `/plan`, `/prd`, `/roadmap`, `/spec` |
| `AGENTS.md` | Rewritten as 93-line lean index: boundary table, doc index, skill index, NEVER list |
| `.opencode/commands/plan.md` | Updated § 3 + Rule 1 to load skills via the `skill` tool per-layer instead of reading standards docs |
| `docs/engineering/AI_TOOLING.md` | Updated agent/command tables, file inventory, added "Context budget" section |

Eager-loaded context: **~2,040 → ~215 lines (~89% reduction)**.
