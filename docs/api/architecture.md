# API Internal Architecture

**Status:** Confirmed on 2026-10-26

The API is a pragmatic modular monolith. Modules are feature-oriented, expose a
narrow public API, and can be extracted into services later without rewriting
their internals.

The API is a REST API served under the `/api` global prefix. Swagger UI and the
OpenAPI document are available at `/api/docs` and `/api/docs-json` in
development/test and are disabled in production. The endpoint and role
inventory lives in [endpoints.md](endpoints.md). The production versioning
policy is documented in [versioning.md](versioning.md).

## Folder layout

```text
apps/api/src/
├── main.ts
├── app.ts
├── app.module.ts
├── config/
├── generated/prisma/
├── infrastructure/
│   └── prisma/
├── modules/
└── shared/
```

- `modules/` contains business and application features.
- `shared/` contains cross-cutting primitives and must not depend on modules,
  Prisma, or config.
- `infrastructure/` contains adapters such as Prisma.
- `config/` contains bootstrap environment configuration.
- `generated/` contains generated Prisma code and is never edited manually.

## Module contract

```text
modules/<feature>/
├── dto/
├── <feature>.controller.ts
├── <feature>.service.ts
├── <feature>.repository.ts
├── <feature>.mapper.ts
├── <feature>.module.ts
├── <feature>.controller.spec.ts
├── <feature>.service.spec.ts
└── index.ts
```

Rules:

1. `index.ts` exports only the module, public services, and public DTO/types.
2. Cross-module imports use `@modules/<feature>/index.js` only. Deep imports are
   forbidden.
3. Controllers validate input, call services, and return response DTOs.
4. Services contain business logic and never import `PrismaService`.
5. Repositories own Prisma queries and transactions.
6. Mappers convert Prisma models to response DTOs.
7. Unit tests live next to the code; e2e tests live in `apps/api/test/`.
8. Mutations and their audit records share one repository-owned transaction;
   follow [transactions-and-audit.md](transactions-and-audit.md).

## Runtime layers

```text
HTTP request
    ↓
controller + Zod boundary + role decorators
    ↓
service (business rules and use-case orchestration)
    ↓
repository (Prisma queries, pagination, transactions)
    ↓
PostgreSQL
```

Cross-cutting concerns are wired separately:

- `shared/auth`: JWT verification, active-session verification contract, and
  role guard primitives;
- `shared/filters`: one error normalization boundary;
- `infrastructure/prisma`: Prisma client and database adapters;
- `infrastructure/logger`: structured logger, request correlation, redaction,
  and environment-specific output;
- `infrastructure/audit`: audit persistence adapter;
- `infrastructure/mail`: explicit in-memory/Resend adapter, durable outbox,
  retry, idempotency, and delivery observability; see
  [email-delivery.md](email-delivery.md);
- mail templates are rendered by `MailTemplateService`; feature services must
  not assemble HTML email bodies inline;
- `config`: environment parsing and production secret requirements.

Controllers must not contain persistence queries. Services must not know
Prisma models or transaction clients. Repositories must not contain HTTP
status handling or response envelopes. This separation keeps a feature
replaceable and reduces coupling before a future service extraction.

## Report module

The report aggregate stays inside one module with section subfolders:

```text
modules/reports/
├── reports.controller.ts
├── reports.service.ts
├── reports.repository.ts
├── reports.module.ts
├── dto/
├── sections/
│   ├── production-info/
│   ├── wastewater/
│   ├── solid-waste/
│   ├── air-emissions/
│   └── report-files/
└── index.ts
```

Sections are not independent Nest modules. They share the report transaction
boundary and are wired by `ReportsModule`.

## Boundary matrix

| From \ To      | app | modules (public) | shared | infrastructure | config | generated |
| :------------- | :-: | :--------------: | :----: | :------------: | :----: | :-------: |
| app            |  –  |       yes        |  yes   |      yes       |  yes   |    no     |
| modules        | no  |       yes        |  yes   |      yes       |   no   |    no     |
| shared         | no  |        no        |  yes   |       no       |   no   |    no     |
| infrastructure | no  |        no        |  yes   |      yes       |  yes   |    yes    |
| config         | no  |        no        |   no   |       no       |  yes   |    no     |
| generated      | no  |        no        |   no   |       no       |   no   |    yes    |

The rules are enforced by `eslint-plugin-boundaries`. A deliberate cross-module
deep import must fail lint.

## HTTP foundation

- Success: `{ data, meta? }`.
- Error: `{ error: { code, message, details? } }`.
- Validation: Zod schemas are parsed at the controller boundary. Zod errors
  are normalized by `AllExceptionsFilter` into `VALIDATION_ERROR`.
- Pagination: see [pagination.md](pagination.md).
- Transactions and audit: see [transactions-and-audit.md](transactions-and-audit.md).

The response interceptor preserves explicitly enveloped responses and adds the
standard envelope for plain controller returns. Do not return raw persistence
records from a controller; use a mapper or an explicit response DTO.

## Authentication lifecycle

1. `POST /auth/login` validates credentials and creates a database session.
2. The access JWT contains `sub` and `sid`; `sid` identifies the database
   session.
3. `JwtAuthGuard` verifies the JWT and then verifies the session, expiry,
   revocation, user status, and deletion state in PostgreSQL.
4. The guard attaches the current principal to `request.user`, including both
   `sub` (HTTP/JWT convention) and `id` (internal convention).
5. `RolesGuard` evaluates controller/method role metadata.
6. `POST /auth/logout`, refresh rotation, password reset, and user disable
   revoke relevant sessions.

Never treat a valid JWT signature as sufficient authorization. A revoked or
disabled database session must fail with `401`.

## Pagination and query ownership

Collection endpoints validate pagination at the HTTP boundary and pass typed
query values to services. Services create typed query intent; repositories turn
that intent into `where`, `skip`, `take`, `count`, and relation predicates.
This keeps relation/token lifecycle semantics out of services while preserving
a persistence-free service boundary.
Do not load an unbounded collection into a service merely to slice it in
memory. See [pagination.md](pagination.md) and the endpoint inventory for the
current REST contract.

## Mutation and audit ownership

Repositories own `$transaction` for mutations that require audit records. The
domain write and audit write must commit or roll back together. External mail
provider calls stay outside business transactions and use the durable email
outbox. See [transactions-and-audit.md](transactions-and-audit.md) and
[email-delivery.md](email-delivery.md).

## Testing layers

- Unit tests validate services, mappers, guards, filters, and contract helpers.
- HTTP E2E tests validate route registration, Swagger, liveness, and standard
  error behavior.
- PostgreSQL integration tests validate session lifecycle, seed/readiness,
  relation filters, pagination, transaction rollback, and protected endpoint
  flows.
- Root `pnpm check` validates workspace lint, typecheck, and formatting;
  package build/test gates must also pass before handoff.

## Imports and build

Use these aliases:

```ts
import { environmentSchema } from '@config/environment.schema.js';
import { PrismaClient } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { HealthModule } from '@modules/health/index.js';
import { envelope } from '@shared/dto/api-response.js';
```

Nest CLI does not rewrite TypeScript path aliases. `build` and `dev` run
`tsc-alias` after compilation. Do not remove that step.

## Adding a module

Follow [module-template.md](module-template.md).
