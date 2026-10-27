# Ecopark Hub

This repository is a pnpm/Turborepo monorepo with a NestJS ESM API and a Next.js 16 internal dashboard. The API provides Zod/Standard Schema validation, Swagger, and health/architecture foundations. The web app provides authentication, role-aware navigation, and placeholder dashboard/profile screens backed by MSW until the business API lands. PostgreSQL and Prisma 7 are confirmed for the API; hosting and domain business modules remain under active development.

## Tech Stack

| Layer            | Technology / Tooling                            |
| ---------------- | ----------------------------------------------- |
| Workspace        | pnpm 12 workspaces + pnpm catalog               |
| Orchestration    | Turborepo                                       |
| Language         | TypeScript 6.0 (strict mode)                    |
| Linting & Format | ESLint 10 (flat config), Prettier, EditorConfig |
| Git Lifecycle    | Husky, lint-staged, Commitlint                  |
| CI Pipeline      | GitHub Actions                                  |

## Repository Structure

```text
apps/
  web/                      @ecopark-hub/web   — Next.js internal dashboard
  api/                      @ecopark-hub/api   — Backend service skeleton
packages/
  typescript-config/        @ecopark-hub/typescript-config — Shared tsconfigs (base, node, bundler)
  eslint-config/            @ecopark-hub/eslint-config     — Shared ESLint flat configurations
  prettier-config/          @ecopark-hub/prettier-config   — Shared Prettier configuration with import sorting
  vitest-config/            @ecopark-hub/vitest-config     — Shared Vitest presets (node, web)
docs/                       Architecture, conventions, and operational guides
```

## Quick Start

### Prerequisites

- Node.js **22+** (configured in `.nvmrc`)
- pnpm **12+** (managed via Corepack)
- Git

```bash
corepack enable
corepack prepare pnpm@12.15.0 --activate
pnpm install
pnpm check
```

For complete setup instructions, see [docs/getting-started.md](docs/getting-started.md).

## Web Dashboard

```bash
pnpm --filter @ecopark-hub/web dev
pnpm --filter @ecopark-hub/web test:e2e
```

The web app runs on `http://localhost:3001`. Mock credentials and architecture notes are in [apps/web/README.md](apps/web/README.md).

## Root Scripts

| Script            | Description                                                 |
| ----------------- | ----------------------------------------------------------- |
| `pnpm dev`        | Run API watch mode and the Next.js dev server via Turborepo |
| `pnpm build`      | Build all packages and applications via Turborepo           |
| `pnpm lint`       | Lint all packages using ESLint via Turborepo                |
| `pnpm lint:fix`   | Auto-fix linting issues where applicable                    |
| `pnpm typecheck`  | Run strict TypeScript checks across all workspaces          |
| `pnpm test`       | Run unit, component, and API tests via Turborepo            |
| `pnpm format`     | Check formatting across the entire repo with Prettier       |
| `pnpm format:fix` | Automatically format all files with Prettier                |
| `pnpm check`      | Run lint, typecheck, and formatting checks (matches CI)     |

> **Note:** The root `package.json` contains no build logic. All tasks are delegated to workspace packages via `turbo run`.

## Documentation Index

- [Getting Started Guide](docs/getting-started.md)
- [Monorepo Architecture](docs/architecture.md)
- [Code Quality & Tooling](docs/code-quality.md)
- [Engineering Conventions](docs/conventions.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Agent & Assistant Guidelines](AGENTS.md)

## Package Scope & Privacy

All internal workspace packages are scoped under `@ecopark-hub/*` and marked `"private": true`. They are strictly internal and not published to public npm registries.
