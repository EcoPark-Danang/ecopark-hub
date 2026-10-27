# Monorepo Architecture

Ecopark Hub is structured as a **pnpm workspace** orchestrated by **Turborepo**. The repository has two confirmed application runtimes: a NestJS ESM API and a Next.js 16 internal dashboard. Shared tooling, module boundaries, and CI gates are maintained at the workspace level.

## Decision Status

### Confirmed foundation

- Node.js 22 and pnpm 12
- TypeScript 6.0 in strict mode
- Turborepo with package-local tasks
- ESLint flat config, Prettier, EditorConfig, Husky, lint-staged, and Commitlint
- GitHub Actions quality pipeline

### Confirmed API runtime

- NestJS v12 ESM application generated with the Nest CLI
- Express adapter, Zod Standard Schema, and Swagger/OpenAPI
- Liveness endpoint: `GET /api/health`
- Swagger UI: `/api/docs`; JSON document: `/api/docs-json`

### Confirmed database runtime

- PostgreSQL 16+ relational database
- Prisma ORM **7.x** pinned in the workspace catalog (do not use `latest`; it may resolve to Prisma 8 RC)
- Prisma configuration in `apps/api/prisma.config.ts`; schema, migrations, and seed scripts in `apps/api/prisma`
- Driver adapter `@prisma/adapter-pg` + `pg`; generated client output at `apps/api/src/generated/prisma` (inside `rootDir: "src"`, not committed)
- NestJS global `PrismaModule` providing type-safe `PrismaService`; liveness `GET /api/health` stays DB-free, readiness `GET /api/health/ready` checks the database
- Migrations: `prisma migrate dev` locally, `prisma migrate deploy` in CI/production
- ERD is generated from the Prisma schema by `prisma-erd-generator` into `docs/database/erd.md`; CI fails if the committed ERD differs from a fresh generation

### Confirmed API internal architecture

- Pragmatic modular monolith with feature modules under `apps/api/src/modules`.
- Cross-cutting code lives in `apps/api/src/shared`; Prisma lives in
  `apps/api/src/infrastructure/prisma`.
- Modules expose a public `index.ts`; cross-module deep imports are blocked by
  ESLint.
- API responses use `{ data, meta? }`; errors use
  `{ error: { code, message, details? } }`.
- Pagination follows the mandatory contract in
  [api/pagination.md](api/pagination.md).
- Full details: [api/architecture.md](api/architecture.md).

### Confirmed web runtime

- Next.js 16 App Router with React 19 and TypeScript 6.
- Tailwind CSS 4, shadcn/ui, and next-themes.
- Feature-first `src/features/*` modules with thin routes.
- Same-origin BFF route handlers under `src/app/api/*`.
- httpOnly access and refresh cookies; no token access from browser JavaScript.
- Role-aware app shell; `src/proxy.ts` performs coarse cookie checks and the protected layout enforces route roles.
- MSW Node handlers emulate the API while endpoints are under construction.
- TanStack Query for interactive client data.

### Pending decisions

Hosting and deployment (Railway or Cloudflare), production observability, email delivery, and the remaining business domain modules are still `Pending`. PostgreSQL and Prisma 7 are confirmed for the API. The internal API architecture is documented in [api/architecture.md](api/architecture.md). Docker packaging is deferred to a follow-up staging deployment PR.

## High-Level Topology

```text
ecopark-hub
├── apps/                      # Standalone, deployable applications
│   ├── web/                   # @ecopark-hub/web (frontend application)
│   └── api/                   # @ecopark-hub/api (backend service)
├── packages/                  # Reusable shared libraries and configurations
│   ├── typescript-config/     # @ecopark-hub/typescript-config (shared tsconfig presets)
│   ├── eslint-config/         # @ecopark-hub/eslint-config (shared ESLint flat configs)
│   ├── prettier-config/       # @ecopark-hub/prettier-config (shared Prettier config with import sorting)
│   └── vitest-config/         # @ecopark-hub/vitest-config (shared Vitest presets for node and web)
├── docs/                      # Architectural and operational documentation
├── pnpm-workspace.yaml        # Workspace configuration & dependency catalog
├── turbo.json                 # Turborepo task pipelines and caching rules
└── package.json               # Root manifest (delegates execution to Turborepo)
```

## Applications (`apps/*`) vs Shared Packages (`packages/*`)

| Characteristic      | `apps/*`                                    | `packages/*`                                       |
| ------------------- | ------------------------------------------- | -------------------------------------------------- |
| **Role**            | Deployable applications (web, API, workers) | Reusable libraries, utilities, and tooling configs |
| **Publishing**      | Never (`"private": true`)                   | Never (`"private": true`)                          |
| **Dependency Rule** | May depend on `packages/*`                  | **Must never** depend on or import `apps/*`        |
| **Code Sharing**    | No shared code between apps directly        | Single source of truth for cross-cutting logic     |

### Boundary Enforcement Rules

1. **Zero Cross-App Dependencies:** An application inside `apps/` must never import code or assets from another application inside `apps/`.
2. **No Relative Cross-Boundary Imports:** Never import across workspace boundaries using relative paths (e.g. `import { foo } from "../../packages/common/src"` is strictly forbidden). Always consume internal packages via their package specifier: `import { foo } from "@ecopark-hub/common"`.
3. **Internal Workspace Protocol:** Declare internal package dependencies using `"@ecopark-hub/<name>": "workspace:*"`.

## Workspace Management (pnpm)

Defined in [`pnpm-workspace.yaml`](../pnpm-workspace.yaml):

```yaml
packages:
  - apps/*
  - packages/*

catalog:
  typescript: ~6.0.3
  eslint: ^10.13.0
  prettier: ^3.9.10
  turbo: ^2.11.10
  # ... other shared dev dependencies
```

- **Explicit Globbing:** Top-level globs `apps/*` and `packages/*` ensure deterministic package discovery without unintended nested glob matches.
- **Dependency Catalogs:** Shared toolchains (TypeScript, ESLint, Prettier, Husky, Commitlint) are versioned in `catalog:` within `pnpm-workspace.yaml`. Workspaces declare `"typescript": "catalog:"`, enabling unified single-point dependency upgrades across the entire repository.

## Task Orchestration (Turborepo)

The root [`package.json`](../package.json) contains no custom compilation logic; it delegates execution directly to Turborepo.

Pipeline definition in [`turbo.json`](../turbo.json):

| Task        | Configuration                                                                | Purpose                                                    |
| ----------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `build`     | `dependsOn: ["^build", "prisma:generate"]`, outputs `dist/**` and `.next/**` | Compiles packages and apps in topological dependency order |
| `dev`       | `cache: false`, `persistent: true`                                           | Long-running watch/development mode                        |
| `lint`      | No task dependencies                                                         | Lints packages in parallel                                 |
| `typecheck` | `dependsOn: ["prisma:generate"]`                                             | Validates strict TypeScript types                          |
| `test`      | `dependsOn: ["^build", "prisma:generate"]`                                   | Runs unit, component, and API tests                        |
| `test:e2e`  | `cache: false`                                                               | Runs Playwright end-to-end tests                           |

```bash
# Execute tasks for affected workspaces only
pnpm exec turbo run build --affected

# Target a specific workspace
pnpm exec turbo run lint --filter=@ecopark-hub/web
```

> **Best Practice:** In scripts and CI pipelines, always use the explicit syntax `turbo run <task>` rather than shorthand `turbo <task>`.

## TypeScript Strategy

The monorepo avoids placing a monolithic `tsconfig.json` at the root. Instead, each workspace maintains its own `tsconfig.json` that extends a targeted preset from `@ecopark-hub/typescript-config`:

- **Node.js Services & Backend:** Extends `@ecopark-hub/typescript-config/node.json` (`module: NodeNext`, `moduleResolution: NodeNext`).
- **Web Applications & Bundlers:** Extends `@ecopark-hub/typescript-config/bundler.json` (`module: ESNext`, `moduleResolution: bundler`, `jsx: preserve`).
- The Next.js app uses `tsconfig.json` with `noEmit` and the Next TypeScript plugin. It has no separate build tsconfig; `next build` owns compilation.

Workspaces use:

- `tsconfig.json` with `noEmit: true` for lightning-fast typechecking via `tsc --noEmit`.
- `tsconfig.build.json` for emitting distribution artifacts to `dist/` when building standalone libraries or compiled modules.

## Adding a New App or Package

Follow this checklist when introducing a new workspace:

1. Create a directory under `apps/<name>` or `packages/<name>`.
2. Add a `package.json` with `"name": "@ecopark-hub/<name>"` and `"private": true`.
3. Add a `tsconfig.json` extending the appropriate preset (`node.json` or `bundler.json`).
4. Add an `eslint.config.js` importing `@ecopark-hub/eslint-config/base` for Node packages or `@ecopark-hub/eslint-config/next` for Next.js apps.
5. Define required scripts: `lint`, `typecheck`, and optionally `build` and `dev`.
6. Run `pnpm install` to update `pnpm-lock.yaml` and wire workspace links.
7. If other workspaces depend on it, add `"@ecopark-hub/<name>": "workspace:*"` to their `devDependencies` or `dependencies`.

## Environment Variable Architecture

- **Never place `.env` files at the repository root.**
- Each application manages its own `.env` and `.env.example` inside its workspace directory (e.g. `apps/web/.env.example`).
- Turborepo does not automatically inject environment variables into your runtime code; the application framework handles runtime loading.
- When an environment variable influences build outputs, declare it in `turbo.json` under `globalEnv` or `tasks.<task>.env` to ensure proper cache busting.
- `apps/web` uses `API_INTERNAL_URL` (server-only), `NEXT_PUBLIC_USE_MOCK_API`, and `NEXT_PUBLIC_APP_NAME`. These are declared in `turbo.json` so cache keys are correct.
