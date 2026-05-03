---
name: product-docs
description: Load this skill when working with product documentation — creating specifications, feature files, roadmap planning, and scope cutting using Shape Up principles.
---

# Product Documentation System for Foodobox

This skill provides templates, conventions, and workflows for managing the complete product lifecycle through documentation.

## Documentation Structure

| Document | Purpose | Created by |
|----------|---------|------------|
| `docs/product/prd.md` | Product overview — vision, business rules, feature index | Manual (foundational) |
| `docs/product/features/*.md` | Modular feature documentation — one file per functionality area | `/feature extract` |
| `docs/product/roadmap.md` | Product vision, sequential versions, deferred items | `/roadmap` |
| `docs/product/specs/<major-version>/vX.X-name.md` | Version-specific specifications | `/spec create` |
| `docs/product/specs/<major-version>/vX.X-name-plan.md` | Implementation plan for spec | `/plan` |
| `docs/product/changelog.md` | User-facing release notes | `/roadmap ship` |

## Commands

| Command | Purpose |
|---------|---------|
| `/prd` | Review or iterate on the PRD |
| `/feature extract <name>` | Create a new feature file from PRD content |
| `/feature iterate <name>` | Refine an existing feature file |
| `/roadmap` | Review or iterate on the roadmap |
| `/roadmap ship <version>` | Mark version as shipped, generate changelog |
| `/roadmap create` | Start a fresh roadmap |
| `/spec create <version> <desc>` | Create a new version spec |
| `/spec iterate <version>` | Refine an existing spec |
| `/spec ready <version>` | Promote a spec from `draft` to `ready` and sync the roadmap |

## Feature File Template

```markdown
# Feature Name

**Maturity**: rough-draft
**Last updated**: YYYY-MM-DD

## Related Features
- [Feature Name](./feature_file.md) — relationship note

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

## Critical User Journeys

<!--
Define the end-to-end user flows that must be verified with Playwright e2e tests.
Each journey is a multi-step flow (navigate -> interact -> submit -> verify).
Journeys are stable across versions — they describe WHAT users do, not HOW the UI looks.
Add journeys when the feature has clear user flows — typically during spec creation (draft phase),
since the spec's Test Strategy references these journeys. Journeys must exist before the spec can reach `ready`.
Leave this section empty with "None yet" for early-stage features that don't have specs yet.
Critical User Journeys are used by `/plan` to determine when e2e test steps are needed.
Version specs reference these journeys in their Test Strategy section.
-->

- *None yet*

---

## Requirements

(content extracted from PRD)
```

## App File Template

```markdown
# App Name

**Maturity**: rough-draft
**Last updated**: YYYY-MM-DD
**Platforms**: (e.g., Web, Mobile wrapper)

## Referenced Features
- [feature_name](./feature_file.md)

## Specs & Plans
- *None yet*

## Decisions
- *None yet*

## Open Questions
- *None yet*

---

## User Flows

(flow descriptions referencing feature files for business logic)

## Platform Requirements

(responsive, mobile wrapper, browser support, etc.)
```

## Feature File Conventions

### Maturity Levels

| Level | Meaning |
|-------|---------|
| `rough-draft` | Initial extraction from PRD or first pass. Content may be incomplete, inconsistent, or unvalidated. |
| `refined` | Reviewed and iterated. Requirements are clear, consistent, and validated against related features. |
| `stable` | Locked for implementation. Changes require a decision log entry. |

### Open Questions vs Decisions

- **Open Questions** — Unresolved product questions that need answers before the feature can advance in maturity. Remove questions as they are resolved (move answers into Requirements or Decisions).
- **Decisions** — Resolved product choices with a date and brief summary.

### App Files vs Feature Files

- **Feature files** describe *what the system does* — business rules, domain logic, constraints.
- **App files** describe *how a user experiences the system* — screens, flows, navigation, platform requirements.
- App files **reference** feature files for business logic. They do not duplicate business rules.
- Example: `user_facing_app.md` describes the checkout flow (screens, steps, UI) and references `ordering_feature.md` for basket rules and `payment_feature.md` for payment methods.

### File Naming

- Feature files: `<name>_feature.md` (snake_case)
- App files: `<role>_facing_app.md` (snake_case)
- All files live in `docs/product/features/`

## Version Specification Lifecycle

Version specs follow a clear status progression:

1. **`draft`** — Initial creation, being refined
2. **`ready`** — Approved for development, handed off to engineering
3. **`building`** — Currently in development
4. **`shipped`** — Released to users

The **status change from `ready` -> `building`** is the critical handoff point where product thinking meets engineering execution.

## Shape Up Integration

This system incorporates Shape Up principles:

### Appetite-First Scope Setting
- Start with time budget (6 weeks, 2 weeks, etc.)
- Shape requirements to fit the appetite
- Cut scope aggressively when features don't fit

### Circuit Breaker Pattern
- If implementation hits unexpected complexity, pause and re-scope
- Use `/spec iterate` to cut scope and document what gets deferred

### Evidence-Based Specifications
- Write specs with evidence from user research, market analysis, or business metrics
- Include "why" alongside "what" in all requirements

## Version Specification Template

```markdown
# v1.2: Feature Name

**Status**: draft | ready | building | shipped
**Appetite**: 6 weeks | 2 weeks | quick hit
**Squad**: Backend, Frontend, Design
**Feature**: [feature_name](../features/feature_file.md)
**Dependencies**: None | List other specs

## Evidence & Context
*Why are we building this? What evidence supports this direction?*

## Goals
*What does success look like? How will we measure it?*

## Scope

### P0 (Must Have)
- Core requirement 1
- Core requirement 2

### P1 (Should Have)
- Enhancement 1
- Enhancement 2

### P2 (Could Have)
- Nice to have 1
- Nice to have 2

### Out of Scope
*Explicitly list what we are NOT doing*

## Success Criteria
- Measurable outcome 1
- Measurable outcome 2

## Implementation Notes
*High-level technical approach, major decisions*

## Risks & Mitigations
- Risk 1 -> Mitigation
- Risk 2 -> Mitigation

## Scope Cuts (if any)
*Features moved to later versions due to appetite constraints*

## Test Strategy

### Critical User Journeys affected
<!-- Reference journeys from the parent feature file(s). Mark each as new/modified/unchanged. -->
<!-- `/plan` reads this section to decide whether to generate e2e test steps. -->

| Journey | Feature file | Status |
|---------|-------------|--------|
| *e.g. Email registration* | `auth_feature.md` | new |

### API endpoints to test
<!-- List new or significantly changed API endpoints. `/plan` reads this to generate API integration test steps. -->
<!-- The Test Strategy section connects product requirements to test coverage. `/plan` uses it to generate e2e and API integration test steps automatically. -->

- *None yet*
```

## Roadmap Format

The roadmap uses sequential versions with status badges:

```markdown
### V1.0 — Name `status`

**Features**: [feature1](../features/feature1_feature.md), [feature2](../features/feature2_feature.md)
**Scope**: Brief description of what this version delivers

**Specs**:
- [v1.0-name](./specs/v1/v1.0-name.md) `status` — Short description
```

Status values: `draft`, `ready`, `building`, `shipped`

**Constraints**:
- Only one version can be `building` at a time
- Deferred section at the bottom holds items cut from scope or not yet scheduled

## Scope Cutting Principles

When features don't fit the appetite:

1. **Cut features, not quality** — Remove entire features rather than building them poorly
2. **Cut vertically** — Remove complete user workflows, not pieces of workflows
3. **Cut by user journey** — Keep core journeys intact, remove edge cases
4. **Cut by user type** — Focus on primary user type, defer secondary users
5. **Document what's cut** — Move to Out of Scope in the spec, optionally to Deferred in the roadmap

## Integration with Engineering

### Handoff Points
- **Product -> Engineering**: Version spec moves from `draft` -> `ready`
- **Engineering -> Product**: Implementation plan references spec sections
- **Product <- Engineering**: Feedback on scope feasibility triggers scope cuts via `/spec iterate`

### Translation Layer
The `/plan` command acts as the translation layer between product docs and engineering plans. It reads product specs but doesn't modify them — engineering concerns stay in implementation plans.

Plans are stored alongside specs in their version folder (e.g. `docs/product/specs/v1/v1.0-auth-plan.md` next to `v1.0-auth.md`). Each plan step includes acceptance criteria that the build agent uses to verify completion.
