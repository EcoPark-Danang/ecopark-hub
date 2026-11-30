import { beforeEach, describe, expect, it, vi } from 'vitest';

import { REPORT_STEP_KEYS } from '@ecopark-hub/api-contract';

import { apiFetch } from '@/lib/api/client';

import { submitReportReview } from './report-review.api';
import type { ReportReviewResponse } from './report-review.schema';

vi.mock('@/lib/api/client', () => ({
  apiFetch: vi.fn(),
}));

const apiFetchMock = vi.mocked(apiFetch);

function createApiResponse(
  overrides: Partial<ReportReviewResponse> = {},
): ReportReviewResponse {
  const progress = Object.fromEntries(
    REPORT_STEP_KEYS.map((key) => [
      key,
      { status: 'completed', completedAt: '2026-11-08T09:40:00.000Z' },
    ]),
  ) as ReportReviewResponse['progress'];
  const sections = Object.fromEntries(
    REPORT_STEP_KEYS.map((key) => [key, null]),
  ) as ReportReviewResponse['sections'];

  return {
    id: 148,
    status: 'approved',
    version: 8,
    progress,
    businessSnapshot: {
      name: 'Công ty Thép',
      taxCode: '0400123456',
      address: null,
    },
    periodSnapshot: { name: 'Đợt Q4/2026' },
    sections,
    submittedAt: '2026-11-08T09:40:00.000Z',
    reviewNote: null,
    ...overrides,
  };
}

describe('submitReportReview', () => {
  beforeEach(() => vi.clearAllMocks());

  it('posts approval with quoted If-Match and omits a blank comment', async () => {
    apiFetchMock.mockResolvedValue(createApiResponse({ status: 'approved' }));

    const detail = await submitReportReview({
      reportId: 148,
      version: 7,
      decision: 'approved',
      comment: '   ',
    });

    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/reports/148/review',
      {
        method: 'POST',
        body: { decision: 'approved' },
        headers: { 'If-Match': '"7"' },
      },
      expect.anything(),
    );
    expect(detail).toMatchObject({
      id: 148,
      status: 'approved',
      statusLabel: 'Đã duyệt',
      version: 8,
      reviewComment: '',
    });
  });

  it('posts rejection with trimmed comment and parses the returned review note', async () => {
    apiFetchMock.mockResolvedValue(
      createApiResponse({
        status: 'rejected',
        version: 8,
        reviewNote:
          '[TT chung & Sản xuất]\n- Bổ sung hoá đơn\n\n---\nĐề nghị giải trình',
      }),
    );

    const detail = await submitReportReview({
      reportId: 148,
      version: 7,
      decision: 'rejected',
      comment: '  Đề nghị giải trình  ',
    });

    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/reports/148/review',
      {
        method: 'POST',
        body: { decision: 'rejected', comment: 'Đề nghị giải trình' },
        headers: { 'If-Match': '"7"' },
      },
      expect.anything(),
    );
    expect(detail).toMatchObject({
      id: 148,
      status: 'rejected',
      statusLabel: 'Yêu cầu bổ sung',
      version: 8,
      reviewComment: 'Đề nghị giải trình',
      stepNotes: {
        'general-production': [
          expect.objectContaining({ content: 'Bổ sung hoá đơn' }),
        ],
      },
    });
  });
});
