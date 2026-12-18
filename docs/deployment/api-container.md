# API Container Development Contract

This document describes the provider-neutral local container workflow for
`@ecopark-hub/api`. It is an integration/development harness, not a Railway,
Render, or production deployment configuration.

## Files and targets

- `Dockerfile` is built from the repository root.
- `development` target includes workspace development dependencies, mounts
  source through Compose, and runs the existing Turbo/`tsc-watch` workflow.
- `runtime` target contains compiled API output, production dependencies, mail
  templates, OpenSSL, and a non-root runtime user for later staging/provider
  deployment.
- `docker-compose.dev.yml` provides disposable PostgreSQL, the API development
  service, and a profile-gated migration service.

## Start and stop

The explicit developer wrapper runs PostgreSQL, applies migrations, then starts
the API watcher:

```bash
pnpm docker:dev
```

Stop services while keeping the disposable database volume:

```bash
pnpm docker:dev:down
```

The API is published on port `3000`; PostgreSQL is published on `5433` by
default. Override only host ports when needed:

```bash
API_PORT=3002 POSTGRES_PORT=5434 pnpm docker:dev
```

To remove the disposable database volume as well, run the destructive local
reset explicitly:

```bash
docker compose -f docker-compose.dev.yml down --volumes
```

## Explicit migration boundary

The API entrypoint never runs migrations or seeds. The `docker:dev` wrapper
executes this separate Compose profile before starting the API:

```bash
docker compose -f docker-compose.dev.yml --profile migrate run --rm migrate
```

This makes database mutation visible and prevents API restart behavior from
becoming a schema-management mechanism.

The `bimonthly` and `supplementary` report cycle rows ship as a data migration
(`20261127100000_report_cycle_types_bimonthly_supplementary_rows`), so an
existing database only needs `prisma migrate deploy`; no manual seed is
required for those cycle types. The industrial zones ship the same way
(`20261217090000_industrial_zone_rows`).

## Health checks

```bash
curl --fail http://localhost:3000/api/health
curl --fail http://localhost:3000/api/health/ready
```

`/api/health` is DB-free liveness. `/api/health/ready` verifies PostgreSQL and
should be called after the migration profile completes.

## Runtime configuration

Development defaults are intentionally disposable: in-memory mail transport,
local PostgreSQL credentials, development auth secrets, and `WEB_ORIGIN` for
the local web app. Do not reuse these values for staging or production.

Runtime/provider secrets are supplied outside the image. No `.env` file is
copied into the image and no secret is passed through Dockerfile `ARG`.

The API bootstrap validates production configuration before serving requests:

- `WEB_ORIGIN` must be explicitly set to the deployed web origin; the local
  `http://localhost:3001` fallback is not accepted in production.
- `LOGGER_PRETTY` must be unset or `false`; production logs remain one-line
  JSON.
- `TRUST_PROXY` is an integer hop count and defaults to `0`. Set it to `1`
  only when the API is behind one trusted reverse proxy, or use the value
  documented for the actual deployment topology. Do not use `true`.
- Swagger is available in development/test and is disabled in production.

## Later staging/provider boundary

Railway or Render should build the Dockerfile `runtime` target. Provider
deployment, managed PostgreSQL, migration job semantics, email transport,
domain/CORS values, proxy hop count, and observability require a separate
deployment plan.
