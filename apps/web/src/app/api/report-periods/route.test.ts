import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  authenticatedFetch,
  authenticatedFetchPaginated,
} from '@/lib/api/authenticated-fetch';
import { ApiError } from '@/lib/api/errors';

import { GET, POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
  authenticatedFetchPaginated: vi.fn(),
}));

const paginatedMock = vi.mocked(authenticatedFetchPaginated);
const fetchMock = vi.mocked(authenticatedFetch);

const createBody = {
  name: 'Quý 1',
  cycleType: 'quarterly',
  startDate: '2026-01-01',
  endDate: '2026-03-31',
};

function postRequest(body: unknown): Request {
  return new Request('http://localhost:3001/api/report-periods', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('report periods list BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards the query string and returns data with pagination meta', async () => {
    const pagination = {
      type: 'offset' as const,
      page: 2,
      limit: 20,
      total: 25,
      totalPages: 2,
    };
    paginatedMock.mockResolvedValue({ data: [], pagination, meta: {} });

    const response = await GET(
      new Request(
        'http://localhost:3001/api/report-periods?status=open&page=2',
      ),
    );

    expect(paginatedMock).toHaveBeenCalledWith(
      '/report-periods?status=open&page=2',
      { method: 'GET', schema: expect.anything() },
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      data: [],
      meta: { pagination },
    });
  });

  it('maps an upstream PERIOD_OVERLAP envelope unchanged with 409', async () => {
    fetchMock.mockRejectedValue(
      new ApiError({
        status: 409,
        code: 'PERIOD_OVERLAP',
        message: 'Overlap',
        details: { reason: 'date_range' },
      }),
    );

    const response = await POST(postRequest(createBody));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'PERIOD_OVERLAP' },
    });
  });

  it('rejects an invalid create body before forwarding', async () => {
    const response = await POST(postRequest({ name: 'x' }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 201 for a created period', async () => {
    fetchMock.mockResolvedValue({ id: 1 });

    const response = await POST(postRequest(createBody));

    expect(response.status).toBe(201);
  });
});
