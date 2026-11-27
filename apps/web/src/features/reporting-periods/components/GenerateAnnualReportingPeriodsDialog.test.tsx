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
  it('shows the fixed period count without calling the API', () => {
    renderDialog();

    expect(screen.getByText('28 kỳ báo cáo')).toBeInTheDocument();
    expect(screen.getByText('4 kỳ (Q1 → Q4)')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Hạn nộp/)).not.toBeInTheDocument();
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it('counts only the selected cycle and still does not call the API', async () => {
    const { user } = renderDialog();

    await user.click(screen.getByRole('combobox', { name: /Loại chu kỳ/ }));
    await user.click(screen.getByRole('option', { name: 'Theo Quý - 4 kỳ' }));

    expect(screen.getByText('4 kỳ báo cáo')).toBeInTheDocument();
    expect(mocks.generate).not.toHaveBeenCalled();
  });

  it('offers the six recurring cycles and no supplementary option', async () => {
    const { user } = renderDialog();

    await user.click(screen.getByRole('combobox', { name: /Loại chu kỳ/ }));

    expect(
      screen.getByRole('option', { name: 'Đợt 2 tháng - 6 kỳ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', {
        name: '★ Tất cả các loại chu kỳ (Mặc định khuyến nghị - 28 kỳ)',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(7);
    expect(
      screen.queryByRole('option', { name: /Bổ sung/ }),
    ).not.toBeInTheDocument();
  });

  it('commits once with dryRun false and reports created and skipped counts', async () => {
    const { onOpenChangeAction, user } = renderDialog();
    mocks.generate.mockResolvedValueOnce({
      created: [{}, {}],
      planned: PREVIEW.planned,
    });

    await user.click(confirm());

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        'Đã tạo 2 kỳ, bỏ qua 1 kỳ đã tồn tại',
      ),
    );
    expect(mocks.generate).toHaveBeenCalledTimes(1);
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
      dryRun: false,
    });
    expect(onOpenChangeAction).toHaveBeenCalledWith(false);
  });

  it('shows the conflict and stays open when skipExisting is unchecked', async () => {
    const { onOpenChangeAction, user } = renderDialog();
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
    await user.click(confirm());

    expect(
      await screen.findByText(/Năm 2026 - Cả năm.*trùng/),
    ).toBeInTheDocument();
    expect(mocks.generate).toHaveBeenCalledWith(
      expect.objectContaining({ skipExisting: false, dryRun: false }),
    );
    expect(onOpenChangeAction).not.toHaveBeenCalledWith(false);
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
      'defaults to the Vietnam calendar year at %s',
      (instant, expectedYear) => {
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

        expect(
          screen.getByRole('combobox', { name: /Năm áp dụng/ }),
        ).toHaveTextContent(String(expectedYear));
      },
    );
  });
});
