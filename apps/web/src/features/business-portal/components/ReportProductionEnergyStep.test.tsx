import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ReportProductionEnergyStep } from './ReportProductionEnergyStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportProductionEnergyStep', () => {
  beforeEach(() => {
    push.mockReset();
  });

  it('renders the five supplied production and energy sections', () => {
    render(<ReportProductionEnergyStep />);

    expect(
      screen.getByRole('heading', { name: '1. Lĩnh vực & Nhân lực' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: '2. Nguyên vật liệu & Công suất thiết kế',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: '3. Nước & Điện năng sử dụng (TB/tháng)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: '4. Nhiên liệu đốt trực tiếp (TB/tháng)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: '5. Chi phí năng lượng ước tính (VND/tháng)',
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('người')).toHaveLength(4);
    expect(screen.getByText('m³/tháng')).toBeInTheDocument();
    expect(screen.getAllByText('kWh/tháng')).toHaveLength(2);
    expect(screen.getAllByText('tấn/tháng')).toHaveLength(2);
    expect(screen.getByText('kg/tháng')).toBeInTheDocument();
    expect(screen.getByText('lít/tháng')).toBeInTheDocument();
    expect(screen.getAllByText('VND/tháng')).toHaveLength(3);
    expect(screen.getByText(/12 tháng gần nhất/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/1',
    );
  });

  it('continues to step three after valid required production input', async () => {
    const user = userEvent.setup();
    render(<ReportProductionEnergyStep />);

    await user.type(screen.getByLabelText('Lĩnh vực sản xuất chính'), 'Cơ khí');
    await user.type(screen.getByLabelText('Tổng số lao động/nhân viên'), '100');
    await user.type(screen.getByLabelText('Công nhân chính thức'), '90');
    await user.type(screen.getByLabelText('Vật liệu chính TB/tháng'), 'Thép');
    await user.type(screen.getByLabelText('Công suất nhà máy'), '10 tấn/ngày');
    await user.type(screen.getByLabelText('Nguồn nước'), 'Thủy cục KCN');
    await user.type(screen.getByLabelText('Nước sạch sử dụng'), '100');
    await user.type(screen.getByLabelText('Điện lưới quốc gia (EVN)'), '1000');
    await user.type(screen.getByLabelText('Chi phí tiền điện'), '1000000');
    await user.click(screen.getByRole('button', { name: 'Tiếp tục' }));

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith('/doanh-nghiep/bao-cao/nop-bao-cao/3');
    });
  });
});
