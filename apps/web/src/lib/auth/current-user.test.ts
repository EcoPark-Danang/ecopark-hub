import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentUser } from './current-user';
import { getRequestPath } from './request-path';
import { getSession } from './session';

vi.mock('./request-path', () => ({
  getRequestPath: vi.fn(),
}));

vi.mock('./session', () => ({
  getSession: vi.fn(),
}));

vi.mock('next/server', () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('next/navigation', () => ({
  redirect: vi.fn((destination: string) => {
    throw new Error(`REDIRECT:${destination}`);
  }),
}));

const getRequestPathMock = vi.mocked(getRequestPath);
const getSessionMock = vi.mocked(getSession);

const user = {
  id: 1,
  email: 'admin@ecopark.local',
  fullName: 'Quản trị viên',
  role: 'admin' as const,
  status: 'active' as const,
  businessId: null,
  zoneIds: [],
  onboardingRequired: false,
};

describe('getCurrentUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getRequestPathMock.mockResolvedValue('/quan-tri/nguoi-dung?page=2');
  });

  it('returns the authenticated session for the shell', async () => {
    const session = {
      status: 'authenticated' as const,
      user,
      accessToken: 'server-only-access-token',
    };
    getSessionMock.mockResolvedValue(session);

    await expect(getCurrentUser()).resolves.toEqual(session);
  });

  it('returns unavailable without redirecting when the API is transiently down', async () => {
    getSessionMock.mockResolvedValue({ status: 'unavailable' });

    await expect(getCurrentUser()).resolves.toEqual({
      status: 'unavailable',
    });
    expect(getRequestPathMock).not.toHaveBeenCalled();
  });

  it('redirects expired sessions through the refresh route', async () => {
    getSessionMock.mockResolvedValue({ status: 'expired' });

    await expect(getCurrentUser()).rejects.toThrow(
      'REDIRECT:/api/auth/refresh?next=%2Fquan-tri%2Fnguoi-dung%3Fpage%3D2',
    );
  });

  it('redirects anonymous sessions to login with the original path', async () => {
    getSessionMock.mockResolvedValue({ status: 'anonymous' });

    await expect(getCurrentUser()).rejects.toThrow(
      'REDIRECT:/dang-nhap?next=%2Fquan-tri%2Fnguoi-dung%3Fpage%3D2',
    );
  });
});
