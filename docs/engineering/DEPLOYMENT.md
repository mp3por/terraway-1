# Deployment Structure

This document describes the deployment architecture, infrastructure, and CI/CD pipelines for the **foodobox-api-web-2** application.

## Overview

The application is a **Next.js 16** (SSR) app deployed to **AWS Amplify Hosting** using **Terraform** for infrastructure provisioning and **GitHub Actions** for CI/CD automation. The backend uses **Supabase** for authentication, database, storage, and realtime -- database migrations and auth configuration are pushed to Supabase as part of the CI/CD pipeline.

```
GitHub (push) --> GitHub Actions (lint + format + typecheck + migrate DB) --> AWS Amplify (build + deploy)
```

### Active Environments

| Environment   | Git Branch    | Amplify App Name               | Amplify Stage | Status      |
|---------------|---------------|--------------------------------|---------------|-------------|
| Development   | `development` | `foodobox-api-web-2-dev`       | DEVELOPMENT   | Active      |
| Production    | `main`        | `foodobox-api-web-2-production`| PRODUCTION    | Active      |
| Staging       | `staging`     | `foodobox-api-web-2-staging`   | BETA          | **Inactive** |

> **Note on Staging:** The staging environment is **not currently deployed** and will not be used for the time being. However, the Terraform code for it exists under `terraform/staging/` and should be kept up to date to match the patterns used by the dev and production environments. This ensures staging can be brought online quickly if needed in the future.

---

## Technology Stack

See [TECH_STACK.md](./TECH_STACK.md) for the full technology stack.

---

## Repository Structure (Deployment-Relevant)

```
.
├── .github/workflows/
│   ├── development.yml          # CI/CD for development branch
│   └── production.yml           # CI/CD for main branch
├── terraform/
│   ├── ci/                      # IAM user + credentials for GitHub Actions
│   ├── dev/                     # Amplify app + SSM params for development
│   ├── production/              # Amplify app + SSM params for production
│   └── staging/                 # Amplify app + SSM params for staging (INACTIVE)
├── supabase/
│   ├── config.toml              # Base Supabase config (local dev)
│   ├── config.development.toml  # Cloud dev auth overrides
│   ├── config.staging.toml      # Staging auth overrides
│   ├── config.production.toml   # Production auth overrides
│   └── migrations/              # Database migration files
├── scripts/
│   └── merge-toml.ts            # Merges base config with env-specific overrides
├── amplify.yml                  # Amplify build specification
├── next.config.ts               # Next.js configuration
├── package.json                 # Build scripts and dependencies
└── .nvmrc                       # Node.js version (22)
```

---

## CI/CD Pipelines (GitHub Actions)

Both active environments (dev and production) use nearly identical GitHub Actions workflows. There is currently no GitHub Actions workflow for staging.

### Trigger Conditions

| Workflow          | File                                   | Trigger Branch | Manual Trigger |
|-------------------|----------------------------------------|----------------|----------------|
| Development CI    | `.github/workflows/development.yml`    | `development`  | Yes (`workflow_dispatch`) |
| Production CI     | `.github/workflows/production.yml`     | `main`         | Yes (`workflow_dispatch`) |

### Pipeline Steps

Each workflow runs five sequential jobs:

#### 1. Detect Meaningful Changes (`changes`)

Uses `dorny/paths-filter@v3` to determine if the push includes changes to deployment-relevant files. The pipeline short-circuits (skips subsequent jobs) if none of these paths changed:

- `src/**`, `public/**`, `supabase/**`
- `package.json`, `package-lock.json`
- `tsconfig*.json`, `next.config.*`
- `amplify.yml`, `.npmrc`

This check is bypassed on manual `workflow_dispatch` triggers (the full pipeline always runs).

#### 2. Lint, Format Check & Typecheck (`lint-and-typecheck`)

- Checks out the target branch
- Captures the HEAD commit SHA and message (passed to Amplify later)
- Sets up Node.js 22 with npm caching
- Runs `npm ci` to install dependencies
- Runs `npm run lint` (ESLint)
- Runs `npm run format:check` (Prettier)
- Runs `npm run typecheck` (TypeScript `tsc --noEmit`)

#### 3. Validate Required Secrets (`validate-secrets`)

Fails fast (right after lint) if any required GitHub secret is unset or empty. Maps each secret to a job-level `env:` and checks with bash; emits a `::error::` workflow annotation listing **all** missing secrets at once so you fix them in a single pass.

**Why before migrate-database / deploy-amplify**: Without this, an unset secret silently becomes an empty string and surfaces later as a confusing AWS or Supabase CLI error (e.g. `aws amplify start-job --app-id ""`).

#### 4. Push Database Migrations & Config (`migrate-database`)

- Checks out the target branch
- Sets up Node.js 22 and installs dependencies
- Installs the Supabase CLI
- Links to the environment's Supabase project using `SUPABASE_DEV_PROJECT_REF` or `SUPABASE_PROD_PROJECT_REF`
- Runs `supabase db push` to apply any pending migrations
- Merges the base `supabase/config.toml` with the environment-specific override file (e.g. `config.development.toml`) using `scripts/merge-toml.ts`
- Runs `supabase config push` to sync auth and other configuration to the cloud project

#### 5. Deploy to Amplify (`deploy-amplify`)

- Configures AWS credentials using repository secrets
- Triggers an Amplify deployment via the AWS CLI:
  ```
  aws amplify start-job \
    --app-id <AMPLIFY_APP_ID> \
    --branch-name <branch> \
    --job-type RELEASE \
    --commit-id <sha> \
    --commit-message "<message>"
  ```

### Required GitHub Secrets

| Secret                      | Description                                                       |
|-----------------------------|-------------------------------------------------------------------|
| `AWS_ACCESS_KEY_ID`         | IAM access key for the `foodobox-api-web-2-github-actions` user   |
| `AWS_SECRET_ACCESS_KEY`     | IAM secret key for the `foodobox-api-web-2-github-actions` user   |
| `AWS_REGION`                | AWS region (`eu-central-1`)                                       |
| `DEV_AMPLIFY_APP_ID`        | Amplify app ID for the dev environment                            |
| `PROD_AMPLIFY_APP_ID`       | Amplify app ID for the production environment                     |
| `SUPABASE_ACCESS_TOKEN`     | Supabase management API access token (for CLI operations)         |
| `SUPABASE_DEV_PROJECT_REF`  | Supabase project reference ID for development                     |
| `SUPABASE_PROD_PROJECT_REF` | Supabase project reference ID for production                      |

---

## Terraform Infrastructure

All infrastructure is managed with Terraform. Each environment is an independent Terraform root module with its own state file.

### State Backend

All environments share a single S3 bucket for state storage:

| Setting    | Value                          |
|------------|--------------------------------|
| Bucket     | `foodobox-terraform-state`     |
| Region     | `eu-central-1`                 |
| Encryption | Enabled                        |
| Locking    | Enabled (`use_lockfile = true`) |
| Profile    | `FB2021_administrator`         |

State keys per environment:
- CI: `foodobox-api-web-2/ci/terraform.tfstate`
- Dev: `foodobox-api-web-2/dev/terraform.tfstate`
- Production: `foodobox-api-web-2/production/terraform.tfstate`
- Staging: `foodobox-api-web-2/staging/terraform.tfstate`

### `terraform/ci/` -- CI/CD IAM Resources

Provisions the IAM user that GitHub Actions uses to trigger Amplify deployments.

**Resources created:**
- `aws_iam_user.github_actions` -- IAM user named `foodobox-api-web-2-github-actions`
- `aws_iam_policy.amplify_deploy` -- Policy `foodobox-api-web-2-amplify-deploy` granting `amplify:StartJob`, `amplify:GetJob`, `amplify:ListJobs`
- `aws_iam_user_policy_attachment` -- Attaches the policy to the user
- `aws_iam_access_key` -- Access key pair (outputs are used as GitHub repository secrets)

**Outputs:**
- `github_actions_access_key_id` -- Set as `AWS_ACCESS_KEY_ID` in GitHub secrets
- `github_actions_secret_access_key` (sensitive) -- Set as `AWS_SECRET_ACCESS_KEY` in GitHub secrets

### `terraform/dev/` -- Development Environment

**Resources created:**
- `aws_iam_role.amplify` -- IAM role `foodobox-api-web-2-dev-amplify-role` with `AdministratorAccess-Amplify` policy
- `aws_iam_role_policy.amplify_ssm_read` -- Scoped SSM read policy for `/foodobox-api-web-2/dev/*` parameters
- `aws_amplify_app.this` -- Amplify app `foodobox-api-web-2-dev`, platform `WEB_COMPUTE`, auto-build **disabled**, `ENV_NAME=dev` environment variable
- `aws_amplify_branch.main` -- Tracks the `development` branch, framework `Next.js - SSR`, stage `DEVELOPMENT`
- **6 SSM parameters** under `/foodobox-api-web-2/dev/`:
  - `GITHUB_ACCESS_TOKEN` (SecureString)
  - `NEXT_PUBLIC_APP_URL` (String)
  - `NEXT_PUBLIC_SUPABASE_URL` (String)
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (SecureString)
  - `SUPABASE_SERVICE_ROLE_KEY` (SecureString)
  - `CRON_SECRET` (SecureString)

### `terraform/production/` -- Production Environment

Same resource pattern as dev, with production-specific naming:

- IAM role: `foodobox-api-web-2-production-amplify-role`
- SSM read policy scoped to `/foodobox-api-web-2/production/*`
- Amplify app: `foodobox-api-web-2-production`, `ENV_NAME=production`
- Branch: `main`, stage `PRODUCTION`
- 6 SSM parameters under `/foodobox-api-web-2/production/`

### `terraform/staging/` -- Staging Environment (INACTIVE)

> **This environment is not currently deployed and not planned for use at this time.** The Terraform code exists as a placeholder and should be kept in sync with the dev and production configurations so it can be activated quickly if needed.

Same resource pattern as dev/production, with staging-specific naming:

- IAM role: `foodobox-api-web-2-staging-amplify-role`
- SSM read policy scoped to `/foodobox-api-web-2/staging/*`
- Amplify app: `foodobox-api-web-2-staging`, `ENV_NAME=staging`
- Branch: `staging`, stage `BETA`
- 6 SSM parameters under `/foodobox-api-web-2/staging/`

**What would be needed to activate staging:**
1. Create `terraform/staging/terraform.tfvars` with the required variable values (see `terraform.tfvars.example`)
2. Run `terraform init && terraform apply` in `terraform/staging/`
3. Create a `.github/workflows/staging.yml` workflow (following the dev/production pattern, targeting the `staging` branch)
4. Add `STAGING_AMPLIFY_APP_ID` and `SUPABASE_STAGING_PROJECT_REF` to GitHub repository secrets
5. Create and push the `staging` git branch

### Terraform Variables

The `ci` module accepts:

| Variable     | Description     | Default              |
|--------------|-----------------|----------------------|
| `aws_region` | AWS region      | `eu-central-1`      |
| `aws_profile`| AWS CLI profile | `FB2021_administrator` |

Each environment module (`dev`, `production`, `staging`) accepts:

| Variable                    | Description                                     | Default              |
|-----------------------------|-------------------------------------------------|----------------------|
| `aws_region`                | AWS region                                      | `eu-central-1`      |
| `aws_profile`               | AWS CLI profile                                 | `FB2021_administrator` |
| `github_repository`         | GitHub repository URL for Amplify               | *(required)*         |
| `github_access_token`       | GitHub PAT for Amplify repo access (sensitive)  | *(required)*         |
| `app_url`                   | Public application URL                          | *(required)*         |
| `supabase_url`              | Supabase project URL                            | *(required)*         |
| `supabase_publishable_key`  | Supabase anon/public key (sensitive)            | *(required)*         |
| `supabase_service_role_key` | Supabase service role key (sensitive)           | *(required)*         |
| `cron_secret`               | Secret for authenticating cron requests (sensitive) | *(required)*     |

Values are provided via `terraform.tfvars` files (git-ignored; see `terraform.tfvars.example` in each directory for the expected format).

---

## Amplify Build Process

Amplify uses the build spec defined in the root `amplify.yml` file, referenced by each Terraform environment via `file("${path.module}/../../amplify.yml")`. The build process dynamically pulls environment variables from AWS SSM Parameter Store at build time, using the `ENV_NAME` variable (set on each Amplify app in Terraform) to determine which SSM path prefix to use.

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        # Pull env vars from SSM using ENV_NAME to select the right path
        - 'export NEXT_PUBLIC_APP_URL=$(aws ssm get-parameter --name "/foodobox-api-web-2/$ENV_NAME/NEXT_PUBLIC_APP_URL" ...)'
        - 'export NEXT_PUBLIC_SUPABASE_URL=$(aws ssm get-parameter --name "/foodobox-api-web-2/$ENV_NAME/NEXT_PUBLIC_SUPABASE_URL" ...)'
        - 'export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$(aws ssm get-parameter --name "/foodobox-api-web-2/$ENV_NAME/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" --with-decryption ...)'
        - 'export SUPABASE_SERVICE_ROLE_KEY=$(aws ssm get-parameter --name "/foodobox-api-web-2/$ENV_NAME/SUPABASE_SERVICE_ROLE_KEY" --with-decryption ...)'
        - 'export CRON_SECRET=$(aws ssm get-parameter --name "/foodobox-api-web-2/$ENV_NAME/CRON_SECRET" --with-decryption ...)'
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: .next
    files:
      - '**/*'
  cache:
    paths:
      - .next/cache/**/*
      - node_modules/**/*
```

Key details:
- **Auto-build is disabled** on all Amplify branches. Builds are triggered exclusively by GitHub Actions via `aws amplify start-job`.
- Amplify platform is `WEB_COMPUTE`, enabling Next.js SSR (server-side rendering) support.
- **Environment variables** are pulled from SSM at build time, not stored in the Amplify console. Sensitive values use `--with-decryption`.
- The Amplify IAM role has a scoped SSM read policy limited to its own environment's parameters.
- Build output is the `.next` directory.
- Both `node_modules` and `.next/cache` are cached between builds.

### Pre-flight Validation

The `preBuild` phase runs under `set -euo pipefail` and validates everything it needs **before** running `npm ci` or `npm run build`. Failures abort the build immediately with an actionable error and never produce a half-baked artifact:

| Check | Failure Behavior |
|-------|------------------|
| `ENV_NAME` is set on the Amplify app | Aborts with a message pointing at `terraform/<env>/amplify.tf` (`aws_amplify_app.this.environment_variables`) |
| All 5 SSM parameters exist under `/foodobox-api-web-2/$ENV_NAME/` | Aborts and lists **every** missing parameter at once (single batched `aws ssm get-parameters` call + `jq` over `InvalidParameters`) so you fix them in one Terraform pass |
| All 5 parameter values are non-empty strings | Aborts and lists the empty ones |

To fix a missing or empty parameter: edit `terraform/<env>/terraform.tfvars`, then run `terraform apply` from `terraform/<env>/`. Re-trigger the Amplify build (push a commit or re-run the GitHub Actions workflow).

Validated parameter values are persisted via `$BASH_ENV` so the `build:` phase inherits them — Amplify runs each `commands:` entry in a fresh shell, so plain `export` would not survive.

---

## Supabase Configuration Management

The project uses a **config merge system** to manage environment-specific Supabase configuration (auth settings, rate limits, etc.):

- `supabase/config.toml` -- Base configuration (used for local development)
- `supabase/config.development.toml` -- Cloud dev overrides
- `supabase/config.staging.toml` -- Staging overrides
- `supabase/config.production.toml` -- Production overrides (stricter security settings)

During CI/CD, the `scripts/merge-toml.ts` script deep-merges the base config with the environment override, and the result is pushed to the Supabase cloud project via `supabase config push`. This ensures each environment has the correct auth configuration without duplicating the entire config file.

---

## Deployment Flow (End-to-End)

```
Developer pushes to `development` or `main`
          |
          v
GitHub Actions workflow triggers
          |
          v
[1] Path filter: Are there meaningful changes?
    +-- No  -> Pipeline skipped
    +-- Yes v
[2] Lint, Format Check & Typecheck (Node.js 22)
    +-- Fail -> Pipeline stops, no deploy
    +-- Pass v
[3] Supabase: Push DB migrations + merged auth config
    +-- Fail -> Pipeline stops, no deploy
    +-- Pass v
[4] AWS credentials configured
          |
          v
    `aws amplify start-job` triggers Amplify build
          |
          v
    Amplify pulls source from GitHub
          |
          v
    preBuild: Pull env vars from SSM, run `npm ci`
          |
          v
    build: `npm run build`
          |
          v
    Amplify deploys the Next.js SSR app
```

---

## Security Notes

- **Environment variables** for the application (Supabase keys, app URL, cron secret) are stored in AWS SSM Parameter Store as `SecureString` values and pulled at build time -- they are never committed to the repository or stored in the Amplify console.
- **GitHub access tokens** for Amplify are stored in SSM as `SecureString` values, not in the Terraform state or code.
- **Terraform variable files** (`terraform.tfvars`) containing sensitive values are git-ignored via `.gitignore`.
- **IAM permissions** for the GitHub Actions user are scoped to only Amplify job operations (`StartJob`, `GetJob`, `ListJobs`).
- **IAM permissions** for the Amplify build role include a scoped SSM read policy limited to the environment's own parameter path.
- **Next.js security headers** are configured in `next.config.ts`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection: 1; mode=block`, and a restrictive `Permissions-Policy`.

---

## Managing Terraform

All Terraform operations require the `FB2021_administrator` AWS CLI profile to be configured locally.

```bash
# Initialize (first time or after provider changes)
cd terraform/<environment>
terraform init

# Preview changes
terraform plan -var-file=terraform.tfvars

# Apply changes
terraform apply -var-file=terraform.tfvars
```

For the CI module (which only has `aws_region` and `aws_profile` variables):
```bash
cd terraform/ci
terraform init
terraform apply
```

Each environment is independent -- changes to one do not affect the others.
