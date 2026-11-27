import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { buildReportPeriod } from '../test/report-period';
import type { ReportPeriod } from '../types';
import { EditReportingPeriodDialog } from './EditReportingPeriodDialog';

const mocks = vi.hoisted(() => ({ update: vi.fn() }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../hooks/useReportPeriods', () => ({
  useReportPeriodMutations: () => ({
    update: { mutateAsync: mocks.update, isPending: false },
  }),
}));

function renderDialog(period: ReportPeriod = buildReportPeriod()) {
  const onOpenChangeAction = vi.fn();
  render(
    <EditReportingPeriodDialog
      period={period}
      open
      onOpenChangeAction={onOpenChangeAction}
    />,
  );
  return { onOpenChangeAction, user: userEvent.setup() };
}

const save = () => screen.getByRole('button', { name: 'Lưu thay đổi' });

beforeEach(() => {
  mocks.update.mockReset();
  mocks.update.mockResolvedValue(buildReportPeriod());
});

describe('EditReportingPeriodDialog', () => {
  it('prefills the form from the period', () => {
    renderDialog();

    expect(screen.getByLabelText(/Tên kỳ báo cáo/)).toHaveValue(
      'Năm 2026 - Quý 1',
    );
    expect(screen.getByLabelText('Ngày bắt đầu')).toHaveValue('2026-01-01');
    expect(screen.getByLabelText('Hạn nộp')).toHaveValue('2026-03-31');
  });

  it('disables the date fields when the schedule is locked', () => {
    renderDialog(
      buildReportPeriod({
        reportCount: 3,
        permissions: { canEditSchedule: false },
      }),
    );

    expect(screen.getByLabelText('Ngày bắt đầu')).toBeDisabled();
    expect(screen.getByLabelText('Ngày kết thúc')).toBeDisabled();
    expect(screen.getByLabelText(/Tên kỳ báo cáo/)).toBeEnabled();
    expect(screen.getByLabelText('Hạn nộp')).toBeEnabled();
  });

  it('sends only the changed fields', async () => {
    const { onOpenChangeAction, user } = renderDialog(
      buildReportPeriod({ permissions: { canEditSchedule: false } }),
    );

    const deadline = screen.getByLabelText('Hạn nộp');
    await user.clear(deadline);
    await user.type(deadline, '2026-04-15');
    await user.click(save());

    expect(mocks.update).toHaveBeenCalledWith({
      id: 12,
      input: { submissionDeadlineDate: '2026-04-15' },
    });
    expect(onOpenChangeAction).toHaveBeenCalledWith(false);
  });

  it('does not submit when nothing changed', async () => {
    const { user } = renderDialog();

    await user.click(save());

    expect(mocks.update).not.toHaveBeenCalled();
    expect(screen.getByText('Chưa có thay đổi nào.')).toBeInTheDocument();
  });

  it('shows a server error on the form', async () => {
    mocks.update.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'PERIOD_IN_USE',
        message: 'in use',
      }),
    );
    const { user } = renderDialog();

    await user.type(screen.getByLabelText(/Tên kỳ báo cáo/), ' mới');
    await user.click(save());

    expect(
      await screen.findByText('Kỳ báo cáo đã có báo cáo, không thể thay đổi.'),
    ).toBeInTheDocument();
  });

  it('shows the form error when the server rejects a field the form does not render', async () => {
    mocks.update.mockRejectedValue(
      new ApiError({
        status: 400,
        code: 'VALIDATION_ERROR',
        message: 'invalid',
        details: {
          issues: [{ path: 'cycleType', message: 'Unknown cycle type' }],
        },
      }),
    );
    const { onOpenChangeAction, user } = renderDialog();

    await user.type(screen.getByLabelText(/Tên kỳ báo cáo/), ' mới');
    await user.click(save());

    expect(await screen.findByRole('alert')).toHaveTextContent(/\S/);
    expect(onOpenChangeAction).not.toHaveBeenCalledWith(false);
  });

  describe('deadline sync', () => {
    async function changeEndDate(
      user: ReturnType<typeof userEvent.setup>,
      value: string,
    ) {
      const endDate = screen.getByLabelText('Ngày kết thúc');
      await user.clear(endDate);
      await user.type(endDate, value);
    }

    it('lets the server move a following deadline when it is untouched', async () => {
      const { user } = renderDialog();

      await changeEndDate(user, '2026-03-20');
      expect(screen.getByLabelText('Hạn nộp')).toHaveValue('2026-03-20');
      await user.click(save());

      expect(mocks.update).toHaveBeenCalledWith({
        id: 12,
        input: { endDate: '2026-03-20' },
      });
    });

    it('sends the deadline typed back to its old value after the end date moved', async () => {
      const { user } = renderDialog();

      await changeEndDate(user, '2026-03-20');
      const deadline = screen.getByLabelText('Hạn nộp');
      await user.clear(deadline);
      await user.type(deadline, '2026-03-31');
      await user.click(save());

      expect(mocks.update).toHaveBeenCalledWith({
        id: 12,
        input: { endDate: '2026-03-20', submissionDeadlineDate: '2026-03-31' },
      });
    });

    it('does not send a custom deadline when only the end date changes', async () => {
      const { user } = renderDialog(
        buildReportPeriod({ submissionDeadline: '2026-04-10T16:59:59.999Z' }),
      );

      await changeEndDate(user, '2026-03-20');
      expect(screen.getByLabelText('Hạn nộp')).toHaveValue('2026-04-10');
      await user.click(save());

      expect(mocks.update).toHaveBeenCalledWith({
        id: 12,
        input: { endDate: '2026-03-20' },
      });
    });

    it('sends the deadline when only the deadline changes', async () => {
      const { user } = renderDialog();

      const deadline = screen.getByLabelText('Hạn nộp');
      await user.clear(deadline);
      await user.type(deadline, '2026-04-05');
      await user.click(save());

      expect(mocks.update).toHaveBeenCalledWith({
        id: 12,
        input: { submissionDeadlineDate: '2026-04-05' },
      });
    });
  });
});
