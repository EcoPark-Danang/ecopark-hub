import { Inject, Injectable } from '@nestjs/common';

import {
  ERROR_CATALOG,
  type ReportCycleType,
  type ReportPeriodListQuery,
  type ReportPeriodStats,
  type ReportPeriodStatus,
  type UpdateReportPeriodRequest,
} from '@ecopark-hub/api-contract';

import { Prisma, type ReportCycleCode } from '@generated/prisma/client.js';
import { AuditLogService } from '@infrastructure/audit/audit-log.service.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';
import {
  endOfVnDay,
  formatIsoDate,
  parseIsoDate,
  reportCalendarDate,
  toDbCycleCode,
  toPublicCycleCode,
  vnYear,
} from '@shared/report-periods/period-rules.js';

const REPORT_PERIOD_INCLUDE = {
  cycleType: { select: { code: true } },
  archivedBy: { select: { id: true, fullName: true } },
  _count: { select: { reports: true } },
} satisfies Prisma.ReportPeriodInclude;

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

function validationError(path: string, message: string): AppError {
  return new AppError({
    code: ErrorCode.VALIDATION_ERROR,
    message: ERROR_CATALOG.VALIDATION_ERROR.message,
    status: 400,
    details: { issues: [{ path, message }] },
  });
}

function overlapError(conflicts: PeriodConflict[]): AppError {
  return new AppError({
    code: ErrorCode.PERIOD_OVERLAP,
    message: ERROR_CATALOG.PERIOD_OVERLAP.message,
    status: 409,
    details: { conflicts },
  });
}

function notFoundError(): AppError {
  return new AppError({
    code: ErrorCode.NOT_FOUND,
    message: 'Report period not found.',
    status: 404,
  });
}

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
): PeriodUpdatePlan {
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
    throw new AppError({
      code: ErrorCode.PERIOD_IN_USE,
      message: ERROR_CATALOG.PERIOD_IN_USE.message,
      status: 409,
    });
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
    throw validationError('endDate', 'endDate must not be before startDate');
  }
  if (
    submissionDeadline !== null &&
    reportCalendarDate(submissionDeadline) < endDate
  ) {
    throw validationError(
      'submissionDeadlineDate',
      'submissionDeadlineDate must not be before endDate',
    );
  }

  const before = snapshotOf(current);
  const after = snapshotOf({ name, startDate, endDate, submissionDeadline });
  const changed = Object.keys(after).filter(
    (key) => before[key] !== after[key],
  );
  const pick = (snapshot: PeriodSnapshot) =>
    Object.fromEntries(changed.map((key) => [key, snapshot[key] ?? null]));

  return {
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

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

function isSerializationConflict(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2034'
  );
}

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
            name: { equals: input.name.trim(), mode: 'insensitive' },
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
  ): Promise<ReportPeriodRecord> {
    const conflictInput: PeriodConflictInput = {
      cycleTypeId: data.cycleTypeId,
      isSupplementary: data.isSupplementary,
      startDate: data.startDate,
      endDate: data.endDate,
      name: data.name,
    };
    return this.runSerializable(
      () => conflictInput,
      async (tx) => {
        const conflicts = await this.findConflicts(tx, conflictInput);
        if (conflicts.length > 0) throw overlapError(conflicts);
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
        return period;
      },
    );
  }

  updateWithAudit(
    id: number,
    patch: UpdateReportPeriodRequest,
    actorId: number,
  ): Promise<ReportPeriodRecord> {
    let conflictInput: PeriodConflictInput | undefined;
    return this.runSerializable(
      () => conflictInput,
      async (tx) => {
        const current = await tx.reportPeriod.findUnique({
          where: { id },
          include: REPORT_PERIOD_INCLUDE,
        });
        if (!current) throw notFoundError();
        if (current.archivedAt !== null) {
          throw new AppError({
            code: ErrorCode.PERIOD_ARCHIVED,
            message: ERROR_CATALOG.PERIOD_ARCHIVED.message,
            status: 409,
          });
        }
        const plan = planPeriodUpdate(current, patch);
        if (plan.checkConflicts) {
          conflictInput = {
            ...plan.conflictInput,
            cycleTypeId: current.cycleTypeId,
            isSupplementary: current.cycleType.code === 'supplementary',
            excludeId: id,
          };
          const conflicts = await this.findConflicts(tx, conflictInput);
          if (conflicts.length > 0) throw overlapError(conflicts);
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
        return period;
      },
    );
  }

  /**
   * Runs a period write under SERIALIZABLE isolation (contract 7), retrying
   * once on a serialization failure. A unique violation or a second
   * serialization failure means a concurrent write took the slot, so it is
   * reported as PERIOD_OVERLAP with the conflicts visible now.
   */
  private async runSerializable<T>(
    conflictInput: () => PeriodConflictInput | undefined,
    run: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await this.prisma.$transaction(run, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (isSerializationConflict(error) && attempt === 0) continue;
        if (!isSerializationConflict(error) && !isUniqueViolation(error)) {
          throw error;
        }
        const input = conflictInput();
        throw overlapError(
          input ? await this.findConflicts(this.prisma, input) : [],
        );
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
