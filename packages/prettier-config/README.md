# `@ecopark-hub/prettier-config`

Shared Prettier configuration for JavaScript, TypeScript, CSS, JSON, YAML, and Markdown files across the monorepo. Includes automatic import sorting via `@trivago/prettier-plugin-sort-imports`.

## Usage

Reference the shared config in any app or package `package.json`:

```json
{
  "prettier": "@ecopark-hub/prettier-config/base"
}
```

The root `package.json` already uses this configuration. No per-package `.prettierrc` file is required unless a workspace has a documented exception.

## Commands

```bash
# Check formatting across the repo
pnpm format

# Auto-fix all formatting issues
pnpm format:fix
```

Always run the formatter before submitting a pull request or in CI.
