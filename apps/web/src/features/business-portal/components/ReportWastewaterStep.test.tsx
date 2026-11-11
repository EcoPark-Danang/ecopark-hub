import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportWastewaterStep } from './ReportWastewaterStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportWastewaterStep', () => {
  it('renders the wastewater sections, tables, attachment picker, and navigation', () => {
    render(<ReportWastewaterStep />);

    expect(screen.getByText(/Bước 5 \/ 9/)).toBeInTheDocument();
    expect(
      screen.getByText(/Lưu lượng nước thải phát sinh/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Công suất & Phân bổ hệ thống/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Nồng độ đặc trưng chất ô nhiễm/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Thêm công đoạn phát sinh/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('KQ_QuanTrac_Q4_2024.pdf')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu nháp' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/4',
    );
  });

  it('orders the five numbered sections as designed with live summaries', () => {
    render(<ReportWastewaterStep />);

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
      .filter((text) => /^\d\. /.test(text ?? ''));
    expect(headings).toEqual([
      '1. Lưu lượng nước thải phát sinh & Phân bổ theo công đoạn',
      '2. Công suất & Phân bổ hệ thống xử lý nước thải tại chỗ',
      '3. Nồng độ đặc trưng chất ô nhiễm (Dòng vào & Dòng ra)',
      '4. Chi phí vận hành & Hiện trạng đấu nối nước thải',
      '5. Hồ sơ quan trắc & kết quả phân tích đính kèm',
    ]);
    expect(screen.getByText('Tổng: 70% (280 m³/ngày)')).toBeInTheDocument();
    expect(
      screen.getByText('Tổng công suất: 400 m³/ngày đêm'),
    ).toBeInTheDocument();
  });

  it('adds and removes a process row locally', async () => {
    const user = userEvent.setup();
    render(<ReportWastewaterStep />);

    await user.click(
      screen.getByRole('button', { name: /Thêm công đoạn phát sinh/ }),
    );
    expect(screen.getAllByPlaceholderText('Công đoạn mới...')).toHaveLength(3);

    await user.click(
      screen.getByRole('button', { name: 'Xóa công đoạn mới...' }),
    );
    expect(screen.getAllByPlaceholderText('Công đoạn mới...')).toHaveLength(2);
  });
});
