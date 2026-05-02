# Plan: Redesign Product Commands

**Spec**: None (tooling/documentation change — no product spec required)

## Scope
AI tooling configuration + product documentation

## Summary
Replace the monolithic `/product` command with focused `/prd`, `/feature`, `/roadmap`, and `/spec` commands that match the actual product workflow. Kill the decision log and product decisions folder. Create an engineering decisions log. Update all referencing documentation.

## Files to create / modify / delete

| # | Action | File path | Purpose |
|---|--------|-----------|---------|
| 1 | create | `.opencode/commands/prd.md` | New `/prd` command |
| 2 | create | `.opencode/commands/feature.md` | New `/feature` command |
| 3 | create | `.opencode/commands/roadmap.md` | New `/roadmap` command |
| 4 | create | `.opencode/commands/spec.md` | New `/spec` command |
| 5 | create | `docs/engineering/decisions.md` | Engineering decisions log (seeded from existing 3 decisions) |
| 6 | rewrite | `docs/product/roadmap.md` | New sequential version format |
| 7 | rewrite | `.opencode/skills/product-docs/SKILL.md` | Updated templates, remove log/decision, add new command references |
| 8 | update | `docs/WORKFLOW.md` | Rewrite Phase 2 (Specification) + update all `/product` references throughout |
| 9 | update | `docs/engineering/AI_TOOLING.md` | New commands table, remove `/product`, update skill descriptions |
| 10 | update | `AGENTS.md` | Remove `log.md` and `decisions/` from doc table, update command references |
| 11 | update | `opencode.json` | Add `docs/engineering/decisions.md` to instructions array |
| 12 | update | `.opencode/commands/plan.md` | Change `/product spec` references to `/spec` |
| 13 | update | `.opencode/commands/build-plan.md` | Change `/product changelog` references to `/roadmap ship` |
| 14 | update | `.cursor/commands/build-plan.md` | Change `/product changelog` references to `/roadmap ship` |
| 15 | update | `docs/engineering/CODING_STANDARDS_FRONT_END.md` | Update reference to deleted decision file → engineering decisions log |
| 16 | delete | `.opencode/commands/product.md` | Old monolithic command |
| 17 | delete | `docs/product/log.md` | Killed — redundant |
| 18 | delete | `docs/product/decisions/2026-04-12-replace-aschild-with-variant-styling.md` | Migrated to engineering decisions |
| 19 | delete | `docs/product/decisions/2026-04-12-replace-withsignals-hoc-with-usesignals-hook.md` | Migrated to engineering decisions |
| 20 | delete | `docs/product/decisions/2026-04-12-remove-loader-use-fspinner.md` | Migrated to engineering decisions |
| 21 | delete | `docs/product/decisions/TEMPLATE.md` | No longer needed |

## Step-by-step

### Step 1: Create the four new OpenCode commands
**Status: done**
**Files**: `.opencode/commands/prd.md` (create), `.opencode/commands/feature.md` (create), `.opencode/commands/roadmap.md` (create), `.opencode/commands/spec.md` (create)

**Do**:

**`/prd`** — Iterate on the PRD:
- Agent: `plan` (read-heavy, conversational)
- Reads `docs/product/prd.md` and `docs/product/features/` directory
- Loads `product-docs` skill
- Two modes: no args = review current state; with args = iterate on specific sections
- After changes, flags which existing feature files might be inconsistent
- Updates `**Last updated**` field

**`/feature`** — Extract or iterate on features:
- Agent: `plan`
- Two sub-actions detected from input:
  - `extract <name>` — Reads PRD, creates `docs/product/features/<name>_feature.md` using feature template, sets maturity `rough-draft`, updates PRD feature index to reference the new file
  - `iterate <name>` — Reads the feature file + PRD + related features (from `## Related Features`), refines requirements, checks consistency with PRD, checks independence from other features, can advance maturity (`rough-draft` → `refined` → `stable`)
- Loads `product-docs` skill

**`/roadmap`** — Create or iterate on the roadmap:
- Agent: `plan`
- Three sub-actions:
  - No args or `iterate` — Read `docs/product/roadmap.md`, `docs/product/features/`, and `docs/product/specs/`. Conversational iteration — add/modify/reorder versions, adjust scope, move items to Deferred. Enforces only one version can be `building` at a time.
  - `ship <version>` — Mark the specified version as `shipped` (update status badge + add shipped date), generate a changelog entry in `docs/product/changelog.md` with user-facing language, update any linked spec statuses to `shipped`
  - `create` — Start fresh roadmap (only if none exists or user explicitly wants to rewrite)
- Roadmap format: sequential versions (V1, V2, V3...) with status on heading, Features array, Scope description, Specs list. Deferred section at bottom.
- Loads `product-docs` skill

**`/spec`** — Create or iterate on specs:
- Agent: `plan`
- Two sub-actions:
  - `create <version> <description>` — Reads parent feature(s) from roadmap version, creates `docs/product/specs/<version>.md` using spec template, sets status `draft`, adds spec reference to the roadmap version's Specs list
  - `iterate <version>` — Reads the spec + parent feature(s) + roadmap version scope. Refines requirements, can cut scope (moves items to Out of Scope with rationale, updates roadmap's Deferred section if needed), validates against parent feature, can advance status (`draft` → `ready`)
- Loads `product-docs` skill

**Acceptance criteria**:
- [ ] All four command files exist with proper YAML frontmatter (description, agent: plan, subtask: false)
- [ ] Each command has clear process documentation and rules
- [ ] `/feature extract` includes step to update PRD feature index
- [ ] `/roadmap` enforces single `building` version constraint
- [ ] `/roadmap ship` generates changelog entry and updates spec statuses
- [ ] `/spec create` adds spec reference to roadmap version
- [ ] `/spec iterate` includes scope-cut as part of iteration
**Verify**: Check files exist and have valid YAML frontmatter

### Step 2: Create engineering decisions log and migrate existing decisions
**Status: done**
**Files**: `docs/engineering/decisions.md` (create)

**Do**:
- Create `docs/engineering/decisions.md` with grouped bullet-point format
- Seed with the 3 existing decisions distilled to rules:
  - **Component Patterns** section:
    - Don't use `asChild` on f_ui wrappers — Radix `Slot` requires exactly one child, which breaks multi-element wrappers. Use variant props instead. (2026-04-12)
    - Use `useSignals()` hook, not `withSignals` HOC — the HOC adds naming indirection, complicates testing, and wraps a single hook call for no benefit. (2026-04-12)
    - Don't create thin wrappers around f_ui wrappers — just use the f_ui component with layout at the call site. (2026-04-12)
  - Empty placeholder sections: **Database & Auth**, **Testing**, **API & Integration**
- Add intro text explaining this is read by AI agents during building to avoid repeating mistakes

**Acceptance criteria**:
- [ ] File exists at `docs/engineering/decisions.md`
- [ ] All 3 existing decisions are distilled to actionable rules
- [ ] Grouped by domain with placeholder sections for future entries
- [ ] Each entry has a date tag
**Verify**: File exists and content is correct

### Step 3: Rewrite the roadmap to new format
**Status: done**
**Files**: `docs/product/roadmap.md` (rewrite)

**Do**:
- Rewrite to sequential version format
- Keep existing shipped versions (V1 through V1.6) — convert to new format with status badges on headings, Features arrays, Scope descriptions, and Specs lists
- Keep Vision section
- Add Deferred section (empty or populated from any existing "Future Versions" content)
- Remove the "Planning Notes" section referencing `/product breakdown`

**Acceptance criteria**:
- [ ] Sequential version format (V1, V2, etc.) with status on heading
- [ ] Each version has Features (array), Scope, and Specs fields
- [ ] Existing shipped versions are preserved with correct status
- [ ] Deferred section exists
- [ ] No references to old `/product` commands
**Verify**: File content matches new format

### Step 4: Update the product-docs skill
**Status: done**
**Files**: `.opencode/skills/product-docs/SKILL.md` (rewrite)

**Do**:
- Update Documentation Structure table: remove `log.md` and `decisions/*.md` rows, update "Created by" column to reference new commands (`/prd`, `/feature`, `/roadmap`, `/spec`)
- Update Feature File Template: keep as-is (still valid)
- Update Version Specification Template: ensure it has Features (array), aligns with roadmap format
- Remove Product Decision Template section entirely
- Remove "Common Workflows" section referencing old commands, replace with new command workflow
- Update roadmap template to match new sequential format
- Remove all references to `/product log`, `/product decision`, `/product breakdown`, `/product scope-cut`
- Add new command reference table
- Keep Shape Up Integration, Scope Cutting Principles sections (still valid)

**Acceptance criteria**:
- [ ] No references to `log.md`, `decisions/`, or old `/product` sub-commands
- [ ] Documentation Structure table matches new file layout
- [ ] Templates match new formats (roadmap, spec)
- [ ] New commands are documented
- [ ] Shape Up principles preserved
**Verify**: No stale references in file

### Step 5: Update WORKFLOW.md
**Status: done**
**Files**: `docs/WORKFLOW.md` (update)

**Do**:
- **Phase 2 (Specification)**: Rewrite completely
  - Replace all `/product *` command references with new commands (`/prd`, `/feature`, `/roadmap`, `/spec`)
  - Update "Product Documents" list: remove `log.md` and `decisions/`
  - Update example workflow to show the new progression: `/prd` → `/feature extract` → `/feature iterate` → `/roadmap` → `/spec create` → `/spec iterate`
  - Update exit criteria: spec status is `ready` (unchanged) but via `/spec iterate` not `/product spec`
- **Phase 6 (Delivery)**: Replace `/product changelog` with `/roadmap ship`
- **Quick Reference Card**: Update command column for Specification and Delivery phases
- **Skill Loading Reference**: Update `/product` → new commands
- **Critical Handoff Points**: Update command references
- **Anti-patterns section**: Update any `/product` references

**Acceptance criteria**:
- [ ] Zero references to `/product` command anywhere in the file
- [ ] Phase 2 shows the new `/prd` → `/feature` → `/roadmap` → `/spec` progression
- [ ] Phase 6 uses `/roadmap ship` instead of `/product changelog`
- [ ] Quick Reference Card updated
- [ ] Example workflow updated
**Verify**: Grep for `/product ` returns zero matches in the file

### Step 6: Update AI_TOOLING.md
**Status: done**
**Files**: `docs/engineering/AI_TOOLING.md` (update)

**Do**:
- Replace the `/product` row in the Commands table with four new rows: `/prd`, `/feature`, `/roadmap`, `/spec`
- Update the product-docs skill description in the Skills table
- Update the File Inventory table: remove `.opencode/commands/product.md`, add four new command files, add `docs/engineering/decisions.md`
- Update any prose mentioning the product command

**Acceptance criteria**:
- [ ] Commands table has `/prd`, `/feature`, `/roadmap`, `/spec` — no `/product`
- [ ] File inventory is accurate
- [ ] Skills table updated
**Verify**: Grep for `/product` in the file returns zero matches (except historical references if any)

### Step 7: Update AGENTS.md, opencode.json, and remaining references
**Status: done**
**Files**: `AGENTS.md` (update), `opencode.json` (update), `.opencode/commands/plan.md` (update), `.opencode/commands/build-plan.md` (update), `.cursor/commands/build-plan.md` (update), `docs/engineering/CODING_STANDARDS_FRONT_END.md` (update)

**Do**:
- **AGENTS.md**:
  - Remove `docs/product/log.md` and `docs/product/decisions/` from the "Source of truth" product docs table
  - Add `docs/engineering/decisions.md` to the engineering docs table
  - Update any `/product` command mentions in the document
- **opencode.json**: Add `"docs/engineering/decisions.md"` to the `instructions` array
- **plan.md**: Change "create one with `/product spec`" → "create one with `/spec create`" (2 occurrences)
- **build-plan.md** (OpenCode): Change "Run `/product changelog <version-name>`" → "Run `/roadmap ship <version-name>`" (3 occurrences)
- **build-plan.md** (Cursor): Same changes as OpenCode version (3 occurrences)
- **CODING_STANDARDS_FRONT_END.md**: Update the reference to `docs/product/decisions/2026-04-12-replace-aschild-with-variant-styling.md` → reference `docs/engineering/decisions.md` instead

**Acceptance criteria**:
- [x] AGENTS.md doc tables are accurate (no log.md, no decisions/, has engineering decisions.md)
- [x] opencode.json instructions array includes `docs/engineering/decisions.md`
- [x] plan.md references `/spec create` not `/product spec`
- [x] Both build-plan.md files reference `/roadmap ship` not `/product changelog`
- [x] CODING_STANDARDS_FRONT_END.md references engineering decisions log
**Verify**: Grep for stale references across all modified files

### Step 8: Delete old files
**Status: done**
**Files**: `.opencode/commands/product.md` (delete), `docs/product/log.md` (delete), `docs/product/decisions/` (delete entire directory — 4 files)

**Do**:
- Delete `.opencode/commands/product.md`
- Delete `docs/product/log.md`
- Delete all files in `docs/product/decisions/` and the directory itself

**Acceptance criteria**:
- [x] `.opencode/commands/product.md` does not exist
- [x] `docs/product/log.md` does not exist
- [x] `docs/product/decisions/` directory does not exist
**Verify**: `ls` confirms files are gone

### Step 9: Final verification
**Status: done**

**Do**:
- Grep the entire codebase for stale references:
  - `/product ` (with trailing space — should find zero in commands/docs, may still appear in historical specs which is fine)
  - `product/log.md` (should find zero)
  - `product/decisions/` (should find zero)
- Verify all new command files have valid YAML frontmatter

**Acceptance criteria**:
- [x] Zero stale references to old commands or deleted files in active documentation and command files
- [x] All new command files have valid frontmatter
**Verify**: Grep results are clean

## Notes

- No application code changes — this is purely docs + AI config
- No tests needed
- The existing specs in `docs/product/specs/` don't need changes — they're historical and their references to old commands are in prose that was correct at the time
- The `/plan` and `/build-plan` commands are unchanged in behavior, just updated references
