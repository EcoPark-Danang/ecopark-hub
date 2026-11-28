# Business Detail API Contract

This document defines the read-only business detail resource used by report
Step 1 and other business-detail consumers.

## Endpoint

```http
GET /api/businesses/:id
Authorization: Bearer <access-token>
```

The response uses the standard envelope:

```json
{ "data": { "...": "..." } }
```

## Authorization

| Role         | Access                                                       |
| ------------ | ------------------------------------------------------------ |
| `admin`      | Any non-deleted business                                     |
| `data_entry` | Any non-deleted business allowed by the existing read policy |
| `officer`    | Any non-deleted business                                     |
| `viewer`     | Any non-deleted business                                     |
| `business`   | Only the business linked to the authenticated user           |

Missing, soft-deleted, and foreign business records use the same `404
NOT_FOUND` boundary. The API must not disclose whether a foreign ID exists.

## Success response

```json
{
  "data": {
    "id": 101,
    "name": "Công ty A",
    "taxCode": "0101234567",
    "email": "contact@example.com",
    "phone": "0900000000",
    "address": "KCN Hòa Khánh, Đà Nẵng",
    "zone": { "id": 1, "name": "KCN Hòa Khánh" },
    "operatingStatus": "active",
    "isFdi": false,
    "reportCycleTypeId": 1,
    "reportCycleLockedYear": null
  }
}
```

`email`, `phone`, `address`, and `reportCycleTypeId` may be `null`. `zone` is
required for an active business. `reportCycleLockedYear` uses the same
computed cycle-lock semantics as existing business list and mutation
responses.

## Errors

- `400 VALIDATION_ERROR`: `id` is not a positive integer.
- `401 UNAUTHORIZED`: no valid authenticated session.
- `403 FORBIDDEN`: authenticated role is not allowed to read business detail.
- `404 NOT_FOUND`: business is missing, soft-deleted, or not owned by the
  requesting `business` user.

## Ownership boundary

This endpoint is read-only. It does not update the `Business` record and does
not create or update a report. Report Step 1 uses the response to display
`businessName`, `taxCode`, `industrialPark` (`zone.name`), and `address` as
read-only master data.
