# Business Overview API Contract

This document defines the internal Business 360 overview resource. It is
separate from `Business Detail`, which remains the lightweight read model used
by report Step 1.

## Endpoint

```http
GET /api/businesses/:id/overview
Authorization: Bearer <access-token>
```

The response uses the standard envelope:

```json
{ "data": { "...": "..." } }
```

## Authorization

| Role       | Access                                   |
| ---------- | ---------------------------------------- |
| `admin`    | Any non-deleted business                 |
| `officer`  | Any non-deleted business                 |
| `viewer`   | Any non-deleted business                 |
| `business` | Not allowed to use the internal 360 view |

Missing, soft-deleted, and inaccessible business records use the same `404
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
    "reportCycleLockedYear": null,
    "account": {
      "status": "onboarded",
      "invitedAt": "2026-11-01T10:00:00.000Z",
      "onboardedAt": "2026-11-02T10:00:00.000Z"
    },
    "createdAt": "2026-10-01T10:00:00.000Z",
    "updatedAt": "2026-11-02T10:00:00.000Z"
  }
}
```

`email`, `phone`, `address`, and `reportCycleTypeId` may be `null`. `account`
is `null` when the business has no linked portal account. When present,
`account.status` is one of:

```text
uninvited | invited | expired | active | onboarded | disabled
```

`invitedAt` and `onboardedAt` may be `null`. `createdAt` and `updatedAt` are
business timestamps. All timestamps are ISO 8601 date-time strings with an
explicit offset. Raw password, invitation-token, and account-token data are
never part of this response.

`reportCycleLockedYear` uses the same computed cycle-lock semantics as the
existing Business list and mutation responses.

## Errors

- `400 VALIDATION_ERROR`: `id` is not a positive integer.
- `401 UNAUTHORIZED`: no valid authenticated session.
- `403 FORBIDDEN`: authenticated role is not allowed to read the internal 360
  overview.
- `404 NOT_FOUND`: business is missing, soft-deleted, or inaccessible.

## Ownership boundary

This endpoint is read-only. It does not update the Business record, create a
report, or return report history. Business mutations continue to use the
existing `PATCH /api/businesses/:id` contract and authorization rules.
