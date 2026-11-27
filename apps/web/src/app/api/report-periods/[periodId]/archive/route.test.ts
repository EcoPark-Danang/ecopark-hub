import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const fetchMock = vi.mocked(authenticatedFetch);
const ctx = (periodId: string) => ({ params: Promise.resolve({ periodId }) });

function request(body?: unknown): Request {
  return new Request('http://localhost:3001/api/report-periods/5/archive', {
    method: 'POST',
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe('report period archive BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('treats an absent body as an empty object', async () => {
    fetchMock.mockResolvedValue({ id: 5 });

    const response = await POST(request(), ctx('5'));

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith('/report-periods/5/archive', {
      method: 'POST',
      body: {},
      schema: expect.anything(),
    });
  });

  it('forwards a reason', async () => {
    fetchMock.mockResolvedValue({ id: 5 });

    await POST(request({ reason: 'x' }), ctx('5'));

    expect(fetchMock).toHaveBeenCalledWith('/report-periods/5/archive', {
      method: 'POST',
      body: { reason: 'x' },
      schema: expect.anything(),
    });
  });

  it('rejects unknown body fields with 400 before forwarding', async () => {
    const response = await POST(request({ foo: 1 }), ctx('5'));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 404 NOT_FOUND for a malformed period id before forwarding', async () => {
    const response = await POST(request(), ctx('nope'));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: 'NOT_FOUND' },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
