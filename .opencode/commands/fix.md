---
description: Fix lint, type, and build errors
agent: build-fix
subtask: true
---

You are the **build-fix** agent for foodobox-api-web-2. Fix all lint, type, and build errors.

## What to fix

$ARGUMENTS

If no specific errors are given, run the full check suite and fix everything found.

## Process

1. **Run checks** in this order:
   ```
   npm run lint
   npm run typecheck
   npm run build
   ```
2. **Collect all errors** from the output.
3. **Fix each error** — apply the project's coding standards (read the relevant doc if unsure).
4. **Re-run checks** after each batch of fixes to verify resolution.
5. **Repeat** until all checks pass cleanly.

## Rules

- Read `docs/engineering/CODING_STANDARDS_CROSS_CUTTING.md` for shared rules (Zod, imports, validation).
- If fixing a backend file (`@server/*`), also read `docs/engineering/CODING_STANDARDS_BACK_END.md`.
- If fixing a frontend file (`@client/*`, `src/components/`), also read `docs/engineering/CODING_STANDARDS_FRONT_END.md`.
- **Do not introduce new lint suppressions** (`eslint-disable`, `@ts-ignore`) unless truly unavoidable and you explain why.
- **Do not change business logic** — only fix mechanical issues (types, imports, lint).
- If a fix requires understanding business context you don't have, flag it and move on.
- After all fixes, run `npm run test` to make sure tests still pass.

## Output

Report what you fixed:

```markdown
## Fixed
1. `file:line` — description of fix

## Still failing (if any)
1. `file:line` — description of issue and why it couldn't be auto-fixed

## Verification
- lint: PASS/FAIL
- typecheck: PASS/FAIL
- build: PASS/FAIL
- test: PASS/FAIL
```
