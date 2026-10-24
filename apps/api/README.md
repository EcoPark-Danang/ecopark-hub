# `@ecopark-hub/api`

NestJS ESM API skeleton generated with the Nest CLI and reconciled with the
Ecopark Hub workspace.

## Local commands

```bash
pnpm --filter @ecopark-hub/api dev
pnpm --filter @ecopark-hub/api test
pnpm --filter @ecopark-hub/api lint
pnpm --filter @ecopark-hub/api typecheck
pnpm --filter @ecopark-hub/api build
```

## Endpoints

- `GET /api/health` — dependency-free liveness check.
- `/api/docs` — Swagger UI.
- `/api/docs-json` — generated OpenAPI JSON.

The API uses Zod through Nest's Standard Schema path. PostgreSQL, ORM,
authentication, Docker packaging, deployment, and domain modules are outside
this initial skeleton.
