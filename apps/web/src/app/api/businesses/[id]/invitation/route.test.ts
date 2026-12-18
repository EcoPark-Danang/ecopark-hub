import { beforeEach, describe, expect, it, vi } from 'vitest';

import { authenticatedFetch } from '@/lib/api/authenticated-fetch';

import { POST } from './route';

vi.mock('@/lib/api/authenticated-fetch', () => ({
  authenticatedFetch: vi.fn(),
}));

const authenticatedFetchMock = vi.mocked(authenticatedFetch);
const params = { params: Promise.resolve({ id: '7' }) };

function invitationRequest(body?: string): Request {
  return new Request('http://localhost:3001/api/businesses/7/invitation', {
    method: 'POST',
    ...(body === undefined ? {} : { body }),
  });
}

describe('business invitation BFF route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authenticatedFetchMock.mockResolvedValue({ status: 'sent' });
  });

  it('forwards the email to the API', async () => {
    const response = await POST(
      invitationRequest(JSON.stringify({ email: 'a@x.vn' })),
      params,
    );

    expect(response.status).toBe(200);
    expect(authenticatedFetchMock).toHaveBeenCalledWith(
      '/businesses/7/invitation',
      expect.objectContaining({ method: 'POST', body: { email: 'a@x.vn' } }),
    );
  });

  it('forwards no body when none is sent', async () => {
    await POST(invitationRequest(), params);

    expect(authenticatedFetchMock.mock.calls[0]?.[1]).not.toHaveProperty(
      'body',
    );
  });

  it('rejects an invalid email with 400 before forwarding', async () => {
    const response = await POST(
      invitationRequest(JSON.stringify({ email: 'nope' })),
      params,
    );

    expect(response.status).toBe(400);
    expect(authenticatedFetchMock).not.toHaveBeenCalled();
  });
});
