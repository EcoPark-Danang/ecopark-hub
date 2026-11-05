# Code Quality & Standards

Every code change must pass automated quality gates locally and in CI before merging into `main`.

## Tooling Matrix

| Tool                                   | Responsibility                                                     | Execution Trigger                               |
| -------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------- |
| **TypeScript (Strict)**                | Static type safety and contract verification                       | `pnpm typecheck`, `pnpm build`, CI              |
| **Vitest, RTL, Supertest, Playwright** | API unit/HTTP tests, web unit/component tests, and E2E smoke tests | `pnpm test`, focused package scripts, CI        |
| **ESLint 10 (Flat Config)**            | Code linting, anti-patterns, and auto-fixes                        | `pnpm lint`, `pre-commit` (via `lint-staged`)   |
| **Prettier**                           | Code style and formatting                                          | `pnpm format`, `pre-commit` (via `lint-staged`) |
| **EditorConfig**                       | Baseline indentation, charset, and newline consistency             | IDE on file save                                |
| **Husky**                              | Git lifecycle hooks management                                     | Installed on `pnpm install` (`prepare` script)  |
| **lint-staged**                        | Fast, targeted linting/formatting of staged files                  | Git `pre-commit` hook                           |
| **commitlint**                         | Conventional Commits standard enforcement                          | Git `commit-msg` hook                           |
| **GitHub Actions**                     | Automated verification of pull requests and main branch            | PR open/sync, push to `main`                    |

## Core Commands

```bash
pnpm lint          # Lint all workspaces using Turborepo caching
pnpm lint:fix      # Automatically fix autofixable ESLint errors
pnpm typecheck     # Run tsc --noEmit across all workspaces
pnpm test          # Run workspace tests through Turborepo
pnpm turbo run test --filter=@ecopark-hub/web        # Web unit and component tests
pnpm turbo run test:e2e --filter=@ecopark-hub/web    # Playwright E2E smoke tests
pnpm format        # Check formatting with Prettier across the entire repo
pnpm format:fix    # Automatically format all modified files with Prettier
pnpm check         # Comprehensive gate: lint + typecheck + format check
pnpm build         # Build all compilation targets
```

The GitHub Actions CI pipeline executes the identical sequence defined in [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).

## ESLint Configuration

Shared ESLint rules are encapsulated in [`@ecopark-hub/eslint-config/base`](../packages/eslint-config/base.js):

- `@eslint/js` recommended rules
- `typescript-eslint` recommended type rules
- `eslint-config-prettier` (disables all rules that conflict with Prettier)
- `eslint-plugin-turbo` (flags undeclared environment variables via `turbo/no-undeclared-env-vars`)
- `@typescript-eslint/consistent-type-imports` with inline type imports
- `@typescript-eslint/no-unused-vars` ignoring arguments/variables prefixed with `_`

Each workspace maintains a minimal `eslint.config.js`:

```js
import { config } from '@ecopark-hub/eslint-config/base';

export default config;
```

The root `eslint.config.js` also extends `base`, allowing `lint-staged` to seamlessly validate root configuration files.

Next.js workspaces use `@ecopark-hub/eslint-config/next`, which composes the shared base, `eslint-config-next/core-web-vitals`, and the Next TypeScript preset. The web preset ignores `.next`, `coverage`, `playwright-report`, and `test-results`.

## Prettier Configuration

Shared formatting rules and automatic import sorting are centralized in [`@ecopark-hub/prettier-config`](../packages/prettier-config/README.md) (`@ecopark-hub/prettier-config/base`).

Formatting is maintained as a **root task** via `"prettier": "@ecopark-hub/prettier-config/base"` in root `package.json` rather than individual Turbo package tasks because Prettier formats repository-wide files (Markdown documentation, YAML workflow files, root configuration JSON) in addition to TypeScript source code.

## Vitest Configuration

Shared test presets live in [`@ecopark-hub/vitest-config`](../packages/vitest-config/package.json):

- `@ecopark-hub/vitest-config/base` — shared defaults (`globals: true`).
- `@ecopark-hub/vitest-config/node` — Node.js preset for the NestJS API: `resolve.tsconfigPaths`, `environment: 'node'`.
- `@ecopark-hub/vitest-config/web` — web preset for Next.js: React plugin, `jsdom` at `http://localhost:3001`, `restoreMocks`, and the `src/**/*.{test,spec}.{ts,tsx}` include pattern.

Each workspace composes the relevant preset with `mergeConfig` and only declares app-specific options such as include globs, environment variables, aliases, and setup files. Vitest and Vite versions are pinned through the pnpm catalog so both apps run the same toolchain.

## TypeScript Strict Mode

The baseline compiler configuration ([`packages/typescript-config/base.json`](../packages/typescript-config/base.json)) enforces the strictest type-safety guarantees:

- `strict: true`
- `noUncheckedIndexedAccess: true` (prevents unchecked array/record access)
- `exactOptionalPropertyTypes: true`
- `verbatimModuleSyntax: true`
- `isolatedModules: true`
- `noUnusedLocals: true` & `noUnusedParameters: true`

TypeScript version `~6.0.3` is anchored in the pnpm catalog.

## Git Lifecycle Hooks

Upon running `pnpm install`, Husky installs the following Git hooks:

- **`pre-commit`:** Triggers `lint-staged`:
  - `*.{js,jsx,mjs,cjs,ts,tsx}`: Runs `eslint --fix --max-warnings=0` and `prettier --write`.
  - `*.{json,md,yml,yaml}`: Runs `prettier --write`.
- **`commit-msg`:** Validates commit message headers via `commitlint`.

Bypassing hooks with `--no-verify` is prohibited except in emergency situations agreed upon with the team lead.

## Conventional Commits

Commit messages must conform to the **Conventional Commits** specification:

```text
type(scope): succinct description in imperative mood
```

Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`, `build`.

### Examples

```text
feat(web): add landing hero skeleton
fix(api): handle empty health check payload
docs: explain pnpm catalog usage and guidelines
chore: bump eslint catalog version
```

## IDE & Editor Integration

Recommended extensions and settings are preconfigured in `.vscode/`:

- `extensions.json`: Recommends ESLint, Prettier, and Even Better TOML extensions.
- `settings.json`: Configures auto-format on save with Prettier, automatic ESLint fixes on save, and sets the workspace TypeScript SDK (`typescript.tsdk`).

## Continuous Integration (CI)

The CI workflow runs on `ubuntu-latest` with a 15-minute timeout:

1. Checkout source with shallow history (`fetch-depth: 2`).
2. Set up pnpm and Node.js (`.nvmrc`).
3. Install dependencies with `pnpm install --frozen-lockfile`.
4. Restore and update Turborepo cache (`.turbo`).
5. Execute gates in order: `pnpm lint` ➔ `pnpm typecheck` ➔ `pnpm test` ➔ `pnpm format` ➔ `pnpm build`.
6. Run Playwright E2E smoke tests in a dedicated job after build.
