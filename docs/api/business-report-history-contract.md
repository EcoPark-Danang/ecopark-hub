# Business-Scoped Report History API Contract

Status: Contract for FE/BE implementation

Date: 2026-12-01

This document defines the report-history list for the internal Business 360
workspace. It is separate from the creator-scoped `GET /api/reports/history`
used by “Báo cáo tôi lập”.

## Endpoint and scope

```http
GET /api/businesses/:businessId/report-history?page=1&limit=20&status=approved&search=2026
Authorization: Bearer <access-token>
```

The `businessId` is a positive path parameter. The endpoint returns reports
where `Report.businessId` matches the selected, non-deleted business and
includes reports created by all report creators.

Only `admin`, `officer`, and `viewer` may access this internal endpoint. A
business portal token must not call it.

## Query parameters

| Parameter | Type    | Required | Description                                                                                    |
| --------- | ------- | -------- | ---------------------------------------------------------------------------------------------- |
| `page`    | integer | No       | Page number, default `1`, minimum `1`.                                                         |
| `limit`   | integer | No       | Page size, default `20`, maximum `100`.                                                        |
| `status`  | enum    | No       | `draft`, `under_review`, `approved`, `rejected`, or `overdue`.                                 |
| `search`  | string  | No       | Trimmed search text matching the existing report-history identifier and period display fields. |

Unexpected query keys are rejected. Numeric query values may arrive as strings
and are normalized to numbers by the shared schema.

## Response

Successful responses use the standard envelope and offset pagination:

```json
{
  "data": {
    "items": [
      {
        "id": 12,
        "business": { "id": 101, "name": "Công ty A" },
        "period": { "id": 5, "name": "Quý IV/2026" },
        "submissionNumber": 2,
        "createdBy": { "id": 62, "fullName": "Trần Minh Quân" },
        "submittedAt": "2026-11-08T16:40:00.000Z",
        "status": "under_review",
        "review": null,
        "newCommentCount": 0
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
  },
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

The response reuses the existing report-history item, counts, and pagination
shapes. `createdBy`, `review`, and `submittedAt` remain nullable according to
the existing report-history contract.

## Filtering and ordering

- `meta.pagination.total` reflects the active `status` and `search` filters.
- Tab counts ignore the active `status` filter but preserve the fixed business
  scope and the `search` filter.
- Results are ordered by most recent report update, then report ID descending.
- Closed and archived reporting periods remain readable.
- `newCommentCount` is structurally present and nonnegative. Until a
  comment/read-state source exists, it is always `0`; it must not be inferred
  from `reviewNote`.

## Creator and audit semantics

`createdBy` is resolved from the `created` audit event, not from
`submittedById`. It may be `null` when the original actor was removed.
Reports without a safe creation audit event are excluded because their creator
scope cannot be established safely.

`submissionNumber` is derived from transitions into `under_review`, with a
minimum display value of `1` for an unsent draft.

## Errors

- `400 VALIDATION_ERROR`: `businessId` or query values are invalid.
- `401 UNAUTHORIZED`: no valid authenticated session.
- `403 FORBIDDEN`: the authenticated role cannot read internal Business 360
  history.
- `404 NOT_FOUND`: the business is missing, soft-deleted, or inaccessible.

The endpoint must not disclose report existence when the business context is
not readable.

## Boundary with related endpoints

- `GET /api/reports/history` remains creator-scoped and powers “Báo cáo tôi
  lập”. It may accept a business filter, but it must not become global
  business history.
- `GET /api/reports/review-queue` remains a workflow queue for reports under
  review. It excludes drafts, approved reports, rejected reports, and other
  historical records, so it is not a substitute for this endpoint.
- This contract does not add report mutations, review decisions, comments,
  read-state behavior, or per-report detail fields.
