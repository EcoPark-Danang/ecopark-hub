# `@ecopark-hub/api-contract`

Canonical API error contract for Ecopark Hub.

This package owns the error code catalog, HTTP status semantics, safe default
messages, retry metadata and error envelope schemas shared by the NestJS API,
Next.js BFF, browser client and MSW handlers.

The package is compiled before apps start. Run `pnpm --filter
@ecopark-hub/api-contract build` when working on the package directly; the root
`pnpm dev` and `pnpm build` pipelines build it automatically through Turborepo.

## Ownership boundary

The package contains only framework-independent TypeScript and Zod schemas. It
does not know about NestJS exceptions, Next.js routes, React components,
cookies, logging or database errors.

- API maps domain/framework exceptions to this contract.
- BFF preserves safe upstream errors and creates transport errors.
- Browser client parses this envelope and owns refresh behavior.
- Web presentation maps codes to UI copy by context.
- Mocks must reproduce the same code, status, details and retry headers.

Do not add local error-code unions, status maps or generic error messages in an
app or feature. Extend this package first, then update every boundary and its
tests. Read `docs/api/error-contract.md` before changing error handling.

## Exports

- `ErrorCode` and `errorCodeSchema`: the only accepted error identifiers.
- `ERROR_CATALOG`: canonical status, retryability and safe default message.
- `ErrorEnvelope`: `{ error: { code, message, details? } }` response shape.
- `ErrorIssue`: structured validation issue with `path` and `message`.
- `errorEnvelopeSchema`: runtime validation for untrusted responses.
- `ErrorDetails`: structured retry/timeout metadata plus forward-compatible
  safe detail fields.

## Canonical matrix

| Code                    | Status | Retryable | Meaning                                             |
| ----------------------- | -----: | :-------: | --------------------------------------------------- |
| `VALIDATION_ERROR`      |    400 |    No     | Input is invalid; use `details.issues[]`.           |
| `UNAUTHORIZED`          |    401 |    No     | Session/token is invalid or expired.                |
| `INVALID_CREDENTIALS`   |    401 |    No     | Login credentials are invalid; login endpoint only. |
| `FORBIDDEN`             |    403 |    No     | Authenticated caller lacks permission.              |
| `ACCOUNT_LOCKED`        |    423 |    Yes    | Account is temporarily locked.                      |
| `RATE_LIMITED`          |    429 |    Yes    | Request limit exceeded.                             |
| `NETWORK_ERROR`         |    503 |    Yes    | Request could not reach a server.                   |
| `SERVICE_UNAVAILABLE`   |    503 |    Yes    | Upstream is temporarily unavailable.                |
| `TIMEOUT`               |    504 |    Yes    | Request exceeded its timeout.                       |
| `INVALID_RESPONSE`      |    502 |    Yes    | Upstream response is malformed.                     |
| `INTERNAL_SERVER_ERROR` |    500 |    No     | Safe fallback for an unhandled failure.             |

Additional domain codes are defined in `ERROR_CATALOG`; they must retain their
canonical status and may not be repurposed for a different meaning.

## Usage examples

API/BFF code imports the catalog and envelope types rather than repeating
string literals:

```ts
import { ERROR_CATALOG, type ErrorCode } from '@ecopark-hub/api-contract';

const code: ErrorCode = 'RATE_LIMITED';
const definition = ERROR_CATALOG[code];
// definition.status === 429
```

Untrusted JSON is parsed at the boundary:

```ts
import { errorEnvelopeSchema } from '@ecopark-hub/api-contract';

const parsed = errorEnvelopeSchema.safeParse(payload);
```

UI code must use the web presentation mapper. It must not display
`error.message` directly because API messages are not the UI policy.

## Adding a code

Only add a code when an existing code cannot express the endpoint behavior.
Update the catalog, governance document, API serializer and Swagger coverage,
BFF/client parsing, presentation mapper, mocks and at least one UI/E2E test in
the same change.
