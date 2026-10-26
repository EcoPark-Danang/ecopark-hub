# Contributing Guidelines

Thank you for contributing to Ecopark Hub! Please read the foundational documentation before opening pull requests or making significant architectural changes.

The web, API, and database runtimes are now confirmed: a Next.js 16 dashboard, a NestJS ESM API, and PostgreSQL with Prisma 7. Hosting and the remaining domain modules remain open; document any new runtime boundary or dependency in the architecture guide before adding it.

## Recommended Reading

1. [Getting Started Guide](docs/getting-started.md)
2. [Architecture Overview](docs/architecture.md)
3. [Code Quality & Tooling](docs/code-quality.md)
4. [Engineering Conventions](docs/conventions.md)

## Development Workflow

1. Create a descriptive feature or bugfix branch from `develop`:

   ```bash
   git checkout -b feat/<topic>
   # or fix/<topic>, chore/<topic>, docs/<topic>
   ```

2. Install dependencies:

   ```bash
   pnpm install
   ```

3. Implement your changes and verify all checks locally:

   ```bash
   pnpm check
   pnpm test
   pnpm build
   ```

The pre-push hook runs `pnpm check && pnpm test && pnpm build`.

4. Stage and commit changes using **Conventional Commits**:
   ```bash
   git add -p
   git commit -m "feat(web): add landing hero skeleton"
   ```

> **Automated Git Hooks:**
>
> - `pre-commit` executes `lint-staged` (ESLint fix and Prettier format on staged files).
> - `commit-msg` validates the commit message using `commitlint` according to Conventional Commits standards.

## Pull Request Guidelines

- **Green CI:** Pull requests must pass all CI checks (linting, typechecking, tests, formatting, and build).
- **Explain the "Why":** Provide clear context explaining why the change is necessary, not just what was changed.
- **Clean Commits:** Do not commit generated build outputs (`dist/`, `.turbo/`, `*.tsbuildinfo`), `.env` secrets, or accidental lockfile drifts.
- **UI Screenshots:** Include before/after screenshots or recordings when modifying user-facing interfaces.

## Adding Packages or Applications

When adding a new service, app, or shared library, follow the checklist detailed in [docs/architecture.md#adding-a-new-app-or-package](docs/architecture.md#adding-a-new-app-or-package).
