# Engineering Conventions

This document outlines team conventions and best practices for code authoring, naming, structure, and git hygiene within the Ecopark Hub repository.

## Language & Naming Conventions

- **Primary Language:** All source code, identifiers, comments, documentation, and commit messages must be written in **English**.
- **Package Names:** Scoped as `@ecopark-hub/<kebab-case>` (e.g., `@ecopark-hub/typescript-config`).
- **File Naming:**
  - React/UI Components: `PascalCase.tsx` (e.g., `HeroBanner.tsx`)
  - Utilities and Custom Hooks: `camelCase.ts` (e.g., `formatCurrency.ts`, `useAuth.ts`)
  - Configuration Files: `kebab-case` or tool-specific standard name (e.g., `eslint.config.js`, `prettier.config.js`)
  - TypeScript Declaration / Presets: `kebab-case.json` (e.g., `bundler.json`)

## Code Hygiene & TypeScript Best Practices

- **Clarity over Cleverness:** Write readable, explicit code that clearly expresses intent over dense one-liners.
- **Immutability:** Avoid in-place mutations of objects or arrays where practical; prefer spreading or pure transformation functions.
- **No `any`:** Avoid `any`. Prefer `unknown` with runtime narrowing or type guards.
- **Explicit Type Imports:** Always use type-only imports:
  ```ts
  import { type UserProfile } from './types.js';
  ```
  _(Enforced via `@typescript-eslint/consistent-type-imports`)_
- **Unused Variables:** Prefix deliberately unused variables with an underscore (e.g., `_event`, `_index`).
- **No Magic Values:** Extract magic numbers and hardcoded strings into well-named constants.

## Import Boundaries & Resolution

Always import internal monorepo packages using their workspace package name. Never reach across package directories with relative file paths. When a shared runtime library is introduced, add it under `packages/` and export it through its `package.json`.

## Task & Script Definitions

- Workspaces define their own lifecycle scripts (`build`, `dev`, `lint`, `typecheck`).
- The root `package.json` acts strictly as an orchestrator via Turborepo (`turbo run <task>`).
- Never write directory-hopping commands like `cd apps/web && pnpm build` in root scripts.

## Dependency Management

- **Shared Tooling:** Tooling used across multiple packages (ESLint, TypeScript, Prettier) must be anchored in the pnpm catalog in `pnpm-workspace.yaml` and referenced as `"catalog:"`.
- **Internal Packages:** Reference workspace packages using `"workspace:*"`.
- **App Dependencies:** Application runtime dependencies belong in the application's own `package.json`, never in the root `package.json`.
- **Root Manifest:** The root `package.json` should only contain monorepo management tools: `turbo`, `prettier`, `husky`, `lint-staged`, and `commitlint`.

## API Module Conventions

- Business features live under `apps/api/src/modules/<feature>`.
- Cross-cutting code lives in `apps/api/src/shared`; adapters such as Prisma live
  in `apps/api/src/infrastructure`.
- Use Zod schemas with inferred DTO types. Attach them with
  `@Body({ schema })`, `@Query({ schema })`, and `@Param({ schema })`.
- All Prisma access goes through a module repository; services do not import
  `PrismaService`.
- Mutations that require audit records must persist the mutation and audit in
  the same repository-owned transaction. Follow
  [api/transactions-and-audit.md](api/transactions-and-audit.md).
- Import another module only through `@modules/<feature>/index.js`; never deep
  import.
- Follow the mandatory pagination contract in
  [api/pagination.md](api/pagination.md).
- Full details and the module template:
  [api/architecture.md](api/architecture.md) and
  [api/module-template.md](api/module-template.md).

## Git & Branching Strategy

- **Branch Naming:**
  - `feat/<short-description>` for new capabilities
  - `fix/<short-description>` for bug fixes
  - `chore/<short-description>` for maintenance or dependency bumps
  - `docs/<short-description>` for documentation updates
- **Pull Request Scope:** Keep each PR focused on a single change or objective.
- **Branch Protection:** Never force-push (`--force`) directly to `main`.
- **Forbidden Files:** Never stage `.env` credentials, secrets, compiled output directories (`dist/`), or local caches (`.turbo/`).
