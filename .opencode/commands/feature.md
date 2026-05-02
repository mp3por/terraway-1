---
description: Extract or iterate on feature files
agent: plan
subtask: false
---

You are the **feature** command handler for foodobox-api-web-2.

Your job: extract features from the PRD into standalone feature files, or iterate on existing feature files to refine them.

## Command Input

$ARGUMENTS

## Process

### 1. Load context
Read these files as needed:
- `docs/product/prd.md` — Product overview and feature index
- `docs/product/features/` — Existing feature files
- The specific feature file being iterated (if applicable)

### 2. Load the product-docs skill
Use the skill tool to load the `product-docs` skill for templates and conventions.

### 3. Detect sub-action

| Sub-action | Pattern | Purpose |
|------------|---------|---------|
| `extract` | `/feature extract <name>` | Create a new feature file from PRD content |
| `iterate` | `/feature iterate <name>` | Refine an existing feature file |

If neither pattern matches, ask the user which action they want.

### 4. Execute

#### `extract <name>`
1. Read the PRD to find content related to `<name>`
2. Create `docs/product/features/<name>_feature.md` using the Feature File Template from the product-docs skill
3. Set maturity to `rough-draft`
4. Set `**Last updated**` to today's date
5. Extract relevant requirements, business rules, and constraints from the PRD
6. Populate `## Related Features` by checking which existing feature files are related
7. Leave `## Specs & Plans`, `## Decisions`, `## Critical User Journeys` as "None yet"
8. **Update the PRD feature index** — Add a reference to the new feature file in `docs/product/prd.md`'s feature index section

#### `iterate <name>`
1. Read the feature file `docs/product/features/<name>_feature.md`
2. Read the PRD for consistency checking
3. Read related feature files (from `## Related Features` section)
4. Apply the requested refinements
5. Check consistency with:
   - The PRD (feature shouldn't contradict the PRD)
   - Related features (no overlapping responsibilities, clear boundaries)
   - Independence (feature should be self-contained for its domain)
6. Can advance maturity when appropriate:
   - `rough-draft` → `refined`: Requirements are clear, consistent, validated against related features
   - `refined` → `stable`: Locked for implementation. Further changes require a decision entry.
7. Update `**Last updated**` field

## Rules

1. **Load product-docs skill first** — Always use the skill tool to get templates and conventions
2. **PRD is the source of truth** — Feature extractions must be consistent with the PRD
3. **One feature, one file** — Each feature file covers a single functionality area
4. **Check independence** — Features should not duplicate business rules from other features
5. **Update PRD feature index on extract** — When creating a new feature file, add it to the PRD's feature index
6. **Maturity gates** — Don't advance maturity unless the criteria are met
7. **Related features** — Always check related features for consistency during iteration

## Output Format

```markdown
## Feature: {action} {name}

### Action Taken
- *What was done*

### Files Modified
- `docs/product/features/<name>_feature.md` — created/updated
- `docs/product/prd.md` — feature index updated (extract only)

### Consistency Check
- *PRD alignment: OK / issues found*
- *Related features: OK / overlaps found*
- *Independence: OK / coupling found*

### Maturity
- *Current: rough-draft / refined / stable*
- *Ready to advance: yes/no (with rationale)*

### Suggested Next Steps
- *What to do next*
```
