# AI Tooling

This document describes the AI-assisted development setup for **foodobox-api-web-2**. Two tools are configured with distinct, non-overlapping roles:

- **OpenCode** owns the **workflow surface** — discovery (`/ask`), specification (`/prd`, `/feature`, `/roadmap`, `/spec`), planning (`/plan`, `/plan iterate`), review (`/review`), validation (`/check`, `/fix`), and migrations (`/migration`).
- **Cursor Composer** is used for **in-editor execution** — primarily `/build-plan` to step through plans, plus ad-hoc coding inside the editor with rules and hooks enforcing standards.

This is a deliberate split, not a temporary gap. Workflow commands live in OpenCode because they route to specialized agents with constrained tool access; Cursor stays minimal so it remains fast and focused on coding inside files.

---

## Tools overview

| Tool | Primary use | Models | Config location |
|------|-------------|--------|-----------------|
| OpenCode | Workflow commands: discovery, specification, planning, plan iteration, review, validation, migration | Claude Opus 4.6 (heavy), Claude Sonnet 4 (build-plan) | `AGENTS.md`, `opencode.json`, `.opencode/` |
| Cursor Composer | In-editor execution: `/build-plan` step-through, ad-hoc coding with rules + hooks | Configured per-session | `.cursor/rules/`, `.cursor/mcp.json`, `.cursor/commands/build-plan.md` |

---

## OpenCode

### Configuration files

| File | Purpose |
|------|---------|
| `AGENTS.md` | Root context file — loaded into every OpenCode session. Contains architecture overview, codebase boundaries, key patterns, and do-nots. |
| `opencode.json` | Agent definitions (models, permissions), MCP servers, `instructions` array (points to project docs so agents read them automatically). |
| `.opencode/agents/*.md` | Agent system prompts — custom behavior and workflows for specific agents. |
| `.opencode/commands/*.md` | Slash commands — reusable prompts that invoke specific agents. |
| `.opencode/skills/*/SKILL.md` | On-demand knowledge — loaded via the skill tool when the agent needs domain-specific patterns. |

**Environment setup**: The `ask` agent's web search requires `OPENCODE_ENABLE_EXA=1` to be set before launching OpenCode.

### Agents

Six agents are configured. **Primary** agents appear in the Tab switcher. **Subagent** agents are invoked by primary agents or via `@mention`.

| Agent | Mode | Model | When to use |
|-------|------|-------|-------------|
| `ask` | primary | Opus 4.6 | Research, brainstorming, exploring ideas. Has access to Context7 (library docs), GitHub Grep (production code examples), web search, and all read-only tools. Cannot edit files. |
| `build` | primary (built-in) | Sonnet 4 (default) | Default coding agent. Uses OpenCode built-in with all tools enabled. |
| `plan` | primary (built-in) | Opus 4.6 (default) | Planning agent. Uses OpenCode built-in with ask-mode permissions (prompts before file edits/bash). |
| `code-reviewer` | subagent | Opus 4.6 | Reviewing code changes against project standards. Read-only. |
| `build-fix` | subagent | Sonnet 4 | Fixing lint, type, and build errors. Can edit files and run commands. |
| `database-reviewer` | subagent | Opus 4.6 | Reviewing Supabase migrations for RLS, naming, safety. Read-only. |

**Switching agents**: Press Tab in OpenCode to cycle between `ask`, `build`, and `plan`. Subagents are invoked automatically by commands or via `@code-reviewer`, `@build-fix`, `@database-reviewer`.

**Built-in agents:** `build` and `plan` use OpenCode's built-in defaults rather than custom overrides. This gives `plan` ask-mode permissions (approve/deny each action) and ensures both agents benefit from OpenCode updates automatically. Only `ask` has a custom prompt (`.opencode/agents/ask.md`); `build` and `plan` rely on `AGENTS.md` + `instructions` for project context.

### Commands

Invoke with `/command-name` in OpenCode. Arguments go after the command name.

| Command | Agent | Description | Example |
|---------|-------|-------------|---------|
| `/ask` | ask | Research, brainstorm, and explore ideas. Uses Context7 for docs, web search for articles, GitHub Grep for real-world examples. | `/ask how do I implement user authentication in Next.js 16?` |
| `/plan` | plan | Generate an implementation plan for a feature. Auto-detects scope (backend/frontend/full-stack) and reads only relevant docs. | `/plan add vendor registration with email verification` |
| `/plan iterate` | plan | Refine an existing plan. Shows a structured overview, confirms intent, proposes a diff, refuses to silently edit `done` steps, and appends a `## Plan Changes` log entry on approval. | `/plan iterate v1.7-auth-e2e-journeys remove the expectAuthenticated step` |
| `/build-plan` | build | Execute plan steps one at a time with progress tracking. Defaults to most recent incomplete plan; optionally specify a plan file. | `/build-plan` or `/build-plan docs/product/specs/v1/v1.0-auth-plan.md` |
| `/prd` | plan | Review or iterate on the PRD. | `/prd refine business rules` |
| `/feature` | plan | Extract or iterate on feature files. | `/feature extract marketplace` |
| `/roadmap` | plan | Create, iterate, or ship roadmap versions. | `/roadmap ship v1.5-remove-as-child` |
| `/spec` | plan | Create or iterate on version specifications. | `/spec create v1.7-marketplace "Store discovery"` |
| `/review` | code-reviewer | Review changes against coding standards. Defaults to uncommitted changes if no target specified. | `/review` or `/review HEAD~3..HEAD` |
| `/fix` | build-fix | Fix all lint, type, and build errors. Runs checks, fixes issues, re-runs until clean. | `/fix` or `/fix typecheck errors in profile service` |
| `/migration` | database-reviewer | Review an existing migration or scaffold a new one. Checks RLS, naming, rollback safety. | `/migration review` or `/migration add a vendors table` |
| `/check` | build-fix | Run the full validation suite (lint, typecheck, test, build) and report results. | `/check` |

### Step-by-step execution

The `/build-plan` command (available in both OpenCode and Cursor) executes plan steps one at a time, updates the plan file with status badges (`pending` → `in_progress` → `review` → `done`) and checked-off ACs, and waits for user approval before proceeding. See `AGENTS.md` § Step-by-step execution.

### Plans for AI-tooling changes (carve-out)

`/plan` Rule 13 normally requires every plan to link to a product spec under `docs/product/specs/*/`. For changes confined to AI-tooling itself — `docs/engineering/*`, `.opencode/*`, `.cursor/*`, `AGENTS.md`, or `CLAUDE.md` — there is no product spec to link to. These plans may reference **this document** (`docs/engineering/AI_TOOLING.md`) as their de-facto spec and are stored in `docs/engineering/plans/` instead of `docs/product/specs/<version>/`. Mixed plans (any application or product-doc change alongside the AI-tooling change) require a product spec.

### Documentation updates

Agents are instructed to update relevant `docs/` files when making changes that affect documented patterns. See the "Documentation updates" section in `AGENTS.md`.

### Skills

Skills are loaded on-demand when the agent encounters a relevant task. They provide detailed patterns beyond what the docs cover.

| Skill | Loaded when | What it provides |
|-------|-------------|------------------|
| `supabase-patterns` | Working with Supabase — RLS, migrations, storage, auth | Client creation patterns (3 client types), RLS policy templates, migration conventions, auth flow patterns, error handling for queries |
| `domain-modeling` | Creating or modifying domain models | Full read/write/API model structure with code examples, row and shape schemas, mapper patterns, `updateFrozen` usage, test templates for all three model types |
| `product-docs` | Working with product documentation — specs, features, roadmap | Version specification templates, feature file templates, roadmap format, Shape Up principles, scope cutting workflows, product lifecycle management |
| `repository-layer` | Creating or modifying repositories and providers | CRUD query chain patterns (GET/FIND/CREATE/UPDATE/DELETE), provider patterns (best-effort and throw-on-failure), mock client factories, test templates per CRUD pattern |
| `service-layer` | Creating or modifying backend services | Business logic orchestration, params schema composition from shared schemas, auth checks, optimistic update with rollback, vi.hoisted() test wiring, AuthUser factories, call order and rollback testing |
| `controller-layer` | Creating or modifying controllers | Body-parsing and no-body controller patterns, request helpers, admin/cron controller pattern, test templates with real validation schema exercise |
| `route-layer` | Creating or modifying API route handlers | Standard route pattern (two try-catch, applyCookies), admin/cron route pattern (CRON_SECRET), response interface naming, no unit tests |
| `fe-service-layer` | Creating or modifying browser services | Discriminated union returns, apiClient + getApiErrorMessage, best-effort patterns, SupabaseBrowserClient injection, spy-wrap validation in tests |
| `f-ui-wrapper` | Creating or modifying F_UI wrappers | Three pattern variants (simple, interactive, ref-forwarding), testid prop, cn() usage, variant forwarding, mocked base component test templates |

**How loading works**: The agent calls the `skill` tool with the skill name. You can also ask the agent to load a skill explicitly: *"load the domain-modeling skill and create a Vendor entity"*.

### MCP Servers

External tools and services are integrated via the Model Context Protocol (MCP). These servers provide additional research and exploration capabilities, particularly for the `ask` agent.

| Server | URL | Available to | What it provides |
|--------|-----|-------------|------------------|
| `context7` | `mcp.context7.com` | ask agent only | Library and framework documentation search. Queries docs for Next.js, Supabase, React, Zod, Tailwind, etc. |
| `gh_grep` | `mcp.grep.app` | ask agent only | GitHub source code search. Finds real-world implementation patterns and production code examples. |

**Prerequisites**: The `ask` agent also uses the built-in `websearch` tool (Exa AI), which requires setting `OPENCODE_ENABLE_EXA=1` as an environment variable.

**Global disabling**: MCP tools are disabled globally in the `tools` config and enabled only for specific agents via their `permission` blocks. This prevents MCP noise in coding sessions while making them available for research.

---

## Cursor

### Rules

Cursor rules are `.mdc` files in `.cursor/rules/`. They activate based on glob patterns or the `alwaysApply` flag.

| Rule | Trigger | Scope | What it enforces |
|------|---------|-------|------------------|
| `project-rules.mdc` | Always active | All files | Run lint/typecheck after changes, import boundaries, naming conventions, validation patterns, i18n, do-nots |
| `backend.mdc` | `**/lib/server/**`, `**/api/**` | Server code | Four-layer architecture, domain models, dictionary params, error handling, client suffixes |
| `frontend.mdc` | `**/components/**`, `**/lib/client/**`, `**/app/[locale]/**` | UI and browser code | Component-Service architecture, i18n (next-intl), consuming APIs, dependency injection |
| `unit-testing.mdc` | `src/**/*.test.*` | Unit test files (src/ only) | Three-layer coverage model, service vs component test boundaries, co-location, naming. For e2e and API integration tests, see `e2e-testing.mdc` |
| `e2e-testing.mdc` | `e2e/**/*.spec.*`, `e2e/**/*.test.*`, `e2e/helpers/**` | E2E and API integration test files | Playwright patterns, API test patterns, test user strategy, shared helpers, infrastructure |
| `supabase.mdc` | `**/supabase/**`, `**/lib/server/supabase/**`, `**/lib/client/supabase/**`, `**/*supabase*`, `**/migrations/**` | Supabase code | RLS policies, storage security, client patterns, migration conventions, environment variables |
| `repository-layer.mdc` | `**/repositories/**`, `**/providers/**` | Repository and provider code | CRUD query chains, mock client factories, test templates per pattern, provider storage patterns |
| `service-layer.mdc` | `**/services/**` | Service code | Backend service orchestration, params schema composition, vi.hoisted() test wiring, AuthUser factories, rollback testing |
| `controller-layer.mdc` | `**/controllers/**` | Controller code | Body-parsing and no-body patterns, request helpers, real validation schema exercise in tests |
| `route-layer.mdc` | `**/app/api/**` | Route handlers | Standard and admin/cron route patterns, response interfaces, applyCookies, no unit tests |
| `domain-modeling.mdc` | `**/shared/domain/**` | Domain models | Read/write/API model patterns, test templates for all three model types, fixture strategy |
| `fe-service-layer.mdc` | `**/lib/client/**` | Browser services | Discriminated union returns, apiClient usage, best-effort patterns, SupabaseBrowserClient injection |
| `f-ui-wrapper.mdc` | `**/f_ui/**` | F_UI wrappers | testid prop, variant forwarding, cn() usage, forwardRef, mocked base component tests |

**How activation works**: `project-rules.mdc` is injected into every Composer session. The other twelve activate only when the files you're editing match their glob patterns. Multiple rules can be active simultaneously.

### Commands

Cursor commands are reusable prompts triggered by typing `/` in chat. Unlike OpenCode commands which route to specific agents, Cursor commands are plain markdown prompts injected into the current composer session.

| Command | Description | Mirrors OpenCode |
|---------|-------------|------------------|
| `/build-plan` | Execute plan steps one at a time with progress tracking. Updates plan file status and ACs. | `/build-plan` |

**Usage**: Type `/command-name` in Cursor chat. Commands are stored in `.cursor/commands/` as markdown files with no YAML frontmatter (unlike OpenCode commands).

**Coverage gap**: Cursor only has `/build-plan`. All other workflow commands (`/ask`, `/plan`, `/plan iterate`, `/spec`, `/feature`, `/roadmap`, `/prd`, `/review`, `/fix`, `/migration`, `/check`) are OpenCode-only. Use OpenCode for discovery, specification, planning, plan iteration, review, and validation; use Cursor primarily for in-editor coding and `/build-plan` execution. There is **no Cursor equivalent of `/plan iterate`** — refining a plan must be done in OpenCode.

### Hooks

Cursor hooks run automatically at specific events in the agent lifecycle. Two hooks are configured:

| Hook | Trigger | Script | Purpose |
|------|---------|--------|---------|
| `afterFileEdit` | After agent edits any file | `.cursor/hooks/format.sh` | Auto-format with Prettier (skips `node_modules/`, `.next/`, `src/components/ui/`) |
| `stop` | When agent loop ends | `.cursor/hooks/lint-typecheck.sh` | Run lint + typecheck and report results via followup message |

**Configuration**: Hooks are defined in `.cursor/hooks.json` with timeouts (15s for format, 120s for lint-typecheck). Scripts are executable bash files that read JSON input from stdin and optionally return JSON output.

**Disabling**: To disable hooks temporarily, rename `.cursor/hooks.json` to `.cursor/hooks.json.disabled`. Cursor watches the config file and reloads automatically.

### MCP

A local Postgres MCP server is configured in `.cursor/mcp.json`, allowing Cursor to query the local Supabase database directly during development.

---

## File inventory

Every AI configuration file in the project:

| Path | Tool | Type |
|------|------|------|
| `AGENTS.md` | OpenCode | Root context (always loaded) |
| `opencode.json` | OpenCode | Agents, MCP servers, commands, instructions, permissions |
| `.opencode/agents/ask.md` | OpenCode | Ask agent system prompt |
| `.opencode/commands/ask.md` | OpenCode | `/ask` command |
| `.opencode/commands/plan.md` | OpenCode | `/plan` command |
| `.opencode/commands/build-plan.md` | OpenCode | `/build-plan` command |
| `.opencode/commands/prd.md` | OpenCode | `/prd` command |
| `.opencode/commands/feature.md` | OpenCode | `/feature` command |
| `.opencode/commands/roadmap.md` | OpenCode | `/roadmap` command |
| `.opencode/commands/spec.md` | OpenCode | `/spec` command |
| `.opencode/commands/review.md` | OpenCode | `/review` command |
| `.opencode/commands/fix.md` | OpenCode | `/fix` command |
| `.opencode/commands/migration.md` | OpenCode | `/migration` command |
| `.opencode/commands/check.md` | OpenCode | `/check` command |
| `.opencode/skills/supabase-patterns/SKILL.md` | OpenCode | Supabase patterns skill |
| `.opencode/skills/domain-modeling/SKILL.md` | OpenCode | Domain modeling skill (includes test templates) |
| `.opencode/skills/product-docs/SKILL.md` | OpenCode | Product documentation skill |
| `.opencode/skills/repository-layer/SKILL.md` | OpenCode | Repository and provider layer skill |
| `.opencode/skills/service-layer/SKILL.md` | OpenCode | Service layer skill |
| `.opencode/skills/controller-layer/SKILL.md` | OpenCode | Controller layer skill |
| `.opencode/skills/route-layer/SKILL.md` | OpenCode | Route layer skill |
| `.opencode/skills/fe-service-layer/SKILL.md` | OpenCode | Frontend service layer skill (browser services) |
| `.opencode/skills/f-ui-wrapper/SKILL.md` | OpenCode | F_UI wrapper skill |
| `.cursor/rules/project-rules.mdc` | Cursor | Always-on cross-cutting rules |
| `.cursor/rules/backend.mdc` | Cursor | Backend-scoped rules |
| `.cursor/rules/frontend.mdc` | Cursor | Frontend-scoped rules |
| `.cursor/rules/unit-testing.mdc` | Cursor | Unit test-scoped rules (src/ only) |
| `.cursor/rules/e2e-testing.mdc` | Cursor | E2E and API integration test-scoped rules |
| `.cursor/rules/supabase.mdc` | Cursor | Supabase-scoped rules |
| `.cursor/rules/repository-layer.mdc` | Cursor | Repository and provider layer rules |
| `.cursor/rules/service-layer.mdc` | Cursor | Service layer rules |
| `.cursor/rules/controller-layer.mdc` | Cursor | Controller layer rules |
| `.cursor/rules/route-layer.mdc` | Cursor | Route layer rules |
| `.cursor/rules/domain-modeling.mdc` | Cursor | Domain modeling rules |
| `.cursor/rules/fe-service-layer.mdc` | Cursor | Frontend service layer rules (browser services) |
| `.cursor/rules/f-ui-wrapper.mdc` | Cursor | F_UI wrapper rules |
| `.cursor/commands/build-plan.md` | Cursor | `/build-plan` command (only Cursor command) |
| `.cursor/hooks.json` | Cursor | Hooks configuration |
| `.cursor/hooks/format.sh` | Cursor | Auto-format hook script |
| `.cursor/hooks/lint-typecheck.sh` | Cursor | Lint + typecheck hook script |
| `.cursor/mcp.json` | Cursor | Local Postgres MCP server |
| `CLAUDE.md` | Claude Code | Symlink → `AGENTS.md` |
| `docs/engineering/decisions.md` | All tools | Engineering decisions log (loaded via `opencode.json` instructions) |

---

## Maintenance cadence

Review AI configuration quarterly or whenever a significant change occurs:

### When to review
- After adding a new domain entity or backend layer
- After adding a new dependency or tool
- After changing architecture patterns
- When onboarding a new team member (good forcing function)
- Quarterly (even if nothing seems to have changed)

### What to check
1. **AGENTS.md** — Do "Agent boundaries" still match actual practice? Any new Always/Never rules?
2. **opencode.json** — Are agent models still the best available? Any new MCP servers worth adding?
3. **OpenCode commands** — Do workflows still match the team's process?
4. **Cursor rules** — Do glob patterns still cover the right files? Any new scopes needed?
5. **Cursor commands** — Confirm `.cursor/commands/` still contains only `build-plan.md` (per the OpenCode-owns-workflow policy). Any drift means new commands were added by mistake.
6. **Cursor hooks** — Are hooks still running correctly? Check for false positives or missed formatting.
7. **Skills** — Do patterns in skills still match the codebase? Any new skills needed?
8. **File inventory** — Does the inventory table list all AI config files?
9. **docs/ alignment** — Do AI configs reference the correct doc sections?

### Maintenance tasks
- **Update models** when newer versions become available
- **Add new workflow commands in OpenCode only** (Cursor stays minimal — see Cursor command policy below)
- **Review glob patterns** in Cursor rules if file structure changes
- **Update skills** when domain patterns evolve
- **Refresh file inventory** when adding/removing AI config files

---

## Adding new configuration

### New OpenCode command

Create `.opencode/commands/<name>.md` with YAML frontmatter:

```yaml
---
description: What the command does
agent: which-agent-runs-it
subtask: true  # true = agent runs as subtask; false = takes over the conversation
---
```

Use `$ARGUMENTS` in the body to reference whatever the user types after `/command-name`.

### New OpenCode skill

Create `.opencode/skills/<name>/SKILL.md` with frontmatter:

```yaml
---
name: skill-name
description: When to load this skill
---
```

The body contains patterns, code examples, and rules. Agents load it on demand via the `skill` tool.

### New OpenCode agent

Add an entry to the `agent` object in `opencode.json`:

```json
"agent-name": {
  "description": "What the agent does",
  "mode": "primary | subagent",
  "model": "github-copilot/claude-opus-4.7",
  "permission": { }
}
```

### New Cursor rule

Create `.cursor/rules/<name>.mdc` with frontmatter:

```yaml
---
description: When this rule should activate
globs:
  - "**/pattern/**"
alwaysApply: false
---
```

Use `alwaysApply: true` for rules that should be active in every session regardless of which files are open.

### Cursor command policy

Cursor intentionally ships only `/build-plan`. New workflow commands belong in OpenCode (see "New OpenCode command" above), where they can route to a specialized agent with constrained tool access.

Do **not** add new Cursor commands as a matter of course. The only acceptable reasons to add one are:

- The command must run inline in the editor against the active file or selection (something OpenCode cannot do as well).
- The command is a thin Cursor-side companion to an OpenCode workflow (rare; document the link).

If a new Cursor command is genuinely needed, create `.cursor/commands/<name>.md` as plain markdown (no YAML frontmatter), then update both this document's file inventory and the Cursor commands table in the same change. Default answer is still: build it as an OpenCode command instead.

### New Cursor hook

Add an entry to `.cursor/hooks.json`:

```json
{
  "hooks": {
    "hookEventName": [
      {
        "command": ".cursor/hooks/script.sh",
        "timeout": 30
      }
    ]
  }
}
```

Create the script at `.cursor/hooks/script.sh`, make it executable (`chmod +x`), and follow the Cursor hooks protocol (read JSON from stdin, optionally return JSON to stdout).
