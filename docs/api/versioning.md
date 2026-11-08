# API Versioning and Production Release Policy

## Current contract

The API currently uses the unversioned `/api` prefix:

```text
/api/auth/login
/api/businesses
/api/users
```

Runtime versioning is not enabled yet. Do not change the current prefix before
the first versioned release is planned, because the Next.js BFF, tests, health
checks, Swagger references, and operational tooling currently depend on it.

## First production API version

When the API becomes a public or independently consumed production contract,
the first explicit API version will be `/api/v1`:

```text
/api/v1/auth/login
/api/v1/businesses
/api/v1/users
```

Use URI versioning for the public API. It is visible in logs, easy to route at
an API gateway, straightforward to document in OpenAPI, and easy for external
consumers to debug. Do not introduce custom `Accept` media types or version
headers as the first versioning mechanism.

Operational endpoints such as liveness and readiness may remain unversioned:

```text
/api/health
/api/health/ready
```

They are deployment probes rather than business API contracts. This boundary
must remain explicit in release notes and deployment configuration.

## Breaking changes

The following changes require a new major API version:

- removing or renaming a route;
- changing an HTTP method or required parameter;
- changing the meaning or type of an existing field;
- removing a response field that clients may consume;
- changing authentication or authorization requirements;
- changing pagination, error envelope, or status semantics incompatibly.

The following are normally non-breaking within the same version when
documented and tested:

- adding an optional request field;
- adding a response field;
- adding a new route;
- adding an enum value when existing clients tolerate unknown values;
- adding an optional filter or pagination parameter.

The API error contract and pagination contract remain mandatory for every
version. A new version must not silently fork those contracts.

## Production release procedure

Before introducing `/api/v1`:

1. Freeze the v1 request, response, error, authorization, and pagination
   contracts.
2. Enable NestJS URI versioning in a dedicated implementation change; do not
   emulate versioning by string concatenation in controllers.
3. Update the Next.js BFF paths and all API E2E coverage in the same release or
   provide an explicit compatibility alias.
4. Publish the v1 OpenAPI document and update the endpoint inventory.
5. Update health checks, reverse-proxy routes, access-log dashboards, and
   deployment smoke tests.
6. Verify the release against a production-like environment before changing
   the production route.
7. Record the version, compatibility window, migration notes, and deprecation
   policy in the release notes.

## Migration from `/api` to `/api/v1`

If the API has only the current web BFF as a consumer, update the BFF and API
in one coordinated release. If external consumers exist, temporarily support
both paths:

```text
/api/...       compatibility path for the existing contract
/api/v1/...    first explicit versioned contract
```

The compatibility path must have an announced sunset date. During the migration
window:

- both paths must return equivalent documented behavior;
- logs and metrics must identify the API version;
- new integrations must use `/api/v1`;
- deprecation and sunset communication must be visible to consumers.

Do not remove `/api` until consumer usage is known, migration is complete, and
the sunset decision is approved by the product/operations owner.

## Swagger and versioning

Swagger is available in development/test and disabled in production by the
current security policy. When v1 is implemented, generate and document the v1
paths explicitly and publish the OpenAPI artifact through the approved internal
release process. Do not expose production Swagger merely to announce a new API
version.

## Decision summary

- **Now:** keep `/api`; do not enable runtime versioning yet.
- **First independently consumed production contract:** introduce `/api/v1`.
- **Strategy:** URI versioning.
- **Compatibility:** support `/api` temporarily only when existing consumers
  require a migration window.
- **Health probes:** keep `/api/health` and `/api/health/ready` operational and
  unversioned unless a later deployment decision requires otherwise.
