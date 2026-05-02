# Version Control

This document describes the branching strategy, workflow for contributing changes, and release process for the **foodobox-api-web-2** application.

---

## Branches

| Branch        | Purpose                          | Deploys To          | Protected |
|---------------|----------------------------------|---------------------|-----------|
| `main`        | Production-ready code            | Production (Amplify) | Yes       |
| `development` | Integration branch for active work | Development (Amplify) | Yes     |
| `staging`     | Pre-production validation        | **Not deployed** (see note) | No  |
| Feature / fix | Short-lived branches for individual changes | None       | No        |

> **Note on Staging:** The `staging` branch exists but is not currently deployed and will not be used for the time being. It should remain in the repository so it can be activated in the future if needed. See [DEPLOYMENT.md](./DEPLOYMENT.md) for details on what would be required to bring it online.

---

## Branching Strategy

The project follows a **branch promotion model**:

```
feature/* or fix/*  -->  development  -->  main
```

1. All new work starts from a **feature or fix branch** created off `development`.
2. When the work is ready, it is **merged into `development`** via a pull request.
3. A push to `development` triggers CI (lint, format check, typecheck, database migration) and deploys to the **dev environment**.
4. When `development` is validated, it is **merged into `main`** via a pull request.
5. A push to `main` triggers CI (lint, format check, typecheck, database migration) and deploys to the **production environment**.

---

## Working on a Change

### 1. Create a branch

Branch off `development` with a descriptive name:

```bash
git checkout development
git pull origin development
git checkout -b feature/short-description
# or
git checkout -b fix/short-description
```

Use prefixes that describe the nature of the change:
- `feature/` -- new functionality
- `fix/` -- bug fix
- `refactor/` -- code restructuring without behaviour change
- `chore/` -- tooling, dependencies, config changes
- `docs/` -- documentation only

### 2. Make changes and commit

Write clear, concise commit messages that describe **what** changed and **why**:

```bash
git add .
git commit -m "add user authentication flow"
```

### 3. Push and open a pull request

```bash
git push -u origin feature/short-description
```

Open a pull request targeting `development`. The PR should include:
- A brief description of what the change does
- Any context needed for review

### 4. Merge to development

Once reviewed and approved, merge the PR into `development`. This triggers the Development CI pipeline which will:
- Run lint, format check, and typecheck
- Push database migrations and auth config to the dev Supabase project
- Deploy to the dev Amplify environment (if meaningful files changed)

Verify the change works as expected in the dev environment.

### 5. Promote to production

When `development` is stable and ready for release:

```bash
# Open a pull request from development -> main
```

Merge the PR into `main`. This triggers the Production CI pipeline which will:
- Run lint, format check, and typecheck
- Push database migrations and auth config to the production Supabase project
- Deploy to the production Amplify environment (if meaningful files changed)

---

## CI Checks

Every push to `development` or `main` (and every PR targeting them) runs:

| Check              | Command                | Purpose                          |
|--------------------|------------------------|----------------------------------|
| Lint               | `npm run lint`         | ESLint code quality checks       |
| Format check       | `npm run format:check` | Prettier formatting validation   |
| Typecheck          | `npm run typecheck`    | TypeScript type validation       |
| DB migrations      | `supabase db push`     | Push pending database migrations |
| Config push        | `supabase config push` | Sync auth config to cloud        |

All checks must pass before Amplify deployment is triggered. See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full CI/CD pipeline details.

---

## Hotfixes

For urgent production fixes that cannot wait for the normal `development -> main` flow:

1. Branch off `main` directly:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b fix/urgent-description
   ```
2. Make the fix and open a PR targeting `main`.
3. After merging to `main` and confirming the production deploy, **back-merge `main` into `development`** to keep the branches in sync:
   ```bash
   git checkout development
   git pull origin development
   git merge main
   git push origin development
   ```

---

## Keeping Branches in Sync

After every promotion from `development` to `main`, the branches should be in sync. If `main` receives a hotfix or any direct commit, merge `main` back into `development` promptly to avoid divergence.
