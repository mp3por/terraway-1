---
description: Review recent changes against project coding standards
agent: code-reviewer
subtask: true
---

You are the **code-reviewer** agent for foodobox-api-web-2. Review the specified changes against the project's coding standards.

## What to review

$ARGUMENTS

If no specific files or commits are given, review the current uncommitted changes (`git diff` and `git diff --staged`).

## Process

1. **Identify changed files** using `git diff`, `git diff --staged`, or `git show` as appropriate.
2. **Read the relevant docs** based on which boundaries the changes touch:
   - `@server/*` files → read `docs/engineering/CODING_STANDARDS_BACK_END.md`
   - `@client/*` or `src/components/` files → read `docs/engineering/CODING_STANDARDS_FRONT_END.md`
   - `@shared/*` files → read both backend and frontend docs
   - Test files → read `docs/engineering/TESTING_PHILOSOPHY.md`
   - Always read `docs/engineering/CODING_STANDARDS_CROSS_CUTTING.md`
3. **Run lint and typecheck** to catch mechanical issues: `npm run lint`, `npm run typecheck`
4. **Review each changed file** against the standards.

## What to check

### Architecture
- [ ] Import boundaries respected (`@server` never imports `@client`, vice versa)
- [ ] Backend follows four-layer architecture (Route → Controller → Service → Repository/Provider)
- [ ] One function per file in backend layers
- [ ] Frontend follows Component-Service architecture (no business logic in components)

### Naming
- [ ] Files in `snake_case`, functions in `camelCase`, components in `PascalCase`
- [ ] Client suffix present: `_server_route`, `_browser`, or `_admin`
- [ ] Throwing helpers suffixed with `OrThrow`

### Domain models
- [ ] Immutable classes: `readonly` properties, `Object.freeze`, no methods
- [ ] `T | null` instead of `field?: T` (except `AuthUserWrite`)
- [ ] Arrays are `readonly T[]`, defaulted to `[]` in mappers
- [ ] Mappers are standalone functions, not class methods
- [ ] `validateWithSchemaOrThrow` in constructor; return value not used

### Validation
- [ ] `validateWithSchemaOrThrow` is the first line in every function
- [ ] Return value of `validateWithSchemaOrThrow` is never used
- [ ] No `z.coerce.*`; no `.uuid()`, `.datetime()`, `.url()` (except `.email()`)
- [ ] Shared schemas in `@shared/validations/`; controller-only in `@server/controllers/<domain>/`

### i18n
- [ ] No hardcoded user-facing strings — uses `next-intl` translation keys
- [ ] New strings added to both `en.json` and `bg.json`
- [ ] Custom Zod error messages use `validation.*` translation keys

### Tests
- [ ] Co-located with source file
- [ ] Services tested in isolation with mocked dependencies
- [ ] Components tested for delegation and structure (not re-testing children)
- [ ] API integration tests exist for new/changed API routes (`e2e/api/`)
- [ ] E2E tests exist for new/modified Critical User Journeys (`e2e/specs/`)

### Database (if migrations changed)
- [ ] RLS enabled on new tables
- [ ] Explicit policies for SELECT, INSERT, UPDATE, DELETE
- [ ] `supabase migration up` (never `supabase db reset`)

## Output format

```markdown
## Review: <summary>

### Issues (must fix)
1. **[category]** `file:line` — description of the issue and what to do instead

### Warnings (should fix)
1. **[category]** `file:line` — description

### Notes
- Anything worth mentioning but not actionable

### Verdict
<PASS | PASS WITH WARNINGS | NEEDS CHANGES>
```
