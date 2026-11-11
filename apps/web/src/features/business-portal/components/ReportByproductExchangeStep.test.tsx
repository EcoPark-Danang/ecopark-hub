import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ReportByproductExchangeStep } from './ReportByproductExchangeStep';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe('ReportByproductExchangeStep', () => {
  it('renders partners, demand table, barriers, and sharing controls', () => {
    render(<ReportByproductExchangeStep />);
    expect(screen.getByText(/Bước 8 \/ 9/)).toBeInTheDocument();
    expect(
      screen.getByText(/Hiện Trạng Trao Đổi Chất Thải Rắn & Phế Phẩm/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Đơn vị đối tác #1/)).toBeInTheDocument();
    expect(screen.getByText(/Sẵn sàng chia sẻ dữ liệu/)).toBeInTheDocument();
  });

  it('hides partner details when exchange is set to not performed', async () => {
    const user = userEvent.setup();
    render(<ReportByproductExchangeStep />);
    await user.click(screen.getByLabelText('Chưa thực hiện'));
    expect(screen.queryByText(/Đơn vị đối tác #1/)).not.toBeInTheDocument();
  });
});
