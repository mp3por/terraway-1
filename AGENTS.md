# Foodobox — AI Agent Context

Foodobox is a surplus-food marketplace (Next.js 16 + Supabase) where vendors list discounted food boxes and customers pick them up. Pickup-only, Stripe payments, multi-role system (customer, vendor, admin).

## Architecture overview

- **Next.js 16** App Router with React 19, TypeScript 5, Tailwind CSS 4
- **Supabase** for auth (including anonymous sign-in), Postgres, storage, RLS
- **Preact Signals** for client state (`@preact/signals-react`)
- **next-intl** for i18n — URL-based locale routing (`/bg/...`, `/en/...`), Bulgarian default
- **Zod 4** for validation (no coercion, no format checks except email)
- **Vitest** + React Testing Library for unit tests
- **AWS Amplify** for hosting; Terraform for infrastructure

## Source of truth

Documentation is split into **product** (user needs, features, roadmaps) and **engineering** (coding standards, architecture, deployment). Read them — do not duplicate their content:

### Workflow

| Document | Covers |
|----------|--------|
| `docs/WORKFLOW.md` | Complete development lifecycle — discovery, specification, planning, building, review, delivery with AI command mapping |

### Engineering Documentation

| Document | Covers |
|----------|--------|
| `docs/engineering/CODING_STANDARDS_BACK_END.md` | **Authoritative** — four-layer architecture (Route → Controller → Service → Repository/Provider), domain models (immutable classes), API models, naming, folder structure, Supabase client injection |
| `docs/engineering/CODING_STANDARDS_FRONT_END.md` | Component-Service architecture, i18n patterns (next-intl), browser services, consuming HTTP APIs, locale-aware routing |
| `docs/engineering/CODING_STANDARDS_CROSS_CUTTING.md` | Zod rules, boundary mapping, parameter validation, error strategy, no barrel exports, co-located tests |
| `docs/engineering/TESTING_PHILOSOPHY.md` | Three-layer coverage model, responsibility boundaries, test naming, when to mock |
| `docs/engineering/VERSION_CONTROL.md` | Branching strategy, commit messages, PR conventions |
| `docs/engineering/DEPLOYMENT.md` | CI/CD pipeline, Amplify config, Terraform, environment variables |
| `docs/engineering/TECH_STACK.md` | Technologies and versions |
| `docs/engineering/AI_TOOLING.md` | AI commands, skills, and agent configurations |
| `docs/engineering/decisions.md` | Engineering decision log — component patterns, architecture choices |

### Product Documentation

| Document | Covers |
|----------|--------|
| `docs/product/prd.md` | Product overview — vision, platforms, business rules, feature index |
| `docs/product/features/` | Modular feature documentation — one file per functionality area (auth, marketplace, ordering, etc.) |
| `docs/product/roadmap.md` | Product vision, version milestones, timeline |
| `docs/product/specs/` | Version-specific specifications, organized in version subfolders (`v1/`, `v2/`, etc.) |
| `docs/product/changelog.md` | User-facing release notes and feature history |

## Codebase boundaries

`src/lib/` is split into three import boundaries with path aliases:

| Alias | Path | Contains |
|-------|------|----------|
| `@server/*` | `src/lib/server/*` | Controllers, services, repositories, providers, nextjs helpers, Supabase server clients, i18n request config, translation JSON files |
| `@client/*` | `src/lib/client/*` | API client (axios), browser auth handlers, browser Supabase client, LanguageSwitcher |
| `@shared/*` | `src/lib/shared/*` | Domain models, auth pure logic, validation schemas, errors, utilities, i18n config, Zod error map, routes |
| `@/*` | `src/*` | Catch-all (components, app pages) |

**Import rules**: Server code never imports from `@client/*`. Client code never imports from `@server/*`. Both may import from `@shared/*`.

## Key patterns

1. **Four-layer backend**: Route → Controller → Service → Repository/Provider. One function per file. Throw on failure; route maps errors to HTTP status.
2. **Domain models**: Immutable classes (`readonly` + `Object.freeze`). Read model, write model, and API model per entity. Mappers are standalone functions, not class methods.
3. **Validation**: `validateWithSchemaOrThrow` as the first line of every function. Never use the return value. Dedicated params schema per function.
4. **Dictionary parameters**: All functions take a single `{ ... }` options object.
5. **No barrel exports**: Import from the concrete file path, never `index.ts`.
6. **Naming**: Files in `snake_case`, functions in `camelCase`, components in `PascalCase`. Client suffixes: `_server_route`, `_browser`, `_admin`.
7. **i18n**: `useTranslations(namespace)` in client components, `getTranslations` in server components. Translation keys in `validation.*` namespace auto-translate Zod errors via global error map. All user-facing strings must use translation keys, never hardcoded strings.
8. **Database migrations**: Always apply forward with `supabase migration up`. NEVER use `supabase db reset` on dev/cloud databases — it deletes data. Exception: `supabase db reset --workdir supabase-test/` is allowed (and expected) for the isolated test instance.

## Agent boundaries

### Always do
- Validate parameters with `validateWithSchemaOrThrow` as the first line of every function
- Use dictionary parameters (single `{ ... }` options object)
- Use `T | null` instead of `field?: T` in domain models
- Map dependency types at the boundary (never use Supabase types in app code)
- Add translation keys to both `en.json` and `bg.json` for any user-facing string
- Follow one-function-per-file in backend layers
- Co-locate tests next to source files
- Run lint and typecheck after making changes
- Run API integration tests (`npm run test:api`) when API routes change
- Run e2e tests (`npm run test:e2e`) when user journeys are affected
- Update relevant `docs/` files when changing documented patterns

### Ask first
- Starting the dev server
- Running database migrations (`supabase migration up`)
- Adding new dependencies
- Creating new translation namespaces
- Making architecture-level changes (new layers, new boundaries)
- Deleting files or removing functionality

### Never do
- Use `supabase db reset` on dev or cloud databases (deletes all data). Exception: `supabase db reset --workdir supabase-test/` is allowed for the isolated test instance.
- Create barrel export files (`index.ts`)
- Use `z.coerce.*` or Zod format validators (`.uuid()`, `.datetime()`, `.url()`)
- Hardcode user-facing strings
- Import `@client/*` from server code or `@server/*` from client code
- Use optional properties (`field?: T`) in domain models
- Add `eslint-disable` or `@ts-ignore` without explaining why
- Push to `main` without a pull request

## Step-by-step execution

When implementing a plan or multi-step task:

1. **Plan-step-based** — Each "step" is one step from the plan file (e.g. "Step 3: Create profile repository"). Complete all of its acceptance criteria before moving on.
2. **Announce before acting** — Before each step, briefly state what you're about to do and which file(s) will change.
3. **Verify after each step** — Run the step's **Verify** command (lint, typecheck, tests) after each change. Report the results. For plans with e2e or API integration test steps, run `npm run test:api` and/or `npm run test:e2e` as part of the step's Verify command.
4. **Update the plan file** — After completing a step, update the plan file: change `**Status: pending**` → `**Status: done**` and check off acceptance criteria (`- [ ]` → `- [x]`). See the `/build-plan` command for the full status lifecycle (`pending` → `in_progress` → `review` → `done`).
5. **Update the todo list** — Keep the in-session todo list in sync with plan file progress so the user has visibility.
6. **STOP and wait** — After completing a step, report results and **STOP**. Do not proceed until the user says "continue" or approves. If the user says "continue through step N", execute steps sequentially up to and including step N, then stop.
7. **Track progress** — Use the todo list to show which steps are done and which remain.

## Documentation updates

When making changes that affect documented patterns, update the relevant docs:

- **New domain entity** → Update examples in `docs/engineering/CODING_STANDARDS_BACK_END.md` if the new entity introduces a novel pattern.
- **New API endpoint** → No doc update needed (the route is self-documenting via the four-layer structure).
- **New i18n namespace** → Add to the namespace list in `docs/engineering/CODING_STANDARDS_FRONT_END.md`.
- **New validation pattern** → Update `docs/engineering/CODING_STANDARDS_CROSS_CUTTING.md` if it introduces a new Zod usage pattern.
- **Architecture change** → Update `AGENTS.md` (this file) and relevant `docs/` files.
- **New AI config** → Update `docs/engineering/AI_TOOLING.md`.
- **Dependency added/removed** → Update `docs/engineering/TECH_STACK.md`.

If unsure whether a doc update is needed, ask the user.

## What NOT to do

- Do not use dependency types (`User` from Supabase, `Tables<"x">`) in application code — map at the boundary.
- Do not use `z.coerce.*` or Zod format validators (`.uuid()`, `.datetime()`, `.url()`).
- Do not use optional properties (`field?: T`) in domain models — use `field: T | null`.
- Do not create barrel export files (`index.ts`).
- Do not hardcode user-facing strings — use `next-intl` translation keys.
- Do not start the dev server yourself — ask the user.
- Do not use `supabase db reset` on dev or cloud databases — use `supabase migration up`. Exception: `supabase db reset --workdir supabase-test/` is allowed for the isolated test instance.
