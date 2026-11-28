# Report Review Queue API Contract

Status: Contract for FE/BE implementation
Date: 2026-11-26

This endpoint discovers reports that are ready for a review decision. It is
separate from creator-scoped report history.

## Endpoint

```http
GET /api/reports/review-queue
Authorization: Bearer <accessToken>
```

The server always filters to `status=under_review`; clients cannot request
another report status through this endpoint.

## Query parameters

| Parameter       | Type             | Required | Description                                                             |
| --------------- | ---------------- | -------- | ----------------------------------------------------------------------- |
| `page`          | integer          | No       | Page number, default `1`.                                               |
| `limit`         | integer          | No       | Page size, default `20`, maximum `100`. Dashboard previews may use `5`. |
| `search`        | string           | No       | Trimmed search text for report id, business name, or period name.       |
| `businessId`    | positive integer | No       | Internal business filter.                                               |
| `submittedFrom` | ISO datetime     | No       | Inclusive submitted-at lower bound.                                     |
| `submittedTo`   | ISO datetime     | No       | Inclusive submitted-at upper bound.                                     |

Results are sorted by `submittedAt DESC, id DESC`.

## Response

```json
{
  "data": {
    "items": [
      {
        "id": 12,
        "business": {
          "id": 14,
          "name": "Công ty TNHH Bao bì Thuận Phát",
          "zone": {
            "id": 2,
            "name": "KCN Hòa Khánh"
          }
        },
        "period": {
          "id": 5,
          "name": "Quý IV/2026"
        },
        "createdBy": null,
        "submittedBy": {
          "id": 62,
          "fullName": "Trần Minh Quân"
        },
        "submittedAt": "2026-11-08T16:40:00.000Z",
        "status": "under_review",
        "version": 7
      }
    ]
  },
  "meta": {
    "pagination": {
      "type": "offset",
      "page": 1,
      "limit": 20,
      "total": 8,
      "totalPages": 1
    }
  }
}
```

The queue response is intentionally lightweight. It does not contain report
sections, review notes, or status-history events. The UI uses the returned id to
navigate to the report detail route and then calls `GET /api/reports/:reportId`.

## Authorization

| Role                 | Scope                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------ |
| `admin`              | All reports under review for non-deleted businesses.                                       |
| `officer`            | All reports under review until officer zone assignment is implemented.                     |
| `data_entry`         | Reports under review where `submittedById` is non-null and differs from the current actor. |
| `business`, `viewer` | `403 FORBIDDEN`.                                                                           |

The data-entry predicate matches `POST /api/reports/:reportId/review`: a
data-entry actor cannot review their own submission. Creator identity does not
control review-queue visibility.

## Consumers

- Review page: `GET /api/reports/review-queue?page=1&limit=20`.
- Dashboard preview: `GET /api/reports/review-queue?page=1&limit=5`.
- `meta.pagination.total` supplies the total number of reports the actor can
  review; the dashboard can show the count and a short preview using the same
  endpoint.
