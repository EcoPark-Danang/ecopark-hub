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
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterRequestInput,
  activationPreviewSchema,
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

export async function previewActivation(token: string) {
  return serverFetch(`/auth/activation/${encodeURIComponent(token)}`, {
    schema: activationPreviewSchema,
  });
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
): Promise<void> {
  await serverFetch('/auth/password-reset/request', {
    method: 'POST',
    body: input,
    schema: z.object({ status: z.literal('accepted') }),
  });
}

export async function previewPasswordReset(token: string) {
  return serverFetch(`/auth/password-reset/${encodeURIComponent(token)}`, {
    schema: z.object({ status: z.enum(['valid', 'invalid']) }),
  });
}

export async function activateAccount(token: string, password: string) {
  const result = await serverFetch('/auth/activation', {
    method: 'POST',
    body: { token, password },
    schema: tokenResponseSchema,
  });

  await setAuthCookies(result);
  return { user: result.user };
}

export async function resetPassword(
  token: string,
  password: string,
): Promise<void> {
  await serverFetch('/auth/password-reset', {
    method: 'POST',
    body: { token, password },
    schema: z.unknown(),
  });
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
    if (isDefinitiveRefreshFailure(error)) {
      await clearAuthCookies();
    }
    throw error;
  }
}

function isDefinitiveRefreshFailure(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.status === 400 || error.status === 401)
  );
}

export async function logoutAuthSession(
  accessToken: string | null,
): Promise<void> {
  const refreshToken = await readRefreshToken();
  if (accessToken) {
    await serverFetch('/auth/logout', {
      method: 'POST',
      body: refreshToken ? { refreshToken } : {},
      token: accessToken,
      schema: z.unknown(),
    }).catch(() => undefined);
  }

  await clearAuthCookies();
}
