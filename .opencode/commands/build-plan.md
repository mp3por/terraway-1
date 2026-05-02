---
description: Execute the next step of an implementation plan
agent: build
subtask: false
---

You are executing an implementation plan for foodobox-api-web-2 (Next.js 16 + Supabase surplus-food marketplace).

Your job: read a plan file, find the next incomplete step, execute **only that step**, track progress, and **STOP**.

## Input

$ARGUMENTS

- If a plan file path is provided, use it (e.g. `docs/product/specs/v1/v1.0-auth-plan.md`).
- If no argument is given, find the most recent `*-plan.md` file in `docs/product/specs/` and `docs/product/specs/*/` that has at least one step not marked `**Status: done**`. If multiple incomplete plans exist, list them and ask the user which one to work on.

## Step status convention

Every plan step has a visible status badge after the title:

| Status | Badge | Meaning |
|--------|-------|---------|
| Not started | `**Status: pending**` | Not yet touched |
| Being built | `**Status: in_progress**` | Currently executing |
| Awaiting review | `**Status: review**` | Complete, waiting for user approval |
| Approved | `**Status: done**` | User approved, all ACs checked off |

## Process

### 1. Read the plan file

Read the entire plan file. Understand the summary, scope, and all steps.

### 2. Validate the linked spec

Read the plan's `**Spec**` header to get the spec file path.

- **If the plan has `**Spec**: none` or no Spec header** — **STOP.** Tell the user: "This plan has no linked product spec. Every plan must reference a spec. Create one with `/spec create`, mark it `ready`, and update this plan's `**Spec**` header to point to it." Do not execute anything.
- **If the spec file does not exist** — **STOP.** Tell the user the referenced spec file is missing and must be created.
- **Read the spec file** and check its `**Status**` field:
  - `ready` — Proceed (first-time build).
  - `building` — Proceed (resumed build).
  - `draft` — **STOP.** Tell the user: "The spec `<spec-file>` has status `draft`. It must be marked `ready` before building can start."
  - `shipped` — **STOP.** Tell the user: "The spec `<spec-file>` is already `shipped`. No further build steps should be executed."
  - Any other value — **STOP.** Tell the user the spec has an unexpected status and ask them to correct it.

### 3. Determine current state

Find the first step that is NOT `**Status: done**`:

- **If `review`** — The previous session completed this step but the user hasn't approved it yet. Tell the user: "Step N is waiting for your review. Approve to continue, or provide feedback." **STOP.** Do not execute anything.
- **If `in_progress`** — A previous session started but didn't finish. Read what was done, assess the state, and resume execution from where it left off.
- **If `pending`** — This is the next step to execute. Proceed to step 4.
- **If all steps are `done`** — The plan is complete. Tell the user all plan steps are done and suggest: "Run `/roadmap ship <version-name>` to mark the spec as `shipped` and add user-facing release notes." **STOP.**

### 4. Set up tracking

Before writing any code:

1. **Update the spec status (first step only)** — If the linked spec's status is `ready`, update it to `building` in the spec file. This only happens once, when the first step begins execution.
2. **Update the plan file** — Change the step's status from `**Status: pending**` to `**Status: in_progress**`.
3. **Set up the todo list** — Add ALL plan steps to the todo list with their current status:
   - `done` steps → `completed`
   - Current step → `in_progress`
   - Future steps → `pending`

### 5. Execute the step

1. Read the step's **Files**, **Pattern**, and **Do** instructions carefully.
2. If the **Pattern** references a specific doc section, read that section before coding.
3. Load the appropriate skill based on what the step creates or modifies:
   - **Domain models** (read/write/API models, schemas, mappers) → load `domain-modeling`
   - **Repositories or providers** (data access, storage operations) → load `repository-layer`
   - **Services** (business logic orchestration) → load `service-layer`
   - **Controllers** (request parsing, body validation, service delegation) → load `controller-layer`
   - **Routes** (HTTP handlers in `app/api/`) → load `route-layer`
   - **Supabase** (migrations, RLS, auth, storage config) → load `supabase-patterns`
   - If a step spans multiple layers, load the primary layer's skill. You can load multiple skills if needed.
4. Implement the code changes described in the step.
5. Run the **Verify** command(s) specified in the step. If verification fails, fix the issues before proceeding.

### 6. Complete the step

After the step's code is implemented and verification passes:

1. **Check off ACs** — In the plan file, change each acceptance criterion from `- [ ]` to `- [x]`.
2. **Update status** — Change the step's status from `**Status: in_progress**` to `**Status: review**`.
3. **Update the todo list** — Mark the current step as `completed`.
4. **Report** — Tell the user:
   - Which step was completed (number and title)
   - What files were created/modified
   - Verification results (lint, typecheck, test — whatever the step required)
   - Which ACs were met
   - What the next step is (title only, don't start it)
    - If this was the **last step**, remind the user to run `/roadmap ship <version-name>` to mark the spec as `shipped`

### 7. STOP

**STOP. Do not proceed to the next step.** Wait for the user to respond:

- **"continue"** or **"next"** — Commit the step (see "Commit on confirmation" below), mark the current step `**Status: done**` in the plan file, then proceed to the next `pending` step (go to step 4).
- **"continue through step N"** — Commit the current step (see "Commit on confirmation" below), mark it `**Status: done**`, then execute steps sequentially through step N. Run verification after each step and check off ACs, but do not wait for user approval between steps. **Each step in the batch gets its own commit on confirmation.** After completing step N, mark it `**Status: review**` and **STOP** (no commit yet — wait for user confirmation).
- **Specific feedback** — Address the feedback, re-run verification, keep the step in `**Status: review**`. **STOP** again after addressing the feedback. Do not commit yet.

#### Commit on confirmation

When the user confirms a step (via "continue" / "next" / part of a batched "continue through step N"), create a single git commit for that step **before** marking it `**Status: done**` and proceeding:

1. Run `git status` to see what changed.
2. Stage all changes with `git add -A` (this includes the plan file's status and AC updates, which should be part of the same commit).
3. Verify nothing sensitive is staged (no `.env`, credentials, secrets, etc.). If anything looks sensitive or clearly out of scope for this step, **STOP** and ask the user before committing.
4. Create the commit with a message in this format:
   - **First line**: a short, why-focused 1-sentence summary derived from the step's title and intent.
   - **Trailer** (after a blank line): `Plan: <plan-file-path> step <N>: <step title>`
5. If the commit **succeeds**: change the step's status to `**Status: done**` in the plan file, then proceed to the next step.
6. If the commit **fails** (e.g. pre-commit hook rejection): report the failure, do NOT mark the step `done`, do NOT use `git commit --amend` to retry, and **STOP**. Fix the issue and create a new commit on the next attempt.

Follow `AGENTS.md` git safety rules at all times: never commit secrets, never `--amend` a rejected commit, never push without an explicit request.

## Rules

1. **One step per invocation** unless the user explicitly batches with "continue through step N".
2. **Always update the plan file** — The plan file is the persistent source of truth for progress. Every status change and AC check-off must be written to the file.
3. **Always update the todo list** — The todo list provides in-session visibility. Keep it in sync with the plan file.
4. **Never skip verification** — Always run the step's Verify command(s). If verification fails, fix the issues before marking the step complete.
5. **Follow project standards** — Read `AGENTS.md` for boundaries. Use `@server/*`, `@client/*`, `@shared/*` import aliases correctly. Validate with `validateWithSchemaOrThrow` as the first line of every function.
6. **Load skills when relevant** — `domain-modeling` for entity work, `repository-layer` for data access, `service-layer` for business logic, `controller-layer` for request handling, `route-layer` for HTTP handlers, `supabase-patterns` for database/auth work.
7. **Do not change the plan** — If you believe a plan step is wrong or incomplete, flag it to the user instead of silently deviating. The plan is the contract.
8. **STOP means STOP** — After completing a step and reporting, produce no more code. Wait for user input. This is the most important rule.
9. **Spec must be linked and `ready` or `building`** — The build-plan command will not execute if the plan has no linked spec, or if the linked spec's status is `draft`, `shipped`, or any unexpected value. The spec's `ready → building` transition is handled automatically on the first step.
10. **Commit on confirmation** — After the user confirms a step (`continue` / `next` / part of a batched `continue through step N`), create a single git commit containing all changes from that step (including the plan file's status and AC updates) before marking the step `done` and proceeding. One commit per confirmed step. Follow the safety rules in `AGENTS.md` (never commit secrets, never `--amend` a rejected commit, never push without being asked).
