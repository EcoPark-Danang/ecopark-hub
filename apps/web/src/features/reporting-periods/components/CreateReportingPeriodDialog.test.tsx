import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CreateReportingPeriodDialog } from './CreateReportingPeriodDialog';

function renderDialog() {
  const onSubmitAction = vi.fn();
  render(
    <CreateReportingPeriodDialog
      open
      onOpenChangeAction={vi.fn()}
      onSubmitAction={onSubmitAction}
    />,
  );
  return { onSubmitAction, user: userEvent.setup() };
}

describe('CreateReportingPeriodDialog', () => {
  it('shows validation errors for missing fields', async () => {
    const { onSubmitAction, user } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Tạo kỳ báo cáo' }));

    expect(
      screen.getByText('Tên kỳ báo cáo phải có ít nhất 3 ký tự.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Vui lòng chọn ngày bắt đầu.')).toBeInTheDocument();
    expect(onSubmitAction).not.toHaveBeenCalled();
  });

  it('rejects an end date before the start date', async () => {
    const { onSubmitAction, user } = renderDialog();

    await user.type(screen.getByLabelText(/Tên kỳ báo cáo/), 'Kỳ thử nghiệm');
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-05-31');
    await user.type(screen.getByLabelText('Ngày kết thúc'), '2026-05-01');
    await user.click(screen.getByRole('button', { name: 'Tạo kỳ báo cáo' }));

    expect(
      screen.getByText('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'),
    ).toBeInTheDocument();
    expect(onSubmitAction).not.toHaveBeenCalled();
  });

  it('submits a valid period', async () => {
    const { onSubmitAction, user } = renderDialog();

    await user.type(screen.getByLabelText(/Tên kỳ báo cáo/), 'Kỳ thử nghiệm');
    await user.type(screen.getByLabelText('Ngày bắt đầu'), '2026-05-01');
    await user.type(screen.getByLabelText('Ngày kết thúc'), '2026-05-31');
    await user.click(screen.getByRole('button', { name: 'Tạo kỳ báo cáo' }));

    expect(onSubmitAction).toHaveBeenCalledWith({
      name: 'Kỳ thử nghiệm',
      cycleType: 'annual',
      startDate: '2026-05-01',
      endDate: '2026-05-31',
    });
  });
});
