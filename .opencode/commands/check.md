---
description: Run full validation suite (lint, typecheck, test, build, and conditional API/e2e tests)
agent: build-fix
subtask: true
---

You are running the full validation suite for foodobox-api-web-2.

## What to check

$ARGUMENTS

If no specific check is requested, run all core checks plus any applicable conditional checks.

The user can also explicitly request specific checks: `/check api`, `/check e2e`, `/check all`.

## Process

### Core checks (always run)

Run these commands sequentially and report results:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### Conditional checks (auto-detected)

After core checks, check for the existence of test files and run the corresponding test suites:

- If `e2e/api/` contains `.test.ts` files, also run:
  ```bash
  npm run test:api
  ```

- If `e2e/specs/` contains `.spec.ts` files, also run:
  ```bash
  npm run test:e2e
  ```

**Note**: `test:api` and `test:e2e` require the test Supabase instance to be running (`npm run test:supabase:start`). If it is not running, warn the user and skip these checks (report as SKIPPED).

## Output

```markdown
## Check results

| Check | Status | Issues |
|-------|--------|--------|
| lint | PASS/FAIL | count |
| typecheck | PASS/FAIL | count |
| test | PASS/FAIL | count failed |
| build | PASS/FAIL | — |
| test:api | PASS/FAIL/SKIPPED | count failed |
| test:e2e | PASS/FAIL/SKIPPED | count failed |

### Errors (if any)
1. `file:line` — description

### Summary
<All checks passed / N issues found>
```

If any check fails and the user asked to also fix issues, delegate to the `/fix` command.
