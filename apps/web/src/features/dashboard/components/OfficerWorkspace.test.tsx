import type { Route } from 'next';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ReportReviewQueueItem } from '@ecopark-hub/api-contract';

import { OfficerWorkspace } from './OfficerWorkspace';

const SAMPLE_QUEUE_ITEMS: ReportReviewQueueItem[] = [
  {
    id: 101,
    business: {
      id: 1,
      name: 'Công ty Cổ phần Thép Dana-Ý',
      zone: { id: 10, name: 'KCN Hòa Khánh' },
    },
    period: { id: 4, name: 'Quý IV/2026' },
    createdBy: null,
    submittedBy: { id: 21, fullName: 'Nguyễn Văn An' },
    submittedAt: '2026-11-08T09:40:00.000Z',
    status: 'under_review',
    version: 7,
  },
  {
    id: 102,
    business: {
      id: 2,
      name: 'Công ty TNHH Nhựa Miền Trung',
      zone: { id: 11, name: 'KCN Hòa Cầm' },
    },
    period: { id: 4, name: 'Quý IV/2026' },
    createdBy: null,
    submittedBy: { id: 22, fullName: 'Trần Minh Quân' },
    submittedAt: '2026-11-09T03:15:00.000Z',
    status: 'under_review',
    version: 3,
  },
  {
    id: 103,
    business: {
      id: 3,
      name: 'Xí nghiệp Bao Bì Carton Hải Vân',
      zone: { id: 12, name: 'KCN Liên Chiểu' },
    },
    period: { id: 4, name: 'Quý IV/2026' },
    createdBy: null,
    submittedBy: { id: 23, fullName: 'Lê Thị Hoa' },
    submittedAt: '2026-11-10T07:30:00.000Z',
    status: 'under_review',
    version: 2,
  },
];

describe('OfficerWorkspace', () => {
  it('renders priority review queue items linking to each report review screen', () => {
    render(
      <OfficerWorkspace
        anomalies={[{ label: 'Xả thải vượt ngưỡng', severity: 'Cao' }]}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        overdue={['Công ty Minh Phát']}
        reviewQueue={SAMPLE_QUEUE_ITEMS}
        reviewQueueTotal={5}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Báo cáo cần thẩm định ưu tiên' }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('3 báo cáo cần thẩm định ưu tiên'),
    ).toHaveTextContent('3');
    expect(
      screen.getByRole('link', { name: /Xem tất cả \(5\)/ }),
    ).toHaveAttribute('href', '/bao-cao/duyet');

    const firstReportLink = screen.getByRole('link', {
      name: /Công ty Cổ phần Thép Dana-Ý/,
    });
    expect(firstReportLink).toHaveAttribute('href', '/bao-cao/duyet/101/1');
    expect(firstReportLink).toHaveTextContent('Kỳ báo cáo: Quý IV/2026');
    expect(firstReportLink).toHaveTextContent('Nộp lúc: 08/11/2026 16:40');
    expect(firstReportLink).toHaveTextContent('KCN Hòa Khánh');
    expect(firstReportLink).toHaveTextContent('Thẩm định');

    expect(
      screen.getByRole('link', { name: /Công ty TNHH Nhựa Miền Trung/ }),
    ).toHaveAttribute('href', '/bao-cao/duyet/102/1');
    expect(
      screen.getByRole('link', { name: /Xí nghiệp Bao Bì Carton Hải Vân/ }),
    ).toHaveAttribute('href', '/bao-cao/duyet/103/1');

    expect(
      screen.getByRole('heading', { name: 'Quá hạn' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Tín hiệu bất thường' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Xả thải vượt ngưỡng')).toBeInTheDocument();
    expect(screen.getByText('Mức độ: Cao')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Tạo báo cáo doanh nghiệp' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao/1');
  });

  it('shows an empty state when there are no pending reports', () => {
    render(
      <OfficerWorkspace
        anomalies={[]}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        overdue={[]}
        reviewQueue={[]}
        reviewQueueTotal={0}
      />,
    );

    expect(
      screen.getByText('Không có báo cáo cần thẩm định'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Xem tất cả' })).toHaveAttribute(
      'href',
      '/bao-cao/duyet',
    );
  });

  it('shows an error alert when the review queue fails to load', () => {
    render(
      <OfficerWorkspace
        anomalies={[]}
        createReport={{
          href: '/doanh-nghiep/bao-cao/nop-bao-cao/1' as Route,
          label: 'Tạo báo cáo doanh nghiệp',
        }}
        overdue={[]}
        reviewQueue={[]}
        reviewQueueError="Không thể kết nối máy chủ."
        reviewQueueTotal={0}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Không thể tải danh sách báo cáo cần thẩm định.',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Không thể kết nối máy chủ.',
    );
  });
});
