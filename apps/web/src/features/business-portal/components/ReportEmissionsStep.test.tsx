import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportEmissionsStep } from './ReportEmissionsStep';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('ReportEmissionsStep', () => {
  it('renders emissions, GHG, reduction sections, and submit action', () => {
    render(<ReportEmissionsStep />);
    expect(screen.getByText(/Bước 9 \/ 9/)).toBeInTheDocument();
    expect(
      screen.getByText(/Nguồn phát sinh & quy mô khí thải/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Thông số ô nhiễm & hệ thống xử lý/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Hoàn tất & Nộp Báo Cáo/ }),
    ).toBeInTheDocument();
  });

  it('adds an emissions pollutant row locally', async () => {
    const user = userEvent.setup();
    render(<ReportEmissionsStep />);
    const initialRows = screen.getAllByRole('row').length;
    await user.click(
      screen.getByRole('button', { name: /Thêm chỉ tiêu ô nhiễm/ }),
    );
    expect(screen.getAllByRole('row')).toHaveLength(initialRows + 1);
  });
});
