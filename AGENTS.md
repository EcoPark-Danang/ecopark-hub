# Repository Guidelines

## Project Structure & Module Organization

This is a pnpm workspace orchestrated by Turborepo. Applications live in `apps/` (`@ecopark-hub/web` and `@ecopark-hub/api`); reusable libraries and tooling live in `packages/` (`@ecopark-hub/typescript-config`, `@ecopark-hub/eslint-config`, and `@ecopark-hub/prettier-config`). Source files are under each package’s `src/` directory. Guidance is in `docs/`; CI is in `.github/workflows/ci.yml`.

Keep shared code in `packages/`, never import across package boundaries with relative paths, and use `@ecopark-hub/<name>` plus `workspace:*` for internal dependencies. Node.js 22, pnpm 12, TypeScript, Turborepo, ESLint, and Prettier are confirmed foundation choices. The web/API frameworks and database remain placeholders; the current direction is Next.js, NestJS, and PostgreSQL, pending an explicit implementation decision.

## Build, Test, and Development Commands

Use Node.js 22+ and pnpm 12+ (`corepack enable`, then `pnpm install`). From the repository root:

- `pnpm dev` — watch app development tasks.
- `pnpm build` — build packages through Turborepo.
- `pnpm lint` / `pnpm lint:fix` — run or fix ESLint issues.
- `pnpm typecheck` — run strict TypeScript checks.
- `pnpm format` / `pnpm format:fix` — check or write Prettier formatting.
- `pnpm check` — run lint, typecheck, and format checks.

Use `pnpm --filter @ecopark-hub/web <command>` for focused work. The lightweight pre-push gate is `pnpm check && pnpm build`; CI runs the same quality areas with a frozen lockfile. There is no test suite yet; add a package test script and update the gate when testing is introduced.

## Coding Style & Naming Conventions

Use two spaces, LF endings, and English for source code, package names, and commit messages. Use `PascalCase.tsx` for components, `camelCase.ts` for utilities/hooks, and `kebab-case` for packages and suitable config files. TypeScript is strict: avoid `any`, prefer `unknown` with narrowing, use type-only imports, and avoid mutation where practical. ESLint and Prettier are authoritative; shared configs are in `packages/`.

## Testing Guidelines

No test suite is defined yet in the skeleton. New packages should add a `test` script and place tests near the code they cover, using descriptive names. Ensure `pnpm check` and `pnpm build` pass; add the package test command to Turborepo/CI when tests are introduced.

## Commit & Pull Request Guidelines

Use branches such as `feat/<topic>`, `fix/<topic>`, or `chore/<topic>`. Commits must follow Conventional Commits, for example `feat(web): add landing hero skeleton` or `docs: explain pnpm catalog usage`. Keep one focused change per PR, explain why the change is needed, and include relevant screenshots for UI changes. Do not commit secrets, `.env` files, `dist/`, or `.turbo/`; keep the lockfile aligned with dependency changes.

## Hooks and Configuration

`pnpm install` enables Husky. Pre-commit runs lint-staged (ESLint and Prettier), and commit-msg validates Conventional Commits. Keep app-specific environment files inside the relevant app; never place `.env` at the repository root.
