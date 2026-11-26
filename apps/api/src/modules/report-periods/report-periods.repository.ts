import { Inject, Injectable } from '@nestjs/common';

import type {
  ReportCycleType,
  ReportPeriodListQuery,
  ReportPeriodStats,
  ReportPeriodStatus,
} from '@ecopark-hub/api-contract';

import type { Prisma } from '@generated/prisma/client.js';
import { PrismaService } from '@infrastructure/prisma/prisma.service.js';
import {
  parseIsoDate,
  reportCalendarDate,
  toDbCycleCode,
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

@Injectable()
export class ReportPeriodsRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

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
