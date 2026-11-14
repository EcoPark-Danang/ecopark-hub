import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ReportingPeriodManagement } from './ReportingPeriodManagement';

describe('ReportingPeriodManagement', () => {
  it('opens the annual creation dialog', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(
      screen.getByRole('button', { name: 'Tạo Kỳ Báo Cáo Theo Năm' }),
    );

    expect(
      within(screen.getByRole('dialog')).getByText('Tự Động Tạo Kỳ Báo Cáo'),
    ).toBeInTheDocument();
  });

  it('opens the single period creation dialog', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(
      screen.getByRole('button', { name: 'Tạo Mới Kỳ Báo Cáo' }),
    );

    expect(
      within(screen.getByRole('dialog')).getByText('Tạo Mới Kỳ Báo Cáo'),
    ).toBeInTheDocument();
  });

  it('adds a created period to the list', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    await user.click(
      screen.getByRole('button', { name: 'Tạo Mới Kỳ Báo Cáo' }),
    );
    const dialog = screen.getByRole('dialog');
    await user.type(
      within(dialog).getByLabelText(/Tên kỳ báo cáo/),
      'Năm 2026 - Bổ sung tháng 05',
    );
    await user.type(
      within(dialog).getByLabelText('Ngày bắt đầu'),
      '2026-05-01',
    );
    await user.type(
      within(dialog).getByLabelText('Ngày kết thúc'),
      '2026-05-31',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Tạo kỳ báo cáo' }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Năm 2026 - Bổ sung tháng 05')).toBeInTheDocument();
  });

  it('filters periods by status and search keyword', async () => {
    const user = userEvent.setup();
    render(<ReportingPeriodManagement />);

    expect(screen.getByText('Năm 2025 - Cả năm')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Sắp diễn ra' }));
    expect(screen.getByText('Năm 2026 - Bán niên 1')).toBeInTheDocument();
    expect(screen.queryByText('Năm 2025 - Cả năm')).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Tất cả' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Tìm kiếm kỳ báo cáo' }),
      'quý',
    );
    expect(screen.getByText('Năm 2026 - Quý 1')).toBeInTheDocument();
    expect(screen.queryByText('Năm 2026 - Tháng 05')).not.toBeInTheDocument();
  });
});
