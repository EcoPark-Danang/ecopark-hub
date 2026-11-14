import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';

import 'server-only';

import type { SessionUser } from '@/types/session';

import { getRequestPath } from './request-path';
import { safeNext } from './safe-next';
import { getSession } from './session';

export type CurrentUserState =
  | { status: 'authenticated'; user: SessionUser; accessToken: string }
  | { status: 'unavailable' };

export async function getCurrentUser(): Promise<CurrentUserState> {
  await connection();
  const session = await getSession();

  if (session.status === 'authenticated') {
    return session;
  }

  if (session.status === 'unavailable') {
    return { status: 'unavailable' };
  }

  const path = await getRequestPath();

  if (session.status === 'expired') {
    redirect(`/api/auth/refresh?next=${encodeURIComponent(path)}`);
  }

  redirect(
    `/dang-nhap?next=${encodeURIComponent(safeNext(path) ?? '/')}` as Route,
  );
}
