import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { buildReportPeriod } from '../test/report-period';
import { DeleteReportingPeriodDialog } from './DeleteReportingPeriodDialog';

const mocks = vi.hoisted(() => ({ remove: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useReportPeriods', () => ({
  useReportPeriodMutations: () => ({
    remove: { mutateAsync: mocks.remove, isPending: false },
  }),
}));

beforeEach(() => {
  mocks.remove.mockReset();
});

function renderDialog() {
  const onOpenChangeAction = vi.fn();
  const onArchiveInsteadAction = vi.fn();
  const period = buildReportPeriod();
  render(
    <DeleteReportingPeriodDialog
      period={period}
      open
      onOpenChangeAction={onOpenChangeAction}
      onArchiveInsteadAction={onArchiveInsteadAction}
    />,
  );
  return {
    onOpenChangeAction,
    onArchiveInsteadAction,
    period,
    user: userEvent.setup(),
  };
}

describe('DeleteReportingPeriodDialog', () => {
  it('deletes after confirmation', async () => {
    mocks.remove.mockResolvedValue(undefined);
    const { onOpenChangeAction, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Xóa kỳ báo cáo' }));

    expect(mocks.remove).toHaveBeenCalledWith(12);
    expect(onOpenChangeAction).toHaveBeenCalledWith(false);
  });

  it('offers archiving when the period is in use', async () => {
    mocks.remove.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'PERIOD_IN_USE',
        message: 'in use',
        details: { reportCount: 5 },
      }),
    );
    const { onArchiveInsteadAction, period, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Xóa kỳ báo cáo' }));

    expect(await screen.findByText(/đã có 5 báo cáo/)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Xóa kỳ báo cáo' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lưu trữ' }));
    expect(onArchiveInsteadAction).toHaveBeenCalledWith(period);
  });
});
