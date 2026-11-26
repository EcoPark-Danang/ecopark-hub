# Error Contract Governance

This document is a repository-level rule for every engineer and coding agent
working on Ecopark Hub. Read it before adding or changing API, BFF, client,
mock, form, query, mutation, or session error handling.

The canonical contract is implemented by `@ecopark-hub/api-contract`. This
document explains how the package is used; it is not permission to create a
second local error catalog.

## Mandatory rules

1. Use an error code from `@ecopark-hub/api-contract`. Do not invent string
   literals in an app, feature, route, mock, or component.
2. Branch on `error.code` first. HTTP status is a transport signal and is only
   a guarded fallback when the code is absent or unknown.
3. `POST /auth/login` is the only endpoint where
   `INVALID_CREDENTIALS`/401 means wrong login information.
4. A 401 from a protected endpoint, `/auth/me`, refresh, or another session
   boundary means `UNAUTHORIZED`; it must never show the login credential
   message.
5. Validation uses `VALIDATION_ERROR`/400 and `details.issues[]` with field
   paths. Components must map field issues rather than parse message text.
6. `ACCOUNT_LOCKED` is 423. `RATE_LIMITED` is 429 and carries retry metadata
   plus `Retry-After` when the server knows the duration.
7. Network failure, timeout, unavailable upstream, invalid upstream response,
   and unknown server failure use their distinct canonical codes.
8. Do not return or display passwords, tokens, hashes, stack traces, raw
   database/provider errors, or framework exception text.
9. UI must call the centralized web presentation mapper. Components must not
   render `ApiError.message` directly and must not duplicate generic fallback
   messages.
10. MSW handlers and fixtures must match the live API envelope, code, status,
    details, and retry headers.

## Canonical decision table

| Situation                           | Code                    | HTTP status | Required UI behavior                                                                   |
| ----------------------------------- | ----------------------- | ----------: | -------------------------------------------------------------------------------------- |
| Login information is wrong          | `INVALID_CREDENTIALS`   |         401 | Show `Email hoặc mật khẩu không đúng.` only in login context.                          |
| Session/token is invalid or expired | `UNAUTHORIZED`          |         401 | Refresh once where allowed, otherwise request login; never show credential copy.       |
| Validation failed                   | `VALIDATION_ERROR`      |         400 | Map `details.issues[]` to fields; use generic fallback only for unbound issues.        |
| Account is locked                   | `ACCOUNT_LOCKED`        |         423 | Show retry duration from structured metadata.                                          |
| Too many requests                   | `RATE_LIMITED`          |         429 | Show retry duration and respect `Retry-After`.                                         |
| Browser/BFF cannot connect          | `NETWORK_ERROR`         |  503 at BFF | Show connection guidance and retry action.                                             |
| Upstream is unavailable             | `SERVICE_UNAVAILABLE`   |         503 | Show temporary-system message and retry action.                                        |
| Request exceeded timeout            | `TIMEOUT`               |         504 | Show slow-response message and retry action.                                           |
| Upstream response is malformed      | `INVALID_RESPONSE`      |         502 | Show safe system-data message; log diagnostic context server-side.                     |
| Unhandled server failure            | `INTERNAL_SERVER_ERROR` |         500 | Show generic incident message; never leak exception text.                              |
| Period overlaps an existing period  | `PERIOD_OVERLAP`        |         409 | Show `Kỳ báo cáo bị trùng với kỳ đã có.` and list `details.conflicts`.                 |
| Period already has reports          | `PERIOD_IN_USE`         |         409 | Show `Kỳ báo cáo đã có báo cáo, không thể thay đổi.`; offer archive instead of delete. |
| Period is archived                  | `PERIOD_ARCHIVED`       |         409 | Show `Kỳ báo cáo đã được lưu trữ.`; offer unarchive.                                   |
| Period status forbids the action    | `PERIOD_STATUS_INVALID` |         409 | Show `Trạng thái kỳ báo cáo không cho phép thao tác này.`                              |
| Business cycle is locked this year  | `CYCLE_LOCKED_FOR_YEAR` |         409 | Show `Chu kỳ báo cáo năm nay đã cố định.`; use `details.changeAllowedFrom`.            |

The current system uses 400 for validation. Do not introduce 422 in an
individual endpoint. If the product later adopts 422, update the shared
catalog, this table, API filter tests, BFF/client tests, mocks, and UI tests in
one change.

## Adding a new error

Before coding, the owner must:

1. Explain why an existing code is insufficient and identify the endpoint and
   user context.
2. Add the code, status, retry semantics, safe default message, and details
   schema to `@ecopark-hub/api-contract`.
3. Add API serializer/filter coverage and update Swagger/API documentation.
4. Add BFF/client parsing coverage and a presentation-mapper test.
5. Add mock parity coverage and at least one UI or E2E assertion.
6. Update this governance document if the decision table or boundary rules
   change.

No feature is complete if it only adds a new backend message or only changes a
single UI component.

## Review checklist for engineers and agents

- [ ] Did I read this document and the `@ecopark-hub/api-contract` README?
- [ ] Does the change use an existing canonical code?
- [ ] Is the code/status pair valid for the endpoint context?
- [ ] Does a 401 remain distinguishable between login and session boundaries?
- [ ] Are field errors structured instead of parsed from localized text?
- [ ] Are retry/timeout/network behaviors explicit?
- [ ] Are secrets and internal exception details excluded?
- [ ] Did I update API, BFF/client, UI, mock, and tests together?
- [ ] Did I preserve unrelated worktree changes?
