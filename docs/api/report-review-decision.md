# Report review decision API

This backend-only contract supports the reviewer decision after a report is
submitted. Reviewer discovery is defined separately in
[report-review-queue-contract.md](report-review-queue-contract.md). There is
no web implementation in this change; FE can call the stable detail mutation
independently.

## Endpoint

```http
POST /api/reports/:reportId/review
Authorization: Bearer <accessToken>
If-Match: "7"
Content-Type: application/json
```

Request body:

```json
{ "decision": "approved" }
```

or:

```json
{
  "decision": "rejected",
  "comment": "Please correct the production figures."
}
```

`decision` is `approved` or `rejected`. `comment` is optional for approval and
required, non-empty after trimming, for rejection. It is limited to 1000
characters. Unknown body properties are rejected.

The success response is the normal `{ "data": ReportDetail }` envelope and
uses HTTP 201. `ReportDetail` includes `reviewedById`, `reviewedAt`, and
`reviewNote`; approval without a comment returns `reviewNote: null`.

## Authorization

| Role                 | Rule                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `admin`              | May review every non-deleted business report.                                                                                                |
| `officer`            | May review every non-deleted business report until officer assignment is implemented.                                                        |
| `data_entry`         | May review another actor's submitted report, but not their own. Legacy reports with `submittedById = null` are not reviewable by data-entry. |
| `business`, `viewer` | Forbidden.                                                                                                                                   |

The current report status must be `under_review`. A successful decision changes
it to `approved` or `rejected`, increments `version`, stores the reviewer and
review time, and writes status history and audit atomically. A later submission
from `draft` or `rejected` clears the current review metadata while preserving
history and audit records.

## Errors

- `400 VALIDATION_ERROR`: malformed body or rejected without a comment.
- `403 FORBIDDEN`: role or data-entry ownership rule fails.
- `404 NOT_FOUND`: report does not exist.
- `409 REPORT_STATUS_INVALID`: report is not `under_review`.
- `412 REPORT_EDIT_CONFLICT`: `If-Match` is stale; response details include
  `currentVersion`.
- `428 PRECONDITION_REQUIRED`: missing or unquoted `If-Match`.

No Prisma migration is required. This feature uses the existing report review
columns and status-history/audit tables.
