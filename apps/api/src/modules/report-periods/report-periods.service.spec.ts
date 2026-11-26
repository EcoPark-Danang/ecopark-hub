import { describe, expect, it, vi } from 'vitest';

import { AppError } from '@shared/errors/app-error.js';

import { ReportPeriodsMapper } from './report-periods.mapper.js';
import {
  type ReportPeriodRecord,
  type ReportPeriodsRepository,
  classifyPeriodConflict,
  planPeriodUpdate,
} from './report-periods.repository.js';
import { ReportPeriodsService } from './report-periods.service.js';

const deadlineOf = (isoDate: string) =>
  new Date(`${isoDate}T23:59:59.999+07:00`);

const record: ReportPeriodRecord = {
  id: 20,
  cycleTypeId: 3,
  name: 'Năm 2026 - Quý 1',
  startDate: new Date('2026-01-01'),
  endDate: new Date('2026-03-31'),
  submissionDeadline: deadlineOf('2026-03-31'),
  archivedAt: null,
  archivedById: null,
  createdAt: new Date('2025-12-20T03:00:00.000Z'),
  updatedAt: new Date('2025-12-20T03:00:00.000Z'),
  cycleType: { code: 'quarterly' },
  archivedBy: null,
  _count: { reports: 0 },
};

function errorOf(run: () => unknown): AppError {
  try {
    run();
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
  throw new Error('expected an AppError');
}

describe('ReportPeriodsService', () => {
  function setup() {
    const repository = {
      findCycleType: vi.fn().mockResolvedValue({ id: 3 }),
      createWithAudit: vi.fn().mockResolvedValue(record),
      updateWithAudit: vi.fn().mockResolvedValue(record),
    };
    const service = new ReportPeriodsService(
      repository as unknown as ReportPeriodsRepository,
      new ReportPeriodsMapper(),
    );
    return { repository, service };
  }

  it('creates a period with the default deadline at the end of endDate', async () => {
    const { repository, service } = setup();
    const result = await service.create(
      {
        name: 'Năm 2026 - Quý 1',
        cycleType: 'biannual',
        startDate: '2026-01-01',
        endDate: '2026-03-31',
      },
      { id: 42, role: 'admin' },
    );
    expect(repository.findCycleType).toHaveBeenCalledWith('semi_annual');
    expect(repository.createWithAudit).toHaveBeenCalledWith(
      {
        name: 'Năm 2026 - Quý 1',
        cycleTypeId: 3,
        isSupplementary: false,
        startDate: new Date('2026-01-01T00:00:00.000Z'),
        endDate: new Date('2026-03-31T00:00:00.000Z'),
        submissionDeadline: deadlineOf('2026-03-31'),
      },
      42,
    );
    expect(result.id).toBe(20);
  });

  it('uses an explicit deadline and flags supplementary periods', async () => {
    const { repository, service } = setup();
    await service.create(
      {
        name: 'Đợt bổ sung',
        cycleType: 'supplementary',
        startDate: '2026-04-01',
        endDate: '2026-04-30',
        submissionDeadlineDate: '2026-05-15',
      },
      { id: 42, role: 'admin' },
    );
    expect(repository.createWithAudit.mock.calls[0]?.[0]).toMatchObject({
      isSupplementary: true,
      submissionDeadline: deadlineOf('2026-05-15'),
    });
  });

  it('rejects an unknown cycle type on the cycleType path', async () => {
    const { repository, service } = setup();
    repository.findCycleType.mockResolvedValue(null);
    await expect(
      service.create(
        {
          name: 'Kỳ thử',
          cycleType: 'monthly',
          startDate: '2026-01-01',
          endDate: '2026-01-31',
        },
        { id: 42, role: 'admin' },
      ),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      details: { issues: [{ path: 'cycleType' }] },
    });
    expect(repository.createWithAudit).not.toHaveBeenCalled();
  });

  it('delegates updates to the repository', async () => {
    const { repository, service } = setup();
    await service.update(20, { name: 'Kỳ mới' }, { id: 42, role: 'admin' });
    expect(repository.updateWithAudit).toHaveBeenCalledWith(
      20,
      { name: 'Kỳ mới' },
      42,
    );
  });
});

describe('classifyPeriodConflict', () => {
  const input = {
    cycleTypeId: 3,
    isSupplementary: false,
    startDate: new Date('2026-04-01'),
    endDate: new Date('2026-06-30'),
    name: 'Năm 2026 - Quý 2',
  };
  const candidate = {
    id: 12,
    name: 'Khác',
    cycleTypeId: 3,
    startDate: new Date('2026-01-01'),
    endDate: new Date('2026-03-31'),
    archivedAt: null,
  };

  it('prefers start_date over date_range and name', () => {
    expect(
      classifyPeriodConflict(
        {
          ...candidate,
          name: 'Năm 2026 - Quý 2',
          startDate: input.startDate,
          endDate: input.endDate,
        },
        input,
      ),
    ).toBe('start_date');
  });

  it('prefers date_range over name', () => {
    expect(
      classifyPeriodConflict(
        {
          ...candidate,
          name: 'năm 2026 - quý 2',
          endDate: new Date('2026-04-01'),
        },
        input,
      ),
    ).toBe('date_range');
  });

  it('treats touching but not overlapping ranges as free', () => {
    expect(classifyPeriodConflict(candidate, input)).toBeNull();
  });

  it('only applies the start-date rule to archived periods', () => {
    const archived = { ...candidate, archivedAt: new Date() };
    expect(
      classifyPeriodConflict(
        { ...archived, startDate: input.startDate },
        input,
      ),
    ).toBe('start_date');
    expect(
      classifyPeriodConflict(
        {
          ...archived,
          name: input.name,
          endDate: new Date('2026-05-01'),
        },
        input,
      ),
    ).toBeNull();
  });

  it('skips the range rule for supplementary periods', () => {
    expect(
      classifyPeriodConflict(
        { ...candidate, endDate: new Date('2026-05-01') },
        { ...input, isSupplementary: true },
      ),
    ).toBeNull();
  });

  it('ignores the excluded period and other cycles for date rules', () => {
    const overlapping = { ...candidate, startDate: input.startDate };
    expect(
      classifyPeriodConflict(overlapping, { ...input, excludeId: 12 }),
    ).toBeNull();
    expect(
      classifyPeriodConflict({ ...overlapping, cycleTypeId: 4 }, input),
    ).toBeNull();
  });

  it('compares names case-insensitively after trimming', () => {
    expect(
      classifyPeriodConflict(
        { ...candidate, cycleTypeId: 4, name: ' NĂM 2026 - QUÝ 2 ' },
        input,
      ),
    ).toBe('name');
  });
});

describe('planPeriodUpdate', () => {
  it('moves a default deadline when endDate changes', () => {
    const plan = planPeriodUpdate(record, { endDate: '2026-04-30' });
    expect(plan.data).toEqual({
      endDate: new Date('2026-04-30T00:00:00.000Z'),
      submissionDeadline: deadlineOf('2026-04-30'),
    });
    expect(plan.before).toEqual({
      endDate: '2026-03-31',
      submissionDeadline: '2026-03-31T16:59:59.999Z',
    });
    expect(plan.checkConflicts).toBe(true);
  });

  it('keeps a custom deadline that still follows endDate', () => {
    const plan = planPeriodUpdate(
      { ...record, submissionDeadline: deadlineOf('2026-05-15') },
      { endDate: '2026-04-30' },
    );
    expect(plan.data).toEqual({
      endDate: new Date('2026-04-30T00:00:00.000Z'),
    });
  });

  it('rejects a custom deadline before the new endDate', () => {
    const error = errorOf(() =>
      planPeriodUpdate(
        { ...record, submissionDeadline: deadlineOf('2026-04-15') },
        { endDate: '2026-04-30' },
      ),
    );
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details?.issues).toEqual([
      expect.objectContaining({ path: 'submissionDeadlineDate' }),
    ]);
  });

  it('rejects a merged endDate before startDate', () => {
    const error = errorOf(() =>
      planPeriodUpdate(record, { startDate: '2026-04-01' }),
    );
    expect(error.details?.issues).toEqual([
      expect.objectContaining({ path: 'endDate' }),
    ]);
  });

  it('rejects date changes on a used period', () => {
    const used = { ...record, _count: { reports: 2 } };
    expect(
      errorOf(() => planPeriodUpdate(used, { startDate: '2026-01-02' })).code,
    ).toBe('PERIOD_IN_USE');
    expect(
      planPeriodUpdate(used, { startDate: '2026-01-01', name: 'Kỳ mới' }).data,
    ).toEqual({ name: 'Kỳ mới' });
  });

  it('keeps a legacy null deadline when endDate changes', () => {
    const plan = planPeriodUpdate(
      { ...record, submissionDeadline: null },
      { endDate: '2026-04-30' },
    );
    expect(plan.data).toEqual({
      endDate: new Date('2026-04-30T00:00:00.000Z'),
    });
  });

  it('does not check conflicts for a deadline-only change', () => {
    const plan = planPeriodUpdate(record, {
      submissionDeadlineDate: '2026-04-10',
    });
    expect(plan.checkConflicts).toBe(false);
    expect(plan.after).toEqual({
      submissionDeadline: '2026-04-10T16:59:59.999Z',
    });
  });
});
