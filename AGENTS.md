# Repository Guidelines

## Project Structure & Module Organization

This is a pnpm workspace orchestrated by Turborepo. Applications live in `apps/` (`@ecopark-hub/web` and `@ecopark-hub/api`); reusable libraries and tooling live in `packages/` (`@ecopark-hub/typescript-config`, `@ecopark-hub/eslint-config`, and `@ecopark-hub/prettier-config`). Source files are under each package’s `src/` directory. Guidance is in `docs/`; CI is in `.github/workflows/ci.yml`.

Keep shared code in `packages/`, never import across package boundaries with relative paths, and use `@ecopark-hub/<name>` plus `workspace:*` for internal dependencies. Node.js 22, pnpm 12, TypeScript, Turborepo, ESLint, and Prettier are confirmed foundation choices. The API runtime is NestJS ESM; the dashboard is Next.js 16 App Router; PostgreSQL with Prisma 7 is confirmed for the API. See [docs/architecture.md](docs/architecture.md) for module boundaries.

For API mutations, follow [docs/api/transactions-and-audit.md](docs/api/transactions-and-audit.md): repository-owned transactions must persist the domain mutation and its audit record atomically; external mail/provider side effects stay outside database transactions and use [docs/api/email-delivery.md](docs/api/email-delivery.md). Mail transport must be explicit; local/test uses in-memory and live uses Resend with an outbox idempotency key.

## Build, Test, and Development Commands

Use Node.js 22+ and pnpm 12+ (`corepack enable`, then `pnpm install`). From the repository root:

- `pnpm dev` — watch app development tasks.
- `pnpm build` — build packages through Turborepo.
- `pnpm lint` / `pnpm lint:fix` — run or fix ESLint issues.
- `pnpm typecheck` — run strict TypeScript checks.
- `pnpm format` / `pnpm format:fix` — check or write Prettier formatting.
- `pnpm clean` / `pnpm clean:deps` / `pnpm clean:all` — remove build outputs, dependencies, or both plus generated code.
- `pnpm check` — run lint, typecheck, and format checks.

Use `pnpm turbo run <task> --filter=@ecopark-hub/web` or `pnpm turbo run <task> --filter=@ecopark-hub/api` for tasks that consume workspace builds or generated code (`dev`, `build`, `test`, `test:e2e`, `typecheck`). Direct `pnpm --filter @ecopark-hub/<app> <task>` is only safe for `lint` and `format`, or when prerequisites are already built. The pre-push gate is `pnpm check && pnpm test && pnpm build`; CI runs the same quality areas with a frozen lockfile. API tests use the CLI-generated Vitest setup.

## Coding Style & Naming Conventions

Use two spaces, LF endings, and English for source code, package names, and commit messages. Use `PascalCase.tsx` for components, `camelCase.ts` for utilities/hooks, and `kebab-case` for packages and suitable config files. TypeScript is strict: avoid `any`, prefer `unknown` with narrowing, use type-only imports, and avoid mutation where practical. ESLint and Prettier are authoritative; shared configs are in `packages/`.

## Testing Guidelines

The API has HTTP smoke tests backed by Vitest/Supertest. The dashboard uses Vitest and React Testing Library for unit/component tests and Playwright for E2E smoke tests. New packages should add a `test` script and place tests near the code they cover, using descriptive names. Ensure `pnpm check`, `pnpm test`, and `pnpm build` pass; keep tests independent of unavailable local infrastructure unless the test explicitly provisions it.

## Commit & Pull Request Guidelines

Use branches such as `feat/<topic>`, `fix/<topic>`, or `chore/<topic>`. Commits must follow Conventional Commits, for example `feat(web): add landing hero skeleton` or `docs: explain pnpm catalog usage`. Keep one focused change per PR, explain why the change is needed, and include relevant screenshots for UI changes. Do not commit secrets, `.env` files, `dist/`, or `.turbo/`; keep the lockfile aligned with dependency changes.

## Hooks and Configuration

`pnpm install` enables Husky. Pre-commit runs lint-staged (ESLint and Prettier), and commit-msg validates Conventional Commits. Keep app-specific environment files inside the relevant app; never place `.env` at the repository root.
