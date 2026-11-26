import { describe, expect, it, vi } from 'vitest';

import {
  cycleScopeWhere,
  findReportedCyclesByYear,
  lockedYear,
} from './cycle-lock.js';

const supplementary = { cycleType: { is: { code: 'supplementary' } } };

describe('cycleScopeWhere', () => {
  it('matches supplementary periods or the current cycle when nothing is reported', () => {
    expect(cycleScopeWhere(5, [])).toEqual({
      OR: [supplementary, { cycleTypeId: 5 }],
    });
  });

  it('matches only supplementary periods without a current cycle', () => {
    expect(cycleScopeWhere(null, [])).toEqual({ OR: [supplementary] });
  });

  it('uses the reported cycle for a reported year and the current cycle elsewhere', () => {
    const year2026 = {
      gte: new Date('2026-01-01T00:00:00.000Z'),
      lt: new Date('2027-01-01T00:00:00.000Z'),
    };
    expect(cycleScopeWhere(7, [{ year: 2026, cycleTypeId: 6 }])).toEqual({
      OR: [
        supplementary,
        { cycleTypeId: { in: [6] }, startDate: year2026 },
        { cycleTypeId: 7, NOT: [{ startDate: year2026 }] },
      ],
    });
  });

  it('groups several reported cycles of one year and excludes every reported year', () => {
    const scope = cycleScopeWhere(7, [
      { year: 2025, cycleTypeId: 3 },
      { year: 2026, cycleTypeId: 6 },
      { year: 2025, cycleTypeId: 4 },
    ]);
    expect(scope.OR).toHaveLength(4);
    expect(scope.OR?.[1]).toMatchObject({ cycleTypeId: { in: [3, 4] } });
    expect(scope.OR?.[3]).toMatchObject({
      cycleTypeId: 7,
      NOT: [
        { startDate: { gte: new Date('2025-01-01T00:00:00.000Z') } },
        { startDate: { gte: new Date('2026-01-01T00:00:00.000Z') } },
      ],
    });
  });

  it('still scopes reported years when the current cycle is cleared', () => {
    expect(cycleScopeWhere(null, [{ year: 2026, cycleTypeId: 6 }]).OR).toEqual([
      supplementary,
      {
        cycleTypeId: { in: [6] },
        startDate: {
          gte: new Date('2026-01-01T00:00:00.000Z'),
          lt: new Date('2027-01-01T00:00:00.000Z'),
        },
      },
    ]);
  });
});

describe('lockedYear', () => {
  const reported = [{ year: 2026, cycleTypeId: 6 }];

  it('locks the current Vietnam year when it has a recurring report', () => {
    expect(lockedYear(reported, new Date('2026-12-31T16:59:00Z'))).toBe(2026);
  });

  it('unlocks once the Vietnam year rolls over', () => {
    expect(lockedYear(reported, new Date('2026-12-31T17:00:00Z'))).toBeNull();
  });
});

describe('findReportedCyclesByYear', () => {
  it('reads recurring report periods in one query and dedupes by year and cycle', async () => {
    const findMany = vi
      .fn()
      .mockResolvedValue([
        { period: { startDate: new Date('2026-01-01'), cycleTypeId: 6 } },
        { period: { startDate: new Date('2026-04-01'), cycleTypeId: 6 } },
        { period: { startDate: new Date('2025-10-01'), cycleTypeId: 6 } },
      ]);

    await expect(
      findReportedCyclesByYear({ report: { findMany } } as never, 101),
    ).resolves.toEqual([
      { year: 2026, cycleTypeId: 6 },
      { year: 2025, cycleTypeId: 6 },
    ]);
    expect(findMany).toHaveBeenCalledExactlyOnceWith({
      where: {
        businessId: 101,
        period: {
          is: { cycleType: { is: { code: { not: 'supplementary' } } } },
        },
      },
      select: { period: { select: { startDate: true, cycleTypeId: true } } },
    });
  });
});
