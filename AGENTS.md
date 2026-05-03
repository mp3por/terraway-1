# TerraWay — AI Agent Context

TerraWay is an internal platform for **gas and energy traders** (Next.js 16 + Supabase) that replaces a two-Excel-file workflow (trading file + finance file) with a single source of truth for daily trades, balancing, pricing, and monthly financial reporting. Traders enter or import deals; the system auto-calculates daily balances, values, and margins; finance applies final prices and produces invoice-ready monthly reports; management consumes dashboards. **v1 focuses on daily gas trading**; electricity (hourly balancing) is a later expansion. Multi-role system: **trader, finance, management**.

## Architecture overview

- **Next.js 16** App Router with React 19, TypeScript 5, Tailwind CSS 4
- **Supabase** for auth (incl. anonymous sign-in), Postgres, storage, RLS
- **Preact Signals** for client state, **next-intl** for i18n (`/bg/...`, `/en/...`, Bulgarian default)
- **Zod 4** for validation, **Vitest** + RTL for unit tests, **Playwright** for e2e
- **AWS Amplify** for hosting; Terraform for infrastructure

## Codebase boundaries

`src/lib/` is split into three import boundaries with path aliases:

| Alias | Path | Contains |
|-------|------|----------|
| `@server/*` | `src/lib/server/*` | Controllers, services, repositories, providers, nextjs helpers, Supabase server clients, i18n request config, translation JSON |
| `@client/*` | `src/lib/client/*` | API client (axios), browser auth handlers, browser Supabase client, LanguageSwitcher |
| `@shared/*` | `src/lib/shared/*` | Domain models, auth pure logic, validation schemas, errors, utilities, i18n config, Zod error map, routes |
| `@/*` | `src/*` | Catch-all (components, app pages) |

**Import rules**: Server code never imports `@client/*`. Client code never imports `@server/*`. Both may import `@shared/*`.

## Documentation index

Only `CODING_STANDARDS_CROSS_CUTTING.md` and `decisions.md` are loaded eagerly. Load the rest on demand when the task requires them.

| Document | When to load |
|----------|--------------|
| `docs/WORKFLOW.md` | Understanding the full development lifecycle |
| `docs/engineering/CODING_STANDARDS_BACK_END.md` | Authoritative backend rules — domain models, four-layer architecture |
| `docs/engineering/CODING_STANDARDS_FRONT_END.md` | Component-Service architecture, i18n, browser services |
| `docs/engineering/TESTING_PHILOSOPHY.md` | Test responsibility boundaries, mocking strategy |
| `docs/engineering/VERSION_CONTROL.md` | Branching, PR conventions |
| `docs/engineering/DEPLOYMENT.md` | CI/CD, Amplify, Terraform, env vars |
| `docs/engineering/TECH_STACK.md` | Versions and tooling |
| `docs/engineering/AI_TOOLING.md` | AI commands, skills, agent setup |
| `docs/product/prd.md` | Product overview and feature index |
| `docs/product/features/` | Per-feature documentation |
| `docs/product/specs/` | Version-specific specifications |
| `docs/product/roadmap.md` | Vision, milestones, timeline |
| `docs/product/changelog.md` | User-facing release notes |

## Skills index — load via the `skill` tool when working on the listed task

| Task | Skill |
|------|-------|
| Domain models (read/write/API) | `domain-modeling` |
| Repositories or providers | `repository-layer` |
| Backend services (server-route or admin) | `service-layer` |
| Controllers | `controller-layer` |
| API endpoint handlers | `endpoint-layer` |
| F_UI component wrappers | `f-ui-wrapper` |
| Browser services | `fe-service-layer` |
| Supabase migrations / RLS / storage | `supabase-patterns` |
| Product docs (PRD, features, specs, roadmap) | `product-docs` |

Skills are the authoritative how-to-implement source. Standards docs describe design rationale; load them when you need the "why" behind a pattern.

## Step-by-step execution

When implementing a plan or multi-step task:

1. **Plan-step-based** — Each "step" is one step from the plan file. Complete all of its acceptance criteria before moving on.
2. **Announce before acting** — Before each step, briefly state what you're about to do and which file(s) will change.
3. **Verify after each step** — Run the step's **Verify** command (lint, typecheck, tests). Report results. For plans with e2e or API integration test steps, run `npm run test:api` and/or `npm run test:e2e` as part of Verify.
4. **Update the plan file** — After completing a step, change `**Status: pending**` → `**Status: done**` and check off acceptance criteria. See `/build-plan` for the full status lifecycle.
5. **Update the todo list** — Keep it in sync with plan progress.
6. **STOP and wait** — After completing a step, report results and stop. Do not proceed until the user says "continue" or approves.
7. **Track progress** — Use the todo list to show which steps are done and which remain.

## Database migrations

- Always apply forward with `supabase migration up`.
- **NEVER** use `supabase db reset` on dev or cloud databases — it deletes data.
- **Exception**: `supabase db reset --workdir supabase-test/` is allowed and expected for the isolated test instance.

## What NOT to do

- Do not use dependency types (`User` from Supabase, `Tables<"x">`) in application code — map at the boundary.
- Do not use `z.coerce.*` or Zod format validators (`.uuid()`, `.datetime()`, `.url()`).
- Do not use optional properties (`field?: T`) in domain models — use `field: T | null`. Arrays default to `[]`, never optional.
- Do not create barrel export files (`index.ts`).
- Do not hardcode user-facing strings — use `next-intl` translation keys (add to both `en.json` and `bg.json`).
- Do not import `@client/*` from server code or `@server/*` from client code.
- Do not start the dev server yourself — ask the user.
- Do not run `supabase db reset` on dev/cloud (see Database migrations).
- Do not push to `main` without a pull request.
- Do not add `eslint-disable` or `@ts-ignore` without a clear justification.

When changing a documented pattern, update the relevant doc under `docs/`.

## When a task is ambiguous, architectural, strategic, or underspecified, do not immediately plan or build.

First enter exploration mode:
- map possible interpretations
- generate multiple solution paths
- compare tradeoffs
- surface assumptions and risks
- wait for explicit commitment before implementation

Default workflow:
Explore → Compare → Decide → Plan → Build
