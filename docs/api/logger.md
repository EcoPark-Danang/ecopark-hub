# API Logger

The API uses a self-host-friendly logger built with `nestjs-pino`, `pino-http`,
and `pino-pretty`.

## Output modes

- Development: one-line human-readable output with colors.
- Test: one-line JSON without colors.
- Production: one-line JSON suitable for a self-hosted log collector.

```env
LOGGER_LEVEL=info
LOGGER_SERVICE_NAME=ecopark-hub-api
LOGGER_SERVICE_VERSION=development
# LOGGER_PRETTY=true
OBSERVABILITY_PROVIDER=none
```

`OBSERVABILITY_PROVIDER` is reserved for a future self-hosted telemetry
provider. It is currently restricted to `none` and does not send network
telemetry.

## Request correlation

Every HTTP request receives an `x-request-id` response header. A valid incoming
request ID is preserved; otherwise the API generates a UUID. The same ID is
used by request context and Pino request logs.

`pino-http` is the single owner of HTTP access logs. Each request emits one
completion/error record containing method, route, status, duration, service,
environment, and safe actor context when available.

## Privacy

The logger redacts authorization headers, cookies, passwords, access/refresh
tokens, invitation/reset tokens, API keys, secrets, database URLs, email values,
and idempotency keys. Request and response bodies are not logged by default.

Unexpected errors and operational dependency failures are logged locally as
structured records. The logger never initializes an external provider by
default.

## Verification

```bash
pnpm --filter @ecopark-hub/api test:unit
pnpm --filter @ecopark-hub/api test:e2e
```
