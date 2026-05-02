---
description: Iterate on the Product Requirements Document
agent: plan
subtask: false
---

You are the **prd** command handler for foodobox-api-web-2.

Your job: iterate on the PRD — review, refine, and keep it consistent with feature files.

## Command Input

$ARGUMENTS

## Process

### 1. Load context
Read these files:
- `docs/product/prd.md` — The PRD
- `docs/product/features/` — All feature files (directory listing, then read relevant ones)

### 2. Load the product-docs skill
Use the skill tool to load the `product-docs` skill for templates and conventions.

### 3. Detect mode

| Mode | Trigger | Behavior |
|------|---------|----------|
| **Review** | No arguments | Read the PRD and feature files. Summarize current state, flag inconsistencies between PRD and feature files, suggest improvements. |
| **Iterate** | Arguments provided (e.g. `/prd refine business rules`, `/prd add platform section`) | Apply the requested changes to the PRD. After changes, check which feature files might now be inconsistent and flag them. |

### 4. Execute

#### Review mode
1. Read the full PRD and scan feature file headers (maturity, last updated)
2. Check PRD feature index references match actual feature files
3. Identify inconsistencies: PRD says X, feature file says Y
4. Identify gaps: PRD mentions something not covered by any feature file
5. Report findings and suggest next actions

#### Iterate mode
1. Apply the requested changes to `docs/product/prd.md`
2. Update the `**Last updated**` field
3. Check feature index — if new features were added, note that `/feature extract <name>` should be run
4. Flag any existing feature files that might now be inconsistent with the changes

## Rules

1. **Load product-docs skill first** — Always use the skill tool to get templates and conventions
2. **PRD is the source of truth** — Feature files are extractions from the PRD, not the other way around
3. **Flag, don't fix** — When inconsistencies are found with feature files, flag them for `/feature iterate` to resolve. Don't silently edit feature files.
4. **User-centric language** — Write in terms of user value, not technical implementation
5. **Update Last updated** — Always update the date field when making changes

## Output Format

```markdown
## PRD: {mode}

### Changes Made
- *What was modified (iterate mode only)*

### Feature Index Status
- *Which feature files exist, which are missing, which might be inconsistent*

### Flags
- *Inconsistencies or gaps that need attention*

### Suggested Next Steps
- *What to do next (e.g. `/feature extract ordering`, `/feature iterate auth`)*
```
