# Report Periods (Kỳ báo cáo) CRUD API Contract

Status: Ready for FE/BE review (all Product decisions applied, see 9)
Date: 2026-11-26
Scope: Admin configuration of reporting periods (`/quan-tri/ky-bao-cao`)

This document is the shared implementation contract for managing reporting
periods. FE and BE implement against it. It extends, and must stay consistent
with, [report-submission-contract.md](report-submission-contract.md), which
already consumes periods through `GET /api/reports/setup`.

## 1. Context and current state

| Layer       | State today                                                                                                                                                        |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Database    | `report_periods` exists: `cycleTypeId`, `name`, `startDate`, `endDate` (DATE), `submissionDeadline` (nullable timestamptz), `archivedAt`, `archivedById`.          |
| Constraints | `UNIQUE(cycle_type_id, start_date)`; `reports.period_id` FK is `ON DELETE RESTRICT`; one report per `(businessId, periodId)`.                                      |
| Cycle types | `report_cycle_types` seeded with 5 codes: `monthly`, `quarterly`, `every_4_months`, `semi_annual`, `annual`. `month_count` is `NOT NULL`, `CHECK IN (1,3,4,6,12)`. |
| Report flow | A period is eligible for a business when `cycleTypeId` matches the business, `archivedAt IS NULL`, `startDate <= today (VN)`, and `submissionDeadline` is set.     |
| API         | No period management endpoint. Periods are created only by seed/SQL.                                                                                               |
| Web         | `features/reporting-periods` renders a list, a single-create dialog, and an annual generator against `MOCK_REPORTING_PERIODS`.                                     |

### Gaps this contract resolves

1. **Three cycle-code vocabularies.** DB uses `semi_annual`; `GET /reports/setup`
   already publishes `biannual`; the admin UI uses `semiannual`, `fourMonthly`,
   `bimonthly`, `supplementary`. This contract fixes one public vocabulary (2.3).
2. **UI cycles with no backing data.** `bimonthly` and `supplementary` are
   required by Product but do not exist in `ReportCycleCode`. They need a DB
   migration (11), and `supplementary` needs its own eligibility rule (2.6),
   because no business has `supplementary` as its cycle type.
3. **Status semantics.** The UI derives status from `endDate`; the server derives
   it from `submissionDeadline`. The server rule wins (2.4). With the default
   deadline equal to `endDate` (2.1), both give the same result.
4. **Missing deadline.** The UI has no deadline field, so every UI-created period
   would be `configuration_required` and invisible to businesses. The API now
   always sets a deadline, defaulting to `endDate` (3.3).

## 2. Domain model

### 2.1 Meaning of the dates

| Field                | Type                 | Meaning                                                                            |
| -------------------- | -------------------- | ---------------------------------------------------------------------------------- |
| `startDate`          | `YYYY-MM-DD`         | First day of the period. Reports may be started from this day.                     |
| `endDate`            | `YYYY-MM-DD`         | Last day of the period. Shown on the report and in snapshots.                      |
| `submissionDeadline` | ISO 8601 `date-time` | Last instant a business may submit. After it, `business` users can no longer edit. |

Rules:

- `endDate >= startDate`.
- **Default deadline = end of `endDate`** (23:59:59.999 Asia/Ho_Chi_Minh). This
  applies to single create and generate. Existing rows are not migrated: a
  legacy row without a deadline stays `configuration_required` until an admin
  sets one with `PATCH`.
- An admin may override the deadline per period. The override must satisfy
  `submissionDeadlineDate >= endDate`; an earlier deadline would close the period
  before it ends.
- **No late submission for businesses.** After the deadline, a `business` user
  cannot create, edit, or submit a report for that period. This is the existing
  rule in `ReportsService`; `data_entry` and `officer` keep their existing ability
  to work on earlier non-archived periods.
- All calendar comparisons use the Asia/Ho_Chi_Minh date, the same as
  `reportCalendarDate()` in the reports module.

### 2.2 Request format for the deadline

Requests send the deadline as a date: `submissionDeadlineDate: "YYYY-MM-DD"`.
The server stores the end of that day in Vietnam time
(`YYYY-MM-DDT23:59:59.999+07:00`). Responses return `submissionDeadline` as a
UTC ISO date-time. FE never builds time-zone offsets itself.

### 2.3 Cycle type vocabulary

The public API keeps the vocabulary already shipped by `GET /reports/setup` and
adds the two cycles Product requires:

```ts
type ReportCycleType =
  | 'monthly' // 12 periods / year
  | 'bimonthly' // 6 periods / year (new)
  | 'quarterly' // 4 periods / year
  | 'every_4_months' // 3 periods / year
  | 'biannual' // 2 periods / year, DB code: semi_annual
  | 'annual' // 1 period / year
  | 'supplementary'; // ad hoc, any date range (new)

type RecurringReportCycleType = Exclude<ReportCycleType, 'supplementary'>;
```

| Public code      | DB `ReportCycleCode` | `month_count` | Generated by `generate` | Business may be assigned it |
| ---------------- | -------------------- | ------------- | ----------------------- | --------------------------- |
| `monthly`        | `monthly`            | 1             | Yes                     | Yes                         |
| `bimonthly`      | `bimonthly` (new)    | 2             | Yes                     | Yes                         |
| `quarterly`      | `quarterly`          | 3             | Yes                     | Yes                         |
| `every_4_months` | `every_4_months`     | 4             | Yes                     | Yes                         |
| `biannual`       | `semi_annual`        | 6             | Yes                     | Yes                         |
| `annual`         | `annual`             | 12            | Yes                     | Yes                         |
| `supplementary`  | `supplementary`(new) | `NULL`        | No                      | No                          |

The mapping `semi_annual <-> biannual` moves into one shared function in the
reports/periods mapper layer; no other code translates codes. The FE type
`ReportingCycleType` in `features/reporting-periods/types.ts` is replaced by the
type exported from `@ecopark-hub/api-contract`.

`POST /businesses`, `PATCH /businesses/:id`, and `PUT /portal/business/onboarding`
must reject `supplementary` as `reportCycleTypeId` (`VALIDATION_ERROR`), because
it is not a recurring cycle.

### 2.4 Derived status

Status is computed by the server and never stored. It reuses `getPeriodStatus`
from the reports mapper, moved to a shared location:

```ts
type ReportPeriodStatus =
  | 'archived' // archivedAt is set
  | 'configuration_required' // submissionDeadline is null (legacy rows only)
  | 'upcoming' // today (VN) < startDate
  | 'open' // startDate <= today and now <= submissionDeadline
  | 'closed'; // now > submissionDeadline
```

Evaluation order is the order above. FE labels: `open` "Đang mở", `upcoming` "Sắp
diễn ra", `closed` "Đã kết thúc", `archived` "Đã lưu trữ", `configuration_required`
"Chưa cấu hình hạn nộp".

Period status is separate from report status. Marking individual reports
`overdue` after the deadline is planned but out of scope here (see 9).

### 2.5 Integrity rules

| Rule                                                                                         | Error                  |
| -------------------------------------------------------------------------------------------- | ---------------------- |
| `(cycleType, startDate)` is unique (DB constraint), **including archived periods**.          | `PERIOD_OVERLAP` / 409 |
| Two non-archived **recurring** periods of the same cycle type may not overlap in date range. | `PERIOD_OVERLAP` / 409 |
| `name` is unique among non-archived periods, case-insensitive, trimmed.                      | `PERIOD_OVERLAP` / 409 |
| A period with at least one report cannot change `cycleType`, `startDate`, `endDate`.         | `PERIOD_IN_USE` / 409  |
| A period with at least one report cannot be deleted; archive it instead.                     | `PERIOD_IN_USE` / 409  |

`supplementary` periods are exempt from the date-range overlap rule. Several
supplementary rounds may run at the same time, and they may overlap recurring
periods. They still follow the unique start date and unique name rules.

Only the start-date rule sees archived periods, because the DB constraint does.
Creating a period whose cycle type and start date match an archived one returns
`PERIOD_OVERLAP` with reason `start_date`; the admin unarchives it instead.

Overlap is checked inside the write transaction (see 7) so concurrent creates
cannot both succeed.

### 2.6 Period eligibility for reports

A recurring period is eligible when its cycle matches the business's cycle for
the period's year (2.7). A `supplementary` period applies to **every active
business**, whatever its recurring cycle type, including a business that has no
cycle assigned yet. `eligiblePeriodWhere` in the reports repository becomes:

```text
archivedAt IS NULL
AND startDate <= today (VN)
AND (submissionDeadline >= now | IS NOT NULL when closed periods are included)
AND (cycleTypeId IN cyclesOfYear(business, year(startDate))
     OR cycleType.code = 'supplementary')
```

`ReportsService` currently returns no periods when `reportCycleTypeId` is `null`;
it must still return open supplementary periods in that case.

Effect on [report-submission-contract.md](report-submission-contract.md): a
`business` user may now see **more than one open period** in
`GET /reports/setup` (its recurring period plus any open supplementary rounds).
Section 1 of that contract ("may select only the current open period") must be
updated to "may select only open periods". The one-report-per-`(businessId,
periodId)` rule is unchanged.

Product confirmed that supplementary rounds always apply to all businesses; there
is no per-business targeting.

### 2.7 Changing a business's cycle type

A business uses **one recurring cycle type per calendar year**. Example: a
business that reports `quarterly` in 2026 cannot switch during 2026; it may
switch to `monthly` in 2027, before its first 2027 report.

No new table or column. `businesses.report_cycle_type_id` stays the only stored
cycle. The year comes from the period: **the year of a period is
`year(startDate)`** (Asia/Ho_Chi_Minh), and the cycle a business used in a year
is the cycle of the recurring periods it reported in.

#### Lock rule

```text
lockedYear(business) = current VN year
  IF EXISTS report r JOIN report_periods p ON r.period_id = p.id
     WHERE r.business_id = business.id
       AND p.cycle_type_id <> supplementary
       AND year(p.start_date) = current VN year
```

- If `lockedYear` is set, changing `reportCycleTypeId` to a different value
  returns `CYCLE_LOCKED_FOR_YEAR` / 409 with
  `details: { year, changeAllowedFrom: "YYYY-01-01" }` (the next 1 January).
- If the business has no recurring report in the current year yet, the change is
  allowed. This covers the first assignment and a switch at the start of a new
  year.
- Reports in any status count, including `draft`. Supplementary reports never
  lock the cycle.
- Setting the same value is a no-op. `supplementary` is rejected
  (`VALIDATION_ERROR`). Clearing the cycle is subject to the same lock.
- Applies to both write paths: `PATCH /businesses/:id` (`admin`, `data_entry`)
  and `PUT /portal/business/onboarding` (`business`). No `admin` override in
  the MVP.
- The check and the update run in one transaction with an audit record
  `business.cycle_changed`, metadata `{ from, to }`.

Business responses add a computed field so FE can disable the select:

```ts
reportCycleLockedYear: number | null; // e.g. 2026 when locked, otherwise null
```

#### Cycle used for a past year

For eligibility of recurring periods (2.6), `cyclesOfYear(business, Y)` is:

1. the cycle types of the business's recurring reports whose period starts in
   year `Y`, if it has any (normally one; several only in data created before
   this rule existed);
2. otherwise the business's current `reportCycleTypeId` (empty if `null`).

So after a business switches from `quarterly` to `monthly` in January 2027,
`data_entry` can still open 2026 quarterly periods for it, because its 2026
reports are quarterly. Reports already created keep their period and stay
editable until its deadline.

## 3. API boundary

```text
GET    /api/report-periods
GET    /api/report-periods/stats
GET    /api/report-periods/cycle-types
GET    /api/report-periods/:periodId
POST   /api/report-periods
POST   /api/report-periods/generate
PATCH  /api/report-periods/:periodId
POST   /api/report-periods/:periodId/archive
POST   /api/report-periods/:periodId/unarchive
DELETE /api/report-periods/:periodId
```

| Method   | Endpoint                                  | Purpose                                         | Allowed roles                              |
| -------- | ----------------------------------------- | ----------------------------------------------- | ------------------------------------------ |
| `GET`    | `/api/report-periods`                     | Paginated, filterable list.                     | `admin`, `officer`, `data_entry`, `viewer` |
| `GET`    | `/api/report-periods/stats`               | Counts for the KPI cards.                       | `admin`, `officer`, `data_entry`, `viewer` |
| `GET`    | `/api/report-periods/cycle-types`         | Cycle type options with their database ids.     | `admin`, `officer`, `data_entry`, `viewer` |
| `GET`    | `/api/report-periods/:periodId`           | One period with report counts.                  | `admin`, `officer`, `data_entry`, `viewer` |
| `POST`   | `/api/report-periods`                     | Create one period (recurring or supplementary). | `admin`                                    |
| `POST`   | `/api/report-periods/generate`            | Preview or create recurring periods of a year.  | `admin`                                    |
| `PATCH`  | `/api/report-periods/:periodId`           | Update name, dates, deadline.                   | `admin`                                    |
| `POST`   | `/api/report-periods/:periodId/archive`   | Hide the period from setup and freeze reports.  | `admin`                                    |
| `POST`   | `/api/report-periods/:periodId/unarchive` | Restore an archived period.                     | `admin`                                    |
| `DELETE` | `/api/report-periods/:periodId`           | Hard delete a period with no reports.           | `admin`                                    |

`business` users never call these endpoints; they see periods only through
`GET /api/reports/setup`. Non-admin internal roles get read access so the report
list and review screens can filter by period.

The web app exposes the same paths through its BFF (`app/api/report-periods/...`),
forwarding to `API_INTERNAL_URL` with the request ID and the user's token, the same
as the reports BFF.

### 3.1 Shared response shape

```ts
type ReportPeriod = {
  id: number;
  name: string;
  cycleType: ReportCycleType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  submissionDeadline: string | null; // ISO date-time, null only for legacy rows
  status: ReportPeriodStatus;
  archivedAt: string | null;
  archivedBy: { id: number; fullName: string } | null;
  reportCount: number; // all reports linked to this period
  permissions: {
    canEditSchedule: boolean; // reportCount === 0 && not archived
    canDelete: boolean; // reportCount === 0
    canArchive: boolean; // not archived
    canUnarchive: boolean; // archived
  };
  createdAt: string;
  updatedAt: string;
};
```

`permissions` lets FE disable actions without re-deriving rules; the server still
enforces them. For non-admin roles every `permissions` flag is `false`.

### 3.2 `GET /api/report-periods`

Offset pagination per [pagination.md](pagination.md).

| Query       | Type                                                                       | Default                 | Notes                                                   |
| ----------- | -------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------- |
| `page`      | integer                                                                    | `1`                     |                                                         |
| `limit`     | integer                                                                    | `20`                    | Max 100                                                 |
| `search`    | string                                                                     | none                    | Case-insensitive `contains` on `name`, trimmed, max 100 |
| `status`    | `open` \| `upcoming` \| `closed` \| `archived` \| `configuration_required` | none (all non-archived) | Single value                                            |
| `cycleType` | `ReportCycleType`                                                          | none                    |                                                         |
| `year`      | integer 2000–2100                                                          | none                    | Periods whose `startDate` falls in that year            |

Without `status`, archived periods are excluded. `status=archived` returns only
archived ones. Status filters translate to SQL on `archivedAt`, `startDate`,
and `submissionDeadline`; filtering is not done in memory.

Sort: `startDate DESC, id DESC` (same as setup).

```json
{
  "data": [
    {
      "id": 12,
      "name": "Năm 2026 - Quý 1",
      "cycleType": "quarterly",
      "startDate": "2026-01-01",
      "endDate": "2026-03-31",
      "submissionDeadline": "2026-03-31T16:59:59.999Z",
      "status": "closed",
      "archivedAt": null,
      "archivedBy": null,
      "reportCount": 18,
      "permissions": {
        "canEditSchedule": false,
        "canDelete": false,
        "canArchive": true,
        "canUnarchive": false
      },
      "createdAt": "2025-12-20T03:00:00.000Z",
      "updatedAt": "2025-12-20T03:00:00.000Z"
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

### 3.3 `POST /api/report-periods`

```ts
type CreateReportPeriodRequest = {
  name: string; // trimmed, 3–100 chars
  cycleType: ReportCycleType; // includes 'supplementary'
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD, >= startDate
  submissionDeadlineDate?: string; // YYYY-MM-DD, >= endDate; default endDate
};
```

Response `201` with `{ "data": ReportPeriod }`.

Recurring periods created one at a time are not forced to match calendar month
boundaries; the overlap rule (2.5) is the only constraint. Use `generate` for
standard calendar splits.

Validation issues use `details.issues[].path` with the request field names
(`name`, `startDate`, `endDate`, `submissionDeadlineDate`). An overlap returns
`PERIOD_OVERLAP` with:

```json
{
  "error": {
    "code": "PERIOD_OVERLAP",
    "message": "...",
    "details": {
      "conflicts": [
        { "id": 12, "name": "Năm 2026 - Quý 1", "reason": "date_range" }
      ]
    }
  }
}
```

`reason` is one of `date_range`, `start_date`, `name`.

### 3.4 `POST /api/report-periods/generate`

Replaces the client-side `buildAnnualReportingPeriods()` as the source of truth.
The month-splitting algorithm moves to `@ecopark-hub/api-contract` so FE can still
render an instant preview, and BE uses the same function.

```ts
type GenerateReportPeriodsRequest = {
  year: number; // 2000–2100
  cycleTypes: RecurringReportCycleType[]; // 1–6 distinct values, no 'supplementary'
  skipExisting: boolean; // default true
  dryRun: boolean; // default false
};

type GenerateReportPeriodsResponse = {
  created: ReportPeriod[]; // empty when dryRun
  planned: Array<{
    name: string;
    cycleType: RecurringReportCycleType;
    startDate: string;
    endDate: string;
    submissionDeadline: string; // always end of endDate (2.1)
    outcome: 'create' | 'skip_existing';
    skipReason: 'date_range' | 'start_date' | 'name' | null; // null when outcome is 'create'
    conflictWithId: number | null; // the existing period that caused the skip
  }>;
};
```

Every generated period gets the default deadline (end of `endDate`). An admin
changes individual deadlines afterwards with `PATCH`.

Naming follows the current UI:

| Cycle            | Name pattern                     |
| ---------------- | -------------------------------- |
| `monthly`        | `Năm {year} - Tháng {MM}`        |
| `bimonthly`      | `Năm {year} - Đợt {n} (2 tháng)` |
| `quarterly`      | `Năm {year} - Quý {n}`           |
| `every_4_months` | `Năm {year} - Đợt {n} (4 tháng)` |
| `biannual`       | `Năm {year} - Bán niên {n}`      |
| `annual`         | `Năm {year} - Cả năm`            |

Behaviour:

- `skipExisting: true` (default) — a planned period that conflicts with an
  existing one under any rule of 2.5 is marked `skip_existing` with its
  `skipReason` and `conflictWithId`; the rest are created. This covers:
  - a non-archived period of the same cycle whose range overlaps (`date_range`);
  - an **archived** period of the same cycle and start date (`start_date`),
    which would otherwise violate the DB unique constraint;
  - any non-archived period with the same name (`name`).
- `skipExisting: false` — any conflict fails the whole request with
  `PERIOD_OVERLAP` (`details.conflicts` as in 3.3); nothing is created.
- `dryRun: true` runs the same checks and returns `planned` without writing, so
  the preview shows exactly which periods will be created and which skipped.
- Response `201` when at least one period is created, `200` for `dryRun` or when
  everything was skipped (`created: []`).

Write strategy:

- One request, one transaction: all periods and their audit records commit
  together or not at all. FE never creates periods one request at a time.
- Inside the transaction the server writes in batches, not one row at a time
  (up to 28 periods when all six cycles are selected):
  1. one query loads every existing period that could conflict with the planned
     set (same cycle types, ranges inside the year, archived included for the
     start-date rule, plus name matches);
  2. `reportPeriod.createManyAndReturn` inserts the remaining periods;
  3. `auditLog.createMany` writes one `report_period.created` row per period.
- **Concurrent change during generate.** If another admin creates a conflicting
  period between the check and the insert, the Serializable transaction fails
  (Prisma `P2034`) or the DB unique constraint fires (`P2002`). With
  `skipExisting: true` the server retries the whole transaction **once**: it
  re-runs the conflict check, skips the newly created period, and creates the
  rest. If the retry fails again, it returns `PERIOD_OVERLAP`. With
  `skipExisting: false` there is no retry.

### 3.5 `PATCH /api/report-periods/:periodId`

```ts
type UpdateReportPeriodRequest = Partial<{
  name: string;
  startDate: string;
  endDate: string;
  submissionDeadlineDate: string;
}>;
```

- At least one field is required (`VALIDATION_ERROR` otherwise).
- `cycleType` is immutable; to change it, delete and recreate.
- `startDate` / `endDate` changes require `reportCount === 0`, otherwise
  `PERIOD_IN_USE`. This keeps existing drafts and submitted `periodSnapshot`
  values consistent with the period.
- When `endDate` changes and `submissionDeadlineDate` is not sent, a deadline that
  was equal to the old default moves to the new `endDate`; a custom deadline is
  kept and must still satisfy `>= endDate`.
- `name` and `submissionDeadlineDate` may change at any time while not archived.
  Extending the deadline reopens the period for businesses; shortening it to a
  past date closes it immediately. The response is the updated `ReportPeriod`.
- Archived periods cannot be edited: `PERIOD_ARCHIVED` / 409. Unarchive first.
- Cross-field rules in 2.1 are validated against the merged (stored + patched)
  values.

Concurrency: admin-only, low contention, so the MVP uses last-write-wins without
`If-Match`. Revisit if more than one admin edits periods.

### 3.6 Archive and unarchive

`POST /api/report-periods/:periodId/archive` — body `{ "reason"?: string }` (max 500).

- Sets `archivedAt = now`, `archivedById = actor`.
- The period disappears from `GET /reports/setup`, and `draft` / `rejected`
  reports in it can no longer be edited (existing rule in `ReportsService`).
  `under_review` and `approved` reports remain readable and reviewable.
- Already archived: `PERIOD_ARCHIVED` / 409.
- Response `200` with the updated `ReportPeriod`.

`POST /api/report-periods/:periodId/unarchive` — no body.

- Clears `archivedAt` and `archivedById`.
- Re-runs the overlap rule; a conflicting active period returns `PERIOD_OVERLAP`.
- Not archived: `PERIOD_STATUS_INVALID` / 409.

### 3.7 `DELETE /api/report-periods/:periodId`

- Hard delete, allowed only when `reportCount === 0`; otherwise `PERIOD_IN_USE`
  with `details: { reportCount }`. FE then offers "Lưu trữ" instead.
- Response `204` with no body.
- The audit record keeps the deleted values in `metadata` (see 7).

### 3.8 `GET /api/report-periods/stats`

```ts
type ReportPeriodStats = {
  open: number;
  upcoming: number;
  closed: number;
  configurationRequired: number;
  archived: number;
  closedThisYear: number; // closed, startDate in the current VN year
};
```

Accepts the same `cycleType` and `year` filters as the list, not `status`/`search`.
The UI shows two KPI cards: "Kỳ báo cáo đang mở" (`open`) and "Kỳ báo cáo đã
hoàn thành năm nay" (`closedThisYear`).

### 3.9 `GET /api/report-periods/:periodId`

Returns `{ "data": ReportPeriod }`. Unknown or invalid ID returns `NOT_FOUND`/404.

### 3.10 `GET /api/report-periods/cycle-types`

```ts
type ReportCycleTypeOption = {
  id: number; // report_cycle_types.id
  code: ReportCycleType; // public code, e.g. biannual (DB semi_annual)
  name: string; // e.g. "2 tháng/lần", "Bổ sung"
  monthCount: number | null; // null only for supplementary
};
```

Returns `{ "data": ReportCycleTypeOption[] }` with every cycle type, ordered by
`monthCount` ascending with `NULL` (`supplementary`) last. Not paginated.

It exists because `report_cycle_types` ids come from the seed or the data
migration and differ between environments, while business requests still send
`reportCycleTypeId`. Admin business forms load their options here, map ids by
`code`, and drop `supplementary`. Static routes `stats` and `cycle-types` are
registered before `:periodId`.

## 4. Error codes

New codes to add to `packages/api-contract/src/error-catalog.ts` and
[error-contract.md](error-contract.md):

| Code                    | HTTP | Retryable | When                                                        |
| ----------------------- | ---- | --------- | ----------------------------------------------------------- |
| `PERIOD_OVERLAP`        | 409  | No        | Duplicate start date, overlapping range, or duplicate name. |
| `PERIOD_IN_USE`         | 409  | No        | Delete, or change of dates, on a period with reports.       |
| `PERIOD_ARCHIVED`       | 409  | No        | Editing or archiving an archived period.                    |
| `PERIOD_STATUS_INVALID` | 409  | No        | Unarchiving a period that is not archived.                  |
| `CYCLE_LOCKED_FOR_YEAR` | 409  | No        | Changing a business's cycle for the current year (2.7).     |

Existing codes reused: `VALIDATION_ERROR` (400), `UNAUTHORIZED` (401),
`FORBIDDEN` (403), `NOT_FOUND` (404). A Prisma `P2002` on
`(cycle_type_id, start_date)` maps to `PERIOD_OVERLAP`, not the generic `CONFLICT`.

## 5. Shared contract package

Add `packages/api-contract/src/report-periods.ts` and export it from `index.ts`:

- `reportCycleTypeSchema`, `recurringReportCycleTypeSchema`,
  `reportPeriodStatusSchema`
- `reportPeriodSchema` (response)
- `reportPeriodListQuerySchema` (extends `offsetPaginationQuerySchema`)
- `createReportPeriodRequestSchema`, `updateReportPeriodRequestSchema`,
  `generateReportPeriodsRequestSchema`, `archiveReportPeriodRequestSchema`
- `reportPeriodStatsSchema`
- `reportCycleTypeOptionSchema` (response of 3.10)
- `buildAnnualReportPeriods(year, cycleTypes)`, a pure function moved from
  `apps/web/src/features/reporting-periods/utils.ts`

The `cycleType` type in `ReportSetupPeriod` (`reports.ts`) switches to the shared
`ReportCycleType`, so setup and period management use one type.

Vietnamese validation messages stay in the web form schema; the shared schemas
carry structural rules only, consistent with `reports.ts`.

## 6. API module layout

New module `apps/api/src/modules/report-periods/` following
[module-template.md](module-template.md):

```text
report-periods.controller.ts   routes, @Roles, Zod parsing, envelopes
report-periods.service.ts      integrity rules (2.5), status checks, audit events
report-periods.repository.ts   queries, status-to-SQL filters, transactions
report-periods.mapper.ts       record -> ReportPeriod, code mapping, getPeriodStatus
report-periods.swagger.ts      OpenAPI DTOs aligned with Zod
index.ts
```

`getPeriodStatus`, `reportCalendarDate`, and the cycle code mapping move here (or
to a small shared file) and the reports module imports them through `index.ts`,
so both modules compute status the same way.

Other modules touched:

| Module       | Change                                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| `reports`    | Eligibility from 2.6 with `cyclesOfYear`; supplementary periods for businesses without a cycle.                |
| `businesses` | Reject `supplementary`; per-year lock (2.7); add `reportCycleLockedYear` to responses; audit the cycle change. |
| `portal`     | Same lock and validation on onboarding; `listReportCycleTypes()` excludes `supplementary`.                     |

## 7. Transactions and audit

Per [transactions-and-audit.md](transactions-and-audit.md), each mutation runs
the domain write and the audit insert in one repository transaction.

| Operation                         | Repository method                    | Audit `action`             | `entityType`    | `metadata`                                  |
| --------------------------------- | ------------------------------------ | -------------------------- | --------------- | ------------------------------------------- |
| Create                            | `createWithAudit`                    | `report_period.created`    | `report_period` | Created values                              |
| Generate                          | `generateWithAudit`                  | `report_period.created`    | `report_period` | Values plus `{ source: "generate", year }`  |
| Update                            | `updateWithAudit`                    | `report_period.updated`    | `report_period` | `{ before, after }` for changed fields only |
| Archive                           | `archiveWithAudit`                   | `report_period.archived`   | `report_period` | `{ reason }`                                |
| Unarchive                         | `unarchiveWithAudit`                 | `report_period.unarchived` | `report_period` | `{}`                                        |
| Delete                            | `deleteWithAudit`                    | `report_period.deleted`    | `report_period` | Full deleted values                         |
| Cycle change (businesses, portal) | existing business update transaction | `business.cycle_changed`   | `business`      | `{ from, to }`                              |

The overlap check, the report-count check, and the cycle lock check (2.7) run
inside the same transaction as the write. Use `SERIALIZABLE` isolation so two
concurrent creates of overlapping periods cannot both commit.

`AuditLogService` gains `recordManyInTransaction(transaction, events)` so
`generateWithAudit` writes all audit rows with one `createMany`; it reuses the
same metadata conversion as `recordInTransaction`.

No email or other external side effect is triggered by period changes in the MVP.

## 8. FE changes

- Replace `MOCK_REPORTING_PERIODS` / `MOCK_REPORTING_PERIOD_SUMMARY` with server
  data loaded via the BFF; list filtering and pagination move to query params.
- Cycle codes: rename `semiannual` to `biannual` and `fourMonthly` to
  `every_4_months`; keep `bimonthly` and `supplementary`.
- `CreateReportingPeriodDialog`: add an optional "Hạn nộp" date field, prefilled
  with `endDate` and kept in sync while the user has not edited it; map
  `PERIOD_OVERLAP` to a form error on `startDate` or `name`. For `supplementary`,
  show a hint that the round applies to all businesses.
- `GenerateAnnualReportingPeriodsDialog`: keep the existing summary (cycle cards
  and "Dự kiến khởi tạo: N kỳ", where N is the fixed per-year count of the selected
  cycles) and call `generate` once, without `dryRun`, on submit. Changing the year
  or cycle does not call the API. Keep `bimonthly`; never offer `supplementary`.
  No deadline input: deadlines follow `endDate`. After commit, show "Đã tạo
  {created} kỳ, bỏ qua {skipped} kỳ đã tồn tại". `dryRun` stays in the API for
  other clients.
- Status filter adds "Đã lưu trữ"; enable row actions "Chỉnh sửa", "Lưu trữ",
  "Xóa" based on `permissions`.
- Remove the "Thời gian tiếp nhận trung bình" card and `averageIntakeDays`.
- Business forms (`CreateBusinessForm`, `EditBusinessDialog`,
  `BusinessOnboardingForm`): load options from `GET /api/report-periods/cycle-types`
  (3.10), offer `bimonthly`, never `supplementary`. When
  `reportCycleLockedYear` is set, disable the cycle select and show "Chu kỳ báo
  cáo năm {year} đã cố định, có thể đổi từ 01/01/{year + 1}"; map
  `CYCLE_LOCKED_FOR_YEAR` to the same message.

## 9. Product decisions

### Decided (2026-11-26)

| #   | Question                                                                   | Decision                                                                      |
| --- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | Are `bimonthly` and "Bổ sung" (supplementary) periods needed?              | Yes. Both are added (2.3, 2.6).                                               |
| 2   | How is the default deadline calculated?                                    | Equal to `endDate` (end of day, VN) for now; admin may extend it per period.  |
| 3   | May a business submit after the deadline?                                  | No.                                                                           |
| 4   | Should reports be marked `overdue` automatically when the deadline passes? | Yes, in a later phase. Out of scope for this contract; needs a scheduled job. |
| 5   | What does "Thời gian tiếp nhận trung bình" measure?                        | Dropped. The card is removed.                                                 |
| 6   | Does a supplementary round apply to all businesses or only selected ones?  | All active businesses (2.6).                                                  |
| 7   | Email businesses when a period opens or the deadline changes?              | No.                                                                           |
| 8   | May a business change its cycle type at any time?                          | No. One cycle per calendar year, derived from the year of the periods (2.7).  |

For decision 4, this contract stays forward-compatible: `submissionDeadline` is
the single cut-off the future job will use, and period status already
distinguishes `closed`. When the job is built, extending a deadline must also
define whether `overdue` reports return to `draft`.

No Product questions remain open for this contract.

## 10. Test plan

API (Vitest + Supertest, PostgreSQL integration where noted):

- Role matrix: admin can mutate; officer/data_entry/viewer read-only; business 403.
- Create: validation paths; deadline defaults to end of `endDate`
  (23:59:59.999 Asia/Ho_Chi_Minh); deadline before `endDate` rejected; overlap by
  range, by start date, by name; supplementary may overlap other periods.
- Generate: all six recurring cycles; `supplementary` rejected; `dryRun` writes
  nothing; `skipExisting` true/false; all-or-nothing on failure; leap-year February;
  an archived period with the same start date is skipped with reason
  `start_date`; 28 periods are written with one period insert and one audit
  insert; a conflicting period created during the transaction (integration) is
  skipped after one retry and the rest are created.
- Update: date change blocked when reports exist; default deadline follows a new
  `endDate`; deadline extension reopens a closed period in `GET /reports/setup`.
- Setup eligibility: a business sees its recurring period plus open supplementary
  periods; a business without a cycle sees only supplementary periods; a business
  cannot draft after the deadline.
- Businesses (both `PATCH /businesses/:id` and `PUT /portal/business/onboarding`):
  `supplementary` rejected; change allowed with no recurring report this year;
  a `draft` recurring report this year locks it (`CYCLE_LOCKED_FOR_YEAR`); a
  supplementary report alone does not lock; a report from last year does not
  lock; same value is a no-op; `reportCycleLockedYear` matches the rule.
- Past-year cycle: after a switch in January 2027, setup for `data_entry` still
  lists 2026 periods of the cycle the business reported in during 2026.
- Archive: period removed from setup; draft step save then returns the existing
  period-not-eligible error; unarchive re-checks overlap.
- Delete: 204 without reports; `PERIOD_IN_USE` with reports.
- Every mutation writes exactly one audit row per period, rolled back with the
  mutation (integration).
- Status derivation at boundaries: day before `startDate`, `startDate`, the exact
  deadline instant, one millisecond after.

Web (Vitest + RTL):

- Dialog validation, deadline prefill and sync, server error mapping by `error.code`.
- Row actions disabled according to `permissions`.

## 11. Rollout order

1. Prisma migration, limited to cycle types (no change to `report_periods`,
   `businesses`, or `reports`):
   - add `bimonthly` and `supplementary` to `ReportCycleCode`;
   - make `report_cycle_types.month_count` nullable and replace the CHECK
     constraint `month_count IN (1, 3, 4, 6, 12)` with
     `month_count IS NULL OR month_count IN (1, 2, 3, 4, 6, 12)`;
   - insert the `bimonthly` ("2 tháng/lần", 2) and `supplementary` ("Bổ sung",
     `NULL`) rows in a second data migration with `ON CONFLICT (code) DO NOTHING`.
     PostgreSQL cannot use a new enum value in the transaction that added it, and
     existing environments run only `migrate deploy`, so the rows cannot come from
     the seed alone. The seed adds the same rows for fresh databases.
2. `api-contract`: schemas, error codes, shared `buildAnnualReportPeriods`.
3. Reports, businesses, and portal modules: the changes listed in 6 (shared cycle
   mapping and status, eligibility with `cyclesOfYear`, per-year lock, onboarding
   dropdown without `supplementary`).
4. Report periods module: read endpoints, then mutations with audit.
5. BFF routes and FE wiring; remove mocks.
6. Update [endpoints.md](endpoints.md), [error-contract.md](error-contract.md),
   [report-submission-contract.md](report-submission-contract.md) section 1,
   `docs/database/data-dictionary.md` (`month_count` nullable, new cycle codes),
   and `docs/specification.md` §4.7.
