import { cache } from 'react';

import 'server-only';

import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import type { SessionUser } from '@/types/session';
import { sessionUserSchema } from '@/types/session';

import { readAccessToken, readRefreshToken } from './cookies';

export type SessionState =
  | { status: 'authenticated'; user: SessionUser; accessToken: string }
  | { status: 'anonymous' }
  | { status: 'expired' }
  | { status: 'unavailable' };

export type AuthenticatedSession = Extract<
  SessionState,
  { status: 'authenticated' }
>;

export function requireAuthenticatedSession(
  state: SessionState,
): AuthenticatedSession {
  if (state.status === 'unavailable') {
    throw new ApiError({
      status: 503,
      code: 'SERVICE_UNAVAILABLE',
      message:
        'Không thể xác thực phiên đăng nhập lúc này. Vui lòng thử lại sau.',
    });
  }

  if (state.status !== 'authenticated') {
    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Bạn cần đăng nhập để tiếp tục.',
    });
  }

  return state;
}

export const getSession = cache(async (): Promise<SessionState> => {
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
    if (error instanceof ApiError) {
      if (error.status === 401) {
        return { status: 'expired' };
      }

      if (error.status === 429 || error.status >= 500) {
        return { status: 'unavailable' };
      }
    }

    throw error;
  }
});
