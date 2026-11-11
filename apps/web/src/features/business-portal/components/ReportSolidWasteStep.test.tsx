import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportSolidWasteStep } from './ReportSolidWasteStep';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('ReportSolidWasteStep', () => {
  it('renders waste totals, tables, contracts, and navigation', () => {
    render(<ReportSolidWasteStep />);
    expect(screen.getByText(/Bước 7 \/ 9/)).toBeInTheDocument();
    expect(
      screen.getByText(/Quản Lý & Xử Lý Chất Thải Rắn/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Bảng kê chất thải rắn thông thường/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Hợp đồng thu gom/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu nháp' }),
    ).toBeInTheDocument();
  });

  it('adds a storage equipment row locally', async () => {
    const user = userEvent.setup();
    render(<ReportSolidWasteStep />);
    await user.click(
      screen.getByRole('button', { name: /Thêm thiết bị lưu trữ/ }),
    );
    expect(screen.getAllByDisplayValue('')).not.toHaveLength(0);
  });
});
