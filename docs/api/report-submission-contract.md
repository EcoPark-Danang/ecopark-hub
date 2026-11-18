# Report Submission API Contract

Status: Draft for FE/BE implementation review
Date: 2026-11-16
Scope: MVP report submission flow

This document is the shared implementation contract for the six-step report
submission flow. FE and BE should implement against this document.

## 1. Scope and decisions

There are two supported flows:

1. A `business` user creates a report for their own business and may select
   only the current open period.
2. A `data_entry` or `officer` selects a business and may create a report for
   the current period or an earlier non-archived period.

The MVP uses six UI steps, in order. Users may return to an earlier step, but
cannot skip an incomplete step. Draft values are persisted per step. Step 3's
file upload UI remains visible but is disabled and does not persist files in
the MVP.

An approved report is immutable. Only an `admin` may reopen it, with a reason,
and the same report becomes editable again. There is no revision column and no
second report for the same `(businessId, periodId)` in the MVP.

History listing is out of scope for the MVP. Status transitions and reopen
actions must still write audit/history records now so a future history API does
not require changing the report mutation contract.

## 2. API boundary

The public contract is:

```text
GET    /api/reports/setup
POST   /api/reports/drafts
GET    /api/reports/:reportId
PATCH  /api/reports/:reportId/steps/:stepKey
POST   /api/reports/:reportId/steps/:stepKey/complete
POST   /api/reports/:reportId/submit
POST   /api/reports/:reportId/reopen
```

| Method  | Endpoint                                         | Purpose                                                | Allowed roles                       |
| ------- | ------------------------------------------------ | ------------------------------------------------------ | ----------------------------------- |
| `GET`   | `/api/reports/setup`                             | Load business and eligible period options for Step 0.  | `business`, `data_entry`, `officer` |
| `POST`  | `/api/reports/drafts`                            | Create the unique draft or resume the existing report. | `business`, `data_entry`, `officer` |
| `GET`   | `/api/reports/:reportId`                         | Read report values and server progress.                | Authorized report actors            |
| `PATCH` | `/api/reports/:reportId/steps/:stepKey`          | Partially save one editable step.                      | Authorized report actors            |
| `POST`  | `/api/reports/:reportId/steps/:stepKey/complete` | Validate and complete one step.                        | Authorized report actors            |
| `POST`  | `/api/reports/:reportId/submit`                  | Aggregate-validate and submit the report.              | Authorized report actors            |
| `POST`  | `/api/reports/:reportId/reopen`                  | Reopen an approved report with a reason.               | `admin`                             |

For the web app, the same paths are exposed by the BFF. The BFF forwards to
the API service using `API_INTERNAL_URL`, request ID, and the authenticated
user context. The browser must not call the internal API URL directly.

## 3. Common conventions

### Authentication and authorization

Every endpoint requires an authenticated session. Authorization is checked on
the server for the selected business, period, report status, and role; FE
permissions are only presentation behavior.

| Role         | Allowed scope                                               |
| ------------ | ----------------------------------------------------------- |
| `business`   | Own business; current open period only                      |
| `data_entry` | Any business in MVP; current or earlier non-archived period |
| `officer`    | Any business in MVP; current or earlier non-archived period |
| `admin`      | Administrative operations, including reopen                 |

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

type ReportStepStatus = 'not_started' | 'in_progress' | 'completed';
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

## 4. Endpoint contracts

### 4.1 Get setup data

```http
GET /api/reports/setup?businessId=<integer>
```

`businessId` is optional for a business user and required for
`data_entry`/`officer` when the UI needs business-specific periods. This is
the endpoint used by the Step 0 screen shown before the six form steps: the
screen with the “Doanh nghiệp” and “Kỳ báo cáo” dropdowns.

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

`period.status` is derived server-side: `upcoming`, `open`, `closed`, or
`archived`. `archived` requires persisted `archivedAt`; it must not be
invented from dates alone. `submissionDeadline` is distinct from `endDate`:
the former controls submission, the latter describes the measured period.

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
  "businessId": 101,
  "periodId": 202
}
```

The operation is idempotent for `(businessId, periodId)`:

- if a draft or rejected report exists, return its summary for resume;
- if no report exists, create one with status `draft`, the first step as
  current, and empty step progress;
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

This is a partial upsert for the selected step. It is allowed only while the
report is editable (`draft` or `rejected`, or an admin-reopened report).
Validation covers field types, allowed enums, array item shapes, and business
rules that can be evaluated from the step alone. It does not require all six
steps to be complete.

Response returns the updated `ReportDetail`, including incremented `version`
and step status `in_progress` unless it was already `completed`.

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
  currentStep: ReportStepKey;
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
  approvedAt: string | null;
};
```

The API uses integer resource IDs to match the current Prisma models and
existing API conventions. The implementation should replace the six `object` placeholders with strict
shared types. Numeric measurements should be transported as decimal strings
where precision matters; never require FE to parse formatted strings such as
`"32,500"`.

## 6. Step payload contract

These are the canonical field names. FE form names, API DTO names, and Prisma
mapping names must be reconciled to this list before implementation.

### Step 1: `general-production`

`businessName`, `taxCode`, `industrialPark`, `address`, `contactName`,
`titleDepartment`, `phone`, `productionField`, `totalEmployees`,
`officialEmployees`, `seasonalEmployees`, `otherEmployees`, `materials`,
`capacity`, `cleanWaterSource`, `cleanWaterMonthly`, `gridElectricityMonthly`,
`renewableElectricityMonthly`, `boilerCapacity`, `coalMonthly`,
`biomassMonthly`, `lpgMonthly`, `dieselMonthly`, `otherFuelName`,
`otherFuelMonthly`, `electricityCostMonthly`, `fuelCostMonthly`,
`recycledRevenueMonthly`, `environmentalDamageCost`.

### Step 2: `environment-eco-industrial`

`environmentalDocument`, `environmentalPermit`, `iso14001`, `cleanProduction`,
`regularMonitoring`, `monitoringFrequency`, `monitoringParameters`,
`automaticConnection`, `eipKnowledge`, `leadershipInterest`, `readinessJoin`,
`readinessReason`, `supportNeeds[]`.

### Step 3: `wastewater-reuse`

`wastewaterFlow`, `processRows[]`, `treatmentCapacity`, `treatmentSystems[]`,
`pollutants[]`, `operatingCost`, `dischargeMode`, `reuseDemand`, `reuseVolume`,
`reusePurposes[]`, `reusePurposeOther`, `qualityStandard`,
`pollutantQuality`, `industryQuality`, `specialQuality`, `maxReuseCost`,
`pilotReadiness`, `obstacles[]`, `obstaclesOther`.

`reuseDemand` controls the conditional reuse fields. When it is `no`, reuse
detail fields are empty or null and are not required for step completion.

The UI may show the file picker, but upload is disabled at the current product
scope. File content and `ReportFile` metadata are not accepted or persisted by
the MVP API.

### Step 4: `solid-waste`

`ordinaryWaste`, `hazardousWaste`, `byproductWaste`, `ordinaryGroups`,
`hazardousRows[]`, `storageArea`, `equipment[]`, `ordinaryContract`,
`ordinaryCollector`, `ordinaryFrequency`, `hazardousContract`,
`hazardousCollector`, `hazardousFrequency`.

`ordinaryGroups` is an object, not an array:

```ts
type WasteRow = {
  category: string;
  amount: number;
  handling: string;
};

type OrdinaryGroups = Record<
  'organic' | 'recyclable' | 'productionScrap' | 'other',
  { rows: WasteRow[] }
>;
```

### Step 5: `byproduct-exchange`

`hasExchanged`, `exchangePartners[]`, `demandRows[]`, `barriers[]`,
`barrierOther`, `barrierNotes`, `sharePublic`, `platformFeatures[]`,
`platformFeatureOther`.

### Step 6: `emissions`

`hasEmission`, `emissionSources[]`, `otherSource`, `totalFlow`, `pollutants[]`,
`treatmentStatus`, `treatmentTechnology`, `treatmentEfficiency`,
`treatmentCost`, `ghgStatus`, `ghgTotal`, `solutions[]`, `otherSolution`,
`reductionPotential`.

The current UI uses numeric values for `treatmentEfficiency`, `treatmentCost`,
and `reductionPotential`, and string values for `totalFlow`, `ghgTotal`, and
pollutant concentrations. The API DTO must normalize this explicitly; it must
not accept formatted numeric strings such as `"32,500"` as an alternative
representation.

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

- `ReportPeriod.submissionDeadline`;
- `ReportPeriod.archivedAt` and `archivedById`;
- report status compatibility for public `under_review` (existing persisted
  `submitted` rows require an explicit migration decision);
- report `version` for optimistic concurrency;
- nullable business and period snapshots;
- one `ReportStepProgress` row per report and step, or an equivalent
  normalized representation;
- `ReportStatusHistory` for status transitions and reopen reasons;
- `UNIQUE(business_id, period_id)` remains the report identity rule.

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
- Save with `PATCH`; mark a step complete with `/complete`.
- Keep `reportId`, `version`, `currentStep`, and progress from server response.
- Send `If-Match` on every mutation and handle `412` by refetching.
- Do not enable file upload behavior in MVP.

### BE

- Implement the seven routes with shared DTOs and error codes.
- Enforce role, business ownership, period policy, sequential order, status,
  and version checks server-side.
- Persist normalized report sections rather than one authoritative JSON blob.
- Implement period status derivation from `submissionDeadline` and
  `archivedAt`.
- Add migrations, repository transactions, audit/history writes, and tests for
  both role flows and concurrent edits.

## 10. Acceptance scenarios

1. Business user sees only their own business and the current open period.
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
