# foodobox-api-web-2

A Next.js 16 SSR application with Supabase backend, deployed to AWS Amplify.

## Quick Start

```bash
# Install dependencies
npm ci

# Start local Supabase (requires Docker)
npm run supabase:start

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

Copy `.env.example` to `.env.local` and fill in the values. For local development with Supabase Docker, the Supabase values are printed by `supabase start`.

## Available Scripts

| Script                | Description                                      |
|-----------------------|--------------------------------------------------|
| `npm run dev`         | Start the Next.js dev server                     |
| `npm run build`       | Production build                                 |
| `npm run lint`        | Run ESLint                                       |
| `npm run format`      | Format code with Prettier                        |
| `npm run format:check`| Check formatting without writing                 |
| `npm run typecheck`   | TypeScript type checking                         |
| `npm run supabase:start` | Start local Supabase (Docker)                 |
| `npm run supabase:stop`  | Stop local Supabase                            |
| `npm run supabase:db:types` | Regenerate TypeScript types from local DB  |
| `npm run supabase:db:reset` | Reset local DB and re-run migrations        |
| `npm run supabase:db:push`  | Push migrations to linked cloud project     |

## OpenCode Agent Setup

This project includes a custom OpenCode agent configuration with specialized agents for different workflows:

### Agents

- **ask** -- Research and brainstorming agent (read-only, Opus 4.6)
- **plan** -- Implementation planning agent (read-only, Opus 4.6) 
- **build** -- Full development agent (Sonnet 4)

### Prerequisites

To enable the `ask` agent's web search capability, set this environment variable:

```bash
export OPENCODE_ENABLE_EXA=1
```

Add it to your shell profile (`.bashrc`, `.zshrc`, etc.) to make it persistent.

### Usage

- **Tab** to cycle through primary agents (ask → plan → build)
- `/ask <question>` to start a research/brainstorming session
- `/plan <feature>` to create an implementation plan  
- Switch between agents during a session with Tab

The `ask` agent has access to:
- **Context7** for library/framework documentation
- **GitHub Grep** for real-world code examples
- **Web search** for articles, tutorials, and current discussions
- All read-only tools (grep, glob, read, webfetch)

## Documentation

### Engineering Documentation

- [Tech Stack](./docs/engineering/TECH_STACK.md) -- Technologies and dependencies
- [Deployment](./docs/engineering/DEPLOYMENT.md) -- Infrastructure, CI/CD, and Terraform
- [Version Control](./docs/engineering/VERSION_CONTROL.md) -- Branching strategy and workflow

### Product Documentation

- [Product Requirements](./docs/product/prd.md) -- Features, user roles, and business rules
- [Roadmap](./docs/product/roadmap.md) -- Product vision and release planning
- [Product Changelog](./docs/product/changelog.md) -- User-facing release history

For complete coding standards, see the engineering documentation in `docs/engineering/`.
