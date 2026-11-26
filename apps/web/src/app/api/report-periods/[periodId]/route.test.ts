import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { DELETE, PATCH } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const fetchMock = vi.mocked(authenticatedFetch);
const ctx = (periodId: string) => ({ params: Promise.resolve({ periodId }) });

describe('report period item BFF route', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 204 with no body on delete', async () => {
    fetchMock.mockResolvedValue(undefined);

    const response = await DELETE(
      new Request('http://localhost:3001/api/report-periods/5', {
        method: 'DELETE',
      }),
      ctx('5'),
    );

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(fetchMock).toHaveBeenCalledWith('/report-periods/5', {
      method: 'DELETE',
      schema: expect.anything(),
    });
  });

  it('rejects an invalid period id before forwarding', async () => {
    const response = await DELETE(
      new Request('http://localhost:3001/api/report-periods/nope'),
      ctx('nope'),
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forwards a valid patch', async () => {
    fetchMock.mockResolvedValue({ id: 5 });

    const response = await PATCH(
      new Request('http://localhost:3001/api/report-periods/5', {
        method: 'PATCH',
        body: JSON.stringify({ name: 'Quý 2' }),
      }),
      ctx('5'),
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith('/report-periods/5', {
      method: 'PATCH',
      body: { name: 'Quý 2' },
      schema: expect.anything(),
    });
  });
});
