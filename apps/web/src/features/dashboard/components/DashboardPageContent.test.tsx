import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

import { DashboardPageContent } from './DashboardPageContent';

const mockGetCurrentUser = vi.fn();
const mockGetReportReviewQueue = vi.fn();

vi.mock('@/lib/auth/current-user', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
}));

vi.mock('@/features/report-review/server', () => ({
  getReportReviewQueue: (...args: unknown[]) =>
    mockGetReportReviewQueue(...args),
}));

describe('DashboardPageContent (officer)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockGetCurrentUser.mockResolvedValue({
      status: 'authenticated',
      accessToken: 'officer-token',
      user: {
        id: 7,
        email: 'officer@ecopark.vn',
        fullName: 'Cán bộ A',
        role: 'officer',
      },
    });
  });

  it('loads the top 3 review queue items for officers and renders them', async () => {
    mockGetReportReviewQueue.mockResolvedValueOnce({
      data: {
        items: [
          {
            id: 55,
            business: {
              id: 1,
              name: 'Công ty Cổ phần Thép Dana-Ý',
              zone: { id: 2, name: 'KCN Hòa Khánh' },
            },
            period: { id: 5, name: 'Quý IV/2026' },
            createdBy: null,
            submittedBy: { id: 62, fullName: 'Nguyễn Văn An' },
            submittedAt: '2026-11-08T09:40:00.000Z',
            status: 'under_review',
            version: 7,
          },
        ],
      },
      pagination: {
        type: 'offset',
        page: 1,
        limit: 3,
        total: 5,
        totalPages: 2,
      },
    });

    const element = await DashboardPageContent();
    render(element);

    expect(mockGetReportReviewQueue).toHaveBeenCalledWith('officer-token', {
      page: 1,
      limit: 3,
    });
    expect(
      screen.getByRole('link', { name: /Công ty Cổ phần Thép Dana-Ý/ }),
    ).toHaveAttribute('href', '/bao-cao/duyet/55/1');
    expect(
      screen.getByRole('link', { name: /Xem tất cả \(5\)/ }),
    ).toHaveAttribute('href', '/bao-cao/duyet');
  });

  it('renders an inline error when the review queue API fails with ApiError', async () => {
    mockGetReportReviewQueue.mockRejectedValueOnce(
      new ApiError({
        status: 503,
        code: 'NETWORK_ERROR',
        message: 'Hệ thống tạm thời gián đoạn.',
      }),
    );

    const element = await DashboardPageContent();
    render(element);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Hệ thống tạm thời gián đoạn.',
    );
  });

  it('rethrows non-ApiError exceptions such as Next.js redirects', async () => {
    const redirectError = new Error('NEXT_REDIRECT');
    mockGetReportReviewQueue.mockRejectedValueOnce(redirectError);

    await expect(DashboardPageContent()).rejects.toBe(redirectError);
  });
});
