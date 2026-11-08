# `@ecopark-hub/api`

NestJS ESM API for Ecopark Hub, organized as a pragmatic modular monolith.

## Local commands

```bash
pnpm turbo run dev --filter=@ecopark-hub/api
pnpm turbo run test --filter=@ecopark-hub/api
pnpm --filter @ecopark-hub/api lint
pnpm turbo run typecheck --filter=@ecopark-hub/api
pnpm turbo run build --filter=@ecopark-hub/api
pnpm --filter @ecopark-hub/api start:prod
```

## Docker development

From the repository root, run the disposable PostgreSQL/API development stack:

```bash
pnpm docker:dev
```

This starts PostgreSQL, applies existing migrations through the explicit
Compose migration profile, and runs the API from the Dockerfile `development`
target with source bind mounts and `tsc-watch` hot reload. Stop the stack with:

```bash
pnpm docker:dev:down
```

The API is available at `http://localhost:3000` by default. If that port is in
use, choose another host port without changing the container port:

```bash
API_PORT=3002 pnpm docker:dev
```

This Compose file is for local development/integration testing only. It does
not represent the future Railway/Render staging topology. The deployment image
uses the Dockerfile `runtime` target and receives migrations/secrets from a
provider-specific workflow that has not been selected yet.

> Use Turbo for `dev`, `test`, `typecheck`, and `build` so workspace
> dependencies such as `@ecopark-hub/api-contract` are built first and the
> Prisma client is generated before the task runs. Direct package scripts
> bypass that graph and fail after `pnpm clean`.

`dev` uses `tsc-watch` and runs `tsc-alias` after each successful compile so
path aliases resolve at runtime.

## Structure

- `src/modules/<feature>` — feature modules with a public `index.ts`.
- `src/shared` — envelopes, errors, filters, interceptors, pagination.
- `src/infrastructure` — adapters such as Prisma.
- `src/config` — environment schema.
- `src/generated/prisma` — generated Prisma client, never edited manually.

See [API architecture](../../docs/api/architecture.md) and the
[module template](../../docs/api/module-template.md).

## Endpoints

- `GET /api/health` — liveness, returns `{ "data": { "status": "ok" } }`.
- `GET /api/health/ready` — readiness, checks the database.
- `/api/docs` — Swagger UI in development/test; disabled in production.
- `/api/docs-json` — generated OpenAPI JSON in development/test; disabled in production.

API versioning policy is documented in
[docs/api/versioning.md](../../docs/api/versioning.md). The current contract
remains unversioned under `/api`; the first independently consumed production
contract should use `/api/v1`.

## Imports

Use the workspace aliases:

```ts
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { HealthModule } from '@modules/health/index.js';
import { envelope } from '@shared/dto/api-response.js';
```

Do not bypass the aliases with deep relative paths across folders.

## Pagination

All paginated endpoints must follow the mandatory
[pagination contract](../../docs/api/pagination.md).
