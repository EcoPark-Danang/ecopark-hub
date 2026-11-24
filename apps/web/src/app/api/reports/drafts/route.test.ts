import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';

import { POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

function draftRequest(body: unknown) {
  return new Request('http://localhost:3001/api/reports/drafts', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/reports/drafts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards the business and period to BE', async () => {
    const summary = {
      id: 501,
      status: 'draft',
      version: 1,
      currentStep: 'general-production',
      completedSteps: [],
    };
    authenticatedFetchMock.mockResolvedValue(summary);

    const response = await POST(draftRequest({ businessId: 7, periodId: 2 }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: summary });
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/reports/drafts', {
      method: 'POST',
      body: { businessId: 7, periodId: 2 },
      schema: expect.anything(),
    });
  });

  it('rejects a body without a period before forwarding', async () => {
    const response = await POST(draftRequest({ businessId: 7 }));

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });

  it('keeps the BE conflict code', async () => {
    authenticatedFetchMock.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'REPORT_IMMUTABLE',
        message: 'Báo cáo không thể chỉnh sửa.',
      }),
    );

    const response = await POST(draftRequest({ businessId: 7, periodId: 2 }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'REPORT_IMMUTABLE' },
    });
  });
});
