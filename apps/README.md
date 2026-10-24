# Applications (`apps/`)

This directory contains standalone, deployable applications such as web frontends, backend APIs, and background workers.

| Workspace Package  | Description          | Notes                                                  |
| ------------------ | -------------------- | ------------------------------------------------------ |
| `@ecopark-hub/web` | Frontend application | Framework-neutral skeleton (ready for Next.js / React) |
| `@ecopark-hub/api` | Backend API service  | Framework-neutral skeleton (ready for NestJS / Node)   |

## Implementation Notes

The existing applications are minimal TypeScript skeletons intended to validate workspace orchestration, typechecking, and build pipelines. When implementing full application frameworks (e.g., Next.js, NestJS):

1. Replace or extend the code inside `src/`.
2. Preserve package boundary scripts: `build`, `dev`, `lint`, and `typecheck`.
3. Retain internal workspace dependencies via `workspace:*` targeting `@ecopark-hub/eslint-config` and `@ecopark-hub/typescript-config`.
4. Ensure apps do not export shared logic for other apps to consume; place reusable utilities into `packages/`.

For complete architectural details, refer to [docs/architecture.md](../docs/architecture.md).
