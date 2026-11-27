import type { ReportCycleType } from '@ecopark-hub/api-contract';

import type { Prisma } from '@generated/prisma/client.js';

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

/**
 * Why a requested cycle was refused. Repositories return it as a domain
 * outcome; services map it to an HTTP error (see cycle-change-errors.ts).
 */
export type CycleRejection =
  { status: 'supplementary_cycle' } | { status: 'cycle_locked'; year: number };

export type CycleChangeOutcome =
  { status: 'resolved'; change: CycleChange | null } | CycleRejection;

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

function findCycleType(db: CycleChangeClient, id: number) {
  return db.reportCycleType.findUnique({
    where: { id },
    select: { code: true },
  });
}

/**
 * False for `supplementary`, which a business cannot use (contract 2.3). An
 * unknown id is assignable so the write keeps its existing foreign-key
 * behaviour.
 */
export async function isAssignableCycleType(
  db: CycleChangeClient,
  cycleTypeId: number | null | undefined,
): Promise<boolean> {
  if (cycleTypeId === null || cycleTypeId === undefined) return true;
  const cycleType = await findCycleType(db, cycleTypeId);
  return cycleType?.code !== 'supplementary';
}

/**
 * Validates a requested cycle and applies the per-year lock (contract 2.7).
 * Resolves to the change to audit, or null when the stored cycle stays the
 * same; a refused cycle comes back as a `CycleRejection`. Run it in the
 * transaction that writes the cycle, before any write.
 */
export async function resolveCycleChange(
  db: CycleChangeClient,
  input: {
    businessId: number;
    current: number | null;
    next: number | null;
    now: Date;
  },
): Promise<CycleChangeOutcome> {
  if (!(await isAssignableCycleType(db, input.next))) {
    return { status: 'supplementary_cycle' };
  }
  if (input.next === input.current) return { status: 'resolved', change: null };

  const year = lockedYear(
    await findReportedCyclesByYear(db, input.businessId),
    input.now,
  );
  if (year !== null) return { status: 'cycle_locked', year };

  const [from, to] = await Promise.all(
    [input.current, input.next].map((id) =>
      id === null ? null : findCycleType(db, id),
    ),
  );
  return {
    status: 'resolved',
    change: {
      from: from ? toPublicCycleCode(from.code) : null,
      to: to ? toPublicCycleCode(to.code) : null,
    },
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
