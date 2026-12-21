# Industrial Zones (Khu công nghiệp) CRUD API Contract

Status: Ready for FE/BE review (all decisions applied, see 9)
Date: 2026-12-18
Scope: Admin management of the industrial zone list (`/quan-tri/khu-cong-nghiep`)

This document is the shared implementation contract for managing industrial
zones. FE and BE implement against it.

Out of scope: assigning officers to zones, limiting officers to their assigned
zones, and report statistics per zone.

## 1. Context and current state

| Layer    | State today                                                                                                                                                                                               |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database | `industrial_zones` exists: `code` (unique), `name`, `address`, `note`, `isActive`, `deletedAt`. No schema change is needed. Seven zones ship in the data migration `20261217090000_industrial_zone_rows`. |
| Links    | `businesses.zone_id` is `ON DELETE RESTRICT`; `officer_zone_assignments.zone_id` is `ON DELETE CASCADE`. Neither fires on a soft delete.                                                                  |
| API      | No zone endpoint. Zones appear only as `{ id, name }` inside business and report responses.                                                                                                               |
| Web      | `/quan-tri/khu-cong-nghiep` is a placeholder. The business form and filter read the hard-coded `INDUSTRIAL_ZONES` in `apps/web/src/config/zones.ts`.                                                      |

### Gaps this contract resolves

1. **The web and the database disagree.** The web hard-codes four zones with ids
   1–4, but zone ids differ between databases, so a user can pick one zone and
   save another without an error. `CNC` is not in the database at all. The web
   must read zones from this API.
2. **`POST /businesses` does not check the zone.** An unknown `zoneId` surfaces
   as a generic `CONFLICT`/409 from the foreign key, and an inactive or deleted
   zone is accepted. See 5.

## 2. Domain rules

### 2.1 Fields

| Field      | Create   | Update | Rules                                                                                           |
| ---------- | -------- | ------ | ----------------------------------------------------------------------------------------------- |
| `code`     | Required | No     | Trimmed, uppercased, then `^[A-Z0-9](?:[A-Z0-9-]{0,28}[A-Z0-9])$` (2–30 characters). Immutable. |
| `name`     | Required | Yes    | Trimmed, 2–300 characters. Not required to be unique.                                           |
| `address`  | Optional | Yes    | Trimmed, max 300 characters. `null` or an empty string is stored as `null`.                     |
| `note`     | Optional | Yes    | Trimmed, max 1000 characters. `null` or an empty string is stored as `null`.                    |
| `isActive` | Optional | Yes    | Boolean, default `true`.                                                                        |

### 2.2 Inactive and deleted

| State    | Stored as          | In this API     | New businesses | Existing businesses and reports |
| -------- | ------------------ | --------------- | -------------- | ------------------------------- |
| Active   | `isActive = true`  | Returned        | Allowed        | Unchanged                       |
| Inactive | `isActive = false` | Returned        | Rejected (5)   | Unchanged                       |
| Deleted  | `deletedAt` set    | `NOT_FOUND`/404 | Rejected (5)   | None exist (2.3)                |

Deactivating is always allowed, even when the zone has businesses. It is the
way to retire a zone that is in use.

### 2.3 Integrity rules

| Rule                                                             | Error                   |
| ---------------------------------------------------------------- | ----------------------- |
| `code` is unique, **including deleted zones** (DB constraint).   | `ZONE_CODE_TAKEN` / 409 |
| A zone with at least one non-deleted business cannot be deleted. | `ZONE_IN_USE` / 409     |

A deleted zone keeps its code reserved, and this version has no restore
endpoint. The delete confirmation must say so.

## 3. API boundary

| Method   | Endpoint                        | Purpose                        | Allowed roles                              |
| -------- | ------------------------------- | ------------------------------ | ------------------------------------------ |
| `GET`    | `/api/industrial-zones`         | Paginated, filterable list.    | `admin`, `officer`, `data_entry`, `viewer` |
| `GET`    | `/api/industrial-zones/:zoneId` | One zone.                      | `admin`, `officer`, `data_entry`, `viewer` |
| `POST`   | `/api/industrial-zones`         | Create a zone.                 | `admin`                                    |
| `PATCH`  | `/api/industrial-zones/:zoneId` | Edit, activate, or deactivate. | `admin`                                    |
| `DELETE` | `/api/industrial-zones/:zoneId` | Soft delete a zone not in use. | `admin`                                    |

Non-admin internal roles need read access for the business form and filters.
`business` users do not call these endpoints.

Every endpoint can return `UNAUTHORIZED`/401 and `FORBIDDEN`/403. A malformed
`:zoneId` returns `NOT_FOUND`/404, the same as report periods. The web exposes
the same paths through its BFF (`app/api/industrial-zones/...`).

### 3.1 Shared response shape

```ts
type IndustrialZone = {
  id: number;
  code: string;
  name: string;
  address: string | null;
  note: string | null;
  isActive: boolean;
  businessCount: number; // non-deleted businesses
  permissions: {
    canEdit: boolean; // admin
    canDelete: boolean; // admin && businessCount === 0
  };
  createdAt: string; // ISO date-time
  updatedAt: string; // ISO date-time
};
```

`permissions` is for display only; the server still enforces every rule.

### 3.2 `GET /api/industrial-zones`

Offset pagination per [pagination.md](pagination.md).

| Query      | Type              | Default    | Notes                                                                                                     |
| ---------- | ----------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| `page`     | integer           | `1`        |                                                                                                           |
| `limit`    | integer           | `20`       | Max 100                                                                                                   |
| `search`   | string            | none       | Case-insensitive `contains` on `code`, `name`, `address`; trimmed, max 100                                |
| `isActive` | `true` \| `false` | none (all) | Any other value is a `VALIDATION_ERROR`. Do not use `z.coerce.boolean()`: it turns `"false"` into `true`. |

Sort: `code ASC`. The code is unique, so paging is stable.

```json
{
  "data": [
    {
      "id": 1,
      "code": "HK",
      "name": "Khu công nghiệp Hòa Khánh",
      "address": "Quận Liên Chiểu, Đà Nẵng",
      "note": null,
      "isActive": true,
      "businessCount": 42,
      "permissions": { "canEdit": true, "canDelete": false },
      "createdAt": "2026-10-25T09:35:28.000Z",
      "updatedAt": "2026-10-25T09:35:28.000Z"
    }
  ],
  "meta": {
    "pagination": {
      "type": "offset",
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

Select boxes use the same endpoint:

- Business create form: `?isActive=true&limit=100`.
- Business list filter: `?limit=100`, so businesses in inactive zones can still
  be found.

### 3.3 `GET /api/industrial-zones/:zoneId`

Returns `{ "data": IndustrialZone }`, or `NOT_FOUND`/404 when the zone does not
exist or is deleted.

### 3.4 `POST /api/industrial-zones`

```json
{
  "code": "HC",
  "name": "Khu công nghiệp Hòa Cầm",
  "address": "Quận Cẩm Lệ, Đà Nẵng"
}
```

Returns `201` with `{ "data": IndustrialZone }`.

| Error                    | When                                                |
| ------------------------ | --------------------------------------------------- |
| `VALIDATION_ERROR` / 400 | A field breaks 2.1, or the body has an unknown key. |
| `ZONE_CODE_TAKEN` / 409  | The code belongs to another zone, deleted or not.   |

```json
{
  "error": {
    "code": "ZONE_CODE_TAKEN",
    "message": "Mã khu công nghiệp này đã được sử dụng.",
    "details": { "takenByDeleted": false }
  }
}
```

`takenByDeleted: true` tells FE that the admin will not find the conflicting
zone in the list.

### 3.5 `PATCH /api/industrial-zones/:zoneId`

```json
{ "name": "KCN Hòa Cầm", "isActive": false }
```

Returns `200` with `{ "data": IndustrialZone }`. Omitted fields do not change;
`address` and `note` accept `null` to clear them. A request that changes no
value returns `200` without a database write or audit record.

| Error                    | When                                                                         |
| ------------------------ | ---------------------------------------------------------------------------- |
| `VALIDATION_ERROR` / 400 | Empty body, a field breaks 2.1, or an unknown key. `code` counts as unknown. |
| `NOT_FOUND` / 404        | The zone does not exist or is deleted.                                       |

### 3.6 `DELETE /api/industrial-zones/:zoneId`

Sets `deletedAt` and returns `204` with no body.

| Error               | When                                                         |
| ------------------- | ------------------------------------------------------------ |
| `NOT_FOUND` / 404   | The zone does not exist or is already deleted.               |
| `ZONE_IN_USE` / 409 | The zone has businesses. `details: { "businessCount": 42 }`. |

Existing `officer_zone_assignments` rows stay. Any future code that reads them
must ignore deleted zones.

## 4. Error codes

New codes for `packages/api-contract/src/error-catalog.ts` and
[error-contract.md](error-contract.md). The generic `CONFLICT` is not enough:
FE must attach one error to the `code` field and offer deactivation for the
other.

| Code              | HTTP | Retryable | Message                                                | Required UI behavior                  |
| ----------------- | ---- | --------- | ------------------------------------------------------ | ------------------------------------- |
| `ZONE_CODE_TAKEN` | 409  | No        | `Mã khu công nghiệp này đã được sử dụng.`              | Show on the `code` field.             |
| `ZONE_IN_USE`     | 409  | No        | `Khu công nghiệp đang có doanh nghiệp, không thể xóa.` | Offer to deactivate the zone instead. |

A Prisma `P2002` on `industrial_zones_code_key` maps to `ZONE_CODE_TAKEN`. Use
`isUniqueViolationOn` from `@shared/prisma/prisma-errors.js`.

## 5. Change to `POST /businesses`

The zone must exist, be active, and not be deleted. Otherwise the API returns
`VALIDATION_ERROR`/400:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ.",
    "details": {
      "issues": [
        { "path": "zoneId", "message": "Zone does not exist or is inactive" }
      ]
    }
  }
}
```

`PATCH /businesses/:id` is unaffected because `zoneId` is immutable there.

## 6. Shared contract package

Add `packages/api-contract/src/industrial-zones.ts`, export it from `index.ts`,
and use it in the API, BFF, client, and mocks. Request and response objects use
`z.strictObject`.

| Schema                              | Type                          |
| ----------------------------------- | ----------------------------- |
| `industrialZoneSchema`              | `IndustrialZone`              |
| `industrialZoneListQuerySchema`     | `IndustrialZoneListQuery`     |
| `createIndustrialZoneRequestSchema` | `CreateIndustrialZoneRequest` |
| `updateIndustrialZoneRequestSchema` | `UpdateIndustrialZoneRequest` |

The API module is `apps/api/src/modules/industrial-zones/`, laid out like
`report-periods`.

## 7. Transactions and audit

Per [transactions-and-audit.md](transactions-and-audit.md), each mutation and
its audit record share one repository transaction. `entityType` is
`industrial_zone`.

| Operation | Repository method     | Audit `action`            | `metadata`                                  |
| --------- | --------------------- | ------------------------- | ------------------------------------------- |
| Create    | `createWithAudit`     | `industrial_zone.created` | Created values                              |
| Update    | `updateWithAudit`     | `industrial_zone.updated` | `{ before, after }` for changed fields only |
| Delete    | `softDeleteWithAudit` | `industrial_zone.deleted` | Full deleted values                         |

**Delete racing with business creation.** A soft delete does not trigger the
foreign key, so both transactions must lock the zone row first:

- Delete: `SELECT ... FOR UPDATE` on the zone, then count its non-deleted
  businesses, then set `deletedAt`.
- Business create: `SELECT ... FOR SHARE` on the zone, then check `isActive` and
  `deletedAt`, then insert the business.

Whichever runs second sees the other's committed result.

## 8. Related changes

- **Web:** build the admin page, replace `INDUSTRIAL_ZONES` in
  `CreateBusinessForm` and `BusinessFilters` with API data, then delete
  `config/zones.ts`. Add MSW handlers that match this contract.
- **Docs:** add the endpoints to [endpoints.md](endpoints.md) and `deleted_at` to
  `industrial_zones` in the [data dictionary](../database/data-dictionary.md)
  when the API ships.

Order: contract package and error codes, API module with the `POST /businesses`
check, then web.

## 9. Decisions

Decided 2026-12-18:

| #   | Question                                                       | Decision                                                                                                                 | Sections |
| --- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------- |
| 1   | Can an admin change `code` after creation?                     | No. A deleted zone's code cannot be reused either. A mistyped, unused zone is deleted and created again with a new code. | 2.1, 3.5 |
| 2   | Can a zone with businesses be deactivated?                     | Yes. Only new businesses are blocked; existing businesses and reports are unchanged.                                     | 2.2, 5   |
| 3   | Are zones missing from the migration, such as `CNC`, in scope? | If needed, an admin creates them through `POST /api/industrial-zones`. No other migration or seed adds zones.            | 3.4      |

## 10. Test plan

- **Contract package:** code normalization and limits; empty patch and `code` in
  a patch rejected; `isActive=false` parses to `false`; `limit=101` rejected.
- **API unit and HTTP:** role matrix per endpoint; list filters, sort, and
  pagination (first, middle, last, empty page); `businessCount` ignores deleted
  businesses; `permissions` per role; malformed id returns 404; each error in 3
  with its `details`.
- **PostgreSQL integration:** each mutation writes exactly one audit record and
  rolls back when the audit fails; a no-change patch writes none; concurrent
  creates with one code give one `201` and one `ZONE_CODE_TAKEN`; delete racing
  with business creation never leaves a business in a deleted zone.
- **`POST /businesses`:** unknown, inactive, and deleted zones each return
  `VALIDATION_ERROR` on `zoneId`.
