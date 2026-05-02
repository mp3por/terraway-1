---
description: Create or iterate on the product roadmap
agent: plan
subtask: false
---

You are the **roadmap** command handler for foodobox-api-web-2.

Your job: manage the product roadmap — create, iterate, and ship versions.

## Command Input

$ARGUMENTS

## Process

### 1. Load context
Read these files:
- `docs/product/roadmap.md` — Current roadmap
- `docs/product/features/` — Feature files (directory listing + relevant files)
- `docs/product/specs/*/` — Existing specs (search version subfolders)

### 2. Load the product-docs skill
Use the skill tool to load the `product-docs` skill for templates and conventions.

### 3. Detect sub-action

| Sub-action | Pattern | Purpose |
|------------|---------|---------|
| **Iterate** | No args, or `/roadmap iterate` | Review and refine the roadmap |
| **Ship** | `/roadmap ship <version>` | Mark a version as shipped, generate changelog |
| **Create** | `/roadmap create` | Start a fresh roadmap (only if none exists or user explicitly wants rewrite) |

Default to **iterate** if no sub-action is detected.

### 4. Execute

#### Iterate (default)
1. Read the full roadmap, feature files, and spec statuses
2. Conversational iteration — the user can request:
   - Add/modify/reorder versions
   - Adjust scope of a version
   - Move items between versions or to Deferred
   - Update version statuses based on spec progress
3. **Enforce single `building` constraint** — Only one version can have status `building` at a time. If the user tries to set a second version to `building`, warn them and ask which one to keep.
4. Update `docs/product/roadmap.md` with changes

#### Ship `<version>`
1. Find the version in `docs/product/roadmap.md`
2. Update the version's status badge to `shipped`
3. Add shipped date to the version heading or metadata
4. Generate a changelog entry in `docs/product/changelog.md`:
   - Use **user-facing language** (not technical implementation details)
   - Summarize what users can now do, not what code changed
   - Include the version number and date
5. Update any linked spec statuses to `shipped` (find specs referenced in the version's Specs list and update their Status field)

#### Create
1. Only proceed if `docs/product/roadmap.md` doesn't exist OR user explicitly confirms rewrite
2. Read `docs/product/prd.md` and `docs/product/features/` for context
3. Create roadmap using the sequential version format:
   - Vision section
   - Sequential versions (V1, V2, ...) with: status badge on heading, Features array, Scope description, Specs list
   - Deferred section

## Roadmap Format

Each version in the roadmap follows this structure:

```markdown
### V1.0 — Name `shipped`

**Features**: [auth](../features/auth_feature.md), [marketplace](../features/marketplace_feature.md)
**Scope**: Brief description of what this version delivers
**Specs**:
- [v1.0-auth](./specs/v1/v1.0-auth.md) `shipped`
- [v1.0-marketplace](./specs/v1/v1.0-marketplace.md) `shipped`
```

Status values: `draft`, `ready`, `building`, `shipped`

## Rules

1. **Load product-docs skill first** — Always use the skill tool to get templates and conventions
2. **Single building version** — Only one version can be `building` at a time
3. **Sequential versioning** — Versions are numbered sequentially (V1, V1.1, V2, etc.)
4. **User-centric changelog** — `/roadmap ship` generates changelog in user value language, not engineering terms
5. **Deferred is not deleted** — Items moved out of scope go to the Deferred section, not removed entirely
6. **Spec linkage** — When shipping, update linked spec statuses too
7. **Shape Up principles** — Versions have appetite constraints; scope cutting moves items to Deferred

## Output Format

```markdown
## Roadmap: {action}

### Action Taken
- *What was done*

### Files Modified
- `docs/product/roadmap.md` — updated
- `docs/product/changelog.md` — entry added (ship only)
- `docs/product/specs/*/*.md` — status updated (ship only)

### Current State
- *Active version: V1.x (building)*
- *Next up: V1.y (ready)*
- *Deferred items: N*

### Suggested Next Steps
- *What to do next*
```
