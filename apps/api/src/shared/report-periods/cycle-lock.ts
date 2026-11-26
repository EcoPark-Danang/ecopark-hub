import type { Prisma } from '@generated/prisma/client.js';

import { parseIsoDate, vnYear } from './period-rules.js';

/** Satisfied by both `PrismaService` and a transaction client. */
export type PrismaClientLike = Pick<Prisma.TransactionClient, 'report'>;

export type ReportedCycle = { year: number; cycleTypeId: number };

const SUPPLEMENTARY_SCOPE = {
  cycleType: { is: { code: 'supplementary' } },
} satisfies Prisma.ReportPeriodWhereInput;

/**
 * Distinct `(VN year of startDate, cycleTypeId)` pairs of the business's
 * reports (any status) on recurring periods. Supplementary reports never count.
 */
export async function findReportedCyclesByYear(
  db: PrismaClientLike,
  businessId: number,
): Promise<ReportedCycle[]> {
  const reports = await db.report.findMany({
    where: {
      businessId,
      period: {
        is: { cycleType: { is: { code: { not: 'supplementary' } } } },
      },
    },
    select: { period: { select: { startDate: true, cycleTypeId: true } } },
  });

  const seen = new Map<string, ReportedCycle>();
  for (const { period } of reports) {
    const year = vnYear(period.startDate);
    seen.set(`${year}:${period.cycleTypeId}`, {
      year,
      cycleTypeId: period.cycleTypeId,
    });
  }
  return [...seen.values()];
}

function yearRange(year: number): Prisma.DateTimeFilter {
  return {
    gte: parseIsoDate(`${year}-01-01`),
    lt: parseIsoDate(`${year + 1}-01-01`),
  };
}

/**
 * Periods whose cycle is the business's cycle for the period's year: the
 * reported cycles of a year that has recurring reports, otherwise the current
 * cycle. Supplementary periods always match.
 */
export function cycleScopeWhere(
  currentCycleTypeId: number | null,
  reported: readonly ReportedCycle[],
): Prisma.ReportPeriodWhereInput {
  const cyclesByYear = new Map<number, number[]>();
  for (const { year, cycleTypeId } of reported) {
    const cycles = cyclesByYear.get(year) ?? [];
    if (!cycles.includes(cycleTypeId)) cycles.push(cycleTypeId);
    cyclesByYear.set(year, cycles);
  }
  const years = [...cyclesByYear.keys()].sort((a, b) => a - b);

  const scopes: Prisma.ReportPeriodWhereInput[] = [
    SUPPLEMENTARY_SCOPE,
    ...years.map((year) => ({
      cycleTypeId: { in: cyclesByYear.get(year) ?? [] },
      startDate: yearRange(year),
    })),
  ];
  if (currentCycleTypeId !== null) {
    scopes.push(
      years.length === 0
        ? { cycleTypeId: currentCycleTypeId }
        : {
            cycleTypeId: currentCycleTypeId,
            NOT: years.map((year) => ({ startDate: yearRange(year) })),
          },
    );
  }
  return { OR: scopes };
}

/** The current VN year when the business already reported a recurring period in it. */
export function lockedYear(
  reported: readonly ReportedCycle[],
  now: Date,
): number | null {
  const year = vnYear(now);
  return reported.some((entry) => entry.year === year) ? year : null;
}
