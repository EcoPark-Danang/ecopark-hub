# `@ecopark-hub/typescript-config`

Shared TypeScript compiler configurations (`tsconfig`) across all monorepo workspaces.

## Available Presets

| Export         | Target Environment                              | Key Options                                                                                                              |
| -------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `base.json`    | Shared baseline                                 | Strict typechecking, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `isolatedModules` |
| `node.json`    | Node.js backend services & CLI utilities        | Extends `base.json`, `module: NodeNext`, `moduleResolution: NodeNext`, Node types                                        |
| `bundler.json` | Modern bundler targets (Next.js, Vite, Webpack) | Extends `base.json`, `module: ESNext`, `moduleResolution: bundler`, `jsx: preserve`, DOM libs                            |

## Usage

Extend the appropriate preset in the consuming package's `tsconfig.json`:

```json
{
  "extends": "@ecopark-hub/typescript-config/node.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src"]
}
```

Add the workspace dependency:

```bash
pnpm --filter @ecopark-hub/<target-package> add -D @ecopark-hub/typescript-config
```
