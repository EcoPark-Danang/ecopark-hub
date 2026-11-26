import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import type { GenerateReportPeriodsResponse } from '../types';
import { GenerateAnnualReportingPeriodsDialog } from './GenerateAnnualReportingPeriodsDialog';

const mocks = vi.hoisted(() => ({ generate: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useReportPeriods', () => ({
  useReportPeriodMutations: () => ({
    generate: { mutateAsync: mocks.generate, isPending: false },
  }),
}));

type Planned = GenerateReportPeriodsResponse['planned'][number];

function planned(overrides: Partial<Planned> = {}): Planned {
  return {
    name: 'Năm 2026 - Quý 1',
    cycleType: 'quarterly',
    startDate: '2026-01-01',
    endDate: '2026-03-31',
    submissionDeadline: '2026-03-31T16:59:59.999Z',
    outcome: 'create',
    skipReason: null,
    conflictWithId: null,
    ...overrides,
  };
}

const PREVIEW: GenerateReportPeriodsResponse = {
  created: [],
  planned: [
    planned(),
    planned({
      name: 'Năm 2026 - Quý 2',
      startDate: '2026-04-01',
      endDate: '2026-06-30',
    }),
    planned({
      name: 'Năm 2026 - Cả năm',
      cycleType: 'annual',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      outcome: 'skip_existing',
      skipReason: 'name',
      conflictWithId: 4,
    }),
  ],
};

function renderDialog() {
  const onOpenChangeAction = vi.fn();
  render(
    <GenerateAnnualReportingPeriodsDialog
      open
      currentYear={2026}
      onOpenChangeAction={onOpenChangeAction}
    />,
  );
  return { onOpenChangeAction, user: userEvent.setup() };
}

const confirm = () =>
  screen.getByRole('button', { name: 'Tự động tạo kỳ báo cáo' });

beforeEach(() => {
  vi.mocked(toast.success).mockReset();
  mocks.generate.mockReset();
  mocks.generate.mockResolvedValue(PREVIEW);
});

describe('GenerateAnnualReportingPeriodsDialog', () => {
  it('previews through a dryRun call with the skipExisting choice', async () => {
    renderDialog();

    expect(await screen.findByText('2 kỳ báo cáo')).toBeInTheDocument();
    expect(screen.getByText('Năm 2026 - Quý 2')).toBeInTheDocument();
    expect(screen.getByText('Đã tồn tại, bỏ qua')).toBeInTheDocument();
    expect(mocks.generate).toHaveBeenCalledWith({
      year: 2026,
      cycleTypes: [
        'monthly',
        'bimonthly',
        'quarterly',
        'every_4_months',
        'biannual',
        'annual',
      ],
      skipExisting: true,
      dryRun: true,
    });
    expect(screen.queryByLabelText(/Hạn nộp/)).not.toBeInTheDocument();
  });

  it('offers the six recurring cycles and no supplementary option', async () => {
    const { user } = renderDialog();
    await screen.findByText('2 kỳ báo cáo');

    await user.click(screen.getByRole('combobox', { name: /Loại chu kỳ/ }));

    expect(
      screen.getByRole('option', { name: /6 lần \/ năm \(2 tháng\)/ }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(7);
    expect(
      screen.queryByRole('option', { name: /Bổ sung/ }),
    ).not.toBeInTheDocument();
  });

  it('commits with dryRun false and reports created and skipped counts', async () => {
    const { onOpenChangeAction, user } = renderDialog();
    await screen.findByText('2 kỳ báo cáo');
    mocks.generate.mockResolvedValueOnce({
      created: [{}, {}],
      planned: PREVIEW.planned,
    });

    await user.click(confirm());

    await waitFor(() =>
      expect(mocks.generate).toHaveBeenLastCalledWith(
        expect.objectContaining({ dryRun: false, skipExisting: true }),
      ),
    );
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Đã tạo 2 kỳ, bỏ qua 1 kỳ đã tồn tại',
      ),
    );
    expect(onOpenChangeAction).toHaveBeenCalledWith(false);
  });

  it('re-runs the preview when skipExisting is unchecked and blocks on a conflict', async () => {
    const { user } = renderDialog();
    await screen.findByText('2 kỳ báo cáo');
    mocks.generate.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'PERIOD_OVERLAP',
        message: 'overlap',
        details: {
          conflicts: [{ id: 4, name: 'Năm 2026 - Cả năm', reason: 'name' }],
        },
      }),
    );

    await user.click(screen.getByRole('checkbox', { name: /Bỏ qua nếu/ }));

    expect(
      await screen.findByText(/Năm 2026 - Cả năm.*trùng/),
    ).toBeInTheDocument();
    expect(mocks.generate).toHaveBeenLastCalledWith(
      expect.objectContaining({ skipExisting: false, dryRun: true }),
    );
    expect(confirm()).toBeDisabled();
  });

  describe('default year', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllEnvs();
    });

    it.each([
      // 00:30 on 1 January 2027 in Vietnam, still 2026 in New York.
      ['2026-12-31T17:30:00.000Z', 2027],
      // 23:30 on 31 December 2026 in Vietnam, already 2027 in UTC+14.
      ['2026-12-31T16:30:00.000Z', 2026],
    ])(
      'previews the Vietnam calendar year at %s',
      async (instant, expectedYear) => {
        // Node applies a TZ change at runtime: run with a non-Vietnam zone.
        vi.stubEnv(
          'TZ',
          expectedYear === 2027 ? 'America/New_York' : 'Pacific/Kiritimati',
        );
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date(instant));

        render(
          <GenerateAnnualReportingPeriodsDialog
            open
            onOpenChangeAction={vi.fn()}
          />,
        );

        await waitFor(() =>
          expect(mocks.generate).toHaveBeenCalledWith(
            expect.objectContaining({ year: expectedYear, dryRun: true }),
          ),
        );
      },
    );
  });
});
