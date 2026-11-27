import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { buildReportPeriod } from '../test/report-period';
import { ArchiveReportingPeriodDialog } from './ArchiveReportingPeriodDialog';

const mocks = vi.hoisted(() => ({ archive: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useReportPeriods', () => ({
  useReportPeriodMutations: () => ({
    archive: { mutateAsync: mocks.archive, isPending: false },
  }),
}));

beforeEach(() => {
  mocks.archive.mockReset();
  mocks.archive.mockResolvedValue(buildReportPeriod());
});

function renderDialog() {
  const onOpenChangeAction = vi.fn();
  render(
    <ArchiveReportingPeriodDialog
      period={buildReportPeriod()}
      open
      onOpenChangeAction={onOpenChangeAction}
    />,
  );
  return { onOpenChangeAction, user: userEvent.setup() };
}

describe('ArchiveReportingPeriodDialog', () => {
  it('archives without a reason', async () => {
    const { onOpenChangeAction, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Lưu trữ kỳ' }));

    expect(mocks.archive).toHaveBeenCalledWith({ id: 12 });
    expect(onOpenChangeAction).toHaveBeenCalledWith(false);
  });

  it('sends the trimmed reason and caps it at 500 characters', async () => {
    const { user } = renderDialog();
    const reason = screen.getByLabelText(/Lý do/);

    expect(reason).toHaveAttribute('maxlength', '500');
    await user.type(reason, '  Kỳ nhập nhầm ');
    await user.click(screen.getByRole('button', { name: 'Lưu trữ kỳ' }));

    expect(mocks.archive).toHaveBeenCalledWith({
      id: 12,
      reason: 'Kỳ nhập nhầm',
    });
  });
});
