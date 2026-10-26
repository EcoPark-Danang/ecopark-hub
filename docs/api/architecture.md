# API Internal Architecture

**Status:** Confirmed on 2026-10-26

The API is a pragmatic modular monolith. Modules are feature-oriented, expose a
narrow public API, and can be extracted into services later without rewriting
their internals.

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
- Validation: `StandardSchemaValidationPipe` with Zod schemas.
- Pagination: see [pagination.md](pagination.md).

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
