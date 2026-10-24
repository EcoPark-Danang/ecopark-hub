# `@ecopark-hub/eslint-config`

Shared ESLint 10 flat configuration presets for the monorepo.

## Available Presets

| Export   | Purpose & Included Rules                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------- |
| `./base` | Core TypeScript linting, Prettier conflict suppression, and Turborepo environment variable validation |

## Installation & Consumption

Add the package to the consumer workspace:

```bash
pnpm --filter @ecopark-hub/<target-package> add -D @ecopark-hub/eslint-config
```

Then create an `eslint.config.js` file in that workspace:

```js
import { config } from '@ecopark-hub/eslint-config/base';

export default config;
```

> **Design Principle:** Shared ESLint plugins (such as `typescript-eslint` and `eslint-plugin-turbo`) are bundled as dependencies within `@ecopark-hub/eslint-config`. Individual applications and packages should not duplicate these plugin dependencies in their own `package.json`, keeping dependency hashes uniform across the workspace.
