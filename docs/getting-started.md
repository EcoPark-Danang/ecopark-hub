# Getting Started

This guide walks you through setting up and running the Ecopark Hub monorepo locally.

The repository provides a shared workspace foundation, a Next.js 16 internal dashboard, and a runnable NestJS API. PostgreSQL and Prisma 7 are confirmed for the API; hosting and the remaining domain modules are still under development. Docker packaging is not part of the local setup yet.

## Prerequisites

- **Node.js:** `22.x` or later (refer to [`.nvmrc`](../.nvmrc))
- **pnpm:** `12.x` or later (specified in `packageManager` within [`package.json`](../package.json))
- **Git**

Enable and activate the designated pnpm version via Corepack:

```bash
corepack enable
corepack prepare pnpm@12.15.0 --activate
```

## Installation

Clone the repository and install all dependencies:

```bash
git clone <repo-url>
cd ecopark-hub
pnpm install
```

When you run `pnpm install`, pnpm automatically:

1. Resolves and downloads dependencies according to [`pnpm-lock.yaml`](../pnpm-lock.yaml).
2. Links local workspace packages (`workspace:*`).
3. Executes the `prepare` script (`husky`) to configure local Git lifecycle hooks.

> **Important:** Always use `pnpm`. Do not use `npm` or `yarn`. The repository enforces `engine-strict=true` and aligns versions through `pnpm-workspace.yaml` catalogs.

## Running Commands

### Repo-wide Tasks

```bash
pnpm check      # Run linting, typechecking, and format checks across all workspaces
pnpm build      # Build all workspaces with a build script via Turborepo
pnpm dev        # Run API watch mode and the Next.js dashboard
pnpm test       # Run unit, component, and API tests
pnpm format:fix # Auto-format all code and documentation files
pnpm clean      # Remove build outputs, caches, and test reports
pnpm clean:all  # Remove build outputs, caches, dependencies, and generated code
```

### Targeted Package Commands

Run tasks on a specific workspace package using pnpm filters or Turborepo:

```bash
# Run linting only on @ecopark-hub/web
pnpm --filter @ecopark-hub/web lint

# Start the Next.js dashboard on http://localhost:3001
pnpm turbo run dev --filter=@ecopark-hub/web

# Run web unit and component tests
pnpm turbo run test --filter=@ecopark-hub/web

# Run typechecking on @ecopark-hub/api
pnpm turbo run typecheck --filter=@ecopark-hub/api

# Run API tests, including /api/health and Swagger smoke checks
pnpm turbo run test --filter=@ecopark-hub/api

# Run PostgreSQL-backed migration, seed, and readiness smoke tests
pnpm --filter @ecopark-hub/api test:database

# Start the Nest API in watch mode
pnpm turbo run dev --filter=@ecopark-hub/api

# Local API endpoints
# http://localhost:3000/api/health
# http://localhost:3000/api/docs

# Build only @ecopark-hub/web and its dependencies
pnpm exec turbo run build --filter=@ecopark-hub/web
```

> **Workspace dependencies:** Always start apps through Turbo (`pnpm dev` or `pnpm turbo run dev --filter=@ecopark-hub/<app>`). Turbo builds upstream packages and generated code first. Direct package scripts such as `pnpm --filter @ecopark-hub/web dev` skip `^build` and fail after `pnpm clean` removes dependency `dist` output.

## Monorepo Directory Layout

```text
ecopark-hub/
├── apps/          # Standalone applications (web frontend, backend API)
├── packages/      # Reusable libraries, utilities, and shared configurations
├── docs/          # Technical specifications and operational guidelines
├── .github/       # Continuous integration workflows (GitHub Actions)
└── .husky/        # Git hooks (pre-commit, commit-msg)
```

## Next Steps

- Understand the monorepo structure and dependency flow in [Architecture](architecture.md).
- Learn about the linting, formatting, and commit standards in [Code Quality](code-quality.md).
- Review coding and naming guidelines in [Conventions](conventions.md).
