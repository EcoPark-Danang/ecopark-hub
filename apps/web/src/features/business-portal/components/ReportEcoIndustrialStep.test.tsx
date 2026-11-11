import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportEcoIndustrialStep } from './ReportEcoIndustrialStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportEcoIndustrialStep', () => {
  it('renders step four awareness, readiness, support controls, and navigation', () => {
    render(<ReportEcoIndustrialStep />);

    expect(screen.getByText('Bước 4 / 9')).toBeInTheDocument();
    expect(
      screen.getByText(/Nhận thức & Sẵn sàng Chuyển đổi/),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Đã biết rõ' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Cao' })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: /Hỗ trợ Tài chính/ }),
    ).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Lưu nháp' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu & Tiếp tục' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/3',
    );
  });

  it('shows the reason field when the company is not ready', async () => {
    const user = userEvent.setup();
    render(<ReportEcoIndustrialStep />);

    await user.click(screen.getByRole('radio', { name: 'Không' }));

    expect(
      screen.getByPlaceholderText(/Nhập lý do chưa thể tham gia/),
    ).toBeInTheDocument();
  });
});
