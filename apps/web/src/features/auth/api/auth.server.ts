import 'server-only';
import { z } from 'zod';

import { ApiError } from '@/lib/api/errors';
import { serverFetch } from '@/lib/api/server';
import {
  clearAuthCookies,
  readRefreshToken,
  setAuthCookies,
} from '@/lib/auth/cookies';
import { sessionUserSchema } from '@/types/session';

import {
  type LoginInput,
  type RegisterRequestInput,
  registerStatusSchema,
} from '../schemas';
import type { AuthResult, RegisterResult } from '../types';

const tokenResponseSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  user: sessionUserSchema,
});

export async function loginWithCredentials(
  input: LoginInput,
): Promise<AuthResult> {
  const result = await serverFetch('/auth/login', {
    method: 'POST',
    body: input,
    schema: tokenResponseSchema,
  });

  await setAuthCookies(result);

  return { user: result.user };
}

export async function registerAccount(
  input: RegisterRequestInput,
): Promise<RegisterResult> {
  return serverFetch('/auth/register', {
    method: 'POST',
    body: input,
    schema: registerStatusSchema,
  });
}

export async function refreshAuthSession(): Promise<AuthResult> {
  const refreshToken = await readRefreshToken();

  if (!refreshToken) {
    await clearAuthCookies();
    throw new ApiError({
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Phiên đăng nhập đã hết hạn.',
    });
  }

  try {
    const result = await serverFetch('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      schema: tokenResponseSchema,
    });

    await setAuthCookies(result);

    return { user: result.user };
  } catch (error) {
    await clearAuthCookies();
    throw error;
  }
}

export async function logoutAuthSession(
  accessToken: string | null,
): Promise<void> {
  if (accessToken) {
    await serverFetch('/auth/logout', {
      method: 'POST',
      token: accessToken,
      schema: z.unknown(),
    }).catch(() => undefined);
  }

  await clearAuthCookies();
}
