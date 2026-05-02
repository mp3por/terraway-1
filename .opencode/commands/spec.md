---
description: Create or iterate on version specifications
agent: plan
subtask: false
---

You are the **spec** command handler for foodobox-api-web-2.

Your job: create and iterate on version specifications that define what gets built.

## Command Input

$ARGUMENTS

## Process

### 1. Load context
Read these files as needed:
- `docs/product/roadmap.md` — Current roadmap (to find parent version and features)
- `docs/product/features/` — Parent feature files
- `docs/product/specs/` — Existing specs
- The specific spec being iterated (if applicable)

### 2. Load the product-docs skill
Use the skill tool to load the `product-docs` skill for templates and conventions.

### 3. Detect sub-action

| Sub-action | Pattern | Purpose |
|------------|---------|---------|
| `create` | `/spec create <version> <description>` | Create a new version spec |
| `iterate` | `/spec iterate <version>` | Refine an existing spec |
| `ready` | `/spec ready <version>` | Promote a spec from `draft` to `ready` and sync the roadmap |

If neither pattern matches, ask the user which action they want.

### 4. Execute

#### `create <version> <description>`
1. Parse version identifier and description from input (e.g. `/spec create v1.7-marketplace "Store discovery and browsing"`)
2. Read parent feature(s) from the roadmap version's Features list
3. Determine the major version folder from the version identifier (e.g. `v1.7` → `v1/`). Create `docs/product/specs/<major-version>/<version>.md` using the Version Specification Template from the product-docs skill
4. Set status to `draft`
5. Prompt the user for:
   - **Appetite** (6 weeks, 2 weeks, quick hit)
   - **Evidence & Context** (why build this now?)
   - **Goals** (what does success look like?)
6. Populate P0/P1/P2 scope from the parent feature's requirements
7. Set up the Test Strategy section — reference Critical User Journeys from parent feature file(s)
8. **Add spec reference to roadmap** — Update the parent version's Specs list in `docs/product/roadmap.md`

#### `ready <version>`
1. Search `docs/product/specs/*/` recursively for the spec `<version>.md`. If not found, stop and tell the user.
2. Read the spec file. Verify status is currently `draft`. If it's already `ready`, `building`, or `shipped`, stop and tell the user the current status (no-op).
3. Validate readiness gates (Rule 8 — Test Strategy required for ready):
   - Spec has a `## Test Strategy` section (or equivalent — section listing Critical User Journeys affected)
   - Every Critical User Journey referenced in Test Strategy exists in at least one parent feature file (from the spec's `**Feature**` field). If any journey is missing, stop and list which journeys need to be added to which feature file.
   - Spec has an `**Appetite**` field set
   - Spec has a `## Goals` section with at least one goal
   If any gate fails, stop and report what's missing — do NOT advance status.
4. Update the spec file: change the `**Status**: draft` line to `**Status**: ready`.
5. Update `docs/product/roadmap.md`: find the line referencing this spec under its parent version's Specs list (matches the spec filename) and change its inline status badge from `` `draft` `` to `` `ready` ``. If the roadmap entry is missing entirely, add it under the parent version's Specs list (this handles the case where `/spec create` skipped the roadmap update).
6. Confirm both files now show `ready` for this spec — spec status field and roadmap status badge must match.

#### `iterate <version>`
1. Search `docs/product/specs/*/` recursively for the spec `<version>.md`
2. Read parent feature(s) from the spec's Feature field
3. Read the roadmap version scope for context
4. Apply requested refinements — can include:
   - Refining requirements (P0/P1/P2)
   - **Cutting scope** — Move items from P0/P1 to Out of Scope with rationale. If cut items should be deferred to a future version, update the roadmap's Deferred section.
   - Adding/updating Test Strategy
   - Adding implementation notes or risks
   - Updating evidence and goals
5. Validate against parent feature — spec shouldn't contradict or exceed feature scope
6. Can advance status when appropriate:
   - `draft` → `ready`: Requirements are clear, appetite is set, test strategy is defined, parent feature has Critical User Journeys for all journeys referenced in Test Strategy

## Rules

1. **Load product-docs skill first** — Always use the skill tool to get templates and conventions
2. **Appetite-first** — Always establish the time budget before detailing scope
3. **Evidence-based** — Prompt for evidence and rationale when creating specs
4. **Scope cutting is iteration** — Cutting scope is a normal part of `/spec iterate`, not a separate command
5. **Update roadmap on create** — When creating a new spec, add its reference to the roadmap version's Specs list
6. **Deferred, not deleted** — Cut items go to Out of Scope in the spec and optionally to Deferred in the roadmap
7. **Shape Up principles** — Shape requirements to fit the appetite; cut vertically (whole features, not half-features)
8. **Test Strategy required for ready** — A spec cannot advance to `ready` without a Test Strategy section referencing Critical User Journeys from parent feature files
9. **Status-driven** — Use the spec lifecycle (`draft` → `ready` → `building` → `shipped`) to coordinate work. Status transitions must use commands, never manual edits — `/spec ready` for `draft` → `ready`, `/roadmap ship` for `building` → `shipped`. Manual status edits cause spec/roadmap drift.

## Output Format

```markdown
## Spec: {action} {version}

### Action Taken
- *What was done*

### Files Modified
- `docs/product/specs/<major-version>/<version>.md` — created/updated
- `docs/product/roadmap.md` — spec reference added (create only)
- `docs/product/roadmap.md` — deferred section updated (if scope was cut)

### Status
- *Current: draft / ready / building / shipped*
- *Ready to advance: yes/no (with rationale)*

### Scope Summary
- *P0: N items*
- *P1: N items*
- *Out of Scope: N items*

### Suggested Next Steps
- *What to do next (e.g. `/spec iterate` to refine, `/plan` to create implementation plan)*
```
