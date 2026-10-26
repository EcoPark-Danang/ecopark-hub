# `@ecopark-hub/prettier-config`

Shared Prettier configuration for JavaScript, TypeScript, CSS, JSON, YAML, and Markdown files across the monorepo. Includes automatic import sorting via `@trivago/prettier-plugin-sort-imports`.

## Usage

Reference the shared config in any app or package `package.json`:

- **Root / General Packages:**
  ```json
  {
    "prettier": "@ecopark-hub/prettier-config/base"
  }
  ```
- **Node.js / NestJS API Applications (`apps/api`):**
  ```json
  {
    "prettier": "@ecopark-hub/prettier-config/node"
  }
  ```
- **Next.js / React Frontend Applications (`apps/web`):**
  ```json
  {
    "prettier": "@ecopark-hub/prettier-config/next"
  }
  ```

## Commands

```bash
# Check formatting across the repo
pnpm format

# Auto-fix all formatting issues
pnpm format:fix
```

Always run the formatter before submitting a pull request or in CI.
