# Technology Stack

This document describes the technologies used in the **foodobox-api-web-2** application. It is intended to be kept up to date as the stack evolves.

---

## Application

| Component       | Technology                          | Version   |
|-----------------|-------------------------------------|-----------|
| Framework       | Next.js (App Router, SSR)          | 16.1.6    |
| Runtime         | Node.js (see `.nvmrc`)             | 22        |
| Module format   | ESM-native (`"type": "module"` in `package.json`) | --        |
| Language        | TypeScript                          | 5         |
| UI Library      | React                               | 19.2.4    |
| Compiler        | React Compiler (`babel-plugin-react-compiler`) | 1.0.0 |

## Backend & Database

| Component       | Technology                          | Version / Detail          |
|-----------------|-------------------------------------|---------------------------|
| BaaS            | Supabase                            | --                        |
| Database        | Supabase PostgreSQL                 | Managed via migrations in `supabase/migrations/` |
| Auth            | Supabase Auth                       | Email, OAuth (Google, GitHub), anonymous sign-in |
| Storage         | Supabase Storage                    | Avatars bucket with RLS   |
| Realtime        | Supabase Realtime                   | Profiles table subscriptions |
| Supabase Client | `@supabase/supabase-js`, `@supabase/ssr` | 2.x, 0.8.x          |

## UI & Styling

| Component       | Technology                          | Version / Detail          |
|-----------------|-------------------------------------|---------------------------|
| Styling         | Tailwind CSS                        | 4 (CSS-first, no `tailwind.config.js`) |
| CSS Processing  | PostCSS (`@tailwindcss/postcss`)    | --                        |
| Component Library | shadcn/ui                         | New York style, RSC-compatible |
| UI Primitives   | Radix UI                            | Dialog, Dropdown Menu, Avatar, Label, Slot |
| Icons           | Lucide React                        | --                        |
| Theming         | `next-themes`                       | Light + dark mode         |
| Toasts          | Sonner                              | --                        |
| CSS Utilities   | `clsx`, `tailwind-merge`, `class-variance-authority` | -- |
| Animations      | `tw-animate-css`                    | --                        |

### shadcn/ui Component Management

The `src/lib/client/shadcn/components/` directory is managed by the **shadcn CLI** and treated as an **external dependency**:

| Concern | Treatment | Mechanism |
|---------|-----------|-----------|
| **ESLint** | Excluded | `globalIgnores` in `eslint.config.mjs` |
| **Prettier** | Excluded | `src/lib/client/shadcn/components/**` in `.prettierignore` |
| **TypeScript** | Type-checked | Not excluded from `tsconfig.json` |
| **Component tests** | Not required | Treated as external (see [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md)) |
| **Git** | Tracked | Files are committed to the repository |

**Rules:**

- Do not manually edit files in `src/lib/client/shadcn/components/`. Updates should come from the shadcn CLI: `npx shadcn@latest add <component>`.
- Do not write component tests for `src/lib/client/shadcn/components/` files.
- If a shadcn component needs customization, create a wrapper in `src/lib/client/components/` (e.g. `FButton` wraps `Button`, `FCard` wraps `Card`).

## State & Forms

| Component       | Technology                          | Version / Detail          |
|-----------------|-------------------------------------|---------------------------|
| Reactive State  | Preact Signals (`@preact/signals-react`) | 3.x                  |
| Forms           | React Hook Form                     | 7.x                      |
| Validation      | Zod                                 | 4.x                      |
| Form Resolvers  | `@hookform/resolvers`               | 5.x                      |

## Internationalization (i18n)

| Component        | Technology                          | Version / Detail          |
|------------------|-------------------------------------|---------------------------|
| i18n Framework   | `next-intl`                         | App Router integration    |
| Locales          | Bulgarian (`bg`, default), English (`en`) | Extensible via `config.ts` |
| Locale Routing   | URL prefix (`/bg/...`, `/en/...`)   | `localePrefix: "always"`, browser `Accept-Language` detection |
| Zod Validation   | Global error map + `FormMessage`    | Translation keys via `z.config()` |
| Fonts            | Geist, Geist Mono                   | `latin` + `cyrillic` subsets |

## Code Quality

| Tool            | Purpose                             | Version   |
|-----------------|-------------------------------------|-----------|
| ESLint          | Linting (flat config)               | 9         |
| Prettier        | Code formatting                     | 3         |
| TypeScript      | Static type checking (`tsc --noEmit`) | 5       |
| Prettier Plugin | `prettier-plugin-tailwindcss`       | --        |

See [CODING_STANDARDS_CROSS_CUTTING.md](./CODING_STANDARDS_CROSS_CUTTING.md), [CODING_STANDARDS_FRONT_END.md](./CODING_STANDARDS_FRONT_END.md), [CODING_STANDARDS_BACK_END.md](./CODING_STANDARDS_BACK_END.md), and [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md) for project conventions.

## Testing

| Tool            | Purpose                             | Version / Detail |
|-----------------|-------------------------------------|------------------|
| Vitest          | Unit tests and API integration tests | --              |
| React Testing Library | Component rendering and queries | --            |
| Playwright      | E2E browser tests                   | --               |
| dotenv-cli      | Load `.env.test.local` for test commands | --          |

See [TESTING_PHILOSOPHY.md](./TESTING_PHILOSOPHY.md) for the full testing approach.

## Infrastructure & Deployment

| Component       | Technology                          | Version / Detail          |
|-----------------|-------------------------------------|---------------------------|
| Hosting         | AWS Amplify Hosting                 | Platform: `WEB_COMPUTE`  |
| IaC             | Terraform                           | >= 1.5.0                  |
| AWS Provider    | `hashicorp/aws`                     | ~> 5.0                    |
| CI/CD           | GitHub Actions                      | --                        |
| State Backend   | AWS S3                              | Bucket: `foodobox-terraform-state` |
| Secrets Store   | AWS SSM Parameter Store             | `SecureString` for sensitive values |
| AWS Region      | `eu-central-1`                      | --                        |
| DB Migrations   | Supabase CLI                        | Runs in CI via `supabase db push` |
| Config Merge    | Custom TOML merge script            | `scripts/merge-toml.ts` (`smol-toml`, `deepmerge`, `tsx`) |

## Package Manager

| Tool            | Lockfile                            |
|-----------------|-------------------------------------|
| npm             | `package-lock.json`                 |
