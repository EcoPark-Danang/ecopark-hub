# Ecopark Hub

Monorepo foundation and skeleton for the Ecopark Da Nang digital transformation platform.

This repository serves as a **lightweight, framework-neutral skeleton**: powered by pnpm workspaces, Turborepo, TypeScript, and an enterprise code quality suite. Next.js, NestJS, PostgreSQL, authentication, hosting, and domain business logic are intentionally not implemented yet. Next.js/NestJS/PostgreSQL are the current direction and will be documented as confirmed when implementation begins.

## Tech Stack

| Layer            | Technology / Tooling                            |
| ---------------- | ----------------------------------------------- |
| Workspace        | pnpm 12 workspaces + pnpm catalog               |
| Orchestration    | Turborepo                                       |
| Language         | TypeScript 6.0 (strict mode)                    |
| Linting & Format | ESLint 10 (flat config), Prettier, EditorConfig |
| Git Lifecycle    | Husky, lint-staged, Commitlint                  |
| CI Pipeline      | GitHub Actions                                  |

Application framework and database decisions remain `Pending` until the first runtime implementation is approved.

## Repository Structure

```text
apps/
  web/                      @ecopark-hub/web   — Frontend application skeleton
  api/                      @ecopark-hub/api   — Backend service skeleton
packages/
  typescript-config/        @ecopark-hub/typescript-config — Shared tsconfigs (base, node, bundler)
  eslint-config/            @ecopark-hub/eslint-config     — Shared ESLint flat configurations
  prettier-config/          @ecopark-hub/prettier-config   — Shared Prettier configuration with import sorting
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

## Root Scripts

| Script            | Description                                             |
| ----------------- | ------------------------------------------------------- |
| `pnpm dev`        | Run TypeScript watch mode across applications           |
| `pnpm build`      | Build all packages and applications via Turborepo       |
| `pnpm lint`       | Lint all packages using ESLint via Turborepo            |
| `pnpm lint:fix`   | Auto-fix linting issues where applicable                |
| `pnpm typecheck`  | Run `tsc --noEmit` across all workspaces                |
| `pnpm format`     | Check formatting across the entire repo with Prettier   |
| `pnpm format:fix` | Automatically format all files with Prettier            |
| `pnpm check`      | Run lint, typecheck, and formatting checks (matches CI) |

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
