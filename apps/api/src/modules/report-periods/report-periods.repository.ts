import { Inject, Injectable } from '@nestjs/common';

import {
  type GenerateReportPeriodsRequest,
  type RecurringReportCycleType,
  type ReportCycleType,
  type ReportPeriodListQuery,
  type ReportPeriodSkipReason,
  type ReportPeriodStats,
  type ReportPeriodStatus,
  type UpdateReportPeriodRequest,
} from '@ecopark-hub/api-contract';

import { Prisma, type ReportCycleCode } from '@generated/prisma/client.js';
import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import {
  isSerializationConflict,
  isUniqueViolationOn,
} from '@shared/prisma/prisma-errors.js';
import {
  endOfVnDay,
  formatIsoDate,
  parseIsoDate,
  reportCalendarDate,
  toDbCycleCode,
  toPublicCycleCode,
  vnYear,
} from '@shared/report-periods/period-rules.js';

// createManyAndReturn cannot include `_count`; a new period has no reports.
const REPORT_PERIOD_RELATIONS = {
  cycleType: { select: { code: true } },
  archivedBy: { select: { id: true, fullName: true } },
} satisfies Prisma.ReportPeriodIncludeCreateManyAndReturn;

const REPORT_PERIOD_INCLUDE = {
  ...REPORT_PERIOD_RELATIONS,
  _count: { select: { reports: true } },
} satisfies Prisma.ReportPeriodInclude;

/** Raised when a concurrent write took the same cycle and start date. */
const PERIOD_START_CONSTRAINT = {
  index: 'report_periods_cycle_type_id_start_date_key',
  fields: ['cycle_type_id', 'start_date'],
} as const;

export type ReportPeriodRecord = Prisma.ReportPeriodGetPayload<{
  include: typeof REPORT_PERIOD_INCLUDE;
}>;

export type ReportPeriodFilter = {
  cycleType?: ReportCycleType | undefined;
  year?: number | undefined;
};

/**
 * SQL form of `getPeriodStatus`; each branch must stay equivalent to the
 * evaluation order in period-rules (archived, configuration, upcoming, then
 * open or closed by deadline).
 */
export function statusWhere(
  status: ReportPeriodStatus,
  now: Date,
): Prisma.ReportPeriodWhereInput {
  const calendarDate = reportCalendarDate(now);
  switch (status) {
    case 'archived':
      return { archivedAt: { not: null } };
    case 'configuration_required':
      return { archivedAt: null, submissionDeadline: null };
    case 'upcoming':
      return {
        archivedAt: null,
        submissionDeadline: { not: null },
        startDate: { gt: calendarDate },
      };
    case 'open':
      return {
        archivedAt: null,
        startDate: { lte: calendarDate },
        submissionDeadline: { gte: now },
      };
    case 'closed':
      return {
        archivedAt: null,
        startDate: { lte: calendarDate },
        submissionDeadline: { lt: now },
      };
  }
}

// startDate is a DATE stored as UTC midnight, so a calendar year is a
// half-open UTC range.
function yearRange(year: number): Prisma.ReportPeriodWhereInput {
  return {
    startDate: {
      gte: parseIsoDate(`${year}-01-01`),
      lt: parseIsoDate(`${year + 1}-01-01`),
    },
  };
}

function yearConditions(
  filter: ReportPeriodFilter,
): Prisma.ReportPeriodWhereInput[] {
  return filter.year === undefined ? [] : [yearRange(filter.year)];
}

function filterWhere(
  filter: ReportPeriodFilter,
): Prisma.ReportPeriodWhereInput {
  const years = yearConditions(filter);
  return {
    ...(filter.cycleType
      ? { cycleType: { code: toDbCycleCode(filter.cycleType) } }
      : {}),
    ...(years.length > 0 ? { AND: years } : {}),
  };
}

export type PeriodConflictReason = 'date_range' | 'start_date' | 'name';

export type PeriodConflict = {
  id: number;
  name: string;
  reason: PeriodConflictReason;
};

export type PeriodConflictInput = {
  cycleTypeId: number;
  isSupplementary: boolean;
  startDate: Date;
  endDate: Date;
  name: string;
  excludeId?: number;
};

export type PeriodConflictCandidate = {
  id: number;
  name: string;
  cycleTypeId: number;
  startDate: Date;
  endDate: Date;
  archivedAt: Date | null;
};

export type CreateReportPeriodData = {
  name: string;
  cycleTypeId: number;
  isSupplementary: boolean;
  startDate: Date;
  endDate: Date;
  submissionDeadline: Date;
};

type PeriodSnapshot = Record<string, string | null>;

export type PeriodUpdatePlan = {
  status: 'planned';
  data: Prisma.ReportPeriodUpdateInput;
  before: PeriodSnapshot;
  after: PeriodSnapshot;
  checkConflicts: boolean;
  conflictInput: Omit<
    PeriodConflictInput,
    'cycleTypeId' | 'isSupplementary' | 'excludeId'
  >;
};

const CONFLICT_CANDIDATE_SELECT = {
  id: true,
  name: true,
  cycleTypeId: true,
  startDate: true,
  endDate: true,
  archivedAt: true,
} satisfies Prisma.ReportPeriodSelect;

function normalizePeriodName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Case-insensitive name equality for the conflict queries. Prisma renders an
 * insensitive `equals` as ILIKE on PostgreSQL, so `%`, `_` and `\` in a name
 * are escaped to keep the match literal; `classifyPeriodConflict` re-checks.
 */
function nameEqualsInsensitive(name: string): Prisma.StringFilter {
  return {
    equals: name.trim().replace(/[\\%_]/g, '\\$&'),
    mode: 'insensitive',
  };
}

/**
 * Integrity rules from the contract (2.5), one reason per existing period with
 * precedence start_date > date_range > name. Only the start-date rule sees
 * archived periods, matching the (cycle_type_id, start_date) DB constraint;
 * supplementary periods skip the date-range rule.
 */
export function classifyPeriodConflict(
  candidate: PeriodConflictCandidate,
  input: PeriodConflictInput,
): PeriodConflictReason | null {
  if (candidate.id === input.excludeId) return null;
  const sameCycle = candidate.cycleTypeId === input.cycleTypeId;
  if (
    sameCycle &&
    candidate.startDate.getTime() === input.startDate.getTime()
  ) {
    return 'start_date';
  }
  if (candidate.archivedAt !== null) return null;
  if (
    sameCycle &&
    !input.isSupplementary &&
    candidate.startDate <= input.endDate &&
    candidate.endDate >= input.startDate
  ) {
    return 'date_range';
  }
  if (normalizePeriodName(candidate.name) === normalizePeriodName(input.name)) {
    return 'name';
  }
  return null;
}

/**
 * Why a period write was refused. The repository returns these as domain
 * outcomes, before any write in the transaction; the service maps them to HTTP
 * errors (contract 4).
 */
export type PeriodFailure =
  | { status: 'not_found' }
  | { status: 'archived' }
  | { status: 'not_archived' }
  | { status: 'in_use'; reportCount: number | null }
  | { status: 'overlap'; conflicts: PeriodConflict[] }
  | {
      status: 'invalid_schedule';
      path: 'endDate' | 'submissionDeadlineDate';
      message: string;
    };

type OverlapFailure = Extract<PeriodFailure, { status: 'overlap' }>;

function overlap(conflicts: PeriodConflict[]): OverlapFailure {
  return { status: 'overlap', conflicts };
}

export type PeriodSaved = { status: 'saved'; period: ReportPeriodRecord };

function snapshotOf(fields: {
  name: string;
  startDate: Date;
  endDate: Date;
  submissionDeadline: Date | null;
}): PeriodSnapshot {
  return {
    name: fields.name,
    startDate: formatIsoDate(fields.startDate),
    endDate: formatIsoDate(fields.endDate),
    submissionDeadline: fields.submissionDeadline?.toISOString() ?? null,
  };
}

/**
 * Merges a PATCH body with the stored period (contract 3.5) and validates the
 * merged values. A deadline that equalled the old default follows a new
 * endDate; a custom deadline is kept and must still fall on or after endDate.
 */
export function planPeriodUpdate(
  current: Pick<
    ReportPeriodRecord,
    'name' | 'startDate' | 'endDate' | 'submissionDeadline' | '_count'
  >,
  patch: UpdateReportPeriodRequest,
):
  | PeriodUpdatePlan
  | Extract<PeriodFailure, { status: 'in_use' | 'invalid_schedule' }> {
  const name = patch.name?.trim() ?? current.name;
  const startDate =
    patch.startDate === undefined
      ? current.startDate
      : parseIsoDate(patch.startDate);
  const endDate =
    patch.endDate === undefined ? current.endDate : parseIsoDate(patch.endDate);
  const endChanged = endDate.getTime() !== current.endDate.getTime();
  const datesChanged =
    endChanged || startDate.getTime() !== current.startDate.getTime();

  if (datesChanged && current._count.reports > 0) {
    return { status: 'in_use', reportCount: null };
  }

  const followsDefault =
    current.submissionDeadline !== null &&
    current.submissionDeadline.getTime() ===
      endOfVnDay(formatIsoDate(current.endDate)).getTime();
  let submissionDeadline = current.submissionDeadline;
  if (patch.submissionDeadlineDate !== undefined) {
    submissionDeadline = endOfVnDay(patch.submissionDeadlineDate);
  } else if (endChanged && followsDefault) {
    submissionDeadline = endOfVnDay(formatIsoDate(endDate));
  }

  if (endDate < startDate) {
    return {
      status: 'invalid_schedule',
      path: 'endDate',
      message: 'endDate must not be before startDate',
    };
  }
  if (
    submissionDeadline !== null &&
    reportCalendarDate(submissionDeadline) < endDate
  ) {
    return {
      status: 'invalid_schedule',
      path: 'submissionDeadlineDate',
      message: 'submissionDeadlineDate must not be before endDate',
    };
  }

  const before = snapshotOf(current);
  const after = snapshotOf({ name, startDate, endDate, submissionDeadline });
  const changed = Object.keys(after).filter(
    (key) => before[key] !== after[key],
  );
  const pick = (snapshot: PeriodSnapshot) =>
    Object.fromEntries(changed.map((key) => [key, snapshot[key] ?? null]));

  return {
    status: 'planned',
    data: {
      ...(changed.includes('name') ? { name } : {}),
      ...(changed.includes('startDate') ? { startDate } : {}),
      ...(changed.includes('endDate') ? { endDate } : {}),
      ...(changed.includes('submissionDeadline') ? { submissionDeadline } : {}),
    },
    before: pick(before),
    after: pick(after),
    checkConflicts: ['name', 'startDate', 'endDate'].some((key) =>
      changed.includes(key),
    ),
    conflictInput: { name, startDate, endDate },
  };
}

export type ExistingPeriod = PeriodConflictCandidate;

/** One period from the annual split, resolved to DB values. */
export type PlannedPeriod = {
  name: string;
  cycleType: RecurringReportCycleType;
  cycleTypeId: number;
  startDate: Date;
  endDate: Date;
  submissionDeadline: Date;
};

export type PlannedOutcome = PlannedPeriod &
  (
    | { outcome: 'create'; skipReason: null; conflictWithId: null }
    | {
        outcome: 'skip_existing';
        skipReason: ReportPeriodSkipReason;
        conflictWithId: number;
      }
  );

const REASON_PRECEDENCE: Record<PeriodConflictReason, number> = {
  start_date: 0,
  date_range: 1,
  name: 2,
};

/**
 * Applies `classifyPeriodConflict` to each planned period against the existing
 * rows, keeping the strongest reason (start_date > date_range > name) and the
 * first existing period that has it. Planned periods are not checked against
 * each other: one annual split never overlaps within a cycle.
 */
export function classifyPlanned(
  planned: PlannedPeriod[],
  existing: ExistingPeriod[],
): PlannedOutcome[] {
  return planned.map((period): PlannedOutcome => {
    const input: PeriodConflictInput = {
      cycleTypeId: period.cycleTypeId,
      isSupplementary: false,
      startDate: period.startDate,
      endDate: period.endDate,
      name: period.name,
    };
    const conflict = existing.reduce<{
      id: number;
      reason: PeriodConflictReason;
    } | null>((best, candidate) => {
      const reason = classifyPeriodConflict(candidate, input);
      if (!reason) return best;
      if (best && REASON_PRECEDENCE[best.reason] <= REASON_PRECEDENCE[reason]) {
        return best;
      }
      return { id: candidate.id, reason };
    }, null);
    return conflict
      ? {
          ...period,
          outcome: 'skip_existing',
          skipReason: conflict.reason,
          conflictWithId: conflict.id,
        }
      : {
          ...period,
          outcome: 'create',
          skipReason: null,
          conflictWithId: null,
        };
  });
}

/** One `details.conflicts` entry per existing period that blocks the plan. */
function plannedConflicts(
  outcomes: PlannedOutcome[],
  existing: ExistingPeriod[],
): PeriodConflict[] {
  const names = new Map(existing.map((period) => [period.id, period.name]));
  const seen = new Set<number>();
  return outcomes.flatMap((outcome) => {
    if (outcome.outcome === 'create' || seen.has(outcome.conflictWithId)) {
      return [];
    }
    seen.add(outcome.conflictWithId);
    return [
      {
        id: outcome.conflictWithId,
        name: names.get(outcome.conflictWithId) ?? '',
        reason: outcome.skipReason,
      },
    ];
  });
}

function isPeriodRace(error: unknown): boolean {
  return (
    isSerializationConflict(error) ||
    isUniqueViolationOn(error, PERIOD_START_CONSTRAINT)
  );
}

type SerializableOptions = {
  /** Whether a race (P2034 or the start-date P2002) may be retried once. */
  retry: (error: unknown) => boolean;
  /** Conflicts returned with the overlap outcome when the race is final. */
  conflicts: () => Promise<PeriodConflict[]>;
};

export type GenerateOutcome =
  | {
      status: 'generated';
      created: ReportPeriodRecord[];
      planned: PlannedOutcome[];
    }
  | OverlapFailure;

@Injectable()
export class ReportPeriodsRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AuditLogService) private readonly audit: AuditLogService,
  ) {}

  findCycleType(code: ReportCycleCode): Promise<{ id: number } | null> {
    return this.prisma.reportCycleType.findUnique({
      where: { code },
      select: { id: true },
    });
  }

  findCycleTypes(
    codes: ReportCycleCode[],
  ): Promise<Array<{ id: number; code: ReportCycleCode }>> {
    return this.prisma.reportCycleType.findMany({
      where: { code: { in: codes } },
      select: { id: true, code: true },
    });
  }

  /**
   * Loads, in one query, every period a generate request could conflict with:
   * periods of the requested cycles whose range touches the year (archived
   * included, for the start-date rule) plus non-archived name matches.
   */
  findGenerateConflicts(
    tx: Prisma.TransactionClient,
    input: { year: number; cycleTypeIds: number[]; names: string[] },
  ): Promise<ExistingPeriod[]> {
    return tx.reportPeriod.findMany({
      where: {
        OR: [
          {
            cycleTypeId: { in: input.cycleTypeIds },
            startDate: { lte: parseIsoDate(`${input.year}-12-31`) },
            endDate: { gte: parseIsoDate(`${input.year}-01-01`) },
          },
          {
            archivedAt: null,
            OR: input.names.map((name) => ({
              name: nameEqualsInsensitive(name),
            })),
          },
        ],
      },
      select: CONFLICT_CANDIDATE_SELECT,
      orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
    });
  }

  async findConflicts(
    tx: Prisma.TransactionClient,
    input: PeriodConflictInput,
  ): Promise<PeriodConflict[]> {
    const { cycleTypeId, startDate, endDate } = input;
    // Names are stored trimmed, so an insensitive equality on the trimmed input
    // matches lower(trim(name)); classifyPeriodConflict re-checks every row.
    const candidates = await tx.reportPeriod.findMany({
      where: {
        ...(input.excludeId === undefined
          ? {}
          : { id: { not: input.excludeId } }),
        OR: [
          { cycleTypeId, startDate },
          ...(input.isSupplementary
            ? []
            : [
                {
                  cycleTypeId,
                  archivedAt: null,
                  startDate: { lte: endDate },
                  endDate: { gte: startDate },
                },
              ]),
          {
            archivedAt: null,
            name: nameEqualsInsensitive(input.name),
          },
        ],
      },
      select: CONFLICT_CANDIDATE_SELECT,
      orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
    });
    return candidates.flatMap((candidate) => {
      const reason = classifyPeriodConflict(candidate, input);
      return reason ? [{ id: candidate.id, name: candidate.name, reason }] : [];
    });
  }

  createWithAudit(
    data: CreateReportPeriodData,
    actorId: number,
  ): Promise<PeriodSaved | OverlapFailure> {
    const conflictInput: PeriodConflictInput = {
      cycleTypeId: data.cycleTypeId,
      isSupplementary: data.isSupplementary,
      startDate: data.startDate,
      endDate: data.endDate,
      name: data.name,
    };
    return this.runSerializable(
      async (tx) => {
        const conflicts = await this.findConflicts(tx, conflictInput);
        if (conflicts.length > 0) return overlap(conflicts);
        const period = await tx.reportPeriod.create({
          data: {
            name: data.name,
            cycleTypeId: data.cycleTypeId,
            startDate: data.startDate,
            endDate: data.endDate,
            submissionDeadline: data.submissionDeadline,
          },
          include: REPORT_PERIOD_INCLUDE,
        });
        await this.audit.recordInTransaction(tx, {
          actorId,
          action: 'report_period.created',
          entityType: 'report_period',
          entityId: period.id,
          metadata: {
            ...snapshotOf(period),
            cycleType: toPublicCycleCode(period.cycleType.code),
          },
        });
        return { status: 'saved', period };
      },
      {
        retry: isSerializationConflict,
        conflicts: () => this.findConflicts(this.prisma, conflictInput),
      },
    );
  }

  updateWithAudit(
    id: number,
    patch: UpdateReportPeriodRequest,
    actorId: number,
  ): Promise<PeriodSaved | PeriodFailure> {
    let conflictInput: PeriodConflictInput | undefined;
    return this.runSerializable(
      async (tx) => {
        const current = await tx.reportPeriod.findUnique({
          where: { id },
          include: REPORT_PERIOD_INCLUDE,
        });
        if (!current) return { status: 'not_found' };
        if (current.archivedAt !== null) return { status: 'archived' };
        const plan = planPeriodUpdate(current, patch);
        if (plan.status !== 'planned') return plan;
        // A PATCH that restates the stored values is a no-op: no write, no audit.
        if (Object.keys(plan.after).length === 0) {
          return { status: 'saved', period: current };
        }
        if (plan.checkConflicts) {
          conflictInput = {
            ...plan.conflictInput,
            cycleTypeId: current.cycleTypeId,
            isSupplementary: current.cycleType.code === 'supplementary',
            excludeId: id,
          };
          const conflicts = await this.findConflicts(tx, conflictInput);
          if (conflicts.length > 0) return overlap(conflicts);
        }
        const period = await tx.reportPeriod.update({
          where: { id },
          data: plan.data,
          include: REPORT_PERIOD_INCLUDE,
        });
        await this.audit.recordInTransaction(tx, {
          actorId,
          action: 'report_period.updated',
          entityType: 'report_period',
          entityId: id,
          metadata: { before: plan.before, after: plan.after },
        });
        return { status: 'saved', period };
      },
      {
        retry: isSerializationConflict,
        conflicts: async () =>
          conflictInput ? this.findConflicts(this.prisma, conflictInput) : [],
      },
    );
  }

  /**
   * Archives with a conditional `updateMany` so two concurrent archives cannot
   * both succeed: the row lock makes the second see `archivedAt` set and
   * update nothing, leaving exactly one audit row.
   */
  async archiveWithAudit(
    id: number,
    actorId: number,
    reason?: string,
  ): Promise<
    PeriodSaved | Extract<PeriodFailure, { status: 'not_found' | 'archived' }>
  > {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.reportPeriod.updateMany({
        where: { id, archivedAt: null },
        data: { archivedAt: new Date(Date.now()), archivedById: actorId },
      });
      if (count === 0) {
        const existing = await tx.reportPeriod.findUnique({
          where: { id },
          select: { id: true },
        });
        return existing ? { status: 'archived' } : { status: 'not_found' };
      }
      await this.audit.recordInTransaction(tx, {
        actorId,
        action: 'report_period.archived',
        entityType: 'report_period',
        entityId: id,
        metadata: { reason: reason ?? null },
      });
      // The row was just updated in this transaction, so it still exists.
      const period = await tx.reportPeriod.findUniqueOrThrow({
        where: { id },
        include: REPORT_PERIOD_INCLUDE,
      });
      return { status: 'saved', period };
    });
  }

  /**
   * Re-checks the integrity rules as if the period were created now with its
   * current values (contract 2.5); any conflict leaves it archived.
   */
  unarchiveWithAudit(
    id: number,
    actorId: number,
  ): Promise<PeriodSaved | PeriodFailure> {
    let conflictInput: PeriodConflictInput | undefined;
    return this.runSerializable(
      async (tx) => {
        const current = await tx.reportPeriod.findUnique({
          where: { id },
          include: REPORT_PERIOD_INCLUDE,
        });
        if (!current) return { status: 'not_found' };
        if (current.archivedAt === null) return { status: 'not_archived' };
        conflictInput = {
          cycleTypeId: current.cycleTypeId,
          isSupplementary: current.cycleType.code === 'supplementary',
          startDate: current.startDate,
          endDate: current.endDate,
          name: current.name,
          excludeId: id,
        };
        const conflicts = await this.findConflicts(tx, conflictInput);
        if (conflicts.length > 0) return overlap(conflicts);
        const period = await tx.reportPeriod.update({
          where: { id },
          data: { archivedAt: null, archivedBy: { disconnect: true } },
          include: REPORT_PERIOD_INCLUDE,
        });
        await this.audit.recordInTransaction(tx, {
          actorId,
          action: 'report_period.unarchived',
          entityType: 'report_period',
          entityId: id,
          metadata: {},
        });
        return { status: 'saved', period };
      },
      {
        retry: isSerializationConflict,
        conflicts: async () =>
          conflictInput ? this.findConflicts(this.prisma, conflictInput) : [],
      },
    );
  }

  /**
   * Hard-deletes a period without reports. A report inserted after the count
   * makes the period delete fail its foreign key (P2003), which is returned
   * as `in_use` too; only that call is mapped, so a foreign key failure from
   * the audit insert surfaces unchanged.
   */
  async deleteWithAudit(
    id: number,
    actorId: number,
  ): Promise<
    | { status: 'deleted' }
    | Extract<PeriodFailure, { status: 'not_found' | 'in_use' }>
  > {
    let reportInsertedConcurrently = false;
    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.reportPeriod.findUnique({
          where: { id },
          include: REPORT_PERIOD_INCLUDE,
        });
        if (!current) return { status: 'not_found' as const };
        if (current._count.reports > 0) {
          return {
            status: 'in_use' as const,
            reportCount: current._count.reports,
          };
        }
        try {
          await tx.reportPeriod.delete({ where: { id } });
        } catch (error) {
          reportInsertedConcurrently =
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2003';
          throw error;
        }
        await this.audit.recordInTransaction(tx, {
          actorId,
          action: 'report_period.deleted',
          entityType: 'report_period',
          entityId: id,
          metadata: {
            ...snapshotOf(current),
            cycleType: toPublicCycleCode(current.cycleType.code),
          },
        });
        return { status: 'deleted' as const };
      });
    } catch (error) {
      if (reportInsertedConcurrently) {
        const latest = await this.findById(id);
        return {
          status: 'in_use',
          reportCount: Math.max(latest?._count.reports ?? 0, 1),
        };
      }
      throw error;
    }
  }

  /**
   * Creates the non-conflicting planned periods and their audit rows in one
   * SERIALIZABLE transaction (contract 3.4): one conflict query, one
   * `createManyAndReturn`, one audit `createMany`. A dry run only classifies.
   */
  async generateWithAudit(
    input: GenerateReportPeriodsRequest,
    planned: PlannedPeriod[],
    actorId: number,
  ): Promise<GenerateOutcome> {
    const lookup = {
      year: input.year,
      cycleTypeIds: [...new Set(planned.map((period) => period.cycleTypeId))],
      names: planned.map((period) => period.name),
    };
    const classify = async (
      client: Prisma.TransactionClient,
    ): Promise<PlannedOutcome[] | OverlapFailure> => {
      const existing = await this.findGenerateConflicts(client, lookup);
      const outcomes = classifyPlanned(planned, existing);
      const conflicts = plannedConflicts(outcomes, existing);
      if (!input.skipExisting && conflicts.length > 0) {
        return overlap(conflicts);
      }
      return outcomes;
    };

    if (input.dryRun) {
      const outcomes = await classify(this.prisma);
      return Array.isArray(outcomes)
        ? { status: 'generated', created: [], planned: outcomes }
        : outcomes;
    }

    return this.runSerializable(
      async (tx): Promise<GenerateOutcome> => {
        const outcomes = await classify(tx);
        if (!Array.isArray(outcomes)) return outcomes;
        const toCreate = outcomes.filter(
          (outcome) => outcome.outcome === 'create',
        );
        if (toCreate.length === 0) {
          return { status: 'generated', created: [], planned: outcomes };
        }
        const rows = await tx.reportPeriod.createManyAndReturn({
          data: toCreate.map((period) => ({
            name: period.name,
            cycleTypeId: period.cycleTypeId,
            startDate: period.startDate,
            endDate: period.endDate,
            submissionDeadline: period.submissionDeadline,
          })),
          include: REPORT_PERIOD_RELATIONS,
        });
        const created: ReportPeriodRecord[] = rows.map((row) => ({
          ...row,
          _count: { reports: 0 },
        }));
        await this.audit.recordManyInTransaction(
          tx,
          created.map((period) => ({
            actorId,
            action: 'report_period.created',
            entityType: 'report_period',
            entityId: period.id,
            metadata: {
              ...snapshotOf(period),
              cycleType: toPublicCycleCode(period.cycleType.code),
              source: 'generate',
              year: input.year,
            },
          })),
        );
        return { status: 'generated', created, planned: outcomes };
      },
      {
        // The retry re-runs the conflict query and skips the new period.
        retry: () => input.skipExisting,
        conflicts: async () => {
          const existing = await this.findGenerateConflicts(
            this.prisma,
            lookup,
          );
          return plannedConflicts(classifyPlanned(planned, existing), existing);
        },
      },
    );
  }

  /**
   * Runs a period write under SERIALIZABLE isolation (contract 7). A
   * serialization failure or a (cycle_type_id, start_date) unique violation
   * means a concurrent write took the slot: it is retried once when
   * `options.retry` allows, otherwise returned as an overlap outcome with the
   * conflicts visible now. Any other error is rethrown.
   */
  private async runSerializable<T>(
    run: (tx: Prisma.TransactionClient) => Promise<T>,
    options: SerializableOptions,
  ): Promise<T | OverlapFailure> {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await this.prisma.$transaction(run, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (!isPeriodRace(error)) throw error;
        if (attempt === 0 && options.retry(error)) continue;
        return overlap(await options.conflicts());
      }
    }
  }

  async list(
    query: ReportPeriodListQuery,
    now: Date,
  ): Promise<{ items: ReportPeriodRecord[]; total: number }> {
    const search = query.search?.trim();
    const where: Prisma.ReportPeriodWhereInput = {
      ...filterWhere(query),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      ...(query.status ? statusWhere(query.status, now) : { archivedAt: null }),
    };
    const [items, total] = await Promise.all([
      this.prisma.reportPeriod.findMany({
        where,
        include: REPORT_PERIOD_INCLUDE,
        orderBy: [{ startDate: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.reportPeriod.count({ where }),
    ]);
    return { items, total };
  }

  listCycleTypes() {
    return this.prisma.reportCycleType.findMany({
      orderBy: [{ monthCount: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
      select: { id: true, code: true, name: true, monthCount: true },
    });
  }

  async stats(
    filter: ReportPeriodFilter,
    now: Date,
  ): Promise<ReportPeriodStats> {
    const base = filterWhere(filter);
    const countStatus = (status: ReportPeriodStatus) =>
      this.prisma.reportPeriod.count({
        where: { ...base, ...statusWhere(status, now) },
      });
    const closedThisYear = this.prisma.reportPeriod.count({
      where: {
        ...base,
        ...statusWhere('closed', now),
        AND: [...yearConditions(filter), yearRange(vnYear(now))],
      },
    });
    const [
      open,
      upcoming,
      closed,
      configurationRequired,
      archived,
      closedThisYearCount,
    ] = await Promise.all([
      countStatus('open'),
      countStatus('upcoming'),
      countStatus('closed'),
      countStatus('configuration_required'),
      countStatus('archived'),
      closedThisYear,
    ]);
    return {
      open,
      upcoming,
      closed,
      configurationRequired,
      archived,
      closedThisYear: closedThisYearCount,
    };
  }

  findById(id: number): Promise<ReportPeriodRecord | null> {
    return this.prisma.reportPeriod.findUnique({
      where: { id },
      include: REPORT_PERIOD_INCLUDE,
    });
  }
}
