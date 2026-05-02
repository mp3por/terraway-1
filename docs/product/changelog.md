# Product Changelog

## Overview

User-facing changes and feature releases. Technical details are in engineering changelog.

## Unreleased

*Features in development for next release*

## Releases

### v1.1 — AvatarUpload & Profile Migration (2026-04-12)

**Internal improvement — no user-facing changes.**

- Created shared avatar and badge wrapper components (`FAvatar`, `FBadge`) for consistent styling and testability
- Migrated the avatar upload component to use shared wrappers instead of low-level UI primitives
- Migrated the profile display to use the shared badge wrapper for verified/unverified status indicators
- Rewrote all affected tests to follow the project's mock-and-assert testing conventions

> **Spec**: [`specs/v1/v1.1-migrating-avatar-to-f_ui.md`](./specs/v1/v1.1-migrating-avatar-to-f_ui.md)

---

### v1.2 — Register Form & Remaining Components Migration (2026-04-12)

**Internal improvement — no user-facing changes.**

- Migrated the registration form to use shared component wrappers, matching the login form's established pattern
- Extracted registration logic into a dedicated service for better testability and separation of concerns
- Replaced the standalone loading screen component with the shared spinner, removing redundant code
- Added missing test identifiers to the home page and auth provider for full test coverage compliance
- Brought all remaining feature components into full compliance with the project's component architecture conventions

> **Spec**: [`specs/v1/v1.2-migrating-register-form.md`](./specs/v1/v1.2-migrating-register-form.md)

---

### v1.3 — Codebase Simplification (2026-04-12)

**Internal improvement — no user-facing changes.**

- Simplified how components connect to reactive state throughout the app, removing an older pattern in favour of a more straightforward one
- Reduced test complexity across 8 component test suites, improving developer confidence in future changes
- Removed unused internal infrastructure code (`withSignals` wrapper)

> **Spec**: [`specs/v1/v1.3-remove-with-signals-in-favour-of-use-signals.md`](./specs/v1/v1.3-remove-with-signals-in-favour-of-use-signals.md)

---

### v1.4 — Final f_ui Compliance (2026-04-12)

**Internal improvement — no user-facing changes.**

- Created a reusable file-upload component (`FInputFile`) that wraps the hidden-file-input-plus-trigger-button pattern, making file uploads consistent and testable across the app
- Migrated the avatar upload form to use the new file-upload component, eliminating the last remaining direct use of low-level UI primitives in feature code
- Standardized button usage across the home page and auth provider, bringing all feature components to full compliance with the project's component wrapper conventions
- Re-exported form primitives through the project's wrapper layer so custom-layout forms no longer bypass the component boundary

> **Spec**: [`specs/v1/v1.4-avatar-upload-improvement.md`](./specs/v1/v1.4-avatar-upload-improvement.md)

---

### v1.5 — Component API Simplification (2026-04-12)

**Bug fix + internal improvement.**

- Fixed a crash on the home page caused by an incompatible component composition pattern
- Links that need button styling now use a simpler, single-component approach instead of nesting one component inside another
- Removed unused API surface from two shared UI components, reducing complexity for future development
- Documented the new styling pattern in engineering standards to prevent the issue from recurring

> **Spec**: [`specs/v1/v1.5-remove-as-child.md`](./specs/v1/v1.5-remove-as-child.md)

---

### v1.6 — Smoke E2E Test Infrastructure (2026-04-25)

**Internal improvement — no user-facing changes.**

- Added the first end-to-end browser test, validating that the home page loads successfully in a real browser environment
- Proved the full e2e test pipeline works: Playwright, isolated test Supabase instance, app build, and page rendering
- Established a foundation for future user-journey e2e tests (auth flows, ordering, etc.)
- Provides early regression detection for build errors, missing env vars, and broken routing

> **Spec**: [`specs/v1/v1.6-smoke-e2e-tests.md`](./specs/v1/v1.6-smoke-e2e-tests.md)

---

**Format**: Each release shows user-facing changes in plain language, focusing on value delivered rather than technical implementation.
