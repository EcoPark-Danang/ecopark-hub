# Report Submission API Contract

Status: Draft for FE/BE implementation review
Date: 2026-11-16 (updated 2026-11-19: draft storage, step payloads, 6-step schema)
Scope: MVP report submission flow

This document is the shared implementation contract for the six-step report
submission flow. FE and BE should implement against this document.

## 1. Scope and decisions

There are two supported flows:

1. A `business` user creates a report for their own business and may select
   only open periods (its recurring period plus any open supplementary rounds).
2. An `admin`, `data_entry` or `officer` selects a business and may create a report for
   the current period or an earlier non-archived period.

The MVP uses six UI steps, in order. Users may return to an earlier step, but
cannot skip an incomplete step. Draft values are persisted per step until the
step is completed; after that the step is only saved through full validation
(see 4.4 and 4.5). Step 3's file upload UI remains visible but is disabled and
does not persist files in the MVP.

An approved report is immutable. Only an `admin` may reopen it, with a reason,
and the same report becomes editable again. There is no revision column and no
second report for the same `(businessId, periodId)` in the MVP.

The report-history read contract is defined separately in
[report-history-contract.md](report-history-contract.md). Runtime history
listing, comment unread tracking, and audit-event presentation are implemented
as follow-up work; status transitions and reopen actions must continue writing
history/audit records so those reads do not require changing the mutation
contract.

## 2. API boundary

The public contract is:

```text
GET    /api/reports/setup
POST   /api/reports/drafts
GET    /api/reports/:reportId
PATCH  /api/reports/:reportId/steps/:stepKey
POST   /api/reports/:reportId/steps/:stepKey/complete
POST   /api/reports/:reportId/submit
POST   /api/reports/:reportId/review
POST   /api/reports/:reportId/reopen
GET    /api/reports/history
```

| Method  | Endpoint                                         | Purpose                                                | Allowed roles                                |
| ------- | ------------------------------------------------ | ------------------------------------------------------ | -------------------------------------------- |
| `GET`   | `/api/reports/setup`                             | Load business and eligible period options for Step 0.  | `business`, `admin`, `data_entry`, `officer` |
| `POST`  | `/api/reports/drafts`                            | Create the unique draft or resume the existing report. | `business`, `admin`, `data_entry`, `officer` |
| `GET`   | `/api/reports/:reportId`                         | Read report values and server progress.                | See 4.3                                      |
| `PATCH` | `/api/reports/:reportId/steps/:stepKey`          | Partially save one editable step.                      | Authorized report actors                     |
| `POST`  | `/api/reports/:reportId/steps/:stepKey/complete` | Validate and complete one step.                        | Authorized report actors                     |
| `POST`  | `/api/reports/:reportId/submit`                  | Aggregate-validate and submit the report.              | Authorized report actors                     |
| `POST`  | `/api/reports/:reportId/review`                  | Approve or reject an under-review report.              | `admin`, `officer`                           |
| `POST`  | `/api/reports/:reportId/reopen`                  | Reopen an approved report with a reason.               | `admin`                                      |

For the web app, the same paths are exposed by the BFF. The BFF forwards to
the API service using `API_INTERNAL_URL`, request ID, and the authenticated
user context. The browser must not call the internal API URL directly.

## 3. Common conventions

### Authentication and authorization

Every endpoint requires an authenticated session. Authorization is checked on
the server for the selected business, period, report status, and role; FE
permissions are only presentation behavior.

| Role         | Allowed scope                                                |
| ------------ | ------------------------------------------------------------ |
| `business`   | Own business; open periods only                              |
| `data_entry` | Any business in MVP; current or earlier non-archived period  |
| `officer`    | Any business in MVP; current or earlier non-archived period  |
| `admin`      | Any business; current or earlier non-archived period; reopen |

The period limits above apply to setup and mutations. Reading a report is not
limited by period (see 4.3).

### Response envelope

Success responses use the existing envelope:

```json
{ "data": {}, "meta": {} }
```

`meta` is optional. Error responses use the shared API error contract:

```json
{
  "error": {
    "code": "REPORT_EDIT_CONFLICT",
    "message": "The report was changed by another user.",
    "details": {
      "issues": []
    }
  }
}
```

FE must not branch on human-readable messages. It branches on `code` and
`details.issues[].path` for field errors. The request ID is transported through the existing
`x-request-id` response header and server logs, not as a required error-body
field.

### Concurrency

Report responses include an integer `version`. Mutating requests must send:

```http
If-Match: "<version>"
```

The API rejects a stale version with HTTP `412` and code
`REPORT_EDIT_CONFLICT`. FE should refetch the report, show a warning, and let
the user decide whether to reload their form values.

### Step keys and statuses

```ts
type ReportStepKey =
  | 'general-production'
  | 'environment-eco-industrial'
  | 'wastewater-reuse'
  | 'solid-waste'
  | 'byproduct-exchange'
  | 'emissions';

type ReportStepStatus = 'draft' | 'completed';
type ReportStatus =
  'draft' | 'under_review' | 'approved' | 'rejected' | 'overdue';
```

The public API uses the same step keys as the current FE. The six keys map to
UI steps 1 through 6 in this order:

| UI step key                  | API `stepKey`                |
| ---------------------------- | ---------------------------- |
| `general-production`         | `general-production`         |
| `environment-eco-industrial` | `environment-eco-industrial` |
| `wastewater-reuse`           | `wastewater-reuse`           |
| `solid-waste`                | `solid-waste`                |
| `byproduct-exchange`         | `byproduct-exchange`         |
| `emissions`                  | `emissions`                  |

The server is the source of truth for progress and completion. The database
may use safe internal enum names, but public responses and `:stepKey` paths
use these FE-compatible values.

Progress is persisted as six rows per report in `report_step_progress`. The API
returns the persisted step status directly:

| `report_step_progress` | Public `ReportStepStatus` | Meaning                                                    |
| ---------------------- | ------------------------- | ---------------------------------------------------------- |
| `status = draft`       | `draft`                   | Untouched or saved draft; inspect `draft_data` when needed |
| `status = completed`   | `completed`               | Completed step                                             |

Use `Prisma.DbNull` to explicitly clear `draftData` in a Prisma write. The
database excludes the JSON literal `null`, so a SQL `NULL` value always
represents an untouched draft when the row has status `draft`.

A step only moves forward: `draft` → `completed`. A completed step never
returns to `draft`. `currentStep` is the first step that is not `completed`
(`null` when all six are completed). `completedSteps` lists the completed
steps in UI order.

## 4. Endpoint contracts

### 4.1 Get setup data

```http
GET /api/reports/setup?businessId=<integer>
```

`businessId` is optional for a business user and required for
`admin`/`data_entry`/`officer` when the UI needs business-specific periods. Staff
requests without `businessId` return the business options and `periods: []`.
The Step 0 screen calls this endpoint for the “Doanh nghiệp” and “Kỳ báo cáo”
dropdowns before the six form steps.

Response:

```json
{
  "data": {
    "businesses": [{ "id": 101, "name": "Công ty A", "taxCode": "0101234567" }],
    "periods": [
      {
        "id": 202,
        "name": "Khảo sát KCN Sinh thái Kỳ 2 - Năm 2026",
        "cycleType": "biannual",
        "startDate": "2026-07-01",
        "endDate": "2026-12-31",
        "submissionDeadline": "2026-12-31T23:59:59.000Z",
        "status": "open",
        "archivedAt": null,
        "report": null
      }
    ]
  }
}
```

`period.status` is derived server-side and can be `upcoming`, `open`,
`closed`, `archived`, or `configuration_required`. An archived period has a
persisted `archivedAt`. A period with a null `submissionDeadline` is excluded
from selectable options. An unarchived period in that case has status
`configuration_required`. `submissionDeadline` controls submission.
`endDate` describes the measured period.

If a report already exists, `report` contains:

```json
{
  "id": 501,
  "status": "draft",
  "version": 4,
  "currentStep": "wastewater-reuse",
  "completedSteps": ["general-production", "environment-eco-industrial"]
}
```

### 4.2 Create or resume a draft

```http
POST /api/reports/drafts
Content-Type: application/json
```

Request:

```json
{
  "periodId": 202
}
```

For a `business` actor, the API derives `businessId` from the authenticated
actor. The `businessId` field is therefore omitted by the web client. Staff
actors must provide `businessId`; the API validates that the actor can access
the selected business. The operation is idempotent for `(businessId, periodId)`:

- if a draft or rejected report exists, return its summary for resume;
- if no report exists, create one with status `draft`, `version: 1`, the first
  step as current, and six `draft` progress rows with SQL `NULL` in
  `draft_data`. The public summary has `completedSteps: []`;
- if an `under_review`, approved, or overdue report exists, do not create a
  duplicate and return the documented read-only/immutable error.

Response data is a `ReportSummary`, not the full section payload. Return
`201 Created` when a new report is created and `200 OK` when an existing
editable report is resumed. The unique database constraint is
`UNIQUE(business_id, period_id)`.

### 4.3 Read report detail

```http
GET /api/reports/:reportId
```

Returns the report, selected business/period snapshots, all persisted section
values, progress for all six steps, current step, status, and version. Missing
step values are returned as `null` or empty arrays according to the field
type; FE should hydrate the form from this response when resuming.

Read access does not depend on the period (open, closed, or archived) or on
the report status:

| Role                                       | Readable reports                                  |
| ------------------------------------------ | ------------------------------------------------- |
| `admin`, `data_entry`, `officer`, `viewer` | Reports of any non-deleted business               |
| `business`                                 | Reports of its own business, while that is active |

A missing report and a report outside the actor's scope both return
`404 NOT_FOUND`, so report IDs of other businesses are not disclosed. An ID that
is not a positive 32-bit integer returns `400 VALIDATION_ERROR`.

Current implementation limits:

- `businessSnapshot` and `periodSnapshot` are `null` until the report is
  submitted; submission captures the immutable identity values.
- A stored draft is only checked to be a JSON object until the step draft
  schemas exist.

`sections[stepKey]` is read from a different source depending on the step
status:

| Step status | `sections[stepKey]`                                                                           |
| ----------- | --------------------------------------------------------------------------------------------- |
| `draft`     | The last draft exactly as saved (`report_step_progress.draft_data`), or `null` when untouched |
| `completed` | Built from the normalized step tables (section 6)                                             |

A draft may be incomplete, so FE must fill defaults for any missing field when
hydrating. If a stored draft no longer parses against the current step schema
(for example after a contract change), the server returns `null` for that
section, keeps the status `draft`, and adds the step key to
`meta.discardedDrafts`. The server must not return `500` for this case.

### 4.4 Save a step draft

```http
PATCH /api/reports/:reportId/steps/:stepKey
Content-Type: application/json
If-Match: "4"
```

Request shape:

```json
{
  "data": { "contactName": "Nguyen Van A", "phone": "0900000000" }
}
```

This saves a draft of the selected step. It is allowed only while the report
is editable (`draft` or `rejected`, or an admin-reopened report), and only while
the step is `draft`.

- `data` is the **whole current form state** of the step, not a diff. The
  server replaces the previous draft; it never merges drafts.
- Validation is the deep-partial form of the step schema in section 6: every
  field is optional, but a field that is present must have the right type,
  length, and enum value. Required fields, minimum row counts, and cross-field
  rules (for example "stage percentages total 100") are not checked.
- The draft is stored as JSON in `report_step_progress.draft_data` with
  `status = draft`. The normalized step tables are **not** written, so
  statistics and reviewers only ever see completed data.
- Request bodies above 256 KB are rejected with `VALIDATION_ERROR`.

Response returns the updated `ReportDetail`, including incremented `version`
and step status `draft`.

Errors:

- `400 VALIDATION_ERROR`: wrong type, length, or enum value;
- `409 STEP_ALREADY_COMPLETED`: the step is already `completed`; edit it
  through 4.5 instead. FE hides "Lưu nháp" for completed steps and, on this
  error, refetches the report;
- `409 STEP_ORDER_CONFLICT`: a previous step is not `completed`;
- `409 REPORT_IMMUTABLE`: report cannot be edited;
- `412 REPORT_EDIT_CONFLICT`: stale `If-Match`.

### 4.5 Complete a step

```http
POST /api/reports/:reportId/steps/:stepKey/complete
Content-Type: application/json
If-Match: "5"
```

Request:

```json
{ "data": { "contactName": "Nguyen Van A", "phone": "0900000000" } }
```

The server validates the full step payload, persists it atomically, marks the
step `completed`, and returns the updated detail. The next step is not
automatically marked complete. The server may expose the next step as
`currentStep` only when all preceding steps are complete.

In one transaction the server:

1. applies the conditional normalization rules of the step (section 6);
2. replaces the step's rows in the normalized tables (child rows are deleted
   and re-inserted; 1–1 tables are upserted, touching only the step's own
   columns);
3. sets `report_step_progress` to `status = completed`, `draft_data = null`,
   `completed_at = now()`, `completed_by_id = <user>`;
4. increments the report `version` and writes the audit record.

This endpoint is also how a user edits an already completed step: the step
stays `completed` and its rows are replaced.

Errors:

- `400 VALIDATION_ERROR`: invalid or incomplete step data;
- `409 STEP_ORDER_CONFLICT`: a previous step is incomplete;
- `409 REPORT_IMMUTABLE`: report cannot be edited;
- `412 REPORT_EDIT_CONFLICT`: stale `If-Match`.

### 4.6 Submit the report

```http
POST /api/reports/:reportId/submit
Content-Type: application/json
If-Match: "6"
```

Request:

```json
{ "confirmation": true }
```

The server revalidates all six steps, verifies every step is complete, creates
the immutable business/period snapshots, changes status to `under_review`, and
writes the status history and audit record in the same database transaction.

Errors include `REPORT_NOT_READY`, `VALIDATION_ERROR`,
`REPORT_EDIT_CONFLICT`, and `REPORT_IMMUTABLE`.

- `REPORT_NOT_READY` lists the steps that are not `completed` in
  `details.issues[]` with a string path such as
  `steps.environment-eco-industrial`, so FE can send the user to the first
  one.
- An `overdue` report cannot be edited or submitted (`REPORT_IMMUTABLE`). For a
  `business` user the server also checks `period.submissionDeadline` at request
  time, so a report is blocked even before a job marks it `overdue`
  (`PERIOD_NOT_ELIGIBLE`). `admin`, `data_entry` and `officer` keep the earlier-period
  rights from section 1.

FE flow on step 6: "Hoàn tất & Nộp Báo Cáo" calls 4.5 for `emissions`; on
success FE shows the confirmation dialog ("Báo cáo đã hoàn thành, sẵn sàng để
nộp"). Confirm calls this endpoint; cancel leaves the report as `draft` with all
six steps completed, and the user can submit later from the report.

### 4.7 Admin reopen

```http
POST /api/reports/:reportId/reopen
Content-Type: application/json
If-Match: "7"
```

Request:

```json
{ "reason": "Corrected official production figures." }
```

Only `admin` may call this endpoint. It is allowed for an approved report;
the report returns to `draft`, remains the same report ID, and increments its
version. The reason, actor, previous status, and new status are persisted in
status history and audit data atomically.

### Standard error examples

Missing concurrency header:

```json
{
  "error": {
    "code": "PRECONDITION_REQUIRED",
    "message": "Thiếu phiên bản dữ liệu để cập nhật.",
    "details": { "requiredHeader": "If-Match" }
  }
}
```

Validation failure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ.",
    "details": {
      "issues": [{ "path": "phone", "message": "Số điện thoại không hợp lệ." }]
    }
  }
}
```

Concurrent edit:

```json
{
  "error": {
    "code": "REPORT_EDIT_CONFLICT",
    "message": "Báo cáo đã được thay đổi bởi người dùng khác.",
    "details": { "currentVersion": 8 }
  }
}
```

## Contract change policy

After this contract PR is merged, FE and BE must not independently rename
fields, change status values, or change HTTP semantics. Any change must update
this document, the shared package, contract tests, mocks/examples, and the
affected implementation plan in one reviewed change. Adding a new endpoint or
field is backward-compatible only when the existing response and behavior
remain valid.

## 5. Report detail shape

The exact generated TypeScript type can live in the shared API-contract
package, but the JSON shape is stable:

```ts
type ReportDetail = {
  id: number;
  businessId: number;
  periodId: number;
  status: ReportStatus;
  version: number;
  currentStep: ReportStepKey | null;
  completedSteps: ReportStepKey[];
  progress: Record<
    ReportStepKey,
    {
      status: ReportStepStatus;
      completedAt: string | null;
      completedById: number | null;
    }
  >;
  businessSnapshot: {
    name: string;
    taxCode: string;
    address: string | null;
  } | null;
  periodSnapshot: {
    name: string;
    startDate: string;
    endDate: string;
  } | null;
  sections: {
    'general-production': object | null;
    'environment-eco-industrial': object | null;
    'wastewater-reuse': object | null;
    'solid-waste': object | null;
    'byproduct-exchange': object | null;
    emissions: object | null;
  };
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  reviewedAt: string | null;
};
```

The API uses integer resource IDs to match the current Prisma models and
existing API conventions. The implementation should replace the six `object` placeholders with strict
shared types. Measurements are JSON numbers: every value in this form fits
well within the safe range of a JS number, and the server stores them as
`DECIMAL` (at most 4 decimal places, 2 for percentages and VND amounts). Never
send or accept formatted strings such as `"32,500"`.

## 6. Step payload contract

These are the canonical field names. They are the FE form field names, so the
FE sends its form values without renaming. The same shape is used by `PATCH`
(as a deep-partial draft), by `POST .../complete` (full validation), and by
`sections[stepKey]` in the report detail.

### 6.0 Common rules

- **Text:** trimmed by the server. An empty string is stored as `NULL` and
  returned as `""` for text inputs, so FE can bind it directly.
- **Numbers:** JSON numbers (section 5). An optional number that the user left
  empty is sent as `null`, never `""`.
- **Radio answers** keep their FE codes in the API (`'co' | 'chua'`,
  `'yes' | 'no'`…); the server maps them to the `BOOLEAN` columns listed below.
- **Option codes** come from `@ecopark-hub/api-contract` (`report-options.ts`).
  Unknown codes are a `VALIDATION_ERROR`.
- **Multi-select with "Khác":** the API carries the codes and the free text
  separately (`barriers: ['legal', 'other']`, `barrierOther: 'Kho bãi'`). The
  server stores them in one `TEXT[]` column as `{legal,"other:Kho bãi"}` and
  splits them again on read. The text is kept only when `other` is selected;
  max 500 characters.
- **Child rows** (`processRows[]`, `equipment[]`…) are replaced as a whole on
  completion. Row order is the array order.
- **Conditional fields:** the FE keeps hidden values in form state, but on
  completion the server applies the "Normalization" rules of each step and
  stores `NULL` / `[]` for hidden parts. It never trusts hidden values.
- "On complete" is the rule for `POST .../complete`. `PATCH` checks only type,
  length, and code of the fields that are present.

### 6.1 Step 1: `general-production`

Tables: `reports` (reporter), `production_info`, `resource_cost`, `fuel_usage`.

| Field                         | Type            | On complete                  | DB                                           |
| ----------------------------- | --------------- | ---------------------------- | -------------------------------------------- |
| `businessName`                | string          | read-only                    | `businesses.name`                            |
| `taxCode`                     | string          | read-only                    | `businesses.tax_code`                        |
| `industrialPark`              | string          | read-only                    | `industrial_zones.name`                      |
| `address`                     | string          | read-only                    | `businesses.address`                         |
| `contactName`                 | string          | required, 1–200              | `reports.reporter_name`                      |
| `titleDepartment`             | string          | optional, ≤ 100              | `reports.reporter_title`                     |
| `phone`                       | string          | required, 1–30               | `reports.reporter_phone`                     |
| `productionField`             | string          | required, 1–500              | `production_info.business_sector`            |
| `totalEmployees`              | integer         | required, ≥ 0                | `production_info.total_employees`            |
| `officialEmployees`           | integer         | required, ≥ 0                | `production_info.full_time_workers`          |
| `seasonalEmployees`           | integer \| null | optional, ≥ 0                | `production_info.seasonal_workers`           |
| `otherEmployees`              | integer \| null | optional, ≥ 0                | `production_info.other_workers`              |
| `materials`                   | string          | required, 1–255              | `production_info.materials_description`      |
| `capacityQuantity`            | number          | required, ≥ 0, ≤ 2 decimals  | `production_info.plant_capacity`             |
| `capacityUnit`                | string          | required, 1–100              | `production_info.plant_capacity_unit`        |
| `cleanWaterSource`            | string          | required, 1–255              | `resource_cost.water_source`                 |
| `cleanWaterMonthly`           | number          | required, ≥ 0 (m³/tháng)     | `resource_cost.clean_water_m3`               |
| `gridElectricityMonthly`      | number          | required, ≥ 0 (kWh/tháng)    | `resource_cost.electricity_kwh`              |
| `renewableElectricityMonthly` | number \| null  | optional, ≥ 0 (kWh/tháng)    | `resource_cost.renewable_energy_kw`          |
| `boilerCapacity`              | number \| null  | optional, ≥ 0 (tấn/giờ)      | `resource_cost.boiler_capacity_ton_per_hour` |
| `coalType`                    | string          | optional, ≤ 90               | `fuel_usage` row `coal:<coalType>`           |
| `coalMonthly`                 | number \| null  | optional, ≥ 0 (tấn/tháng)    | `fuel_usage.quantity` of the `coal` row      |
| `biomassMonthly`              | number \| null  | optional, ≥ 0 (tấn/tháng)    | `fuel_usage.quantity` of the `biomass` row   |
| `lpgMonthly`                  | number \| null  | optional, ≥ 0 (kg/tháng)     | `fuel_usage.quantity` of the `lpg` row       |
| `dieselMonthly`               | number \| null  | optional, ≥ 0 (lít/tháng)    | `fuel_usage.quantity` of the `diesel` row    |
| `otherFuelName`               | string          | required with quantity, ≤ 90 | `fuel_usage` row `other:<otherFuelName>`     |
| `otherFuelMonthly`            | number \| null  | optional, ≥ 0                | `fuel_usage.quantity` of the `other` row     |
| `otherFuelUnit`               | string          | required with quantity, ≤ 50 | `fuel_usage.unit` of the `other` row         |
| `electricityCostMonthly`      | number          | required, ≥ 0 (VND/tháng)    | `resource_cost.energy_cost_electricity_vnd`  |
| `fuelCostMonthly`             | number \| null  | optional, ≥ 0 (VND/tháng)    | `resource_cost.energy_cost_fuel_vnd`         |
| `recycledRevenueMonthly`      | number \| null  | optional, ≥ 0 (VND/tháng)    | `resource_cost.recycling_revenue_vnd`        |
| `environmentalDamageCost`     | string          | optional                     | `resource_cost.environmental_damage_cost`    |

- The business block (`businessName`, `taxCode`, `industrialPark`, `address`)
  is returned from the business profile and shown read-only. The server
  ignores these fields on write; tax code and zone are changed only through
  the business profile flow.
- **Fuels.** Each fuel slot with a quantity becomes one `fuel_usage` row; a
  slot without a quantity has no row. The slot is the part of `fuel_name`
  before the first `:`, the same convention as `other:<text>` in the `TEXT[]`
  columns:

  | Slot      | `fuel_name`                             | `unit`                   |
  | --------- | --------------------------------------- | ------------------------ |
  | Than      | `coal:<coalType>`, or `coal` when empty | `tấn/tháng`              |
  | Sinh khối | `biomass`                               | `tấn/tháng`              |
  | LPG       | `lpg`                                   | `kg/tháng`               |
  | Dầu DO/FO | `diesel`                                | `lít/tháng`              |
  | Khác      | `other:<otherFuelName>`                 | `otherFuelUnit` as typed |

  On read the server splits `fuel_name` back into the slot and its text. Each
  slot has at most one row per report (checked by the API). `coalType` and
  `otherFuelName` are limited to 90 characters so the prefixed value fits
  `VARCHAR(100)`.

### 6.2 Step 2: `environment-eco-industrial`

Tables: `environmental_compliance`, `eco_readiness`.

| Field                    | Type                                               | On complete                                        | DB                                                                                    |
| ------------------------ | -------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `environmentalDocument`  | `'da_co' \| 'chua_co'`                             | required                                           | `environmental_compliance.has_eia`                                                    |
| `environmentalPermit`    | `'da_cap' \| 'chua_co'`                            | required                                           | `environmental_compliance.has_env_permit`                                             |
| `iso14001`               | `'da_chung_nhan' \| 'chua_ap_dung'`                | required                                           | `environmental_compliance.has_iso14001`                                               |
| `cleanProduction`        | `'da_trien_khai' \| 'chua_tham_gia'`               | required                                           | `environmental_compliance.has_cp_recp`                                                |
| `regularMonitoring`      | `'co' \| 'chua'`                                   | required                                           | `environmental_compliance.has_periodic_monitoring`                                    |
| `monitoringFrequency`    | `'3m' \| '4m' \| '6m' \| '12m' \| 'other'` \| null | required when `regularMonitoring = co`             | `environmental_compliance.monitoring_interval_months`                                 |
| `monitoringCustomMonths` | integer \| null                                    | required when `monitoringFrequency = other`, 1–120 | same column                                                                           |
| `monitoringParameters`   | string                                             | optional                                           | `environmental_compliance.monitoring_parameters`                                      |
| `automaticConnection`    | `'co' \| 'chua'`                                   | required                                           | `environmental_compliance.monitoring_connected_to_zone`                               |
| `eipKnowledge`           | `'well_known' \| 'unknown'`                        | required                                           | `eco_readiness.has_eco_zone_awareness`                                                |
| `leadershipInterest`     | `'high' \| 'medium' \| 'low'`                      | required                                           | `eco_readiness.interest_level`                                                        |
| `readinessJoin`          | `'yes' \| 'no'`                                    | required                                           | `eco_readiness.willing_to_join`                                                       |
| `readinessReason`        | string                                             | optional                                           | `eco_readiness.reason_not_willing`                                                    |
| `supportNeeds[]`         | `('finance' \| 'technology' \| 'policy')[]`        | may be empty                                       | `eco_readiness.needs_financial_support`, `needs_tech_support`, `needs_policy_support` |

- The first value of each two-value radio maps to `true` (`da_co`, `da_cap`,
  `da_chung_nhan`, `da_trien_khai`, `co`, `well_known`, `yes`).
- Both monitoring fields are stored as one number of months between two
  monitoring runs: a preset (`MONITORING_FREQUENCY_MONTHS`: `3m` → 3, `4m` → 4,
  `6m` → 6, `12m` → 12) or `monitoringCustomMonths` when `other`. On read, 3,
  4, 6, or 12 returns the preset with `monitoringCustomMonths = null`; any
  other value returns `other` with that number. So a custom entry of 3 reads
  back as the `3m` preset.
- Normalization: `regularMonitoring = chua` → the interval and
  `monitoringParameters` are `NULL`. `readinessJoin = yes` →
  `readinessReason` is `NULL`.
- `leadershipInterest` is stored as its code. On read, the older labels
  `Cao`, `Trung bình`, and `Thấp` return `high`, `medium`, and `low`; any
  other value returns `null`.

### 6.3 Step 3: `wastewater-reuse`

Tables: `wastewater`, `wastewater_stage_allocation`,
`wastewater_treatment_systems`, `wastewater_parameters`, `wastewater_reuse`.

| Field                | Type                                   | On complete                                       | DB                                                 |
| -------------------- | -------------------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| `wastewaterFlow`     | number                                 | required, > 0 (m³/ngày)                           | `wastewater.flow_rate`                             |
| `processRows[]`      | `{ stage, percentage }[]`              | ≥ 1 row; total = 100 (± 0.01)                     | `wastewater_stage_allocation`                      |
| `treatmentCapacity`  | number                                 | required, ≥ 0 (m³/ngày đêm)                       | `wastewater.wwtp_capacity`                         |
| `treatmentSystems[]` | `{ name, capacity }[]`                 | ≥ 1 row                                           | `wastewater_treatment_systems`                     |
| `pollutants[]`       | `WastewaterPollutant[]`                | ≥ 1 row                                           | `wastewater_parameters`                            |
| `operatingCost`      | string                                 | optional, ≤ 255, free text with units             | `wastewater.operating_cost`                        |
| `dischargeMode`      | `DISCHARGE_MODE_CODES`                 | required                                          | `wastewater.connection_status`                     |
| `reuseDemand`        | `'yes' \| 'no'`                        | required                                          | `wastewater.has_reuse_demand`                      |
| `reuseVolume`        | number \| null                         | when `reuseDemand = yes`: required, > 0 (m³/ngày) | `wastewater_reuse.desired_reuse_volume_m3_per_day` |
| `reusePurposes[]`    | `REUSE_PURPOSE_CODES[]`                | when `yes`: ≥ 1                                   | `wastewater_reuse.reuse_purpose` (`TEXT[]`)        |
| `reusePurposeOther`  | string                                 | when `other` is selected                          | same column, `other:<text>`                        |
| `qualityStandard`    | `REUSE_QUALITY_STANDARD_CODES` \| null | when `yes`: required                              | `wastewater_reuse.reuse_quality_type`              |
| `pollutantQuality`   | string                                 | optional                                          | `wastewater_reuse.reuse_quality_other_params`      |
| `industryQuality`    | string                                 | optional                                          | same column                                        |
| `specialQuality`     | string                                 | optional                                          | same column                                        |
| `maxReuseCost`       | number \| null                         | when `yes`: required, ≥ 0 (VND/m³)                | `wastewater_reuse.max_acceptable_cost_vnd_per_m3`  |
| `pilotReadiness`     | `PILOT_READINESS_CODES` \| null        | when `yes`: required                              | `wastewater_reuse.pilot_readiness_level`           |
| `obstacles[]`        | `WASTEWATER_REUSE_BARRIER_CODES[]`     | when `not_ready`: may be empty                    | `wastewater_reuse.barrier_codes` (`TEXT[]`)        |
| `obstaclesOther`     | string                                 | when `other` is selected                          | same column, `other:<text>`                        |

```ts
type ProcessRow = { stage: string /* 1–255 */; percentage: number /* 0–100 */ };
type TreatmentSystem = {
  name: string /* 1–255 */;
  capacity: number | null; /* ≥ 0, m³/ngày đêm */
};
type WastewaterPollutant = {
  parameter: string; // 1–100 → parameter_name
  unit: string; // ≤ 50 → unit
  influent: number | null; // ≥ 0 → input_value
  effluent: number | null; // ≥ 0 → output_value
  standard: string; // ≤ 500, "Quy chuẩn / Ghi chú" → note
};
```

- `pollutants[].influent` and `effluent` change from string to
  `number | null`. `operatingCost` stays free text because it carries both the
  money and the time unit, for example `2.000.000 VND/tháng`. A new report starts with seven rows (pH, TSS, BOD, COD,
  N-NH4, T-N, T-P).
- Only the text of the selected `qualityStandard` is stored, in
  `reuse_quality_other_params`; the columns `reuse_quality_tss_max`,
  `reuse_quality_bod_max`, and `reuse_quality_cod_max` are not used.
- Normalization: `reuseDemand = no` → the `wastewater_reuse` row is deleted
  and every reuse field reads back as empty. `pilotReadiness ≠ not_ready` →
  `obstacles = []`.
- `connection_status`, `reuse_quality_type`, and `pilot_readiness_level` store
  the codes. A stored value outside the codes reads back as `null`.
- File upload (section 5 of the UI) is out of scope; see section 1.

### 6.4 Step 4: `solid-waste`

Tables: `solid_waste` (step 4 columns only), `solid_waste_details`,
`hazardous_waste_recyclables`, `waste_storage_equipment`, `waste_collection`.

| Field                | Type                       | On complete                      | DB                                                |
| -------------------- | -------------------------- | -------------------------------- | ------------------------------------------------- |
| `ordinaryWaste`      | number                     | required, ≥ 0 (tấn/tháng)        | `solid_waste.ordinary_waste_tons`                 |
| `hazardousWaste`     | number                     | required, ≥ 0 (tấn/tháng)        | `solid_waste.hazardous_waste_tons`                |
| `byproductWaste`     | number                     | required, ≥ 0 (tấn/tháng)        | `solid_waste.other_waste_tons`                    |
| `ordinaryGroups`     | `OrdinaryGroups`           | all four keys; rows may be empty | `solid_waste_details` (`waste_group` = group key) |
| `hazardousRows[]`    | `WasteRow[]`               | may be empty                     | `hazardous_waste_recyclables`                     |
| `storageArea`        | number                     | required, ≥ 0 (m²)               | `solid_waste.storage_area`                        |
| `equipment[]`        | `EquipmentRow[]`           | may be empty                     | `waste_storage_equipment`                         |
| `ordinaryContract`   | `'signed' \| 'not_signed'` | required                         | `waste_collection.is_collected` (`ordinary`)      |
| `ordinaryCollector`  | string                     | optional, ≤ 300                  | `waste_collection.collector_name`                 |
| `ordinaryFrequency`  | string                     | optional, ≤ 255                  | `waste_collection.frequency_period`               |
| `hazardousContract`  | `'signed' \| 'not_signed'` | required                         | `waste_collection.is_collected` (`hazardous`)     |
| `hazardousCollector` | string                     | optional, ≤ 300                  | `waste_collection.collector_name`                 |
| `hazardousFrequency` | string                     | optional, ≤ 255                  | `waste_collection.frequency_period`               |

```ts
type WasteRow = {
  category: string; // 1–255 → waste_type
  amount: number; // ≥ 0, kg/tháng → quantity_kg_per_month / quantity
  handling: string; // ≤ 500 → treatment_method
};
type OrdinaryGroups = Record<
  'organic' | 'recyclable' | 'productionScrap' | 'other',
  { rows: WasteRow[] }
>;
type EquipmentRow = {
  name: string; // 1–100 → bin_type
  ordinaryCount: number; // integer ≥ 0 → ordinary_bin_count
  hazardousCount: number; // integer ≥ 0 → hazardous_bin_count
  note: string; // ≤ 500 → note
};
```

- `waste_collection` always has two rows per report (`ordinary`,
  `hazardous`), upserted on `(report_id, waste_category)`.
- Frequency is free text entered by the business; `frequency_count` is not
  used.
- Normalization: `<category>Contract = not_signed` → collector and frequency
  are `NULL`.
- Completing step 4 must not change the step 5 columns of `solid_waste`.
- `solid_waste_details.waste_group` stores the group key. On read, the older
  labels `Hữu cơ`, `Tái chế`, `Phế phẩm`, and `CTR khác` return `organic`,
  `recyclable`, `productionScrap`, and `other`; rows of any other group are
  dropped.

### 6.5 Step 5: `byproduct-exchange`

Tables: `solid_waste` (step 5 columns only), `byproduct_exchanges`,
`secondary_material_needs`.

| Field                  | Type                       | On complete              | DB                                              |
| ---------------------- | -------------------------- | ------------------------ | ----------------------------------------------- |
| `hasExchanged`         | `'yes' \| 'no'`            | required                 | `solid_waste.has_exchanged_byproducts`          |
| `exchangePartners[]`   | `ExchangePartner[]`        | when `yes`: may be empty | `byproduct_exchanges`                           |
| `demandRows[]`         | `{ material, purpose }[]`  | may be empty             | `secondary_material_needs`                      |
| `barriers[]`           | `EXCHANGE_BARRIER_CODES[]` | may be empty             | `solid_waste.exchange_barrier_codes` (`TEXT[]`) |
| `barrierOther`         | string                     | when `other` is selected | same column, `other:<text>`                     |
| `barrierNotes`         | string                     | optional                 | `solid_waste.barrier_proposal`                  |
| `sharePublic`          | boolean                    | required                 | `solid_waste.share_public_data`                 |
| `platformFeatures[]`   | `NETWORK_FEATURE_CODES[]`  | may be empty             | `solid_waste.network_feature_codes` (`TEXT[]`)  |
| `platformFeatureOther` | string                     | when `other` is selected | same column, `other:<text>`                     |

```ts
type ExchangePartner = {
  name: string; // 1–300 → partner_business_name
  industry: string; // ≤ 300 → partner_production_type
  volume: number | null; // ≥ 0, tấn → quantity
  frequency: (typeof EXCHANGE_FREQUENCY_CODES)[number]; // → frequency
  exchangeType: (typeof EXCHANGE_TYPE_CODES)[number]; // → exchange_type_id
};
type DemandRow = {
  material: string; // 1–255 → byproduct_type
  purpose: string; // → purpose
};
```

- `exchangePartners[].volume` changes from free text to a number in tấn.
- The "Khối lượng & yêu cầu" column of the demand table is removed; there is
  no `requirement` field.
- Normalization: `hasExchanged = no` → `exchangePartners = []`.
- `frequency` stores the code. `exchangeType` has three codes that match the
  `exchange_type` options of `option_lists`: `commercial` (`Mua bán`), `free`
  (`Miễn phí`), and `other` (`Khác`). The API maps code ↔ label because
  `option_lists` has no code column; any other label reads back as `null`.
- Completing step 5 writes only the step 5 columns of `solid_waste` (upsert;
  creates the row when step 4 has not created it).

### 6.6 Step 6: `emissions`

Tables: `air_emissions`, `air_emission_parameters`.

| Field                 | Type                                 | On complete                                   | DB                                                   |
| --------------------- | ------------------------------------ | --------------------------------------------- | ---------------------------------------------------- |
| `hasEmission`         | `'yes' \| 'no'`                      | required                                      | `air_emissions.has_emission`                         |
| `emissionSources[]`   | `AIR_EMISSION_SOURCE_CODES[]`        | may be empty                                  | `air_emissions.source_codes` (`TEXT[]`)              |
| `otherSource`         | string                               | when `other` is selected                      | same column, `other:<text>`                          |
| `totalFlow`           | number \| null                       | optional, ≥ 0 (Nm³/h)                         | `air_emissions.flow_rate`                            |
| `pollutants[]`        | `{ parameter, concentration }[]`     | when `yes`: ≥ 1 row                           | `air_emission_parameters`                            |
| `treatmentStatus`     | `'has_system' \| 'direct'` \| null   | when `yes`: required                          | `air_emissions.has_treatment_system`                 |
| `treatmentTechnology` | string                               | optional, ≤ 300                               | `air_emissions.treatment_technology`                 |
| `treatmentEfficiency` | number \| null                       | when `has_system`: required, 0–100 (%)        | `air_emissions.treatment_efficiency_percent`         |
| `treatmentCost`       | number \| null                       | when `has_system`: required, ≥ 0 (tr.đ/tháng) | `air_emissions.operating_cost_million_vnd_per_month` |
| `ghgStatus`           | `'done' \| 'no'` \| null             | when `yes`: required                          | `air_emissions.has_ghg_calculation`                  |
| `ghgTotal`            | number \| null                       | optional, ≥ 0 (tCO₂e/năm)                     | `air_emissions.co2_emission`                         |
| `solutions[]`         | `EMISSION_REDUCTION_MEASURE_CODES[]` | may be empty; `none` cannot be combined       | `air_emissions.measure_codes` (`TEXT[]`)             |
| `otherSolution`       | string                               | when `other` is selected                      | same column, `other:<text>`                          |
| `reductionPotential`  | number \| null                       | when `yes` and no `none`: required, 0–100 (%) | `air_emissions.reduction_potential_percent`          |

```ts
type AirPollutant = {
  parameter: string; // 1–100 → parameter_name
  concentration: number | null; // ≥ 0, mg/Nm³ → value
};
```

- `totalFlow`, `ghgTotal`, and `pollutants[].concentration` change from string
  to `number | null`. The QCVN 19 column is removed.
- Normalization:
  - `hasEmission = no` → sources, flow, pollutants, treatment, GHG, and
    solutions are empty (`[]` / `NULL`), matching the hidden UI;
  - `treatmentStatus = direct` → technology, efficiency, and cost are `NULL`;
  - `ghgStatus = no` → `ghgTotal` is `NULL`;
  - `solutions` contains `none` → stored as `{none}`, `reductionPotential` is
    `NULL`.

## 7. FE/BE/QA implementation checklist

### FE checklist

- Use `/api/reports/setup` on Step 0.
- Use `/api/reports/drafts` for create and resume.
- Hydrate all six steps from report detail.
- Keep `reportId`, `version`, `currentStep`, and server progress.
- Send `If-Match` on every mutation and handle `412` by refetching.
- Do not enable Step 3 upload behavior in MVP.

### BE checklist

- Enforce role, business, period, status, and step-order rules server-side.
- Return shared error codes instead of feature-local strings.
- Persist each section through normalized report tables.
- Make mutation, status history, and audit writes atomic.
- Treat `UNIQUE(business_id, period_id)` as the idempotency boundary.

### QA checklist

- Test business flow and data-entry/officer flow separately.
- Test current, earlier, closed, and archived periods.
- Test resume, backward navigation, sequential completion, and final submit.
- Test approved immutability, admin reopen, and stale `If-Match`.
- Test validation errors and error-envelope parity in BFF/mocks.

## 8. Persistence and transaction requirements

The database must add or confirm:

| Requirement                                                     | State                                                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Step tables match the payloads in section 6                     | Done: migration `20261119090000_report_6_step_schema`                    |
| One `ReportStepProgress` row per report and step                | Done: `report_step_progress` (`draft` / `completed`, `draft_data` JSONB) |
| `ReportStatusHistory` for status transitions and reopen reasons | Exists                                                                   |
| `UNIQUE(business_id, period_id)` as the report identity rule    | Exists                                                                   |
| `ReportPeriod.submissionDeadline`                               | Nullable. Legacy periods require explicit configuration.                 |
| `ReportPeriod.archivedAt` and `archivedById`                    | Nullable. Deleting the user clears the archive actor.                    |
| Report `version` for optimistic concurrency                     | Defaults to `1`.                                                         |
| Nullable business and period snapshots                          | Done: nullable `jsonb`, populated atomically on submit                   |
| `reviewedAt` (returned in `ReportDetail`)                       | Stored as `reviewed_at`.                                                 |
| Public and persisted `under_review` status                      | The follow-up migration renames the enum label in reports and history.   |

Snapshot storage is used by submit and keeps the submitted business and period
identity stable even when master data changes later.

Step data is persisted in two places by design:

- `report_step_progress.draft_data` holds the saved payload of a `draft` step;
  it is null when the step has not received saved input yet.
  It is never read by statistics or review screens.
- The normalized step tables hold the data of `completed` steps. They are the
  authoritative report data, and submit validates from them.

A database CHECK constraint allows a `draft` row with SQL `NULL` or a
non-null JSON payload. A `completed` row requires SQL `NULL` in
`draft_data` and a `completed_at` timestamp.

Every mutation that changes report data, status, progress, snapshot, history,
or audit data must run through the repository-owned transaction. A failed
audit write must roll back the domain mutation. External notifications are
outside the transaction and are not part of this MVP contract.

## 9. FE/BE parallel implementation checklist

### FE

- Use `GET /api/reports/setup` on Step 0 for businesses and periods.
- Use `POST /api/reports/drafts` for the “Bắt đầu tạo báo cáo” action and for
  resume.
- Hydrate all six steps from `GET /api/reports/:reportId`.
- Save a draft with `PATCH` ("Lưu nháp", sends the whole step form); mark a
  step complete with `/complete` ("Tiếp tục"). Hide "Lưu nháp" for completed
  steps and handle `STEP_ALREADY_COMPLETED` by refetching.
- Warn before leaving a completed step with unsaved changes, since it cannot
  be saved as a draft.
- Send numbers as numbers (section 6 lists the fields that change from string)
  and option codes from `@ecopark-hub/api-contract`.
- Keep `reportId`, `version`, `currentStep`, and progress from server response.
- Send `If-Match` on every mutation and handle `412` by refetching.
- Do not enable file upload behavior in MVP.

### BE

- Implement the seven routes with shared DTOs and error codes.
- Enforce role, business ownership, period policy, sequential order, status,
  and version checks server-side.
- Persist completed sections in the normalized report tables; keep drafts only
  in `report_step_progress.draft_data`.
- Keep one helper that converts between the API pair (`codes`, `other`) and the
  stored `TEXT[]` with `other:<text>`, used by every multi-select column.
- Implement period status derivation from `submissionDeadline` and
  `archivedAt`.
- Add migrations, repository transactions, audit/history writes, and tests for
  both role flows and concurrent edits.

## 10. Acceptance scenarios

1. Business user sees only their own business and its open periods.
2. Data entry/officer can select any MVP business and an earlier non-archived
   period.
3. Two users editing different steps do not overwrite each other's section;
   stale writes are rejected with `412`.
4. A user cannot complete step 3 while step 2 is incomplete.
5. A report can be resumed with all previous values and progress intact.
6. Submit fails until all six steps pass validation.
7. Approved reports cannot be patched or submitted.
8. Admin reopen requires a reason and makes the same report editable.
9. A failed audit write rolls back the report mutation.
10. Saving a draft does not change the normalized step tables; completing the
    step does, and clears the draft.
11. `PATCH` on a completed step returns `409 STEP_ALREADY_COMPLETED`;
    `/complete` on the same step succeeds and replaces its data.
12. A multi-select with "Khác" round-trips: `['legal', 'other']` + `'Kho bãi'`
    reads back unchanged after completion.
13. A business user cannot save or submit after `submissionDeadline`.

## 11. Open decisions

These do not change the endpoints, but each needs an answer before the related
field is implemented. Until then the server uses the stated default.

| #    | Question                                                                                                         | Default until decided                                                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 11.6 | Whether an admin reject should reopen individual steps for draft saving (a future `needs_revision` step status). | Out of scope: a rejected report keeps its steps `completed`, which are edited through `/complete`. |
