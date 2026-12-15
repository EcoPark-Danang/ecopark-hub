import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BusinessWorkspace } from './BusinessWorkspace';

const baseProps = {
  businessName: 'Công ty TNHH Hòa Khánh Eco',
  zoneName: 'KCN Hòa Khánh',
  reportingCycle: 'Quý IV/2026',
  reportStatus: 'Chưa nộp' as const,
  draft: {
    currentStep: 'wastewater-reuse' as const,
    completedSteps: [
      'general-production',
      'environment-eco-industrial',
    ] as const,
  },
  history: [],
};

describe('BusinessWorkspace', () => {
  it('shows the current cycle and resumable report progress after onboarding', () => {
    render(<BusinessWorkspace {...baseProps} />);

    expect(screen.getAllByText('Quý IV/2026')).toHaveLength(2);
    expect(
      screen.getByText(/Đang ở bước: Nước thải & tái sử dụng · 2\/6 bước/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Tiếp tục báo cáo' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao/3');
    expect(screen.getByRole('link', { name: /Xem thông tin/ })).toHaveAttribute(
      'href',
      '/doanh-nghiep/thong-tin',
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '33',
    );
  });

  it('sends a report without progress to the step 0 setup screen', () => {
    render(
      <BusinessWorkspace
        {...baseProps}
        draft={{ currentStep: 'general-production', completedSteps: [] }}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'Tiếp tục báo cáo' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao');
  });

  it('switches the primary action when the report is ready to submit', () => {
    render(
      <BusinessWorkspace
        {...baseProps}
        draft={{
          currentStep: 'emissions',
          completedSteps: [
            'general-production',
            'environment-eco-industrial',
            'wastewater-reuse',
            'solid-waste',
            'byproduct-exchange',
          ],
        }}
        reportStatus="Sẵn sàng nộp"
      />,
    );

    expect(screen.getByRole('link', { name: 'Nộp báo cáo' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/6',
    );
  });

  it('renders KPI summary, multi-year trend chart, breakdown charts, compliance alert, and recent history', () => {
    render(<BusinessWorkspace {...baseProps} />);

    expect(screen.getByText('Tải hệ thống XLNT')).toBeInTheDocument();
    expect(screen.getByText('Tổng chất thải rắn')).toBeInTheDocument();
    expect(screen.getByText('Tỷ lệ điện tái tạo')).toBeInTheDocument();
    expect(screen.getByText('Phát thải CO₂e & Hồ sơ')).toBeInTheDocument();

    expect(
      screen.getByRole('img', {
        name: 'Lưu lượng nước thải & nước tái sử dụng theo năm',
      }),
    ).toBeInTheDocument();

    // Switch time range to 3 years
    const range3yButton = screen.getByRole('button', { name: '3 năm' });
    fireEvent.click(range3yButton);
    expect(range3yButton).toHaveAttribute('aria-pressed', 'true');

    // Solid waste donut, wastewater comparison, actionable compliance reminder & recent history
    expect(
      screen.getByRole('img', { name: 'Biểu đồ cơ cấu chất thải rắn' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Hiệu quả xử lý nước thải')).toBeInTheDocument();
    expect(
      screen.queryByText('Checklist tuân thủ môi trường'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Cần hoàn thiện hồ sơ tuân thủ/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Xem hồ sơ tuân thủ/ }),
    ).toHaveAttribute('href', '/doanh-nghiep/thong-tin');
    expect(screen.getByText('Lịch sử báo cáo gần đây')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem tất cả' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/lich-su',
    );
  });
});
