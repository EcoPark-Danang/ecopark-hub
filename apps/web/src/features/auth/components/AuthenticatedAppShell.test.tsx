import type { ReactNode } from 'react';

import { cookies } from 'next/headers';
import { connection } from 'next/server';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SessionUnavailable } from '@/components/shared/SessionUnavailable';
import { getCurrentUser } from '@/lib/auth/current-user';

import { AuthenticatedAppShell } from './AuthenticatedAppShell';

vi.mock('next/headers', () => ({
  cookies: vi.fn(),
}));

vi.mock('next/server', () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/auth/current-user', () => ({
  getCurrentUser: vi.fn(),
}));

vi.mock('@/components/layout/AppShell', () => ({
  AppShell: ({ children, ...props }: { children: ReactNode }) => (
    <div data-shell-props={JSON.stringify(props)}>{children}</div>
  ),
}));

const cookiesMock = vi.mocked(cookies);
const connectionMock = vi.mocked(connection);
const getCurrentUserMock = vi.mocked(getCurrentUser);

describe('AuthenticatedAppShell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentUserMock.mockResolvedValue({
      status: 'authenticated',
      user: {
        id: 1,
        email: 'admin@ecopark.local',
        fullName: 'Quản trị viên',
        role: 'admin',
        status: 'active',
        businessId: null,
        zoneIds: [],
        onboardingRequired: false,
      },
      accessToken: 'server-only-access-token',
    });
  });

  it('passes the current user and sidebar state to AppShell', async () => {
    cookiesMock.mockResolvedValue({
      get: vi.fn().mockReturnValue({ value: 'true' }),
    } as never);

    const result = await AuthenticatedAppShell({
      children: <span>protected content</span>,
    });

    expect(connectionMock).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      props: {
        initialCollapsed: true,
        user: expect.objectContaining({ role: 'admin' }),
      },
    });
  });

  it('renders a manual retry state when the session API is unavailable', async () => {
    getCurrentUserMock.mockResolvedValue({ status: 'unavailable' });
    cookiesMock.mockResolvedValue({
      get: vi.fn(),
    } as never);

    const result = await AuthenticatedAppShell({
      children: <span>protected content</span>,
    });

    expect(result).toMatchObject({
      type: SessionUnavailable,
    });
  });
});
