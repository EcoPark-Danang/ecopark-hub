import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportWaterReuseStep } from './ReportWaterReuseStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportWaterReuseStep', () => {
  it('renders reuse requirements, readiness, symbiosis, and navigation', () => {
    render(<ReportWaterReuseStep />);

    expect(screen.getByText(/Bước 6 \/ 9/)).toBeInTheDocument();
    expect(
      screen.getByText(/Tiềm năng & nhu cầu tái sử dụng nước thải/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Mục đích tái sử dụng nước sau xử lý/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Cơ hội kết nối mạng lưới cộng sinh nước/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu nháp' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/5',
    );
  });

  it('shows obstacles when the enterprise is not ready', async () => {
    const user = userEvent.setup();
    render(<ReportWaterReuseStep />);

    await user.click(screen.getByLabelText('Không'));

    expect(
      screen.getByText(/Các trở ngại \/ khó khăn lớn nhất/),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Chi phí đầu tư trạm lọc/),
    ).toBeInTheDocument();
  });
});
