# Workflow: Discovery to Delivery

This document outlines the complete development lifecycle for foodobox-api-web-2, from initial problem discovery through production delivery. It maps AI commands to each phase and defines the artifacts and decision points that move work forward.

## Overview

The development lifecycle consists of six sequential phases:

1. **Discovery** — Research problems and explore solutions
2. **Specification** — Define what to build and scope it properly  
3. **Planning** — Translate product specs into engineering implementation plans
4. **Building** — Execute the plan and write code
5. **Review** — Quality gates before merge
6. **Delivery** — Version control, merge, and release

```
DISCOVERY ──→ SPECIFICATION ──→ PLANNING ──→ BUILDING ──→ REVIEW ──→ DELIVERY
    ↑                                                                    │
    └────────────────── feedback loop ──────────────────────────────────┘
```

## Phase 1: Discovery

### Purpose
Research problems, brainstorm approaches, and explore technologies before committing to a solution direction.

### When to Enter
- New feature ideas from user feedback
- Bug reports that need investigation
- Technical debt or performance problems
- Architecture or technology decisions
- "How should we..." questions

### Commands
- **`/ask [question]`** — Primary discovery command (ask agent, read-only)

### Tools Available
- **Context7** — Library and framework documentation (Next.js, Supabase, React, etc.)
- **Web search** — Current articles, tutorials, Stack Overflow discussions
- **GitHub Grep** — Real-world code examples from production projects
- **Codebase search** — Existing patterns and implementations in this project

### Thinking Process
1. **Clarify the problem** — What exactly are we trying to solve? What constraints exist?
2. **Research options** — What approaches are available? How do others solve this?
3. **Evaluate tradeoffs** — What are the pros/cons of each approach?
4. **Consider project fit** — How does each option align with our architecture and standards?

### Example Sessions
```bash
/ask How should we handle vendor payout schedules? Weekly vs monthly vs on-demand?
/ask What's the best way to implement file upload with preview in Next.js 16?
/ask How do other apps handle anonymous user workflows before registration?
```

### Output Artifacts
- Understanding of the problem space
- 2-3 viable approaches with tradeoffs documented
- Alignment with project architecture and constraints
- Research findings and references

### Exit Criteria
- Problem is clearly understood
- Multiple solution approaches identified
- Enough clarity exists to write a specification or make a decision
- Any dependencies or external factors are identified

### Next Phase
- **Specification** (if building something new)
- **Planning** (if approach is clear and just needs implementation)
- **More Discovery** (if research reveals new questions)

---

## Phase 2: Specification

### Purpose
Define what to build, scope it properly using Shape Up principles, and make product decisions that guide development.

### When to Enter
- After discovery clarifies a problem that needs a solution
- When PRD needs to be broken down into implementable versions
- When product decisions need documentation
- When scope cuts are required due to appetite constraints

### Commands
- **`/prd`** — Review or iterate on the PRD
- **`/feature extract <name>`** — Create a new feature file from PRD content
- **`/feature iterate <name>`** — Refine an existing feature file (add/refine requirements, resolve open questions, add Critical User Journeys)
- **`/roadmap`** — Review or iterate on the roadmap
- **`/spec create <version> <description>`** — Create version specification
- **`/spec iterate <version>`** — Refine spec, cut scope to fit appetite
- **`/spec ready <version>`** — Promote a spec from `draft` to `ready` and sync the roadmap status badge

### Product Documents
- **`docs/product/prd.md`** — Master product requirements
- **`docs/product/specs/<major-version>/vX.X-name.md`** — Version-specific specifications
- **`docs/product/roadmap.md`** — Product vision, sequential versions, deferred items
- **`docs/product/changelog.md`** — User-facing release notes

### Shape Up Integration
1. **Start with appetite** — How much time is this worth? (6 weeks, 2 weeks, quick hit)
2. **Shape features to fit** — Design the feature to match the time budget
3. **Cut scope aggressively** — Remove entire features, not reduce quality
4. **Use circuit breakers** — Plan decision points where scope can be cut further

### Version Specification Lifecycle
```
draft ──→ ready ──→ building ──→ shipped
```

- **`draft`** — Being written and refined, not approved for development
- **`ready`** — Approved for development, handed off to engineering (critical handoff point)
- **`building`** — Currently being implemented
- **`shipped`** — Released to users

**Status transitions must use commands, never manual edits.** Manual edits cause spec/roadmap drift (the spec file says one thing, the roadmap says another):

| Transition | Command | Updates |
|------------|---------|---------|
| `draft` → `ready` | `/spec ready <version>` | Spec file + roadmap status badge |
| `ready` → `building` | `/build-plan` (automatic on first step) | Spec file only |
| `building` → `shipped` | `/roadmap ship <version>` | Spec file + roadmap badge + changelog |

### Scope Cutting Principles
- **Cut features, not quality** — Remove entire user workflows rather than building them poorly
- **Cut vertically** — Remove complete features, not pieces of features
- **Cut by user journey** — Keep core user flows intact, remove edge cases
- **Cut by user type** — Focus on primary users, defer secondary user needs

### Example Workflow
```bash
# 1. Review and iterate on the PRD
/prd

# 2. Extract a feature from the PRD into its own file
/feature extract marketplace

# 3. Iterate on the feature — refine requirements, add Critical User Journeys
/feature iterate auth

# 4. Review and iterate on the roadmap
/roadmap

# 5. Create a specification for a version
/spec create v1.7-marketplace "Core vendor/customer marketplace with pickup"

# 6. Iterate on the spec — refine scope, cut to fit appetite
/spec iterate v1.7-marketplace

# 7. Mark spec as ready when scope and requirements are final
/spec ready v1.7-marketplace
# (This updates the spec status AND keeps the roadmap badge in sync.
#  Do NOT manually edit the spec's Status field — it causes drift between
#  the spec file and the roadmap.)
```

### Exit Criteria
- Version spec status is `ready`
- Scope fits the defined appetite
- Success criteria are measurable
- Dependencies are identified
- Risks and mitigations are documented

### Next Phase
- **Planning** (when spec is `ready`)

---

## Phase 3: Planning

### Purpose
Translate a product specification into a detailed engineering implementation plan that can be executed step-by-step.

### When to Enter
- Product spec status is `ready`
- Requirements are stable and scope is locked
- Architecture approach is clear from discovery

### Commands
- **`/plan [feature description]`** — Generate implementation plan
- **`/plan iterate <spec-version-or-plan-path> [change description]`** — Refine an existing plan (overview → confirm → diff → approve → apply)
- **`/migration scaffold [description]`** — Plan database schema changes

### Planning Process
1. **Scope detection** — Backend-only, frontend-only, or full-stack
2. **Link to product spec** — Every plan **must** reference a spec from `docs/product/specs/*/` with status `ready`. If no spec exists, the user must create one first with `/spec create`. Plans without a linked spec (`Spec: none`) are not allowed. **Carve-out**: AI-tooling plans (changes confined to `docs/engineering/*`, `.opencode/*`, `.cursor/*`, `AGENTS.md`, `CLAUDE.md`) may reference `docs/engineering/AI_TOOLING.md` instead of a product spec. See `/plan` Rule 13.
3. **Read relevant docs** — Automatically loads coding standards based on scope
4. **Explore existing codebase** — Understand current patterns and reusable components
5. **Produce structured plan** — Step-by-step implementation with acceptance criteria per step

### Documents Read Automatically
- **Backend scope**: `CODING_STANDARDS_BACK_END.md` + `CODING_STANDARDS_CROSS_CUTTING.md`
- **Frontend scope**: `CODING_STANDARDS_FRONT_END.md` + `CODING_STANDARDS_CROSS_CUTTING.md`  
- **Full-stack scope**: All three coding standards docs
- **Always reads**: `TECH_STACK.md`, `TESTING_PHILOSOPHY.md`, `docs/product/prd.md`

### Plan Structure
```markdown
# Plan: [Feature Name]

**Spec**: `docs/product/specs/v1/v1.x-vendor.md`

## Scope
<backend-only | frontend-only | full-stack>

## Summary
<1-3 sentences describing what this change does and why>

## Prerequisites
<Any setup, migrations, or changes that must exist first>

## Files to create / modify
| # | Action | File path | Purpose |
|---|--------|-----------|---------|
| 1 | create | `src/lib/shared/domain/vendor/vendor.ts` | Domain model |

## Step-by-step
### Step 1: Create Domain Models
**Files**: `src/lib/shared/domain/vendor/vendor.ts` (create), `vendor_write.ts` (create), `vendor_api.ts` (create)
**Pattern**: Follow `CODING_STANDARDS_BACK_END.md` § Domain Model Definition; use Profile as template
**Do**:
- Implement read model, write model, and API model
**Acceptance criteria**:
- [ ] Vendor class is immutable (readonly + Object.freeze)
- [ ] Row schema satisfies z.ZodType<Tables<"vendors">>
- [ ] vendorFromDatabase mapper validates and transforms
**Verify**: `npm run typecheck`

## Database changes
- Migration: `20240315_add_vendors_table.sql`
- Apply with: `supabase migration up`

## i18n changes  
- Add keys to both `en.json` and `bg.json`
- Namespace: `vendor.*`

## Test coverage
Tests are integrated into steps (each step includes test ACs or a dedicated test step).
Follow three-layer coverage model from `docs/engineering/TESTING_PHILOSOPHY.md`.

## Verification
Commands: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`
```

### Plan Storage
Plans are stored in `docs/product/specs/<major-version>/` alongside the spec they implement (e.g. `v1/v1.0-auth-plan.md` next to `v1.0-auth.md`). Every plan must reference a spec — plans without a linked spec are not allowed. AI-tooling plans (see `/plan` Rule 13) are stored in `docs/engineering/plans/`.

### Iterating on a Plan

Use `/plan iterate <spec-version-or-plan-path> [change description]` to refine an existing plan after it has been created. The iterate workflow:

1. Locates the plan file (by spec version or direct path)
2. Reads the plan + linked spec
3. Prints a structured **plan overview** — title, scope, step count with status breakdown, dependency chain, highlights, and any existing invariant violations
4. Restates the requested change and asks for confirmation
5. Refuses to modify steps with `**Status: done**` unless the user replies with the explicit `confirm` override
6. Proposes the edits as a diff (without writing) and waits for approval
7. On approval: applies edits, renumbers steps if needed, updates the Files-to-create/modify table and cross-references, appends a `## Plan Changes` log entry, and re-validates plan invariants

**When to use it:** scope changes after planning, removing/replacing steps that no longer match the spec, fixing planning mistakes spotted during build, or absorbing learnings from completed steps. Avoid using it as a way to bypass the spec — significant scope changes should go back through `/spec iterate` first.

### Skills Loaded During Planning
- **`domain-modeling`** — When creating new entities (automatic)
- **`supabase-patterns`** — When working with database or auth (automatic)

### Key Rules
- **Every plan requires a spec** — Plans cannot have `Spec: none`. The linked spec must have status `ready`.
- **Reference docs, don't duplicate** — Point to specific sections rather than re-explaining
- **Use correct import boundaries** — `@server/*`, `@client/*`, `@shared/*`
- **One function per file** — Backend layers follow strict file organization
- **Plan for tests** — Every plan includes test coverage strategy

### Example Planning Session
```bash
# Plan implementation of vendor registration feature
/plan add vendor registration with email verification and profile setup

# If the plan includes database changes, scaffold the migration
/migration scaffold vendors table with profile and contact information
```

### Exit Criteria
- Plan covers all requirements from the product spec
- Step-by-step instructions are detailed enough for implementation
- Database changes are planned with proper migrations
- Test coverage strategy is defined
- All file changes are identified

### Next Phase
- **Building** (execute the plan)

---

## Phase 4: Building

### Purpose
Execute the implementation plan step-by-step, writing code according to project standards.

### When to Enter
- Implementation plan is complete and approved
- The linked product spec has status `ready`
- Database migrations are planned (if needed)
- Test strategy is defined

### Commands
- **`/build-plan [plan-file]`** — Execute plan steps one at a time with progress tracking. Defaults to the most recent incomplete `*-plan.md` in `docs/product/specs/*/`; optionally specify a plan file path.
- **Skills loaded on-demand** — `domain-modeling`, `supabase-patterns`
- **`/migration scaffold`** — Create migration files during implementation

### Step-by-Step Protocol
Based on `AGENTS.md` § Step-by-step execution:

1. **Plan-step-based** — Each "step" is one step from the plan file. Complete all of its acceptance criteria before moving on.
2. **Announce before acting** — State what you're about to do and which file(s) will change.
3. **Verify after each step** — Run the step's Verify command (lint, typecheck, tests) after changes.
4. **Update the plan file** — Change `**Status: pending**` → `**Status: done**` and check off acceptance criteria (`- [ ]` → `- [x]`).
5. **Update the todo list** — Keep the in-session todo list in sync with plan file progress.
6. **STOP and wait** — After completing a step, report results and STOP. Do not proceed until the user says "continue". If the user says "continue through step N", execute steps sequentially up to and including step N, then stop.
7. **Track progress** — Use the todo list to show which steps are done and which remain.

### Step Review Feedback Loop

After completing a step, the agent marks it `**Status: review**` and **STOPs**. You have three options:

| Your response | What happens |
|---------------|--------------|
| **"continue"** or **"next"** | Step is marked `done`. Agent proceeds to the next pending step. |
| **"continue through step N"** | Step is marked `done`. Agent executes steps sequentially through step N without pausing, then STOPs. |
| **Describe an issue** | Agent addresses your feedback, re-runs verification, keeps step in `review`. STOPs again for your re-review. |

The third option creates a **feedback loop** — you can provide as many rounds of feedback as needed on the same step. The step only advances to `done` when you explicitly say "continue".

```
Agent completes step → Status: review → STOP
        │
        ▼
   You review output
        │
   ┌────┴────────────────┐
   │                     │
Bug found?           Looks good?
   │                     │
   ▼                     ▼
Describe the bug     "continue"
   │                     │
   ▼                     ▼
Agent fixes + re-verifies   Step marked done
   │                        Agent starts next step
   ▼
Status stays: review → STOP
   │
   ▼
(repeat as needed)
```

**Example feedback:**

```bash
# Agent completes Step 3 and STOPs

# You spot a bug:
"The mapper in vendor.ts doesn't handle null for the logo field —
it should map null to null, not skip the property."

# Agent fixes, re-verifies, STOPs again

# You spot another issue:
"The row schema is missing the updated_at column."

# Agent fixes, re-verifies, STOPs again

# Everything looks good now:
"continue"
```

### Implementation Order (required for full-stack plans)

For full-stack plans, ALL backend steps must come before ANY frontend steps. This ensures the backend compiles and is stable before the frontend consumes its outputs. See `/plan` Rule 12.

**Backend (in order):**
1. **Database migrations** — Schema changes first
2. **Domain models** — Read model, write model, API model
3. **Validation schemas** — Shared and controller-specific
4. **Repository layer** — Data access with proper error handling (+ unit tests)
5. **Service layer** — Business logic with injected dependencies (+ unit tests)
6. **Controller layer** — Request/response handling (+ unit tests)
7. **Route layer** — HTTP endpoints with error mapping
8. **API integration tests** — For new/changed API routes (see `/plan` Rule 14)

**Frontend (in order — see `CODING_STANDARDS_FRONT_END.md` § Frontend Implementation Order):**
9. **Data layer** — API models (`*_api.ts`), form data schemas (+ unit tests)
10. **Browser services** — API calls via `apiClient`, discriminated union returns (+ unit tests)
11. **F_UI wrappers** — Install shadcn components, create wrappers in `src/lib/client/components/<name>/` (+ unit tests)
12. **Translations** — Add keys to both `en.json` and `bg.json` under appropriate namespaces
13. **Feature components** — Compose browser services + F_UI wrappers, wire event handlers (+ unit tests)
14. **Pages** — Thin server components (layout, metadata, compose feature components)

**If a frontend-only plan discovers a missing API endpoint, STOP and create the backend first.**

**Final:**
15. **E2E browser tests** — For critical user journeys affected by the change (see `/plan` Rule 15)
16. **i18n strings** — Translation keys in both languages (may appear in either section)

**Note**: Unit tests are interleaved with their layers (shown inline above), not batched at the end. Each step that creates business logic includes test acceptance criteria or a dedicated follow-up test step.

### Quality During Building
- **Run after every change**: `npm run lint`, `npm run typecheck`
- **Run tests** when business logic changes
- **Run API integration tests** when API routes change: `npm run test:api`
- **Run e2e tests** when user journeys are affected: `npm run test:e2e`
- **Migration review**: Use `/migration review` before applying

### Skills Available
- **`domain-modeling`** — Complete patterns for immutable classes, mappers, API models
- **`supabase-patterns`** — Client types, RLS policies, auth patterns, error handling
- **`fe-service-layer`** — Browser service patterns: discriminated unions, apiClient, best-effort helpers
- **`f-ui-wrapper`** — F_UI wrapper patterns: testid prop, variant forwarding, forwardRef, test templates

### Spec Status Management

`/build-plan` manages the spec status automatically:

- **Pre-flight check** — Before executing any step, `/build-plan` validates the linked spec. If the spec is `draft`, `shipped`, missing, or unlinked (`Spec: none`), it **stops and prompts the user** to correct the issue.
- **`ready → building`** — Automatically updated when the first plan step begins execution.
- **Keep `building`** — Throughout all remaining steps. No further spec status changes happen during building.
- **`building → shipped`** — NOT automatic. When all plan steps are `done`, `/build-plan` reminds the user to run `/roadmap ship <version-name>` to mark the spec as `shipped` and add release notes. This preserves the Review and Delivery phases.

### Example Building Session
```bash
# Start implementation using /build-plan (finds most recent incomplete plan)
/build-plan

# Or specify a plan file explicitly
/build-plan docs/product/specs/v1/v1.0-vendor-plan.md

# /build-plan first validates the linked spec:
# - If spec status is NOT "ready" or "building", it STOPs with an error.
# - If spec status is "ready", it updates it to "building" before executing Step 1.

# /build-plan executes Step 1, updates plan file status, and STOPs.
# User reviews, then says "continue" for the next step.
# Or "continue through step 5" to batch multiple steps.

# Each step:
# - Changes Status: pending → in_progress → review → done
# - Checks off acceptance criteria in the plan file
# - Runs Verify commands (lint, typecheck, tests)
# - Updates the in-session todo list
# - Reports results and STOPs

# When the last step completes, /build-plan reminds:
# "Run /roadmap ship v1.0-vendor to mark the spec as shipped."

# After all steps are complete, verify everything works:
npm run lint && npm run typecheck && npm run test && npm run build
```

### Anti-patterns to Avoid
- **Skipping validation** — Every function must start with `validateWithSchemaOrThrow`
- **Ignoring import boundaries** — Server never imports client, vice versa
- **Creating barrel exports** — Import from concrete file paths
- **Hardcoding strings** — Use `next-intl` translation keys
- **Changing business logic** during building without updating the plan

### Exit Criteria
- All plan steps are implemented
- All automated checks pass (lint, typecheck, tests, build)
- Database migrations are applied and tested
- i18n strings are added to both language files
- Code follows all project standards

### Next Phase
- **Review** (quality gates before merge)

---

## Phase 5: Review

### Purpose
Run comprehensive quality gates to ensure code meets all standards before it's merged to development.

### When to Enter
- Building phase is complete
- All plan steps have been implemented
- Developer believes code is ready for merge

### Commands
- **`/check`** — Run full automated validation suite
- **`/review`** — Standards compliance review against coding standards
- **`/fix`** — Auto-repair mechanical issues
- **`/migration review`** — Review database changes (if applicable)

### Three-Layer Review Process

#### Layer 1: Automated Validation (`/check`)
Runs the complete build pipeline:
```bash
npm run lint       # ESLint for code style and patterns
npm run typecheck  # TypeScript for type safety  
npm run test       # Vitest for business logic verification
npm run build      # Next.js production build verification
npm run test:api   # API integration tests (if plan includes API test steps)
npm run test:e2e   # E2E browser tests (if plan includes e2e test steps)
```

**Output**: PASS/FAIL status for each check with issue counts

#### Layer 2: Standards Compliance (`/review`)
Reviews code against all coding standards:

- **Architecture** — Import boundaries, four-layer backend, Component-Service frontend
- **Naming** — `snake_case` files, `camelCase` functions, `PascalCase` components, client suffixes
- **Domain models** — Immutability rules, `T | null`, readonly arrays, standalone mappers
- **Validation** — `validateWithSchemaOrThrow` first line, no return value usage, no coercion
- **i18n** — No hardcoded strings, both JSON files updated, proper translation namespaces
- **Tests** — Co-located, service isolation, component delegation testing
- **Database** — RLS enabled, explicit policies, forward-only migrations

**Output**: Verdict of `PASS`, `PASS WITH WARNINGS`, or `NEEDS CHANGES`

#### Layer 3: Issue Resolution (`/fix`)
Automatically repairs mechanical issues:
- Import statement fixes
- Type annotation corrections  
- Lint rule compliance
- File naming corrections

**Rules**: 
- Does NOT change business logic
- Does NOT add lint suppressions without explanation
- Re-runs checks after each fix batch
- Runs tests after all fixes to prevent regressions

### Migration Review (if applicable)
```bash
/migration review
```

**Checks**:
- RLS enabled on new tables
- Explicit SELECT, INSERT, UPDATE, DELETE policies  
- Required columns (`id`, `created_at`, `updated_at`)
- Naming conventions (snake_case, no SQL keywords)
- Forward-only changes (no destructive operations)
- One concern per migration file
- Descriptive filename
- Storage bucket policies (if applicable)

### Review Loop Pattern
```
/check ──→ Issues? ──→ /fix ──→ /check ──→ Clean? ──→ /review ──→ Pass? ──→ Merge
   ↑                     │           ↑           │         │
   └─────── Manual fixes ─┘           └── Failed? ┘         └── Failed? ──→ Manual fixes
```

### Example Review Session
```bash
# 1. Run full automated checks
/check

# 2. If issues found, auto-fix what's possible
/fix

# 3. Re-run checks to verify fixes
/check

# 4. Once automation passes, run standards review
/review

# 5. If review finds issues, fix manually and repeat

# 6. Review any database changes
/migration review

# Final verification
/check  # Should be all PASS
```

### Exit Criteria
- **All automated checks pass** — lint, typecheck, test, build
- **Standards review verdict is PASS** — no architecture or convention violations
- **Migration review passes** (if database changes exist)
- **No known regressions** — existing functionality still works
- **Test coverage is adequate** — new functionality has appropriate tests

### Anti-patterns to Avoid
- **Skipping review** — Going straight from building to merge
- **Adding lint suppressions** — Fixing standards violations instead
- **Ignoring test failures** — All tests must pass before merge
- **Rush review** — Taking time to understand what the review tools found

### Next Phase
- **Delivery** (version control and merge)

---

## Phase 6: Delivery

### Purpose
Get code from development machine into production through version control, CI/CD, and release processes.

### When to Enter
- All quality gates have passed
- Code is ready for production
- Product spec requirements are fully implemented

### Version Control Workflow

#### Branch Strategy
```
feature/vendor-registration ──→ development ──→ main
        ↑                           ↑            ↑
    (your work)              (dev environment)  (production)
```

#### Branch Naming
- **`feature/short-description`** — New functionality
- **`fix/bug-description`** — Bug fixes  
- **`refactor/area-name`** — Code improvements without behavior change
- **`chore/task-description`** — Maintenance, dependencies, tooling
- **`docs/topic`** — Documentation updates

#### Standard Flow
1. **Start from development** — Always branch from the latest development
2. **Create feature branch** — `git checkout -b feature/vendor-registration`  
3. **Commit changes** — Descriptive commit messages following project conventions
4. **Push to remote** — `git push -u origin feature/vendor-registration`
5. **Create PR to development** — Brief description, context for review
6. **CI pipeline runs** — lint, format check, typecheck, migration push, config push
7. **Merge to development** — After PR approval
8. **Verify in dev environment** — Test the deployed changes
9. **Create PR to main** — When ready for production release
10. **Merge to main** — Production deployment

### CI/CD Pipeline
Runs automatically on every push to `development` or `main`:

- **Lint check** — `npm run lint`
- **Format check** — `npm run format:check`  
- **Type check** — `npm run typecheck`
- **Database migration push** — Apply new migrations to environment
- **Config push** — Update environment configuration

### Environment Mapping
- **`development` branch** → **Dev environment** (Amplify)
- **`main` branch** → **Production environment** (Amplify)  
- **`staging` branch** → Reserved for future use (not deployed)

### Hotfix Process
For critical production issues:

1. **Branch from main** — `git checkout main && git checkout -b fix/critical-issue`
2. **Fix the issue** — Minimal changes, follow full review process
3. **PR directly to main** — Emergency merge to production
4. **Back-merge to development** — `git checkout development && git merge main`

This ensures the fix gets to production immediately and development stays in sync.

### Release Process

#### Product Release Documentation
```bash
# Mark the version spec as shipped and add user-facing changelog
/roadmap ship v1.2-vendor-registration
```

This updates:
- **Spec status** → `shipped`
- **`docs/product/changelog.md`** → User-facing release notes
- **`docs/product/roadmap.md`** → Next milestone progress

#### Release Notes Guidelines  
- **User-centric language** — Focus on value delivered, not technical implementation
- **Avoid technical jargon** — "vendor profiles" not "vendor domain models"
- **Group related features** — Logical user workflows, not individual code changes
- **Highlight breaking changes** — If any user-facing behavior changes

### Example Delivery Session
```bash
# 1. Ensure you're on latest development
git checkout development
git pull origin development

# 2. Create feature branch
git checkout -b feature/vendor-registration

# 3. Commit your changes (after all review gates pass)
git add .
git commit -m "Add vendor registration with email verification

- Create vendor domain model with profile data
- Add registration service with email validation  
- Implement vendor profile controller and routes
- Add vendor registration form component
- Include comprehensive test coverage"

# 4. Push and create PR
git push -u origin feature/vendor-registration
# Create PR via GitHub UI or gh CLI

# 5. After PR approval and CI passes
# Merge to development via GitHub

# 6. Verify in dev environment
# Test the deployed feature

# 7. When ready for production
# Create PR from development to main
# Merge to main after approval  

# 8. Update product documentation
/roadmap ship v1.0-marketplace
```

### Exit Criteria
- **Code is in production** — Available to end users
- **Product spec status is `shipped`** — Version lifecycle complete
- **Changelog is updated** — Release notes document what shipped
- **Environment verification** — Feature works as expected in production
- **No rollback needed** — Production deployment is stable

### Post-Delivery
- **Monitor production** — Watch for errors or unexpected behavior
- **Gather feedback** — User reactions, metrics, support requests
- **Plan next iteration** — What to build next based on learnings

The cycle begins again with **Discovery** for the next feature or improvement.

---

## Quick Reference Card

| Phase | Primary Command | Key Output | Handoff Criteria |
|-------|----------------|------------|------------------|
| **Discovery** | `/ask [question]` | Problem understanding, solution approaches | Clarity to write spec |
| **Specification** | `/prd`, `/feature`, `/roadmap`, `/spec` | Version spec (status: `ready`) | Scope locked, appetite met |
| **Planning** | `/plan [feature]`, `/plan iterate [plan]` | Implementation plan (linked to spec); refine existing plan | Complete step-by-step guide |
| **Building** | `/build-plan [plan-file]` | Working code (spec → `building`) | All checks pass |
| **Review** | `/check`, `/review`, `/fix` | Quality verification | PASS verdict (`npm run test:api`, `npm run test:e2e` if applicable) |
| **Delivery** | Git workflow, `/roadmap ship` | Production code (spec → `shipped`) | Feature live, spec `shipped` |

### Skill Loading Reference

| Skill | Auto-loaded by | Manual loading |
|-------|---------------|----------------|
| `product-docs` | `/prd`, `/feature`, `/roadmap`, `/spec` | When working on product documentation |
| `domain-modeling` | `/plan`, building phase | Creating/modifying entities |  
| `supabase-patterns` | Building phase | Database, auth, storage work |

### Critical Handoff Points

1. **Discovery → Specification** — Research provides enough clarity to define requirements
2. **Specification → Planning** — Spec status moves to `ready` (scope locked). `/plan` requires a linked spec with status `ready`.
3. **Planning → Building** — Plan is approved, linked to a `ready` spec. `/build-plan` validates spec status before executing.
4. **Building → Review** — Implementation complete, spec status is `building` (set automatically by `/build-plan` on first step). Ready for quality gates.
5. **Review → Delivery** — All quality gates pass, code ready for production
6. **Delivery → Discovery** — `/roadmap ship` marks spec `shipped`. New problems/opportunities identified.

---

## Anti-patterns

### Things That Break the Flow

- **Skipping Discovery** — Jumping from vague idea directly to coding
- **Building without a spec** — Plans must link to a spec with status `ready`. `/build-plan` enforces this.
- **Building without Planning** — Starting implementation without a detailed plan  
- **Scope creep during Building** — Adding features not in the original spec
- **Skipping Review** — Merging code without quality gates
- **Specification drift** — Changing requirements during implementation without updating the spec
- **Status drift between spec and roadmap** — Manually editing a spec's `Status` field instead of using `/spec ready` or `/roadmap ship`. The spec file ends up saying one thing while the roadmap says another. Always use the commands; they update both files atomically.
- **Planning drift** — Deviating from the plan without updating it
- **Not using scope cuts** — Trying to fit too much into the appetite instead of cutting features

### Quality Anti-patterns

- **Suppressing lints** — Adding `eslint-disable` instead of following standards
- **Skipping tests** — Believing "it's simple enough" without test coverage
- **Hardcoding values** — Not using proper configuration and i18n patterns
- **Breaking import boundaries** — Server importing client code or vice versa
- **Ignoring validation** — Not using `validateWithSchemaOrThrow` consistently

### Process Anti-patterns

- **Working directly on development** — Not using feature branches
- **Force pushing to main** — Bypassing CI/CD and review processes
- **Large batch commits** — Committing too many changes at once
- **Missing product updates** — Shipping code without updating changelog and spec status

### Recovery Strategies

When you find yourself in an anti-pattern:

1. **Stop and assess** — What phase should you be in? What did you skip?
2. **Back up if needed** — Return to the appropriate phase
3. **Use the tools** — The commands are designed to guide you back on track
4. **Update documentation** — Bring specs, plans, and docs back in sync
5. **Run quality gates** — Ensure nothing was compromised by the deviation

---

## Bug Fix Workflow (Post-Shipping)

When a bug is discovered after a feature has been shipped, the workflow depends on the **severity** of the issue. Both paths still follow the phase model — the difference is which phases are abbreviated and which branch the fix targets.

### Path 1: Critical Production Bug (Hotfix)

Use this when production is broken or users are significantly impacted and the fix cannot wait for the normal `development → main` promotion.

```
main ──→ fix/critical-issue ──→ main ──→ back-merge into development
```

1. **Discovery (abbreviated)** — Investigate the root cause. Use `/ask` if needed, but keep it brief.
2. **Specification** — Skip formal spec. The bug itself is the requirement.
3. **Planning** — Skip formal plan. The fix scope should be minimal and focused.
4. **Building** — Branch directly from `main`:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b fix/urgent-description
   ```
   Make the minimal fix required. Do not bundle unrelated changes.
5. **Review** — Still required, even under pressure. Run `/check` and `/review`. Quality gates are not optional for hotfixes.
6. **Delivery** — PR directly to `main`. After merge and production deploy, **back-merge `main` into `development`** immediately:
   ```bash
   git checkout development
   git pull origin development
   git merge main
   git push origin development
   ```

**Key rule**: The back-merge step is critical. Skipping it causes branch divergence that creates merge conflicts later.

### Path 2: Non-Critical Bug (Standard Flow)

Use this when the bug is real but not urgent — it can go through the normal pipeline alongside other work.

```
development ──→ fix/bug-description ──→ development ──→ main
```

Follow the standard lifecycle with potentially shortened Discovery and Specification phases:

1. **Discovery** — `/ask` to investigate the root cause and understand the scope of the fix.
2. **Specification** — For simple fixes, a lightweight spec or attaching to an existing spec may suffice. For complex bugs that reveal design issues, a full spec may be warranted.
3. **Planning** — `/plan` for the fix. May be just 1-2 steps for a simple bug.
4. **Building** — `/build-plan` to execute. Branch from `development`:
   ```bash
   git checkout development
   git pull origin development
   git checkout -b fix/bug-description
   ```
5. **Review** — Full review process: `/check`, `/review`, `/fix`.
6. **Delivery** — Standard promotion: `fix/bug-description → development → main`.

### Choosing the Right Path

| Factor | Hotfix (from `main`) | Standard Fix (from `development`) |
|--------|---------------------|-----------------------------------|
| **Production impact** | Users blocked, data at risk, core flow broken | Cosmetic, edge case, workaround exists |
| **Branch source** | `main` | `development` |
| **PR target** | `main` directly | `development` first |
| **Back-merge needed?** | Yes (`main → development`) | No (normal promotion) |
| **Formal spec/plan?** | No | Yes, proportional to complexity |
| **Review required?** | Yes (always) | Yes (always) |

### Common Pitfalls

- **Skipping review on hotfixes** — Urgency is not an excuse to skip `/check` and `/review`. A broken fix in production is worse than the original bug.
- **Forgetting the back-merge** — After every hotfix to `main`, merge `main` back into `development`. This is not optional.
- **Scope creep in hotfixes** — Hotfixes should fix exactly one thing. Bundle other improvements into a separate standard fix branch.
- **Not investigating root cause** — A quick fix addresses symptoms. Use Discovery to understand why the bug happened and whether deeper changes are needed (as a follow-up standard fix).

---

The key to this workflow is **trusting the phases** and **using the right tool for each job**. Each command is designed for a specific type of thinking and produces specific artifacts. When you feel uncertain about what to do next, look at which phase you're in and which handoff criteria haven't been met yet.