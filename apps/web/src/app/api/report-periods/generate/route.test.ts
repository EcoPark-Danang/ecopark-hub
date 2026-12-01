import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetchWithStatus } from '@/lib/api/authenticated-fetch';

import { POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetchWithStatus: vi.fn(),
}));

const fetchMock = vi.mocked(authenticatedFetchWithStatus);
const result = { created: [], planned: [] };

function request(body: unknown): Request {
  return new Request('http://localhost:3001/api/report-periods/generate', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('report periods generate BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards upstream 200 for a dry run', async () => {
    fetchMock.mockResolvedValue({ data: result, status: 200 });

    const response = await POST(
      request({ year: 2026, cycleTypes: ['quarterly'], dryRun: true }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: result });
    expect(fetchMock).toHaveBeenCalledWith('/report-periods/generate', {
      method: 'POST',
      body: {
        year: 2026,
        cycleTypes: ['quarterly'],
        skipExisting: true,
        dryRun: true,
      },
      schema: expect.anything(),
    });
  });

  it('forwards upstream 201 when periods were created', async () => {
    fetchMock.mockResolvedValue({ data: result, status: 201 });

    const response = await POST(
      request({ year: 2026, cycleTypes: ['quarterly'] }),
    );

    expect(response.status).toBe(201);
  });

  it('rejects an invalid body with 400 before forwarding', async () => {
    const response = await POST(request({ year: 2026, cycleTypes: [] }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
