import { afterEach, describe, expect, it, vi } from 'vitest';

import { enableUser, updateUser } from './users.api';

describe('users API client', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends the supported update payload and parses the managed user', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            id: 7,
            email: 'officer@example.com',
            fullName: 'Tên mới',
            role: 'viewer',
            status: 'active',
            phone: null,
            zoneIds: [],
            invitedAt: null,
            onboardedAt: null,
            lastLoginAt: null,
            invitationExpired: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      updateUser(7, { fullName: 'Tên mới', phone: null, role: 'viewer' }),
    ).resolves.toMatchObject({ id: 7, role: 'viewer' });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/users/7',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          fullName: 'Tên mới',
          phone: null,
          role: 'viewer',
        }),
      }),
    );
  });

  it('sends the enable request and parses the restored user', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            data: {
              id: 8,
              email: 'disabled@example.com',
              fullName: 'Tài khoản cũ',
              role: 'viewer',
              status: 'active',
              phone: null,
              zoneIds: [],
              invitedAt: null,
              onboardedAt: null,
              lastLoginAt: null,
              invitationExpired: false,
              createdAt: '2026-01-01T00:00:00.000Z',
            },
          }),
          { status: 200 },
        ),
      ),
    );

    await expect(enableUser(8)).resolves.toMatchObject({
      id: 8,
      status: 'active',
    });
  });
});
