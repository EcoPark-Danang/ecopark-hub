import { ERROR_CATALOG, type ReportCycleType } from '@ecopark-hub/api-contract';

import type { Prisma } from '@generated/prisma/client.js';
import { AppError } from '@shared/errors/app-error.js';
import { ErrorCode } from '@shared/errors/error-code.js';

import { findReportedCyclesByYear, lockedYear } from './cycle-lock.js';
import { parseIsoDate, toPublicCycleCode, vnYear } from './period-rules.js';

export const BUSINESS_CYCLE_CHANGED_ACTION = 'business.cycle_changed';

/** Satisfied by both `PrismaService` and a transaction client. */
export type CycleChangeClient = Pick<
  Prisma.TransactionClient,
  'report' | 'reportCycleType'
>;

export type CycleChange = {
  from: ReportCycleType | null;
  to: ReportCycleType | null;
};

const CYCLE_PATH = 'reportCycleTypeId';

/**
 * Locks the business row until the transaction ends. Cycle changes and draft
 * creation both take it first, so the cycle lock check (contract 2.7) and the
 * first recurring report of a year cannot interleave.
 */
export async function lockBusinessRow(
  tx: Pick<Prisma.TransactionClient, '$queryRaw'>,
  businessId: number,
): Promise<void> {
  await tx.$queryRaw`SELECT id FROM businesses WHERE id = ${businessId} FOR UPDATE`;
}

function supplementaryCycleError(): AppError {
  return new AppError({
    code: ErrorCode.VALIDATION_ERROR,
    message: ERROR_CATALOG.VALIDATION_ERROR.message,
    status: 400,
    details: {
      issues: [
        {
          path: CYCLE_PATH,
          message: 'A business cannot use the supplementary cycle',
        },
      ],
    },
  });
}

function cycleLockedError(year: number): AppError {
  return new AppError({
    code: ErrorCode.CYCLE_LOCKED_FOR_YEAR,
    message: ERROR_CATALOG.CYCLE_LOCKED_FOR_YEAR.message,
    status: 409,
    details: { year, changeAllowedFrom: `${year + 1}-01-01` },
  });
}

function findCycleType(db: CycleChangeClient, id: number) {
  return db.reportCycleType.findUnique({
    where: { id },
    select: { code: true },
  });
}

/**
 * Rejects `supplementary` as a business cycle (contract 2.3). An unknown id
 * passes through so the write keeps its existing foreign-key behaviour.
 */
export async function assertAssignableCycleType(
  db: CycleChangeClient,
  cycleTypeId: number | null | undefined,
): Promise<void> {
  if (cycleTypeId === null || cycleTypeId === undefined) return;
  const cycleType = await findCycleType(db, cycleTypeId);
  if (cycleType?.code === 'supplementary') throw supplementaryCycleError();
}

/**
 * Validates a requested cycle and applies the per-year lock (contract 2.7).
 * Returns the change to audit, or null when the stored cycle stays the same.
 * Run it in the transaction that writes the cycle.
 */
export async function resolveCycleChange(
  db: CycleChangeClient,
  input: {
    businessId: number;
    current: number | null;
    next: number | null;
    now: Date;
  },
): Promise<CycleChange | null> {
  await assertAssignableCycleType(db, input.next);
  if (input.next === input.current) return null;

  const year = lockedYear(
    await findReportedCyclesByYear(db, input.businessId),
    input.now,
  );
  if (year !== null) throw cycleLockedError(year);

  const [from, to] = await Promise.all(
    [input.current, input.next].map((id) =>
      id === null ? null : findCycleType(db, id),
    ),
  );
  return {
    from: from ? toPublicCycleCode(from.code) : null,
    to: to ? toPublicCycleCode(to.code) : null,
  };
}

/** `reportCycleLockedYear` of one business. */
export async function findCycleLockedYear(
  db: Pick<Prisma.TransactionClient, 'report'>,
  businessId: number,
  now: Date,
): Promise<number | null> {
  return lockedYear(await findReportedCyclesByYear(db, businessId), now);
}

/**
 * `reportCycleLockedYear` for several businesses with one query: the current
 * VN year for those with a recurring report starting in it, otherwise null.
 */
export async function findCycleLockedYears(
  db: Pick<Prisma.TransactionClient, 'report'>,
  businessIds: readonly number[],
  now: Date,
): Promise<Map<number, number | null>> {
  const year = vnYear(now);
  const locked = new Map<number, number | null>(
    businessIds.map((id) => [id, null]),
  );
  if (businessIds.length === 0) return locked;

  const reports = await db.report.findMany({
    where: {
      businessId: { in: [...businessIds] },
      period: {
        is: {
          cycleType: { is: { code: { not: 'supplementary' } } },
          startDate: {
            gte: parseIsoDate(`${year}-01-01`),
            lt: parseIsoDate(`${year + 1}-01-01`),
          },
        },
      },
    },
    select: { businessId: true },
    distinct: ['businessId'],
  });
  for (const { businessId } of reports) locked.set(businessId, year);
  return locked;
}
