# Getting Started

This guide walks you through setting up and running the Ecopark Hub monorepo locally.

The repository currently provides only the shared workspace foundation and TypeScript skeleton apps. The application framework and database are intentionally deferred; Next.js, NestJS, and PostgreSQL are the current direction, not yet active dependencies.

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
pnpm dev        # Run TypeScript in watch mode for development
pnpm format:fix # Auto-format all code and documentation files
```

### Targeted Package Commands

Run tasks on a specific workspace package using pnpm filters or Turborepo:

```bash
# Run linting only on @ecopark-hub/web
pnpm --filter @ecopark-hub/web lint

# Run typechecking on @ecopark-hub/api
pnpm --filter @ecopark-hub/api typecheck

# Build only @ecopark-hub/web and its dependencies
pnpm exec turbo run build --filter=@ecopark-hub/web
```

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
