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

function submitRequest(body: unknown, ifMatch?: string) {
  return new Request('http://localhost:3001/api/reports/77/submit', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: ifMatch ? { 'If-Match': ifMatch } : {},
  });
}

describe('POST /api/reports/[reportId]/submit', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards submission with its If-Match header', async () => {
    const detail = { id: 77, status: 'under_review', version: 10 };
    authenticatedFetchMock.mockResolvedValue(detail);

    const response = await POST(
      submitRequest({ confirmation: true }, '"9"'),
      context('77'),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: detail });
    expect(authenticatedFetchMock).toHaveBeenCalledWith('/reports/77/submit', {
      method: 'POST',
      body: { confirmation: true },
      headers: { 'If-Match': '"9"' },
      schema: expect.anything(),
    });
  });

  it('leaves a missing If-Match for the API to reject', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 77 });

    await POST(submitRequest({ confirmation: true }), context('77'));

    expect(authenticatedFetchMock.mock.calls[0]![1]).not.toHaveProperty(
      'headers',
    );
  });

  it.each([
    ['abc', { confirmation: true }],
    ['0', { confirmation: true }],
    ['77', { confirmation: false }],
    ['77', {}],
    ['77', { confirmation: true, extra: 'nope' }],
  ])('rejects report %s or invalid body %j', async (reportId, body) => {
    const response = await POST(submitRequest(body, '"9"'), context(reportId));

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });

  it('propagates API errors such as REPORT_NOT_READY and REPORT_EDIT_CONFLICT', async () => {
    authenticatedFetchMock.mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'REPORT_NOT_READY',
        message: 'Báo cáo chưa hoàn thành.',
        details: {
          issues: [{ path: 'steps.solid-waste', message: 'Chưa hoàn thành.' }],
        },
      }),
    );

    const response = await POST(
      submitRequest({ confirmation: true }, '"9"'),
      context('77'),
    );

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: 'REPORT_NOT_READY',
        details: {
          issues: [{ path: 'steps.solid-waste', message: 'Chưa hoàn thành.' }],
        },
      },
    });
  });
});
