# Plan: E2E & API Integration Test Workflow

**Spec**: none (workflow/documentation restructuring, not a feature implementation)

## Scope
Documentation only — no application code changes. Affects AI tooling (commands, rules, skills), engineering docs, product feature files, and agent instructions.

## Summary
Integrate e2e (Playwright) and API integration (Vitest) tests into the AI-assisted development workflow. The `/plan` command currently generates unit test steps but has zero guidance for e2e or API integration tests. This plan adds: (1) a decision framework for when each test type is needed, (2) "Critical User Journeys" in feature files as the source of e2e test cases, (3) "Test Strategy" in version specs to select which journeys are affected, (4) rules in `/plan` that auto-generate e2e and API test steps, and (5) a dedicated Cursor rule for e2e/API test files.

## Prerequisites
None.

## Files to create / modify

| # | Action | File path | Purpose |
|---|--------|-----------|---------|
| 1 | modify | `docs/engineering/TESTING_PHILOSOPHY.md` | Expand e2e and API integration test sections with boundaries, purpose, decision matrix |
| 2 | modify | `.opencode/skills/product-docs/SKILL.md` | Add "Critical User Journeys" to feature template |
| 3 | modify | `.opencode/skills/product-docs/SKILL.md` | Add "Test Strategy" to spec template |
| 4 | modify | `docs/product/features/auth_feature.md` | Add Critical User Journeys section with 5 auth journeys |
| 5 | modify | `.opencode/commands/plan.md` | Add Rules 14-15 (API integration + e2e tests), update Rule 9, update template |
| 6 | modify | `.cursor/commands/plan.md` | Mirror Rule 14-15 and template changes from OpenCode |
| 7 | create | `.cursor/rules/e2e-testing.mdc` | New Cursor rule for e2e and API integration test files |
| 8 | rename+modify | `.cursor/rules/testing.mdc` → `.cursor/rules/unit-testing.mdc` | Narrow globs to `src/**/*.test.*`, remove e2e references |
| 9 | modify | `docs/WORKFLOW.md` | Add `npm run test:api` and `npm run test:e2e` to verification, update implementation order |
| 10 | modify | `docs/engineering/AI_TOOLING.md`, `AGENTS.md` | Document new rule, update renamed rule, add e2e/API guidance |

## Step-by-step

### Step 1: Expand TESTING_PHILOSOPHY.md with e2e/API test boundaries
**Status: done**
**Files**: `docs/engineering/TESTING_PHILOSOPHY.md` (modify)
**Pattern**: Extend the existing "E2E and API Integration Tests" section (line 201+)
**Do**:
- Add a new subsection **"Purpose and boundaries"** after the current "E2E and API Integration Tests" heading (before "Infrastructure"). Define what each test type proves:
  - **E2E browser tests** prove that multi-step user journeys work end-to-end (navigate, fill forms, submit, verify outcomes). They do NOT prove page rendering or component structure (unit tests cover that).
  - **API integration tests** prove that API routes return correct HTTP responses and produce correct database state for authenticated requests. They do NOT test business logic in isolation (service unit tests cover that).
- Add a **"Decision matrix: when to write each test type"** table:

| Change type | Unit tests | API integration tests | E2E browser tests |
|-------------|-----------|----------------------|-------------------|
| New/changed service logic | Always | No | No |
| New/changed component | Always | No | No |
| New/changed API route | Service unit tests | Always | Only if route is part of a critical user journey |
| New user-facing page/flow | Component tests | Only if page calls API routes | Only if flow is listed as a Critical User Journey in a feature file |
| Bug fix | Regression test for the fix | If the bug was in HTTP behavior | If the bug was in a user journey |

- Add a subsection **"E2E tests verify journeys, not pages"** clarifying:
  - E2e tests must NOT duplicate what component tests already cover (e.g. "is this heading visible?")
  - Each e2e test should exercise a multi-step flow: navigate → interact → submit → verify outcome
  - Test cases come from "Critical User Journeys" defined in feature files (`docs/product/features/`)
- Add a subsection **"Traceability"** explaining the chain: Feature file (defines journeys) → Version spec (selects affected journeys in "Test Strategy") → Plan (generates e2e/API test steps) → Implementation (writes tests)
**Acceptance criteria**:
- [ ] "Purpose and boundaries" subsection exists with clear definitions for e2e and API integration tests
- [ ] Decision matrix table exists with 5 change types and 3 test type columns
- [ ] "E2E tests verify journeys, not pages" subsection exists with anti-pattern guidance
- [ ] "Traceability" subsection exists explaining the feature → spec → plan → test chain
- [ ] Existing content (Infrastructure, test user strategy, helpers, running tests) is preserved unchanged
**Verify**: Read the file; confirm new sections are present and existing content is intact.

### Step 2: Add Critical User Journeys to feature template
**Status: done**
**Files**: `.opencode/skills/product-docs/SKILL.md` (modify)
**Pattern**: Add section to the feature file template (after "Open Questions", before the `---` separator)
**Do**:
- In the feature file template section, add a `## Critical User Journeys` section with instructions:
  ```
  ## Critical User Journeys

  <!-- 
  Define the end-to-end user flows that must be verified with Playwright e2e tests.
  Each journey is a multi-step flow (navigate → interact → submit → verify).
  Journeys are stable across versions — they describe WHAT users do, not HOW the UI looks.
  Add journeys when the feature matures enough to have real user flows (typically when first spec reaches `ready`).
  Leave this section empty with "None yet" for early-stage features.
  -->

  - *None yet*
  ```
- Add a brief note in the template instructions explaining: "Critical User Journeys are used by `/plan` to determine when e2e test steps are needed. Version specs reference these journeys in their Test Strategy section."
**Acceptance criteria**:
- [ ] Feature file template includes `## Critical User Journeys` section after "Open Questions"
- [ ] Template includes HTML comment with instructions on what journeys are and when to add them
- [ ] Default content is `- *None yet*`
- [ ] Brief explanation of how journeys connect to `/plan` is included in the template instructions
**Verify**: Read the SKILL.md file; confirm section appears in the feature template.

### Step 3: Add Test Strategy to spec template
**Status: done**
**Files**: `.opencode/skills/product-docs/SKILL.md` (modify)
**Pattern**: Add section to the version spec template (after "Scope Cuts", before any closing content)
**Do**:
- In the version spec template section, add a `## Test Strategy` section:
  ```
  ## Test Strategy

  ### Critical User Journeys affected
  <!-- Reference journeys from the parent feature file(s). Mark each as new/modified/unchanged. -->
  <!-- `/plan` reads this section to decide whether to generate e2e test steps. -->

  | Journey | Feature file | Status |
  |---------|-------------|--------|
  | *e.g. Email registration* | `auth_feature.md` | new |

  ### API routes to test
  <!-- List new or significantly changed API routes. `/plan` reads this to generate API integration test steps. -->

  - *None yet*
  ```
- Add instruction text: "The Test Strategy section connects product requirements to test coverage. `/plan` uses it to generate e2e and API integration test steps automatically."
**Acceptance criteria**:
- [ ] Spec template includes `## Test Strategy` section with two subsections: "Critical User Journeys affected" and "API routes to test"
- [ ] Journeys subsection has a table format with Journey, Feature file, and Status (new/modified/unchanged) columns
- [ ] API routes subsection has a bullet list format
- [ ] Instruction text explains how `/plan` uses this section
**Verify**: Read the SKILL.md file; confirm section appears in the spec template.

### Step 4: Add Critical User Journeys to auth_feature.md
**Status: done**
**Files**: `docs/product/features/auth_feature.md` (modify)
**Pattern**: Follow the template added in Step 2
**Do**:
- Add `## Critical User Journeys` section before the `---` separator (after "Open Questions"), with these 5 journeys:
  1. **Email registration** — Navigate to register page → fill email/password → submit → verify redirect to profile + session exists
  2. **Email login** — Navigate to login page → fill credentials → submit → verify redirect to profile + session exists
  3. **Anonymous-to-authenticated merge** — Browse as anonymous → add items to context → login → verify anonymous data is merged into authenticated account
  4. **Profile management** — Login → navigate to profile → update display name → upload avatar → verify changes persist after page reload
  5. **Logout** — Login → click logout → verify session destroyed + redirect to home
- Each journey should be a bullet point with a bold name and a brief description of the flow (navigate → interact → verify pattern)
- Update `Last updated` date
**Acceptance criteria**:
- [ ] `## Critical User Journeys` section exists with 5 numbered journeys
- [ ] Each journey follows the navigate → interact → verify pattern
- [ ] Journeys cover: registration, login, merge, profile management, logout
- [ ] `Last updated` date is current
**Verify**: Read the file; confirm 5 journeys are listed and follow the pattern.

### Step 5: Add e2e/API test rules to OpenCode /plan command
**Status: done**
**Files**: `.opencode/commands/plan.md` (modify)
**Pattern**: Add new rules and update existing ones
**Do**:
- **Update Rule 9** from:
  `**Tests**: Co-located with source. Services tested in isolation. Components tested for delegation and structure.`
  To:
  `**Unit tests**: Co-located with source (`src/**/*.test.ts`). Services tested in isolation. Components tested for delegation and structure. See Rules 14-15 for e2e and API integration tests.`

- **Add Rule 14** (API integration tests):
  ```
  14. **API integration tests**: When the spec's Test Strategy lists API routes to test (or the plan creates/significantly changes an API route), include a dedicated step for API integration tests. The step must: (a) reference `e2e/api/profile/get_profile.test.ts` as the canonical template, (b) use helpers from `e2e/helpers/`, (c) test both HTTP response shape AND database state, (d) create/cleanup test users per test. Place API test steps after all route steps but before frontend steps. File location: `e2e/api/<domain>/<action>.test.ts`. Verify with: `npm run test:api`.
  ```

- **Add Rule 15** (e2e browser tests):
  ```
  15. **E2E browser tests**: When the spec's Test Strategy lists critical user journeys with status `new` or `modified`, include a dedicated step for each affected journey. The step must: (a) reference the journey definition from the feature file, (b) test a multi-step user flow (navigate → interact → submit → verify outcome), (c) NOT duplicate what component tests cover (no "is heading visible?" assertions), (d) use `data-testid` and semantic selectors. Place e2e steps as the last steps in the plan (after all frontend steps). File location: `e2e/specs/<domain>/<journey_name>.spec.ts`. Verify with: `npm run test:e2e`.
  ```

- **Update the template's Verification section** to include:
  ```
  ## Verification
  - Commands to run after implementation: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`
  - If plan includes API integration tests: `npm run test:api`
  - If plan includes e2e tests: `npm run test:e2e`
  ```

- **Update the template's Test coverage section** to mention:
  ```
  ## Test coverage
  Tests are integrated into steps, not listed separately. Every step that creates business logic MUST include either:
  - Test ACs within the step (e.g. "test file exists and passes"), or
  - A dedicated follow-up test step immediately after

  Follow the three-layer coverage model from `docs/engineering/TESTING_PHILOSOPHY.md`.
  - **Unit tests**: See Rule 9
  - **API integration tests**: See Rule 14
  - **E2E browser tests**: See Rule 15
  ```

- **Add to Process § "Read relevant docs"** (the table): For all scopes, also read the spec's Test Strategy section to determine if e2e/API test steps are needed.
**Acceptance criteria**:
- [ ] Rule 9 updated to reference Rules 14-15 and clarify it covers unit tests only
- [ ] Rule 14 exists with API integration test guidance (template reference, helpers, HTTP+DB assertion, test user lifecycle, file location, verify command)
- [ ] Rule 15 exists with e2e test guidance (journey reference, multi-step flow, anti-pattern, selectors, file location, verify command)
- [ ] Template Verification section includes conditional `npm run test:api` and `npm run test:e2e`
- [ ] Template Test coverage section references all three rules
- [ ] Process step 3 mentions reading spec's Test Strategy
**Verify**: Read the file; confirm rules 14-15 exist, rule 9 is updated, template sections are updated.

### Step 6: Mirror plan command changes to Cursor
**Status: done**
**Files**: `.cursor/commands/plan.md` (modify)
**Pattern**: Keep in sync with `.opencode/commands/plan.md` changes from Step 5
**Do**:
- Apply the same changes as Step 5:
  - Update Rule 9 (same wording)
  - Add Rule 14 (same wording)
  - Add Rule 15 (same wording)
  - Update template Verification section (same wording)
  - Update template Test coverage section (same wording)
- Note: Cursor's plan.md does not have a "Read relevant docs" step (Step 3 in OpenCode), so skip that specific change. Instead, add a note after the "Explore the codebase" step: "Also read the spec's Test Strategy section to determine if e2e or API integration test steps are needed."
**Acceptance criteria**:
- [ ] Rules 9, 14, 15 match OpenCode version
- [ ] Template Verification and Test coverage sections match OpenCode version
- [ ] Spec Test Strategy reading instruction is present (adapted for Cursor's structure)
**Verify**: Diff `.opencode/commands/plan.md` rules section against `.cursor/commands/plan.md` rules section; confirm they match.

### Step 7: Create e2e-testing Cursor rule
**Status: done**
**Files**: `.cursor/rules/e2e-testing.mdc` (create)
**Pattern**: Follow structure of existing `.cursor/rules/testing.mdc`
**Do**:
- Create `.cursor/rules/e2e-testing.mdc` with:
  - Frontmatter: `description: "E2E browser tests and API integration tests — Playwright patterns, API test patterns, test user strategy"`, globs: `["e2e/**/*.spec.*", "e2e/**/*.test.*", "e2e/helpers/**"]`, `alwaysApply: false`
  - **Core principle**: E2e tests verify multi-step user journeys and real HTTP behavior. They do NOT duplicate what unit tests cover.
  - **E2E browser tests (Playwright)** section:
    - Test multi-step flows: navigate → interact → submit → verify outcome
    - Use `data-testid` and semantic selectors (`getByRole`, `getByText`)
    - Each test creates its own user via `createTestUser` and cleans up after
    - Do NOT test: element visibility, page rendering, component structure (unit tests cover these)
    - File location: `e2e/specs/<domain>/<journey>.spec.ts`
    - Reference: `docs/engineering/TESTING_PHILOSOPHY.md` § E2E browser tests
  - **API integration tests (Vitest)** section:
    - Make real HTTP requests against the built app on port 3001
    - Use cookie-based auth from `e2e/helpers/test_api_client.ts`
    - Assert both HTTP response shape AND database state via `e2e/helpers/test_db_client.ts`
    - Each test creates its own user and cleans up
    - Canonical template: `e2e/api/profile/get_profile.test.ts`
    - File location: `e2e/api/<domain>/<action>.test.ts`
  - **Shared helpers** table: `test_supabase_client.ts`, `test_user.ts`, `test_api_client.ts`, `test_db_client.ts`
  - **Infrastructure**: Isolated test Supabase instance (`supabase-test/`) on offset ports (+10). Start with `npm run test:supabase:start`.
  - **Running tests**: `npm run test:api` for API tests, `npm run test:e2e` for browser tests
**Acceptance criteria**:
- [ ] File exists at `.cursor/rules/e2e-testing.mdc`
- [ ] Globs cover `e2e/**/*.spec.*`, `e2e/**/*.test.*`, `e2e/helpers/**`
- [ ] Globs do NOT overlap with `unit-testing.mdc` globs (`src/**/*.test.*`)
- [ ] E2E section covers: multi-step flows, selectors, test user lifecycle, anti-patterns
- [ ] API section covers: real HTTP requests, cookie auth, HTTP+DB assertions, canonical template
- [ ] Shared helpers and infrastructure documented
- [ ] `alwaysApply: false`
**Verify**: Read the file; confirm globs, sections, and no overlap with unit-testing.mdc.

### Step 8: Rename testing.mdc to unit-testing.mdc with narrowed globs
**Status: done**
**Files**: `.cursor/rules/testing.mdc` (delete), `.cursor/rules/unit-testing.mdc` (create)
**Pattern**: Rename file, narrow globs, update description
**Do**:
- Create `.cursor/rules/unit-testing.mdc` with the content of `testing.mdc` but with these changes:
  - Update frontmatter description to: `"Unit testing standards — three-layer coverage, responsibility boundaries, naming (src/ tests only)"`
  - Change globs from `["**/*.test.*", "**/*.spec.*"]` to `["src/**/*.test.*"]`
  - Remove the `"**/*.spec.*"` glob entirely (Playwright specs are handled by `e2e-testing.mdc`)
  - In the "Three-layer model" table, add a note that E2E layer is covered by `e2e-testing.mdc` rule
  - Update "Testing framework" line to clarify: "Vitest + React Testing Library + jsdom. Run with `npm run test` or `npm run test:watch`. For e2e and API integration tests, see `.cursor/rules/e2e-testing.mdc`."
- Delete the original `.cursor/rules/testing.mdc`
**Acceptance criteria**:
- [ ] `.cursor/rules/unit-testing.mdc` exists with narrowed globs `["src/**/*.test.*"]`
- [ ] `.cursor/rules/testing.mdc` no longer exists
- [ ] Description reflects unit testing scope
- [ ] E2E row in three-layer table references `e2e-testing.mdc`
- [ ] No glob overlap between `unit-testing.mdc` and `e2e-testing.mdc`
**Verify**: Confirm both files exist/don't exist; verify globs don't overlap.

### Step 9: Update WORKFLOW.md with e2e/API verification commands
**Status: done**
**Files**: `docs/WORKFLOW.md` (modify)
**Pattern**: Extend existing verification and implementation order sections
**Do**:
- **Implementation Order** (line 349+): After item 10 ("Tests — Service tests, component tests"), add:
  ```
  11. **API integration tests** — For new/changed API routes (see `/plan` Rule 14)
  12. **E2E browser tests** — For critical user journeys affected by the change (see `/plan` Rule 15)
  ```
  Renumber existing item 11 (i18n strings) to 13.

- **Quality During Building** (line 365+): Add:
  ```
  - **Run API integration tests** when API routes change: `npm run test:api`
  - **Run e2e tests** when user journeys are affected: `npm run test:e2e`
  ```

- **Phase 5: Review** — In the Layer 1 Automated Validation section, add `npm run test:api` and `npm run test:e2e` to the check commands table (as conditional checks: "if plan includes API/e2e test steps").

- **Quick Reference Card** (line 684+): Add `npm run test:api` and `npm run test:e2e` to the Building phase commands.
**Acceptance criteria**:
- [ ] Implementation order includes API integration tests (step 11) and e2e tests (step 12)
- [ ] Quality During Building mentions `npm run test:api` and `npm run test:e2e`
- [ ] Phase 5 Layer 1 includes conditional API/e2e test commands
- [ ] Quick Reference Card updated
- [ ] Existing content preserved; items renumbered correctly
**Verify**: Read the modified sections; confirm commands are present and numbering is correct.

### Step 10: Update AI_TOOLING.md and AGENTS.md
**Status: done**
**Files**: `docs/engineering/AI_TOOLING.md` (modify), `AGENTS.md` (modify)
**Pattern**: Document new/renamed Cursor rules, add agent guidance
**Do**:
- **AI_TOOLING.md**:
  - In the Cursor rules table, rename `testing.mdc` row to `unit-testing.mdc`, update trigger to `src/**/*.test.*`, update scope to "Unit test files (src/ only)", update description to clarify unit-test-only scope
  - Add new row for `e2e-testing.mdc`: trigger `e2e/**/*.spec.*`, `e2e/**/*.test.*`, `e2e/helpers/**`; scope "E2E and API integration test files"; description "Playwright patterns, API test patterns, test user strategy, shared helpers, infrastructure"
  - Fix the stale sentence on line 120 ("The other four activate...") — update count to match actual number of rules
  
- **AGENTS.md**:
  - In "Always do" section, add:
    - `Run API integration tests (npm run test:api) when API routes change`
    - `Run e2e tests (npm run test:e2e) when user journeys are affected`
  - In "Step-by-step execution" section, add note: "For plans with e2e or API integration test steps, run `npm run test:api` and/or `npm run test:e2e` as part of the step's Verify command."
**Acceptance criteria**:
- [ ] AI_TOOLING.md Cursor rules table shows `unit-testing.mdc` (not `testing.mdc`) with narrowed globs
- [ ] AI_TOOLING.md Cursor rules table has new `e2e-testing.mdc` row
- [ ] AI_TOOLING.md stale rule count sentence is corrected
- [ ] AGENTS.md "Always do" includes API and e2e test commands
- [ ] AGENTS.md step-by-step mentions e2e/API verify commands
**Verify**: Read both files; confirm all entries are present and consistent.

## Database changes
None.

## i18n changes
None.

## Test coverage
This plan modifies documentation and workflow tooling only — no application code or test code is created. The test steps described in Rules 14-15 will be used by future `/plan` invocations to generate actual test implementation steps.

## Verification
- Read all modified files and confirm content matches acceptance criteria
- Verify no glob overlap between `unit-testing.mdc` and `e2e-testing.mdc`
- Verify Rules 14-15 are identical between `.opencode/commands/plan.md` and `.cursor/commands/plan.md`
- Run `npm run lint && npm run typecheck` (no application code changes, but confirms nothing is broken)
