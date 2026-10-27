# Shared Packages (`packages/`)

This directory houses internal, reusable shared libraries, utilities, and tooling configurations consumed across applications. These packages are not published to external npm registries.

| Package                          | Role & Description                                                          |
| -------------------------------- | --------------------------------------------------------------------------- |
| `@ecopark-hub/typescript-config` | Shared TypeScript presets (`base.json`, `node.json`, `bundler.json`)        |
| `@ecopark-hub/eslint-config`     | Shared ESLint 10 flat configuration presets (`base.js`)                     |
| `@ecopark-hub/prettier-config`   | Shared Prettier code formatting configuration with automatic import sorting |
| `@ecopark-hub/vitest-config`     | Shared Vitest presets for Node.js (`node`) and web (`web`) workspaces       |

## Workspace Rules

- **Package Naming:** All packages follow the scoped naming convention `@ecopark-hub/<package-name>`.
- **Private:** Every package has `"private": true` in `package.json`.
- **Internal Dependencies:** Consume packages using the `workspace:*` protocol. Never use relative filesystem paths (`../../packages/foo/src`) across package boundaries.
- **Single Source of Truth:** Reusable business logic, models, and shared tooling belong here; avoid duplicating code inside individual `apps/*`.

To create a new shared library, follow the step-by-step checklist in [docs/architecture.md](../docs/architecture.md).
