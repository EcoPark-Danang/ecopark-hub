import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { POST } from './complete/route';
import { PATCH } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);

function context(reportId: string, stepKey: string) {
  return { params: Promise.resolve({ reportId, stepKey }) };
}

function stepRequest(body: unknown, ifMatch?: string) {
  return new Request('http://localhost:3001/api/reports/77/steps/x', {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: ifMatch ? { 'If-Match': ifMatch } : {},
  });
}

describe('report step BFF routes', () => {
  beforeEach(() => vi.clearAllMocks());

  it('forwards a draft with its If-Match header', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 77 });
    const body = { data: { contactName: 'A' } };

    const response = await PATCH(
      stepRequest(body, '"4"'),
      context('77', 'general-production'),
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith(
      '/reports/77/steps/general-production',
      {
        method: 'PATCH',
        body,
        headers: { 'If-Match': '"4"' },
        schema: expect.anything(),
      },
    );
  });

  it('forwards completion to the complete endpoint', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 77 });

    await POST(stepRequest({ data: {} }, '"5"'), context('77', 'emissions'));

    expect(authenticatedFetchMock).toHaveBeenCalledWith(
      '/reports/77/steps/emissions/complete',
      expect.objectContaining({
        method: 'POST',
        headers: { 'If-Match': '"5"' },
      }),
    );
  });

  it('leaves a missing If-Match for the API to reject', async () => {
    authenticatedFetchMock.mockResolvedValue({ id: 77 });

    await PATCH(stepRequest({ data: {} }), context('77', 'solid-waste'));

    expect(authenticatedFetchMock.mock.calls[0]![1]).not.toHaveProperty(
      'headers',
    );
  });

  it.each([
    ['abc', 'general-production', { data: {} }],
    ['77', 'unknown-step', { data: {} }],
    ['77', 'general-production', { contactName: 'A' }],
  ])(
    'rejects report %s, step %s or a body without data',
    async (reportId, stepKey, body) => {
      const response = await PATCH(
        stepRequest(body, '"1"'),
        context(reportId, stepKey),
      );

      expect(response.status).toBe(400);
      expect(authenticatedFetchMock).not.toHaveBeenCalled();
    },
  );
});
