import 'server-only';

import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import type { SessionUser } from '@/types/session';
import { sessionUserSchema } from '@/types/session';

import { readAccessToken, readRefreshToken } from './cookies';

export type SessionState =
  | { status: 'authenticated'; user: SessionUser; accessToken: string }
  | { status: 'anonymous' }
  | { status: 'expired' };

export type AuthenticatedSession = Extract<
  SessionState,
  { status: 'authenticated' }
>;

export function requireAuthenticatedSession(
  state: SessionState,
): AuthenticatedSession {
  if (state.status !== 'authenticated') {
    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Bạn cần đăng nhập để tiếp tục.',
    });
  }

  return state;
}

export async function getSession(): Promise<SessionState> {
  const [accessToken, refreshToken] = await Promise.all([
    readAccessToken(),
    readRefreshToken(),
  ]);

  if (!accessToken) {
    return refreshToken ? { status: 'expired' } : { status: 'anonymous' };
  }

  try {
    const user = await serverFetch('/auth/me', {
      token: accessToken,
      schema: sessionUserSchema,
    });

    return { status: 'authenticated', user, accessToken };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return { status: 'expired' };
    }

    throw error;
  }
}
