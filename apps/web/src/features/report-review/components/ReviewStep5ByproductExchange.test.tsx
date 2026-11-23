import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { createSampleReportReview } from '../data/sample-report-review';
import type { ReviewStep5ByproductExchangeData } from '../types';
import { ReviewStep5ByproductExchange } from './ReviewStep5ByproductExchange';

const sample = createSampleReportReview(148).steps['byproduct-exchange'];

describe('ReviewStep5ByproductExchange', () => {
  it('renders partners, material needs, barriers and network features', () => {
    render(<ReviewStep5ByproductExchange data={sample} />);

    expect(screen.getByText('Đã và đang trao đổi')).toBeInTheDocument();
    expect(
      screen.getByText('2 đối tác liên kết hoạt động'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Công ty TNHH Cơ Khí Hoà Khánh'),
    ).toBeInTheDocument();
    expect(screen.getByText('Định kỳ hàng tuần')).toBeInTheDocument();
    expect(screen.getByText('Miễn phí')).toBeInTheDocument();
    expect(screen.getByText('5 danh mục thu nhận')).toBeInTheDocument();
    expect(
      screen.queryByRole('columnheader', { name: 'Khối lượng & yêu cầu' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('Rào cản Pháp lý & Thủ tục cấp phép môi trường'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Sẵn sàng chia sẻ dữ liệu công khai lên sàn/),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Gợi ý đối tác kết nối tự động (Smart Matching AI)'),
    ).toBeInTheDocument();
  });

  it('labels the other exchange type', () => {
    const [partner] = sample.exchange.partners;
    render(
      <ReviewStep5ByproductExchange
        data={{
          ...sample,
          exchange: {
            ...sample.exchange,
            partners: [{ ...partner!, exchangeType: 'other' }],
          },
        }}
      />,
    );

    const cell = screen.getByRole('cell', { name: 'Khác' });
    expect(cell).toBeInTheDocument();
  });

  it('handles a business without exchanges and with "other" answers', () => {
    const data: ReviewStep5ByproductExchangeData = {
      ...sample,
      exchange: { hasExchanged: false, partners: [] },
      materialNeeds: [
        {
          materialType: 'Pallet gỗ thải',
          purpose: null,
          requirement: '5 tấn/tháng, độ ẩm < 20%',
        },
      ],
      barriers: {
        codes: ['other'],
        other: 'Chưa có kho trung chuyển',
        proposal: null,
      },
      network: { sharePublicData: false, features: [], featureOther: null },
    };

    render(<ReviewStep5ByproductExchange data={data} />);

    expect(screen.getByText('Chưa thực hiện')).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Tần suất' })).toBeNull();
    expect(
      screen.getByRole('columnheader', { name: 'Khối lượng & yêu cầu' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Khác: Chưa có kho trung chuyển'),
    ).toBeInTheDocument();
    expect(screen.getByText('Không có ý kiến đề xuất')).toBeInTheDocument();
    expect(
      screen.getByText('KHÔNG - Chưa sẵn sàng chia sẻ dữ liệu công khai'),
    ).toBeInTheDocument();
    expect(screen.getByText('Không chọn tính năng nào')).toBeInTheDocument();
  });
});
