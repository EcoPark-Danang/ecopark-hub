import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportSubmitConfirmDialog } from './ReportSubmitConfirmDialog';

describe('ReportSubmitConfirmDialog', () => {
  it('asks to submit the completed report and confirms on "Nộp báo cáo"', async () => {
    const onConfirm = vi.fn();
    render(
      <ReportSubmitConfirmDialog
        onConfirmAction={onConfirm}
        onOpenChangeAction={vi.fn()}
        open
      />,
    );

    expect(screen.getByText('Báo cáo đã hoàn thành')).toBeInTheDocument();
    expect(screen.getByText(/Dữ liệu bước 6 đã được lưu/)).toBeInTheDocument();
    expect(screen.getByText(/sẵn sàng để nộp/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Nộp báo cáo' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('closes on "Để sau" without submitting', async () => {
    const onConfirm = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <ReportSubmitConfirmDialog
        onConfirmAction={onConfirm}
        onOpenChangeAction={onOpenChange}
        open
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Để sau' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('disables both actions while submitting', () => {
    render(
      <ReportSubmitConfirmDialog
        isPending
        onConfirmAction={vi.fn()}
        onOpenChangeAction={vi.fn()}
        open
      />,
    );

    expect(screen.getByRole('button', { name: 'Để sau' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Đang nộp/ })).toBeDisabled();
  });
});
