import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type {
  ReportHistoryCounts,
  ReportHistoryListItem,
  ReportHistoryPagination,
} from '@ecopark-hub/api-contract';

import { BusinessReportHistory } from './BusinessReportHistory';

vi.mock('next/navigation', () => ({
  usePathname: () => '/doanh-nghiep/bao-cao/lich-su',
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const item: ReportHistoryListItem = {
  id: 12,
  business: { id: 14, name: 'Công ty TNHH Bao bì Thuận Phát' },
  period: { id: 5, name: 'Quý IV/2026' },
  submissionNumber: 2,
  createdBy: { id: 62, fullName: 'Trần Minh Quân' },
  submittedAt: '2026-11-08T16:40:00.000Z',
  status: 'under_review',
  review: null,
  newCommentCount: 0,
};

const counts: ReportHistoryCounts = {
  all: 1,
  draft: 0,
  under_review: 1,
  approved: 0,
  rejected: 0,
  overdue: 0,
};

const pagination: ReportHistoryPagination = {
  type: 'offset',
  page: 1,
  limit: 20,
  total: 1,
  totalPages: 1,
};

describe('BusinessReportHistory', () => {
  it('renders the contract-backed table and hides detail/comment affordances', () => {
    render(
      <BusinessReportHistory
        businessName={item.business.name}
        businessZoneName="KCN Hòa Khánh, Đà Nẵng"
        counts={counts}
        items={[item]}
        pagination={pagination}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Lịch sử nộp báo cáo' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Quý IV/2026')).toBeInTheDocument();
    expect(screen.getByText('Lần nộp')).toBeInTheDocument();
    expect(screen.getByText('Lần 2')).toBeInTheDocument();
    expect(screen.getAllByText('Đang thẩm định')).toHaveLength(2);
    expect(screen.getByRole('tab', { name: 'Tất cả 1' })).toHaveAttribute(
      'data-variant',
      'outline',
    );
    expect(
      screen.getByRole('link', { name: 'Lập báo cáo kỳ mới' }),
    ).toHaveAttribute('href', '/doanh-nghiep/bao-cao/nop-bao-cao');
    expect(screen.queryByText(/Góp ý/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Mở báo cáo/)).not.toBeInTheDocument();
  });
});
