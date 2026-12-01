import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';

import { POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

function context(reportId: string) {
  return { params: Promise.resolve({ reportId }) };
}

function reviewRequest(body: unknown, ifMatch?: string) {
  return new Request('http://localhost:3001/api/reports/148/review', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: ifMatch ? { 'If-Match': ifMatch } : {},
  });
}

describe('POST /api/reports/[reportId]/review', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards approval without a comment and omits blank comment', async () => {
    const detail = { id: 148, status: 'approved', version: 8 };
    authenticatedFetchMock.mockResolvedValue(detail);

    const response = await POST(
      reviewRequest({ decision: 'approved', comment: '   ' }, '"7"'),
      context('148'),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: detail });
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/reports/148/review', {
      method: 'POST',
      body: { decision: 'approved' },
      headers: { 'If-Match': '"7"' },
      schema: expect.anything(),
    });
  });

  it('forwards rejection with a trimmed comment and If-Match header', async () => {
    const detail = {
      id: 148,
      status: 'rejected',
      version: 8,
      reviewNote: 'Bổ sung số liệu sản xuất.',
    };
    authenticatedFetchMock.mockResolvedValue(detail);

    const response = await POST(
      reviewRequest(
        { decision: 'rejected', comment: '  Bổ sung số liệu sản xuất.  ' },
        '"7"',
      ),
      context('148'),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: detail });
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/reports/148/review', {
      method: 'POST',
      body: {
        decision: 'rejected',
        comment: 'Bổ sung số liệu sản xuất.',
      },
      headers: { 'If-Match': '"7"' },
      schema: expect.anything(),
    });
  });

  it('leaves a missing If-Match header for the API to reject', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 148 });

    await POST(reviewRequest({ decision: 'approved' }), context('148'));

    expect(authenticatedFetchMock.mock.calls[0]![1]).not.toHaveProperty(
      'headers',
    );
  });

  it.each([
    ['abc', { decision: 'approved' }],
    ['0', { decision: 'approved' }],
    ['148', { decision: 'needs_revision', comment: 'Cần sửa' }],
    ['148', { decision: 'rejected' }],
    ['148', { decision: 'rejected', comment: '   ' }],
    ['148', { decision: 'approved', comment: 'a'.repeat(1001) }],
    ['148', { decision: 'approved', extra: true }],
  ])('rejects report %s or invalid body %j', async (reportId, body) => {
    const response = await POST(reviewRequest(body, '"7"'), context(reportId));

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });

  it('propagates API errors such as REPORT_EDIT_CONFLICT and FORBIDDEN', async () => {
    authenticatedFetchMock.mockRejectedValue(
      new ApiError({
        status: 412,
        code: 'REPORT_EDIT_CONFLICT',
        message: 'Báo cáo đã được thay đổi bởi người dùng khác.',
        details: { currentVersion: 9 },
      }),
    );

    const response = await POST(
      reviewRequest({ decision: 'approved' }, '"7"'),
      context('148'),
    );

    expect(response.status).toBe(412);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'REPORT_EDIT_CONFLICT',
        details: { currentVersion: 9 },
      },
    });
  });
});
