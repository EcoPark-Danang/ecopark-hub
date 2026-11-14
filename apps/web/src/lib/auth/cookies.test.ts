import { beforeEach, describe, expect, it, vi } from 'vitest';

import { setAuthCookies } from './cookies';

const cookieSetMock = vi.hoisted(() => vi.fn());
const cookiesMock = vi.hoisted(() => vi.fn());

vi.mock('next/headers', () => ({
  cookies: cookiesMock,
}));

describe('setAuthCookies', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookiesMock.mockResolvedValue({ set: cookieSetMock });
  });

  it('uses the configured cookie lifetimes', async () => {
    vi.stubEnv('AUTH_ACCESS_COOKIE_MAX_AGE', '10');
    vi.stubEnv('AUTH_REFRESH_COOKIE_MAX_AGE', '60');

    await setAuthCookies({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    expect(cookieSetMock).toHaveBeenNthCalledWith(
      1,
      'ecopark_access',
      'access-token',
      expect.objectContaining({ maxAge: 10 }),
    );
    expect(cookieSetMock).toHaveBeenNthCalledWith(
      2,
      'ecopark_refresh',
      'refresh-token',
      expect.objectContaining({ maxAge: 60 }),
    );
  });
});
