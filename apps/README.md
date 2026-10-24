# Applications (`apps/`)

This directory contains standalone, deployable applications such as web frontends, backend APIs, and background workers.

| Workspace Package  | Description          | Notes                                                  |
| ------------------ | -------------------- | ------------------------------------------------------ |
| `@ecopark-hub/web` | Frontend application | Framework-neutral skeleton (ready for Next.js / React) |
| `@ecopark-hub/api` | Backend API service  | NestJS ESM skeleton with liveness and Swagger          |

## Implementation Notes

`@ecopark-hub/web` remains a framework-neutral TypeScript skeleton. `@ecopark-hub/api` now uses a CLI-generated NestJS ESM baseline. When extending an application:

1. Extend the code inside the owning app's `src/`.
2. Preserve package boundary scripts: `build`, `dev`, `lint`, and `typecheck`.
3. Retain internal workspace dependencies via `workspace:*` targeting `@ecopark-hub/eslint-config` and `@ecopark-hub/typescript-config`.
4. Ensure apps do not export shared logic for other apps to consume; place reusable utilities into `packages/`.

The API baseline exposes `GET /api/health` and Swagger at `/api/docs`.

For complete architectural details, refer to [docs/architecture.md](../docs/architecture.md).
