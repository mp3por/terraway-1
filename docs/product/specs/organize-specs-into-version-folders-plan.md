# Plan: Organize Specs into Version Folders

**Spec**: None (documentation restructuring)

## Scope
Documentation only — no application code changes.

## Summary

Move all v1.x spec and plan files into a `docs/product/specs/v1/` folder, add a `Version` field to each spec file, collapse the roadmap's V1.0–V1.6 into a single "V1 — Authentication & Identity" version, and update all cross-references across ~15 files.

## Files to create / modify

| # | Action | File path | Purpose |
|---|--------|-----------|---------|
| 1 | create | `docs/product/specs/v1/` | Version folder |
| 2 | move | 13 files from `docs/product/specs/v1.*` → `docs/product/specs/v1/` | Reorganize |
| 3 | modify | 7 spec files (not plans) | Add `Version` field |
| 4 | rewrite | `docs/product/roadmap.md` | Collapse V1.0–V1.6 into single V1 |
| 5 | modify | `docs/product/changelog.md` | Update 5 relative links |
| 6 | modify | `docs/product/features/auth_feature.md` | Update 1 relative link |
| 7 | modify | 6 plan files inside `docs/product/specs/v1/` | Update `Spec:` header paths |
| 8 | modify | `docs/WORKFLOW.md` | Update patterns and examples (~6 refs) |
| 9 | modify | `docs/engineering/AI_TOOLING.md` | Update 1 example path |
| 10 | modify | `docs/engineering/TESTING_PHILOSOPHY.md` | Update 2 pattern refs |
| 11 | modify | `.opencode/commands/spec.md` | Update create/read paths (4 refs) |
| 12 | modify | `.opencode/commands/plan.md` | Update save location + search + patterns (3 refs) |
| 13 | modify | `.opencode/commands/build-plan.md` | Update example + search (2 refs) |
| 14 | modify | `.opencode/commands/roadmap.md` | Update patterns + examples (4 refs) |
| 15 | modify | `.opencode/skills/product-docs/SKILL.md` | Update patterns + templates (4 refs) |
| 16 | modify | `.cursor/commands/build-plan.md` | Update example + search (1 ref) |
| 17 | modify | `AGENTS.md` | Update specs description in doc table |

**Not modified** (historical, orphan, or irrelevant):
- 3 orphan plans at `docs/product/specs/` root — stay as-is
- `convo.txt` — conversation log, historical
- `.opencode/plans/e2e-api-test-workflow-plan.md` — references `Spec: none`, no path changes needed

## Step-by-step

### Step 1: Move files into `docs/product/specs/v1/`
**Status: done**
**Files**: 13 files moved

**Do**:
- Create `docs/product/specs/v1/`
- Move all 13 files matching `v1.*` into the new folder:
  - `v1.0-auth.md`, `v1.0-auth-plan.md`
  - `v1.1-migrating-avatar-to-f_ui.md`, `v1.1-migrating-avatar-to-f_ui-plan.md`
  - `v1.2-migrating-register-form.md`, `v1.2-migrating-register-form-plan.md`
  - `v1.3-remove-with-signals-in-favour-of-use-signals.md`, `v1.3-remove-with-signals-in-favour-of-use-signals-plan.md`
  - `v1.4-avatar-upload-improvement.md`, `v1.4-avatar-upload-improvement-plan.md`
  - `v1.5-remove-as-child.md`, `v1.5-remove-as-child-plan.md`
  - `v1.6-smoke-e2e-tests.md`
- 3 orphan plans stay at root: `prd-restructuring-plan.md`, `e2e-api-test-workflow-plan.md`, `product-commands-redesign-plan.md`

**Acceptance criteria**:
- [x] `docs/product/specs/v1/` exists with 13 files
- [x] `docs/product/specs/` root has only 3 orphan plans (plus the `v1/` folder and this plan file)
**Verify**: `ls docs/product/specs/ && ls docs/product/specs/v1/`

### Step 2: Add `Version` field to spec files and collapse roadmap
**Status: done**
**Files**: 7 spec files (modify), `docs/product/roadmap.md` (rewrite)

**Do**:
- Add `**Version**: [V1 — Authentication & Identity](../../roadmap.md)` after the `**Status**` line in each of the 7 spec files (not plan files — plans inherit version from their spec):
  - `v1.0-auth.md`
  - `v1.1-migrating-avatar-to-f_ui.md`
  - `v1.2-migrating-register-form.md`
  - `v1.3-remove-with-signals-in-favour-of-use-signals.md`
  - `v1.4-avatar-upload-improvement.md`
  - `v1.5-remove-as-child.md`
  - `v1.6-smoke-e2e-tests.md`
- Rewrite `docs/product/roadmap.md` — collapse V1.0–V1.6 into single version:
  ```markdown
  ### V1 — Authentication & Identity `building`

  **Features**: [auth](../features/auth_feature.md)
  **Scope**: Authentication foundation — email/password, OAuth, anonymous sign-in with merge, profile management, GDPR deletion. Includes internal code quality work (f_ui migration, signals simplification, component API cleanup) and test infrastructure.

  **Specs**:
  - [v1.0-auth](./specs/v1/v1.0-auth.md) `shipped` — Authentication & identity management
  - [v1.1-migrating-avatar-to-f_ui](./specs/v1/v1.1-migrating-avatar-to-f_ui.md) `shipped` — Migrate AvatarUpload and ProfileContent to f_ui
  - [v1.2-migrating-register-form](./specs/v1/v1.2-migrating-register-form.md) `shipped` — Migrate RegisterForm and remaining components to f_ui
  - [v1.3-remove-with-signals](./specs/v1/v1.3-remove-with-signals-in-favour-of-use-signals.md) `shipped` — Replace withSignals HOC with useSignals hook
  - [v1.4-avatar-upload-improvement](./specs/v1/v1.4-avatar-upload-improvement.md) `shipped` — Final f_ui compliance
  - [v1.5-remove-as-child](./specs/v1/v1.5-remove-as-child.md) `shipped` — Remove asChild pattern
  - [v1.6-smoke-e2e-tests](./specs/v1/v1.6-smoke-e2e-tests.md) `draft` — Smoke E2E tests
  ```
  - Status is `building` since v1.6 is still `draft`
  - Deferred section stays the same

**Acceptance criteria**:
- [x] All 7 spec files have `Version` field after `Status`
- [x] Roadmap has single V1 version with all 7 specs listed
- [x] All roadmap spec links point to `./specs/v1/` paths
**Verify**: Read roadmap and spot-check 2 spec files

### Step 3: Update cross-references in product docs
**Status: done**
**Files**: `docs/product/changelog.md` (modify), `docs/product/features/auth_feature.md` (modify), 6 plan files inside `docs/product/specs/v1/` (modify)

**Do**:
- `changelog.md`: Update 5 relative links from `./specs/v1.X-name.md` → `./specs/v1/v1.X-name.md`
- `auth_feature.md`: Update 1 link from `../specs/v1.0-auth.md` → `../specs/v1/v1.0-auth.md`
- 6 plan files: Update `**Spec**:` header paths from `docs/product/specs/v1.X-name.md` → `docs/product/specs/v1/v1.X-name.md`

**Acceptance criteria**:
- [x] changelog.md links point to `./specs/v1/`
- [x] auth_feature.md link points to `../specs/v1/`
- [x] All 6 plan `Spec:` headers point to `docs/product/specs/v1/`
**Verify**: Grep for `specs/v1.` (without folder) in product docs — should return zero outside orphan plans and this plan file

### Step 4: Update AI commands and skill
**Status: done**
**Files**: `.opencode/commands/spec.md`, `.opencode/commands/plan.md`, `.opencode/commands/build-plan.md`, `.opencode/commands/roadmap.md`, `.opencode/skills/product-docs/SKILL.md`, `.cursor/commands/build-plan.md`

**Do**:
- **spec.md**: Update path patterns — specs now live at `docs/product/specs/<major-version>/<version>.md` (e.g. `docs/product/specs/v1/v1.7-marketplace.md`). The create action needs to determine the major version folder from the version identifier. Update 4 occurrences.
- **plan.md**:
  - Line 27: Search location becomes `docs/product/specs/*/` (recursive)
  - Line 67: Template path becomes `docs/product/specs/<major-version>/<spec-file>.md`
  - Line 135: Plan save location becomes alongside the spec in its version folder
- **build-plan.md** (OpenCode):
  - Line 15: Update example path to `docs/product/specs/v1/v1.0-auth-plan.md`
  - Line 16: Search location becomes `docs/product/specs/*/` (recursive search for `*-plan.md`)
- **build-plan.md** (Cursor):
  - Line 9: Same updates as OpenCode version
- **roadmap.md**:
  - Line 21: Search `docs/product/specs/*/` for existing specs
  - Lines 76-77: Update template examples to `./specs/v1/v1.0-name.md`
  - Line 103: Update ship path pattern
- **SKILL.md**:
  - Lines 17-18: Update patterns to `docs/product/specs/<major-version>/vX.X-name.md`
  - Line 240: Update template example
  - Line 269: Update plan storage description

**Acceptance criteria**:
- [x] All command files reference versioned folder paths
- [x] Plan search is recursive across version folders
- [x] Skill templates use versioned folder patterns
**Verify**: Grep for `specs/vX.X` or `specs/<version>.md` (flat pattern without folder) — should find zero

### Step 5: Update engineering docs and AGENTS.md
**Status: done**
**Files**: `docs/engineering/AI_TOOLING.md`, `docs/engineering/TESTING_PHILOSOPHY.md`, `docs/WORKFLOW.md`, `AGENTS.md`

**Do**:
- **AI_TOOLING.md** line 55: Update example from `docs/product/specs/v1.0-auth-plan.md` → `docs/product/specs/v1/v1.0-auth-plan.md`
- **TESTING_PHILOSOPHY.md** lines 245-246: Update patterns from `docs/product/specs/<spec>.md` → `docs/product/specs/<major-version>/<spec>.md` (and same for plan)
- **WORKFLOW.md**: Update ~6 references:
  - Line 96: Pattern `docs/product/specs/vX.X-name.md` → `docs/product/specs/<major-version>/vX.X-name.md`
  - Line 174, 234, 280: Search location updates to reflect recursive search across version folders
  - Line 408: Example path update
  - Line 189: Example path update
- **AGENTS.md** line 46: Update `docs/product/specs/` description to mention version subfolders

**Acceptance criteria**:
- [x] All engineering doc references use versioned folder paths
- [x] WORKFLOW.md patterns are accurate
- [x] AGENTS.md description reflects folder structure
**Verify**: Grep across all modified files for stale `specs/vX.X-` patterns (without folder)

### Step 6: Final verification
**Status: done**

**Do**:
- Grep entire codebase for stale references:
  - `specs/v1\.` without `/v1/` folder prefix (outside orphan plans, this plan file, and historical files)
  - `docs/product/specs/v1.` (direct file reference without folder)
- Verify new folder structure is correct
- Verify roadmap links resolve

**Acceptance criteria**:
- [x] Zero stale references in active documentation and command files
- [x] Folder structure matches plan
**Verify**: Grep results are clean

## Notes

- No application code changes — this is purely docs + AI config
- No tests needed
- Orphan plans (Spec: none) stay at `docs/product/specs/` root
- Historical plan files' internal prose (describing what was true at the time) is not updated
- `convo.txt` is not updated (conversation log)
