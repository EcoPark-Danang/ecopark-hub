# Report History List API Contract

Status: Contract for FE/BE implementation
Date: 2026-11-26

This document defines the report-history list used by the business and internal
report-creation workspaces. The shared TypeScript/Zod definitions live in
`@ecopark-hub/api-contract`; the API runtime is implemented in the reports
module.

## Scope

This phase defines only:

```http
GET /api/reports/history
```

The per-report detail/history endpoint is intentionally deferred until the
detail UI is agreed.

## Creator scope

The endpoint returns reports created by the authenticated actor:

- A `business` sees reports created by that business actor.
- A `data_entry` or `officer` sees reports created by that actor, across the
  businesses they can operate on.
- A report remains in the creator's list even if another internal actor later
  submits it.

The creator is the actor recorded by the `created` audit event. `submittedBy`
is deliberately not used as the list ownership rule in this phase. New report
creation always records that audit event. If an audit event exists but its actor
has since been removed, the item may return `createdBy: null`; reports without
a matching creation event are not included because their creator scope cannot
be established safely.

## Common response and pagination

The endpoint requires a bearer token and uses offset pagination:

```text
page=1&limit=20
```

`page` must be at least `1`; `limit` must be between `1` and `100`. Successful
responses use the standard envelope:

```json
{
  "data": {},
  "meta": {
    "pagination": {
      "type": "offset",
      "page": 1,
      "limit": 20,
      "total": 18,
      "totalPages": 1
    }
  }
}
```

When `status` is supplied, `meta.pagination.total` reflects the active status
filter. Tab counts ignore `status` but preserve the creator scope and other
filters.

## Query parameters

| Parameter        | Type             | Required | Description                                                                                                        |
| ---------------- | ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `page`           | integer          | No       | Page number, default `1`.                                                                                          |
| `limit`          | integer          | No       | Page size, default `20`, maximum `100`.                                                                            |
| `status`         | enum             | No       | `draft`, `under_review`, `approved`, `rejected`, or `overdue`.                                                     |
| `search`         | string           | No       | Trimmed search text for report code or period display text.                                                        |
| `hasNewComments` | boolean          | No       | `true` selects reports with a non-zero count; `false` selects reports with zero count.                             |
| `businessId`     | positive integer | No       | Optional internal filter within the current creator scope. A business token supplying it receives `403 FORBIDDEN`. |

## Response data

```json
{
  "items": [
    {
      "id": 12,
      "reportCode": "BC-2026-Q4-0012",
      "business": { "id": 14, "name": "Công ty TNHH Bao bì Thuận Phát" },
      "period": { "id": 5, "name": "Quý IV/2026" },
      "submissionNumber": 2,
      "createdBy": { "id": 62, "fullName": "Trần Minh Quân" },
      "submittedAt": "2026-11-08T16:40:00.000Z",
      "status": "under_review",
      "review": null,
      "newCommentCount": 2
    }
  ],
  "counts": {
    "all": 18,
    "draft": 1,
    "under_review": 1,
    "approved": 14,
    "rejected": 1,
    "overdue": 1
  }
}
```

`createdBy` is the UI's “Người lập”. It may be null when the creation audit
event's actor cannot be resolved. `submittedAt` may be null for a draft. Review
conclusion data remains nullable for an under-review report.

## UI guidance

The business UI keeps the approved design: own business context, status tabs,
search, comments indicator, and actions such as `Xem` and `Tiếp tục lập`.

The internal creator UI reuses the same table foundation and adds the business
context/filter. It is still scoped to “Báo cáo tôi lập”; it does not become a
global review queue.

## Data-source boundaries

- `createdBy` is resolved from the `created` audit event, not from
  `submittedById`.
- `submissionNumber` is derived by counting transitions into `under_review`,
  with a minimum display value of `1` for an unsent draft.
- `reportCode` must have a deterministic server-side derivation or a dedicated
  domain field before runtime implementation is merged.
- The current schema has no comment/read-state model. `newCommentCount` must
  come from a future comment/read source or explicitly remain `0`; it must not
  be inferred from `reviewNote`.

Until the comment/read-state model exists, `newCommentCount` is always `0` and
`hasNewComments=true` returns an empty result. The list is ordered by most
recent report update, then report id descending.
