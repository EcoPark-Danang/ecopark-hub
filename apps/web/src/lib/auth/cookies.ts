import 'server-only';

import { cookies } from 'next/headers';

import { getServerEnv } from '@/lib/config/env';

import { ACCESS_COOKIE, REFRESH_COOKIE } from './cookie-names';

type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

export async function setAuthCookies(tokens: AuthTokens): Promise<void> {
  const cookieStore = await cookies();
  const env = getServerEnv();

  cookieStore.set(
    ACCESS_COOKIE,
    tokens.accessToken,
    cookieOptions(env.AUTH_ACCESS_COOKIE_MAX_AGE),
  );
  cookieStore.set(
    REFRESH_COOKIE,
    tokens.refreshToken,
    cookieOptions(env.AUTH_REFRESH_COOKIE_MAX_AGE),
  );
}

export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_COOKIE, '', cookieOptions(0));
  cookieStore.set(REFRESH_COOKIE, '', cookieOptions(0));
}

export async function readAccessToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ACCESS_COOKIE)?.value ?? null;
}

export async function readRefreshToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_COOKIE)?.value ?? null;
}
