import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/errors';
import type { SessionUser } from '@/types/session';

import { requireAuthenticatedSession } from './session';

const user: SessionUser = {
  id: 1,
  email: 'admin@ecopark.local',
  fullName: 'Quản trị viên',
  role: 'admin',
  status: 'active',
  businessId: null,
  zoneIds: [],
  onboardingRequired: false,
};

describe('requireAuthenticatedSession', () => {
  it('returns the authenticated session', () => {
    const session = {
      status: 'authenticated' as const,
      user,
      accessToken: 'access-token',
    };

    expect(requireAuthenticatedSession(session)).toBe(session);
  });

  it('returns 401 for an expired session so the client can refresh', () => {
    expect.assertions(2);

    try {
      requireAuthenticatedSession({ status: 'expired' });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 401,
        code: 'UNAUTHORIZED',
      });
    }
  });

  it('returns 401 for an anonymous session', () => {
    expect.assertions(2);

    try {
      requireAuthenticatedSession({ status: 'anonymous' });
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 401,
        code: 'UNAUTHORIZED',
      });
    }
  });
});
