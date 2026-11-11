import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ReportWaterReuseStep } from './ReportWaterReuseStep';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

describe('ReportWaterReuseStep', () => {
  it('renders reuse requirements and navigation without extra panels', () => {
    render(<ReportWaterReuseStep />);

    expect(screen.getByText(/Bước 6 \/ 9/)).toBeInTheDocument();
    expect(
      screen.getByText(/Tiềm năng & nhu cầu tái sử dụng nước thải/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Mục đích tái sử dụng nước sau xử lý/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Cơ hội kết nối mạng lưới cộng sinh nước/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Vui lòng ước tính theo công suất/),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Lưu nháp' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quay lại' })).toHaveAttribute(
      'href',
      '/doanh-nghiep/bao-cao/nop-bao-cao/5',
    );
  });

  it('renders the six reuse questions in the designed order', () => {
    render(<ReportWaterReuseStep />);

    const headings = [
      /^1\. Lưu lượng mong muốn/,
      /^2\. Mục đích tái sử dụng/,
      /^3\. Chất lượng nước tái sử dụng/,
      /^4\. Chi phí tối đa/,
      /^5\. DN có sẵn sàng/,
      /^6\. Các trở ngại/,
    ].map((pattern) => screen.getByText(pattern));

    headings.slice(1).forEach((heading, index) => {
      expect(
        headings[index]!.compareDocumentPosition(heading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
    expect(
      screen.getByLabelText('Thông số chất lượng ô nhiễm mong muốn'),
    ).toHaveValue('TSS ≤ 10 mg/L, BOD₅ ≤ 15 mg/L, COD ≤ 30 mg/L, pH 6.5 - 8.5');
    expect(screen.getByText('VNĐ/m³')).toBeInTheDocument();
  });

  it('always shows obstacles regardless of pilot readiness', () => {
    render(<ReportWaterReuseStep />);

    expect(
      screen.getByText(/Các trở ngại \/ khó khăn lớn nhất/),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/Chi phí đầu tư trạm lọc/),
    ).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('Nhập lý do / trở ngại khác...'),
    ).toBeInTheDocument();
  });
});
