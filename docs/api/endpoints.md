# Ecopark Hub REST API

The API is served under the `/api` global prefix. Interactive documentation is
available at `/api/docs` in development/test; the OpenAPI document is available
at `/api/docs-json` in development/test. Swagger is disabled in production.

## Response contract

Successful responses use:

```json
{ "data": {}, "meta": {} }
```

`meta.pagination` is present for paginated collection endpoints. Errors use:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": { "issues": [] }
  }
}
```

The exception filter maps Zod, Nest HTTP, application, and Prisma errors to
this contract. Clients should branch on `error.code`, not localized message
text.

The canonical error catalog, login/session 401 boundary, retry semantics, UI
presentation rules, and change checklist are maintained in
[error-contract.md](error-contract.md). Every new endpoint or feature must
follow that governance document.

## Authentication and authorization

Login returns a short-lived access token and a refresh token. Protected routes
require `Authorization: Bearer <accessToken>`. The access token is valid only
while its database session exists, is not revoked, is not expired, and the user
is active and not deleted.

| Area            | Endpoint                                          | Auth | Allowed roles                                          |
| :-------------- | :------------------------------------------------ | :--: | :----------------------------------------------------- |
| Auth            | `POST /auth/login`                                |  No  | Public                                                 |
| Auth            | `POST /auth/refresh`                              |  No  | Public                                                 |
| Auth            | `POST /auth/logout`                               | Yes  | Any active session                                     |
| Auth            | `GET /auth/me`                                    | Yes  | Any active session                                     |
| Businesses      | `GET /businesses`                                 | Yes  | `admin`, `data_entry`, `officer`, `viewer`             |
| Businesses      | `GET /businesses/:id`                             | Yes  | `admin`, `data_entry`, `officer`, `viewer`, `business` |
| Businesses      | `GET /businesses/:id/overview`                    | Yes  | `admin`, `officer`, `viewer`                           |
| Businesses      | `POST /businesses`                                | Yes  | `admin`, `data_entry`                                  |
| Businesses      | `PATCH /businesses/:id`                           | Yes  | `admin`, `data_entry`                                  |
| Businesses      | `DELETE /businesses/:id`                          | Yes  | `admin`                                                |
| Businesses      | `POST /businesses/:id/invitation`                 | Yes  | `admin`                                                |
| Reports         | `GET /reports/setup`                              | Yes  | `business`, `admin`, `data_entry`, `officer`           |
| Reports         | `POST /reports/drafts`                            | Yes  | `business`, `admin`, `data_entry`, `officer`           |
| Reports         | `GET /reports/:reportId`                          | Yes  | `admin`, `data_entry`, `officer`, `viewer`, `business` |
| Reports         | `GET /reports/review-queue`                       | Yes  | `admin`, `officer`                                     |
| Reports         | `GET /reports/history`                            | Yes  | `admin`, `data_entry`, `officer`, `business`           |
| Reports         | `GET /businesses/:businessId/report-history`      | Yes  | `admin`, `officer`, `viewer`                           |
| Reports         | `PATCH /reports/:reportId/steps/:stepKey`         | Yes  | `business`, `admin`, `data_entry`, `officer`           |
| Reports         | `POST /reports/:reportId/steps/:stepKey/complete` | Yes  | `business`, `admin`, `data_entry`, `officer`           |
| Reports         | `POST /reports/:reportId/submit`                  | Yes  | `business`, `admin`, `data_entry`, `officer`           |
| Reports         | `POST /reports/:reportId/review`                  | Yes  | `admin`, `officer`                                     |
| Reports         | `POST /reports/:reportId/reopen`                  | Yes  | `admin`                                                |
| Report periods  | `GET /report-periods`                             | Yes  | `admin`, `officer`, `data_entry`, `viewer`             |
| Report periods  | `GET /report-periods/stats`                       | Yes  | `admin`, `officer`, `data_entry`, `viewer`             |
| Report periods  | `GET /report-periods/cycle-types`                 | Yes  | `admin`, `officer`, `data_entry`, `viewer`             |
| Report periods  | `GET /report-periods/:periodId`                   | Yes  | `admin`, `officer`, `data_entry`, `viewer`             |
| Report periods  | `POST /report-periods`                            | Yes  | `admin`                                                |
| Report periods  | `POST /report-periods/generate`                   | Yes  | `admin`                                                |
| Report periods  | `PATCH /report-periods/:periodId`                 | Yes  | `admin`                                                |
| Report periods  | `POST /report-periods/:periodId/archive`          | Yes  | `admin`                                                |
| Report periods  | `POST /report-periods/:periodId/unarchive`        | Yes  | `admin`                                                |
| Report periods  | `DELETE /report-periods/:periodId`                | Yes  | `admin`                                                |
| Users           | `GET /users`                                      | Yes  | `admin`                                                |
| Users           | `POST /users`                                     | Yes  | `admin`                                                |
| Users           | `PATCH /users/:id`                                | Yes  | `admin`                                                |
| Users           | `POST /users/:id/invitation`                      | Yes  | `admin`                                                |
| Users           | `PATCH /users/:id/enable`                         | Yes  | `admin`                                                |
| Users           | `PATCH /users/:id/disable`                        | Yes  | `admin`                                                |
| Profile         | `GET /profile`                                    | Yes  | Any active session                                     |
| Profile         | `PATCH /profile`                                  | Yes  | `admin`, `officer`, `data_entry`, `business`           |
| Profile         | `POST /profile/change-password`                   | Yes  | `admin`, `officer`, `data_entry`, `business`           |
| Business portal | `GET /portal/business`                            | Yes  | `business`                                             |
| Business portal | `PUT /portal/business/onboarding`                 | Yes  | `business`                                             |
| Health          | `GET /health`                                     |  No  | Public liveness                                        |
| Health          | `GET /health/ready`                               |  No  | Public readiness                                       |

Officer zone scoping is intentionally not applied yet. Officers can read all
zones until Product defines and approves the scoped policy.

`GET /reports/:reportId` and the report-history list endpoint have no period restriction, so closed and archived
periods stay readable. A `business` reads only reports of its own active
business; any other report returns `NOT_FOUND`/404.

`PATCH /users/:id` edits `fullName`, nullable `phone`, and the non-admin roles
`officer`, `viewer`, or `data_entry`. Email is the login identifier and is
read-only. The generic edit flow cannot promote a user to `admin`, change an
existing admin's role, or disable an admin; adding an admin uses the existing
invitation flow.

`PATCH /users/:id/enable` restores a disabled user. A previously activated user
returns to `active`; a user who never activated returns to `invited` and receives
a fresh activation link. Existing sessions are not restored.

`PATCH /businesses/:id` updates mutable business profile fields. `taxCode` and
`zoneId` are immutable in this flow. `data_entry` may edit only businesses that
have not been invited; `admin` may edit any non-deleted business.

`POST /businesses/:id/invitation` accepts an optional `{ "email": "..." }`
(trimmed, lowercased). The email is saved on the business and on its account,
which is created if missing, before the activation mail is sent; omit it to use
the current business email. Several businesses may share one email, because
business accounts sign in by tax code. Without any email the request returns
`VALIDATION_ERROR`/400 on `email`; an email for an already activated account
returns `CONFLICT`/409.

`DELETE /businesses/:id` is a soft delete. It is allowed only for an uninvited
business with no linked reports; linked accounts or reports return a conflict.

`PATCH /reports/:reportId/steps/:stepKey` saves a step draft with an `If-Match`
version header. It validates deep-partial form data, stores the JSON payload in
`draft_data` without writing normalized tables, increments `version`, and returns
the updated `ReportDetail`. It is allowed only when the report is editable (`draft`,
`rejected`) and preceding steps permit editing.

`POST /reports/:reportId/steps/:stepKey/complete` validates full step data, persists
it atomically into the normalized tables, clears `draft_data`, marks the step as
`completed`, increments the report `version`, and records audit. It also supports
editing an already completed step. The response is the updated `ReportDetail`.

`POST /reports/:reportId/submit` requires `{ "confirmation": true }` and an
`If-Match` version header. It revalidates all six completed steps, stores the
business and period snapshots, changes the report to `under_review`, and
records history and audit atomically. The response is the full `ReportDetail`.

`POST /reports/:reportId/reopen` requires an admin, `{ "reason": "..." }`, and
an `If-Match` version header. It changes only an approved report back to `draft`,
increments its version, and records the reason in status history and audit data
atomically. The response is the same report's full `ReportDetail`.

`POST /reports/:reportId/review` requires an admin, officer, or data-entry actor
and `{ "decision": "approved" | "rejected", "comment?": "..." }`. The report
must be `under_review`; rejection requires a non-empty comment. See
[report-review-decision.md](report-review-decision.md) for the role matrix,
concurrency behavior, and error contract.

`GET /reports/review-queue` returns paginated `under_review` reports visible to
the current reviewer. It uses the same data-entry self-submission exclusion as
the review mutation. See
[report-review-queue-contract.md](report-review-queue-contract.md) for query,
response, and dashboard-preview behavior.

`GET /report-periods/cycle-types` returns `{ id, code, name, monthCount }` for
every cycle type, using public codes (`monthly`, `bimonthly`, `quarterly`,
`every_4_months`, `biannual`, `annual`, `supplementary`), ordered by
`monthCount` with `NULL` last. It exists because seeded ids differ between
environments, so admin business forms load their cycle options from it instead
of hard-coding ids. `GET /report-periods/stats` is registered before
`GET /report-periods/:periodId`.

Report periods have a default `submissionDeadline` of the end of `endDate`
(Asia/Ho_Chi_Minh, stored as `23:59:59.999+07:00`); an override must satisfy
`submissionDeadlineDate >= endDate`. Only `admin` mutates periods and every
mutation writes its audit record in the same transaction.

`POST /report-periods/generate` creates the periods of one year for 1-6
recurring cycle types in one transaction, writing in batches. With
`skipExisting: true` (default) conflicting periods are reported as
`skip_existing` with a `skipReason` (`date_range`, `start_date`, `name`) and the
rest are created; if a concurrent change fails the transaction, the whole
request is retried once and then returns `PERIOD_OVERLAP`. With
`skipExisting: false` any conflict returns `PERIOD_OVERLAP` and nothing is
created. `dryRun: true` returns the `planned` list without writing. The response
is `201` when at least one period was created, otherwise `200` (dry run, or
everything skipped).

`PATCH /report-periods/:periodId` changes `name`, `startDate`, `endDate`, or
`submissionDeadlineDate`; the cycle type is immutable. Changing the dates
requires a period with no reports (`PERIOD_IN_USE`). Archived periods cannot be
edited (`PERIOD_ARCHIVED`). `POST /report-periods/:periodId/archive` sets
`archivedAt`/`archivedById` (optional `reason`, max 500) and returns `200`;
archiving an archived period returns `PERIOD_ARCHIVED`. `POST
/report-periods/:periodId/unarchive` re-runs the overlap rule
(`PERIOD_OVERLAP`) and returns `PERIOD_STATUS_INVALID` for a period that is not
archived. `DELETE /report-periods/:periodId` is a hard delete returning `204`,
allowed only when the period has no reports; otherwise `PERIOD_IN_USE` with
`details.reportCount`.

A business uses one recurring cycle type per calendar year (Asia/Ho_Chi_Minh).
Once it has any non-supplementary report in a period starting in the current
year, `PATCH /businesses/:id` and `PUT /portal/business/onboarding` reject a
change of `reportCycleTypeId` with `CYCLE_LOCKED_FOR_YEAR`/409
(`details: { year, changeAllowedFrom }`). Business responses expose the
computed `reportCycleLockedYear` (`number | null`) so clients can disable the
select. `supplementary` cannot be assigned to a business.

`GET /reports/setup` returns supplementary periods for every active business,
regardless of its cycle type.

`GET /businesses` supports lifecycle groups and detailed statuses for `status`:

- Groups: `uninvited`, `pending` (`invited` + `expired`), `activated`
  (`active` + `onboarded`), `disabled`.
- Detailed statuses: `invited`, `expired`, `active`, `onboarded`.

`stats` uses the same `search`/`zoneId` scope as the list, excluding `status`, and
returns `{ total, uninvited, pending, activated, disabled }`. These groups
partition the base set: `total = uninvited + pending + activated + disabled`.

`POST /businesses` rejects an active duplicate `taxCode` case-insensitively with
`TAX_CODE_TAKEN`/409. `taxCode` and `zoneId` remain immutable after creation.

## Pagination

`GET /businesses`, `GET /users`, `GET /report-periods`, `GET /reports/history`, and `GET /reports/review-queue` use offset pagination:

```text
?page=1&limit=20
```

Defaults are `page=1`, `limit=20`; `limit` is capped at 100. The response
contains `meta.pagination` with `page`, `limit`, `total`, and `totalPages`.
Filtering and counting are performed by the repository query layer. See
[pagination.md](pagination.md) for the complete contract.

See [report-history-contract.md](report-history-contract.md) for creator scope,
filters, response, and authorization details.

## Endpoint implementation rules

- Controllers own HTTP concerns, input validation, role decorators, and
  response envelopes.
- Services own business rules and never import Prisma.
- Repositories own Prisma queries, pagination, and transaction boundaries.
- Mappers convert persistence records to public response shapes.
- Cross-module imports use each module's `index.ts`; deep imports are not
  allowed.
- Mutations requiring audit use the transaction contract in
  [transactions-and-audit.md](transactions-and-audit.md).

## Adding an endpoint

1. Define the route and role policy in the feature controller.
2. Define a Zod schema at the controller boundary and keep Swagger DTOs aligned.
3. Add service behavior without importing infrastructure persistence classes.
4. Add repository queries/transactions and mapper output types.
5. Add unit, authorization, validation, and PostgreSQL integration coverage.
6. Update this inventory and the feature documentation.
